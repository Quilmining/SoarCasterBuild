import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCache, dashboardCacheKey, CACHE_TTL } from '@/lib/cache';
import {
  fetchAllSitesWeather,
  getWeatherAtHour,
  calculateSuitability,
  calculateDirectionScore,
  calculateTrend,
  findBestWindow,
  findUpcomingGoodConditions,
  toKnots,
  degreesToDirection,
} from '@/lib/weather-service';
import {
  SKILL_CONFIG,
  DRIVE_TIMES_FROM_SYDNEY,
  type SkillLevel,
} from '@/lib/utils';

export const dynamic = 'force-dynamic';

// Site type mapping from database LaunchType to UI type
const SITE_TYPE_MAP: Record<string, string> = {
  CLIFF: 'coastal',
  FOOT: 'thermal',
  RAMP: 'mountain',
  WINCH: 'training',
  TOW: 'training',
  DUNE: 'coastal',
};

// Check access gate based on skill level
function checkAccessGate(site: any, skill: SkillLevel): { allowed: boolean; reason: string | null } {
  const skillOrder: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];
  const minSkillMap: Record<string, SkillLevel> = {
    'PG2': 'beginner',
    'STUDENT': 'beginner',
    'PG3': 'intermediate',
    'PG4': 'advanced',
    'PG5': 'advanced',
    'TANDEM': 'advanced',
  };

  const requiredSkill = minSkillMap[site.minSkill] || 'beginner';
  const userSkillIndex = skillOrder.indexOf(skill);
  const requiredSkillIndex = skillOrder.indexOf(requiredSkill);

  if (userSkillIndex < requiredSkillIndex) {
    return { allowed: false, reason: `Requires ${requiredSkill} level (${site.minSkill}+)` };
  }

  return { allowed: true, reason: null };
}

// Calculate confidence based on site characteristics and data quality
function calculateConfidence(
  siteName: string,
  hasRealData: boolean,
  hasPrecipData: boolean
): { score: number; reason: string } {
  // Base confidence by site (based on terrain complexity and forecast accuracy)
  const baseConfidence: Record<string, { score: number; reason: string }> = {
    'Stanwell Park': { score: 90, reason: 'High accuracy - coastal, well-modeled' },
    'Hill 60': { score: 85, reason: 'Good accuracy - coastal location' },
    'Blackheath': { score: 70, reason: 'Moderate - complex mountain terrain' },
    'Long Reef': { score: 85, reason: 'Good accuracy - coastal, exposed' },
    'Manilla': { score: 80, reason: 'Good - open terrain, thermals variable' },
    'Tumut': { score: 65, reason: 'Moderate - valley effects possible' },
  };

  const base = baseConfidence[siteName] || { score: 75, reason: 'Standard model accuracy' };
  let score = base.score;
  let reason = base.reason;

  if (!hasRealData) {
    score = Math.max(40, score - 20);
    reason = 'Using fallback data - limited accuracy';
  } else if (!hasPrecipData) {
    score = Math.max(50, score - 10);
    reason += ' (no precipitation data)';
  }

  return { score, reason };
}

