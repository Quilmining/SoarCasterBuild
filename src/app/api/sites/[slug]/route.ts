import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCache, siteWeatherCacheKey, CACHE_TTL } from '@/lib/cache';
import {
  fetchSiteWeather,
  getWeatherAtHour,
  calculateSuitability,
  calculateDirectionScore,
  calculateTrend,
  findBestWindow,
  toKnots,
  degreesToDirection,
} from '@/lib/weather-service';
import {
  SKILL_CONFIG,
  DRIVE_TIMES_FROM_SYDNEY,
  type SkillLevel,
} from '@/lib/utils';

export const dynamic = 'force-dynamic';

// Site type mapping
const SITE_TYPE_MAP: Record<string, string> = {
  CLIFF: 'coastal',
  FOOT: 'thermal',
  RAMP: 'mountain',
  WINCH: 'training',
  TOW: 'training',
  DUNE: 'coastal',
};

// Calculate confidence
function calculateConfidence(siteName: string, hasRealData: boolean): { score: number; reason: string } {
  const baseConfidence: Record<string, { score: number; reason: string }> = {
    'Stanwell Park': { score: 90, reason: 'High accuracy - coastal, well-modeled' },
    'Hill 60': { score: 85, reason: 'Good accuracy - coastal location' },
    'Blackheath': { score: 70, reason: 'Moderate - complex mountain terrain' },
    'Long Reef': { score: 85, reason: 'Good accuracy - coastal, exposed' },
    'Manilla': { score: 80, reason: 'Good - open terrain, thermals variable' },
    'Tumut': { score: 65, reason: 'Moderate - valley effects possible' },
  };

  const base = baseConfidence[siteName] || { score: 75, reason: 'Standard model accuracy' };
  
  if (!hasRealData) {
    return { score: Math.max(40, base.score - 20), reason: 'Using forecast data' };
  }

  return base;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const skill = (searchParams.get('skill') || 'intermediate') as SkillLevel;
    const targetHour = parseInt(searchParams.get('hour') || new Date().getHours().toString(), 10);
    const targetDateStr = searchParams.get('date');
    const targetDate = targetDateStr ? new Date(targetDateStr) : new Date();

    // Fetch site from database
    const site = await prisma.site.findUnique({
      where: { slug: params.slug },
      include: {
        windWindows: { orderBy: { direction: 'asc' } },
        attributes: { orderBy: { key: 'asc' } },
        weatherStations: {
          include: { station: true },
          orderBy: { distance: 'asc' },
        },
      },
    });

    if (!site) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    // Check cache
    const cache = getCache();
    const cacheKey = siteWeatherCacheKey(site.slug, targetDate.toISOString().split('T')[0]);
    const cached = cache.get<any>(cacheKey);
    
    if (cached && cached.targetHour === targetHour) {
      return NextResponse.json(cached);
    }

    // Fetch real weather data
    const { weather, source, error: weatherError } = await fetchSiteWeather(
      site.latitude,
      site.longitude,
      site.id,
      site.name
    );

    const hasRealData = !!weather && source !== 'fallback';
    const driveTime = DRIVE_TIMES_FROM_SYDNEY[site.name] || 60;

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
      } else if (weather.current) {
        windSpeed = weather.current.windSpeed;
        windGust = weather.current.windGusts;
        windDirection = weather.current.windDirection;
        temperature = weather.current.temperature;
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

    const { score: confidence, reason: confidenceReason } = calculateConfidence(site.name, hasRealData);

    // Build hourly forecast
    const hourlyForecast: Array<{
      hour: number;
      score: number;
      wind: number;
      gust: number;
      direction: string;
      directionDegrees: number;
      precipProbability?: number;
    }> = [];

    if (weather) {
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
            precipProbability: h.precipProbability,
          });
        }
      }
    }

    // Generate placeholder if needed
    if (hourlyForecast.length === 0) {
      for (let hour = 5; hour <= 20; hour++) {
        hourlyForecast.push({
          hour,
          score: Math.round(50 + Math.random() * 30),
          wind: Math.round(windSpeed + (Math.random() - 0.5) * 10),
          gust: Math.round(windGust + (Math.random() - 0.5) * 10),
          direction: windDir,
          directionDegrees: windDirection,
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

    // Site-specific warning
    let warning: string | null = null;
    if (site.name === 'Blackheath' && targetHour >= 16) {
      warning = 'Katabatic risk after 4pm';
    } else if (windGust > windSpeed * 1.5) {
      warning = 'Gusty conditions';
    }

    const result = {
      // Site info
      id: site.id,
      name: site.name,
      slug: site.slug,
      description: site.description,
      latitude: site.latitude,
      longitude: site.longitude,
      elevation: site.elevation,
      siteType: SITE_TYPE_MAP[site.launchType] || 'thermal',
      launchType: site.launchType,
      directions: site.directions,
      minSkill: site.minSkill,
      status: site.status,

      // Scores
      suitability,
      confidence,
      confidenceReason,
      scoreBreakdown: breakdown,

      // Current conditions
      wind: {
        speed: Math.round(windSpeed),
        speedKnots: toKnots(windSpeed),
        direction: windDir,
        directionDegrees: windDirection,
        gust: Math.round(windGust),
        gustKnots: toKnots(windGust),
        offAxis: dirResult.offAxis,
        directionStatus: dirResult.status,
        precipProbability: Math.round(precipProbability),
      },
      temperature: Math.round(temperature),
      trend,
      warning,

      // Forecast
      hourlyForecast,
      bestWindow,
      sunrise: weather?.sunrise || '05:30',
      sunset: weather?.sunset || '20:00',

      // Meta
      driveTime,
      weatherSource: source,
      weatherError,
      fetchedAt: new Date().toISOString(),
      targetDate: targetDate.toISOString(),
      targetHour,

      // Site attributes
      attributes: site.attributes.reduce((acc, attr) => {
        acc[attr.key] = attr.value;
        return acc;
      }, {} as Record<string, string>),

      // Wind windows from database
      windWindows: site.windWindows,
    };

    // Cache the result
    cache.set(cacheKey, { ...result, targetHour }, CACHE_TTL.SITE_DATA);

    return NextResponse.json(result);
  } catch (error) {
    console.error('[Site API] Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch site data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
