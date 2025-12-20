/**
 * Open-Meteo Weather Service
 * Free API, no key required
 * https://open-meteo.com/
 */

import { getCache, weatherCacheKey, CACHE_TTL } from './cache';
import { 
  toKnots, 
  degreesToDirection, 
  angularDifference,
  DIRECTION_DEGREES,
  getWindDirectionOffset
} from './utils';

// Re-export for convenience
export { toKnots, degreesToDirection };

export interface HourlyWeather {
  hour: number;
  timestamp: string;
  windSpeed: number;      // km/h
  windDirection: number;  // degrees
  windGusts: number;      // km/h
  temperature: number;    // °C
  precipitation: number;  // mm
  cloudCover: number;     // %
  visibility: number;     // m
}

export interface SiteWeather {
  siteId: string;
  siteName: string;
  latitude: number;
  longitude: number;
  current: HourlyWeather;
  hourly: HourlyWeather[];
  sunrise: string;
  sunset: string;
  fetchedAt: string;
}

// Fetch weather for a single site with caching
export async function fetchSiteWeather(
  latitude: number,
  longitude: number,
  siteId: string,
  siteName: string,
  skipCache: boolean = false
): Promise<SiteWeather | null> {
  const cache = getCache();
  const cacheKey = weatherCacheKey(latitude, longitude, 'hourly');

  // Check cache first
  if (!skipCache) {
    const cached = cache.get<SiteWeather>(cacheKey);
    if (cached && cached.siteId === siteId) {
      console.log(`[Open-Meteo] Cache hit for ${siteName}`);
      return cached;
    }
  }

  try {
    const params = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      hourly: [
        'wind_speed_10m',
        'wind_direction_10m', 
        'wind_gusts_10m',
        'temperature_2m',
        'precipitation',
        'cloud_cover',
        'visibility'
      ].join(','),
      daily: 'sunrise,sunset',
      timezone: 'Australia/Sydney',
      forecast_days: '7'
    });

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    
    if (!response.ok) {
      console.error(`[Open-Meteo] API error for ${siteName}: ${response.status}`);
      return null;
    }

    const data = await response.json();
    
    // Parse hourly data
    const hourly: HourlyWeather[] = [];
    const times = data.hourly?.time as string[] || [];
    
    for (let i = 0; i < times.length; i++) {
      const date = new Date(times[i]);
      hourly.push({
        hour: date.getHours(),
        timestamp: times[i],
        windSpeed: data.hourly.wind_speed_10m?.[i] || 0,
        windDirection: data.hourly.wind_direction_10m?.[i] || 0,
        windGusts: data.hourly.wind_gusts_10m?.[i] || 0,
        temperature: data.hourly.temperature_2m?.[i] || 0,
        precipitation: data.hourly.precipitation?.[i] || 0,
        cloudCover: data.hourly.cloud_cover?.[i] || 0,
        visibility: data.hourly.visibility?.[i] || 10000,
      });
    }

    // Find current hour's data
    const now = new Date();
    const currentHourIndex = hourly.findIndex(h => {
      const hourDate = new Date(h.timestamp);
      return hourDate.getHours() === now.getHours() && 
             hourDate.getDate() === now.getDate();
    });

    const current = hourly[currentHourIndex] || hourly[0];

    const result: SiteWeather = {
      siteId,
      siteName,
      latitude,
      longitude,
      current,
      hourly,
      sunrise: data.daily?.sunrise?.[0]?.split('T')[1] || '05:30',
      sunset: data.daily?.sunset?.[0]?.split('T')[1] || '20:00',
      fetchedAt: new Date().toISOString(),
    };

    // Cache the result
    cache.set(cacheKey, result, CACHE_TTL.WEATHER_HOURLY);
    console.log(`[Open-Meteo] Cached weather for ${siteName}`);

    return result;
  } catch (error) {
    console.error(`[Open-Meteo] Failed to fetch weather for ${siteName}:`, error);
    return null;
  }
}

// Fetch weather for multiple sites
export async function fetchAllSitesWeather(
  sites: Array<{ id: string; name: string; latitude: number; longitude: number }>
): Promise<Map<string, SiteWeather>> {
  const results = new Map<string, SiteWeather>();
  
  // Fetch in parallel with rate limiting (max 5 concurrent)
  const batchSize = 5;
  for (let i = 0; i < sites.length; i += batchSize) {
    const batch = sites.slice(i, i + batchSize);
    const promises = batch.map(site => 
      fetchSiteWeather(site.latitude, site.longitude, site.id, site.name)
    );
    
    const batchResults = await Promise.all(promises);
    batchResults.forEach((result, index) => {
      if (result) {
        results.set(batch[index].id, result);
      }
    });
  }
  
  return results;
}

// Get weather for a specific hour (for time selector)
export function getWeatherAtHour(
  weather: SiteWeather,
  targetDate: Date,
  targetHour: number
): HourlyWeather | null {
  const found = weather.hourly.find(h => {
    const hourDate = new Date(h.timestamp);
    return hourDate.getHours() === targetHour &&
           hourDate.getDate() === targetDate.getDate() &&
           hourDate.getMonth() === targetDate.getMonth();
  });
  
  return found || null;
}