// Generate site-specific warnings
function generateWarning(
  siteName: string,
  hour: number,
  windSpeed: number,
  windGust: number,
  skill: SkillLevel
): string | null {
  const warnings: string[] = [];

  // Site-specific warnings
  if (siteName === 'Blackheath' && hour >= 16) {
    warnings.push('Katabatic risk after 4pm');
  }

  if (siteName === 'Long Reef' && windSpeed > 30 && skill === 'beginner') {
    warnings.push('Strong for beginners');
  }

  if (siteName === 'Manilla' && hour >= 11 && hour <= 15 && windSpeed < 15) {
    warnings.push('Thermal development likely');
  }

  // General warnings
  if (windGust > windSpeed * 1.5) {
    warnings.push('Gusty conditions');
  }

  if (windSpeed < 12) {
    warnings.push('Light conditions - may need scratching');
  }

  return warnings.length > 0 ? warnings.join(' • ') : null;
}

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    const searchParams = request.nextUrl.searchParams;
    const skill = (searchParams.get('skill') || 'intermediate') as SkillLevel;
    const typesParam = searchParams.get('types') || '';
    const driveTimeMax = parseInt(searchParams.get('driveTime') || '999', 10);
    const targetHour = parseInt(searchParams.get('hour') || new Date().getHours().toString(), 10);
    const targetDateStr = searchParams.get('date');
    const includeUpcoming = searchParams.get('includeUpcoming') !== 'false';

    const targetDate = targetDateStr ? new Date(targetDateStr) : new Date();
    const selectedTypes = typesParam ? typesParam.split(',').filter(Boolean) : [];

    // Check cache first
    const cache = getCache();
    const cacheKey = dashboardCacheKey(skill, targetDate.toISOString().split('T')[0], targetHour);
    
    // For non-live requests, check cache
    const isLiveRequest = !targetDateStr && targetHour === new Date().getHours();
    if (!isLiveRequest) {
      const cached = cache.get<any>(cacheKey);
      if (cached) {
        console.log(`[Dashboard] Cache hit for ${cacheKey}`);
        return NextResponse.json(cached);
      }
    }

    // Fetch all active sites
    const sites = await prisma.site.findMany({
      where: { status: 'ACTIVE' },
      include: {
        windWindows: true,
        attributes: true,
      },
    });

    // Fetch weather for all sites (with caching built in)
    const weatherMap = await fetchAllSitesWeather(
      sites.map(s => ({ id: s.id, name: s.name, latitude: s.latitude, longitude: s.longitude }))
    );

    // Score each site
    let scoredSites = sites.map(site => {
      const weather = weatherMap.get(site.id);
      const driveTime = DRIVE_TIMES_FROM_SYDNEY[site.name] || 60;
      const hasRealData = !!weather;

      // Get weather for selected time
      let windSpeed = 15;
      let windGust = 20;
      let windDirection = 180;
      let temperature = 20;
      let precipProbability = 0;

      if (weather) {
        const hourWeather = getWeatherAtHour(weather, targetDate, targetHour);
        if (hourWeather) {
          windSpeed = hourWeather.windSpeed;
          windGust = hourWeather.windGusts;
          windDirection = hourWeather.windDirection;
          temperature = hourWeather.temperature;
          precipProbability = hourWeather.precipProbability || 0;
        } else {
          // Use current if target hour not found
          windSpeed = weather.current.windSpeed;
          windGust = weather.current.windGusts;
          windDirection = weather.current.windDirection;
          temperature = weather.current.temperature;
          precipProbability = weather.current.precipProbability || 0;
        }
      }

      const windDir = degreesToDirection(windDirection);
      const dirResult = calculateDirectionScore(windDirection, site.directions);

      const { score: suitability, breakdown } = calculateSuitability(
        windSpeed,
        windGust,
        windDirection,
        site.directions,
        skill
      );

      const { score: confidence, reason: confidenceReason } = calculateConfidence(
        site.name,
        hasRealData,
        precipProbability !== undefined
      );

      const accessGate = checkAccessGate(site, skill);

      // Build hourly forecast for timeline
      const hourlyForecast: Array<{
        hour: number;
        score: number;
        wind: number;
        gust: number;
        direction: string;
        directionDegrees: number;
        precipProbability: number;
      }> = [];

      if (weather) {
        // Filter to selected day, 5am-8pm
        const dayStart = new Date(targetDate);
        dayStart.setHours(5, 0, 0, 0);
        const dayEnd = new Date(targetDate);
        dayEnd.setHours(20, 59, 59, 999);

        for (const h of weather.hourly) {
          const hDate = new Date(h.timestamp);
          if (hDate >= dayStart && hDate <= dayEnd) {
            const { score } = calculateSuitability(
              h.windSpeed,
              h.windGusts,
              h.windDirection,
              site.directions,
              skill
            );

            hourlyForecast.push({
              hour: hDate.getHours(),
              score,
              wind: Math.round(h.windSpeed),
              gust: Math.round(h.windGusts),
              direction: degreesToDirection(h.windDirection),
              directionDegrees: h.windDirection,
              precipProbability: h.precipProbability || 0,
            });
          }
        }
      }

      // If no hourly data, generate placeholder
      if (hourlyForecast.length === 0) {
        for (let hour = 5; hour <= 20; hour++) {
          hourlyForecast.push({
            hour,
            score: Math.round(50 + Math.random() * 30),
            wind: Math.round(windSpeed + (Math.random() - 0.5) * 10),
            gust: Math.round(windGust + (Math.random() - 0.5) * 10),
            direction: windDir,
            directionDegrees: windDirection,
            precipProbability: 0,
          });
        }
      }

      const bestWindow = findBestWindow(hourlyForecast);
      const trend = weather
        ? calculateTrend(weather.hourly.slice(0, 12).map(h => ({
            windSpeed: h.windSpeed,
            windGusts: h.windGusts
          })))
        : { type: 'steady' as const, description: 'Stable conditions' };

      const siteType = SITE_TYPE_MAP[site.launchType] || 'thermal';
      const warning = generateWarning(site.name, targetHour, windSpeed, windGust, skill);

      return {
        id: site.id,
        name: site.name,
        slug: site.slug,
        description: site.description,
        latitude: site.latitude,
        longitude: site.longitude,
        elevation: site.elevation,
        siteType,
        launchType: site.launchType,
        directions: site.directions,
        minSkill: site.minSkill,

        suitability,
        confidence,
        confidenceReason,
        accessGate,

        // Score breakdown for "Why this score?" feature
        scoreBreakdown: breakdown,

        wind: {
          speed: Math.round(windSpeed),
          speedKnots: toKnots(windSpeed),
          direction: windDir,
          directionDegrees: windDirection,
          gust: Math.round(windGust),
          gustKnots: toKnots(windGust),
          offAxis: dirResult.offAxis,
          directionStatus: dirResult.status === 'good' ? 'green' :
                          dirResult.status === 'marginal' ? 'yellow' : 'red',
          precipProbability: Math.round(precipProbability),
        },
        temperature: Math.round(temperature),
        trend,

        hourlyForecast,
        bestWindow,
        sunrise: weather?.sunrise || '05:30',
        sunset: weather?.sunset || '20:00',

        driveTime,
        warning,
        alternatives: [] as { name: string; slug: string; score: number }[],
      };
    });

    // Filter by site types if specified
    if (selectedTypes.length > 0) {
      scoredSites = scoredSites.filter(site => selectedTypes.includes(site.siteType));
    }

    // Filter by drive time
    if (driveTimeMax < 999) {
      scoredSites = scoredSites.filter(site => site.driveTime <= driveTimeMax);
    }

    // Add alternatives (Plan B suggestions)
    scoredSites.forEach((site, i) => {
      site.alternatives = scoredSites
        .filter((s, j) => j !== i && s.accessGate.allowed && s.suitability >= 40)
        .sort((a, b) => b.suitability - a.suitability)
        .slice(0, 2)
        .map(s => ({ name: s.name, slug: s.slug, score: s.suitability }));
    });

    // Sort by suitability
    scoredSites.sort((a, b) => b.suitability - a.suitability);

    // Calculate "Coming Up Good" section dynamically
    let upcomingGood: any[] = [];
    if (includeUpcoming && weatherMap.size > 0) {
      const upcomingConditions = findUpcomingGoodConditions(
        weatherMap,
        sites.map(s => ({ id: s.id, name: s.name, slug: s.slug, directions: s.directions })),
        skill,
        3
      );

      upcomingGood = upcomingConditions.map(c => ({
        time: c.timeLabel,
        site: c.siteName,
        slug: c.siteSlug,
        reason: c.reason,
        score: c.score,
      }));
    }

    const result = {
      sites: scoredSites,
      upcomingGood,
      meta: {
        fetchedAt: new Date().toISOString(),
        targetDate: targetDate.toISOString(),
        targetHour,
        skill,
        sitesCount: scoredSites.length,
        weatherSourcesCount: weatherMap.size,
        responseTimeMs: Date.now() - startTime,
      },
    };

    // Cache non-live results
    if (!isLiveRequest) {
      cache.set(cacheKey, result, CACHE_TTL.DASHBOARD);
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('[Dashboard] API error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch dashboard data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