// Re-export direction utilities from utils for convenience
export { angularDifference, DIRECTION_DEGREES, getWindDirectionOffset } from './utils';

// Types for upcoming good conditions
export interface UpcomingCondition {
  siteId: string;
  siteName: string;
  siteSlug: string;
  timestamp: string;
  timeLabel: string;
  score: number;
  reason: string;
  windSpeed: number;
  windDirection: number;
}

type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

// Skill-based wind limits
const SKILL_WIND_LIMITS: Record<SkillLevel, { maxWind: number; idealMin: number; idealMax: number }> = {
  beginner: { maxWind: 25, idealMin: 12, idealMax: 20 },
  intermediate: { maxWind: 35, idealMin: 15, idealMax: 28 },
  advanced: { maxWind: 50, idealMin: 18, idealMax: 40 },
};

/**
 * Find upcoming good flying conditions across all sites
 * Returns the best upcoming opportunities in the next 48 hours
 */
export function findUpcomingGoodConditions(
  weatherMap: Map<string, SiteWeather>,
  sites: Array<{ id: string; name: string; slug: string; directions: string[] }>,
  skill: SkillLevel = 'intermediate',
  maxResults: number = 3
): UpcomingCondition[] {
  const now = new Date();
  const currentHour = now.getHours();
  const candidates: UpcomingCondition[] = [];
  const limits = SKILL_WIND_LIMITS[skill];

  for (const site of sites) {
    const weather = weatherMap.get(site.id);
    if (!weather) continue;

    // Look at the next 48 hours, during flyable times (6am-7pm)
    for (let i = 0; i < Math.min(weather.hourly.length, 48); i++) {
      const hourData = weather.hourly[i];
      const hourDate = new Date(hourData.timestamp);
      const hour = hourDate.getHours();

      // Skip current hour and non-flyable hours
      if (hourDate <= now) continue;
      if (hour < 6 || hour > 19) continue;

      // Check wind direction alignment
      const directionOffset = getWindDirectionOffset(hourData.windDirection, site.directions);
      const isDirectionGood = directionOffset <= 25;

      // Check wind speed is in ideal range
      const windInRange = hourData.windSpeed >= limits.idealMin && 
                          hourData.windSpeed <= limits.idealMax;

      // Check gusts aren't too strong
      const gustsOk = hourData.windGusts <= limits.maxWind * 1.3;

      // Check no significant precipitation
      const noPrecip = hourData.precipitation < 1;

      // Calculate a quick score
      if (isDirectionGood && windInRange && gustsOk && noPrecip) {
        let score = 70;
        
        // Bonus for perfect direction
        if (directionOffset <= 10) score += 15;
        else if (directionOffset <= 20) score += 8;

        // Bonus for ideal wind speed (middle of range)
        const idealMid = (limits.idealMin + limits.idealMax) / 2;
        const speedDiff = Math.abs(hourData.windSpeed - idealMid);
        if (speedDiff <= 5) score += 10;
        
        // Penalty for gusty
        const gustRatio = hourData.windGusts / hourData.windSpeed;
        if (gustRatio > 1.4) score -= 10;

        // Build time label
        const isToday = hourDate.toDateString() === now.toDateString();
        const isTomorrow = hourDate.toDateString() === new Date(now.getTime() + 86400000).toDateString();
        
        let dayLabel: string;
        if (isToday) dayLabel = 'Today';
        else if (isTomorrow) dayLabel = 'Tomorrow';
        else dayLabel = hourDate.toLocaleDateString('en-AU', { weekday: 'short' });

        const timeLabel = `${dayLabel} ${hour}:00`;

        // Build reason
        const reasons: string[] = [];
        reasons.push(`${Math.round(hourData.windSpeed)} km/h ${degreesToDirection(hourData.windDirection)}`);
        if (directionOffset <= 10) reasons.push('on direction');
        if (hour >= 10 && hour <= 14) reasons.push('thermal window');

        candidates.push({
          siteId: site.id,
          siteName: site.name,
          siteSlug: site.slug,
          timestamp: hourData.timestamp,
          timeLabel,
          score: Math.min(100, Math.max(0, score)),
          reason: reasons.join(' • '),
          windSpeed: hourData.windSpeed,
          windDirection: hourData.windDirection,
        });
      }
    }
  }

  // Sort by score descending, then by time
  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  });

  // Remove duplicates (same site, similar time)
  const seen = new Set<string>();
  const filtered: UpcomingCondition[] = [];
  
  for (const candidate of candidates) {
    const key = `${candidate.siteId}-${new Date(candidate.timestamp).toDateString()}`;
    if (!seen.has(key)) {
      seen.add(key);
      filtered.push(candidate);
    }
    if (filtered.length >= maxResults) break;
  }

  return filtered;
}
