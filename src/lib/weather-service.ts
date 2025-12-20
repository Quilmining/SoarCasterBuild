/**
 * ===========================================
 * SOARCASTER UNIFIED WEATHER SERVICE
 * Server-only module for weather data fetching
 * Handles caching, rate limiting, and API management
 * ===========================================
 */

import { getCache, CACHE_TTL, weatherCacheKey, canCallTomorrowApi, getTomorrowApiRemaining } from './cache';
import {
  toKnots,
  degreesToDirection,
  angularDifference,
  DIRECTION_DEGREES,
  SKILL_CONFIG,
  type SkillLevel,
  DRIVE_TIMES_FROM_SYDNEY,
} from './utils';

// ===========================================
// TYPES
// ===========================================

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
  precipProbability?: number; // %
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

export interface WeatherFetchResult {
  weather: SiteWeather | null;
  source: 'cache' | 'api' | 'fallback';
  error?: string;
}

// ===========================================
// ENVIRONMENT VARIABLES (Server-only)
// ===========================================

function getTomorrowApiKey(): string {
  const key = process.env.TOMORROW_API_KEY;
  if (!key) {
    console.warn('[Weather] TOMORROW_API_KEY not set, precipitation data will be unavailable');
    return '';
  }
  return key;
}

// ===========================================
// OPEN-METEO API (Free, no key required)
// ===========================================

async function fetchFromOpenMeteo(
  latitude: number,
  longitude: number
): Promise<{ hourly: HourlyWeather[]; sunrise: string; sunset: string } | null> {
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

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
      next: { revalidate: 900 }, // 15 min revalidation
    });

    if (!response.ok) {
      console.error(`[Weather] Open-Meteo API error: ${response.status}`);
      return null;
    }

    const data = await response.json();
    
    const hourly: HourlyWeather[] = [];
    const times = data.hourly.time as string[];
    
    for (let i = 0; i < times.length; i++) {
      const date = new Date(times[i]);
      hourly.push({
        hour: date.getHours(),
        timestamp: times[i],
        windSpeed: data.hourly.wind_speed_10m[i] || 0,
        windDirection: data.hourly.wind_direction_10m[i] || 0,
        windGusts: data.hourly.wind_gusts_10m[i] || 0,
        temperature: data.hourly.temperature_2m[i] || 0,
        precipitation: data.hourly.precipitation[i] || 0,
        cloudCover: data.hourly.cloud_cover[i] || 0,
        visibility: data.hourly.visibility[i] || 10000,
      });
    }

    return {
      hourly,
      sunrise: data.daily?.sunrise?.[0]?.split('T')[1] || '05:30',
      sunset: data.daily?.sunset?.[0]?.split('T')[1] || '20:00',
    };
  } catch (error) {
    console.error('[Weather] Open-Meteo fetch error:', error);
    return null;
  }
}

// ===========================================
// TOMORROW.IO API (Rate limited, has key)
// ===========================================

interface TomorrowHourly {
  time: string;
  precipitationProbability: number;
  precipitationIntensity: number;
  weatherCode: number;
}

async function fetchFromTomorrow(
  latitude: number,
  longitude: number
): Promise<TomorrowHourly[] | null> {
  const apiKey = getTomorrowApiKey();
  if (!apiKey) return null;

  // Check rate limit before calling
  if (!canCallTomorrowApi()) {
    console.warn(`[Weather] Tomorrow.io rate limit reached. Remaining: ${getTomorrowApiRemaining()}`);
    return null;
  }

  try {
    const params = new URLSearchParams({
      location: `${latitude},${longitude}`,
      apikey: apiKey,
      units: 'metric',
      timesteps: 'hourly',
    });

    const response = await fetch(`https://api.tomorrow.io/v4/weather/forecast?${params}`, {
      next: { revalidate: 1800 }, // 30 min revalidation
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.error('[Weather] Tomorrow.io rate limit exceeded (429)');
      } else {
        console.error(`[Weather] Tomorrow.io API error: ${response.status}`);
      }
      return null;
    }

    const data = await response.json();
    
    return data.timelines?.hourly?.map((item: any) => ({
      time: item.time,
      precipitationProbability: item.values?.precipitationProbability || 0,
      precipitationIntensity: item.values?.precipitationIntensity || 0,
      weatherCode: item.values?.weatherCode || 0,
    })) || [];
  } catch (error) {
    console.error('[Weather] Tomorrow.io fetch error:', error);
    return null;
  }
}

// ===========================================
// UNIFIED WEATHER FETCH
// ===========================================

export async function fetchSiteWeather(
  latitude: number,
  longitude: number,
  siteId: string,
  siteName: string
): Promise<WeatherFetchResult> {
  const cache = getCache();
  const cacheKey = weatherCacheKey(latitude, longitude, 'forecast');
  
  // Check cache first
  const cached = cache.get<SiteWeather>(cacheKey);
  if (cached) {
    return { weather: cached, source: 'cache' };
  }

  // Fetch from Open-Meteo (wind data)
  const openMeteoData = await fetchFromOpenMeteo(latitude, longitude);
  
  if (!openMeteoData) {
    return { 
      weather: null, 
      source: 'fallback',
      error: 'Weather API unavailable'
    };
  }

  // Fetch precipitation data from Tomorrow.io (if available)
  const tomorrowData = await fetchFromTomorrow(latitude, longitude);
  
  // Merge precipitation data into hourly weather
  if (tomorrowData && tomorrowData.length > 0) {
    for (const hourData of openMeteoData.hourly) {
      const tomorrowHour = tomorrowData.find(t => {
        const tDate = new Date(t.time);
        const hDate = new Date(hourData.timestamp);
        return tDate.getHours() === hDate.getHours() && 
               tDate.toDateString() === hDate.toDateString();
      });
      
      if (tomorrowHour) {
        hourData.precipProbability = tomorrowHour.precipitationProbability;
      }
    }
  }

  // Find current hour's data
  const now = new Date();
  const currentHourIndex = openMeteoData.hourly.findIndex(h => {
    const hourDate = new Date(h.timestamp);
    return hourDate.getHours() === now.getHours() && 
           hourDate.getDate() === now.getDate();
  });

  const current = openMeteoData.hourly[currentHourIndex] || openMeteoData.hourly[0];

  const result: SiteWeather = {
    siteId,
    siteName,
    latitude,
    longitude,
    current,
    hourly: openMeteoData.hourly,
    sunrise: openMeteoData.sunrise,
    sunset: openMeteoData.sunset,
    fetchedAt: new Date().toISOString(),
  };

  // Cache the result
  cache.set(cacheKey, result, CACHE_TTL.WEATHER_FORECAST);

  return { weather: result, source: 'api' };
}

// ===========================================
// BATCH WEATHER FETCH (for dashboard)
// ===========================================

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
      if (result.weather) {
        results.set(batch[index].id, result.weather);
      }
    });
  }
  
  return results;
}

// ===========================================
// WEATHER AT SPECIFIC TIME
// ===========================================

export function getWeatherAtHour(
  weather: SiteWeather,
  targetDate: Date,
  targetHour: number
): HourlyWeather | null {
  return weather.hourly.find(h => {
    const hourDate = new Date(h.timestamp);
    return hourDate.getHours() === targetHour &&
           hourDate.getDate() === targetDate.getDate() &&
           hourDate.getMonth() === targetDate.getMonth();
  }) || null;
}

// ===========================================
// SCORING FUNCTIONS
// ===========================================

export function calculateDirectionScore(windDegrees: number, siteDirections: string[]): {
  score: number;
  offAxis: number;
  status: 'good' | 'marginal' | 'poor';
} {
  if (siteDirections.length === 0) {
    return { score: 50, offAxis: 0, status: 'marginal' };
  }
  
  let minDiff = 180;
  for (const dir of siteDirections) {
    const dirDeg = DIRECTION_DEGREES[dir];
    if (dirDeg === undefined) continue;
    const diff = angularDifference(windDegrees, dirDeg);
    if (diff < minDiff) minDiff = diff;
  }
  
  const offAxis = Math.round(minDiff);
  
  if (minDiff <= 10) return { score: 100, offAxis, status: 'good' };
  if (minDiff <= 20) return { score: 85, offAxis, status: 'good' };
  if (minDiff <= 30) return { score: 65, offAxis, status: 'marginal' };
  if (minDiff <= 45) return { score: 40, offAxis, status: 'marginal' };
  if (minDiff <= 60) return { score: 20, offAxis, status: 'poor' };
  return { score: 0, offAxis, status: 'poor' };
}

export function calculateSuitability(
  windSpeed: number,
  windGust: number,
  windDirection: number,
  siteDirections: string[],
  skill: SkillLevel
): {
  score: number;
  breakdown: {
    direction: { score: number; max: number; reason: string };
    windSpeed: { score: number; max: number; reason: string };
    gusts: { score: number; max: number; reason: string };
    base: { score: number; max: number; reason: string };
  };
} {
  const limits = SKILL_CONFIG[skill];
  const breakdown = {
    direction: { score: 0, max: 40, reason: '' },
    windSpeed: { score: 0, max: 30, reason: '' },
    gusts: { score: 0, max: 20, reason: '' },
    base: { score: 10, max: 10, reason: 'Base weather bonus' },
  };

  // Direction (40%)
  const dirResult = calculateDirectionScore(windDirection, siteDirections);
  breakdown.direction.score = Math.round((dirResult.score / 100) * 40);
  breakdown.direction.reason = dirResult.offAxis === 0 
    ? 'Perfect alignment'
    : `${dirResult.offAxis}° off ideal`;

  // Wind speed (30%) - ideal range 15-28 km/h
  if (windSpeed >= 12 && windSpeed <= limits.maxWind) {
    if (windSpeed >= 15 && windSpeed <= 28) {
      breakdown.windSpeed.score = 30;
      breakdown.windSpeed.reason = 'Ideal range (15-28 km/h)';
    } else if (windSpeed < 15) {
      breakdown.windSpeed.score = 20;
      breakdown.windSpeed.reason = 'Light but flyable';
    } else {
      breakdown.windSpeed.score = 20;
      breakdown.windSpeed.reason = 'Strong but within limits';
    }
  } else if (windSpeed < 12) {
    breakdown.windSpeed.score = 10;
    breakdown.windSpeed.reason = 'Too light for reliable soaring';
  } else {
    breakdown.windSpeed.score = 0;
    breakdown.windSpeed.reason = `Too strong (>${limits.maxWind} km/h limit)`;
  }

  // Gusts (20%)
  if (windGust <= limits.maxGust) {
    const gustDiff = windGust - windSpeed;
    if (gustDiff <= limits.gustTolerance) {
      breakdown.gusts.score = 20;
      breakdown.gusts.reason = 'Manageable gusts';
    } else if (gustDiff <= limits.gustTolerance * 1.5) {
      breakdown.gusts.score = 10;
      breakdown.gusts.reason = 'Gusty - stay alert';
    } else {
      breakdown.gusts.score = 5;
      breakdown.gusts.reason = 'Very gusty conditions';
    }
  } else {
    breakdown.gusts.score = 0;
    breakdown.gusts.reason = `Gusts exceed ${limits.maxGust} km/h limit`;
  }

  const totalScore = breakdown.direction.score + 
                     breakdown.windSpeed.score + 
                     breakdown.gusts.score + 
                     breakdown.base.score;

  return {
    score: Math.max(0, Math.min(100, totalScore)),
    breakdown,
  };
}

// ===========================================
// TREND CALCULATION
// ===========================================

export type TrendType = 'building' | 'dropping' | 'steady' | 'gusty';

export function calculateTrend(hourlyData: Array<{ windSpeed: number; windGusts: number }>): {
  type: TrendType;
  description: string;
} {
  if (hourlyData.length < 3) {
    return { type: 'steady', description: 'Stable conditions' };
  }
  
  const recent = hourlyData.slice(0, 3);
  const avgSpeed = recent.reduce((sum, h) => sum + h.windSpeed, 0) / recent.length;
  const avgGust = recent.reduce((sum, h) => sum + h.windGusts, 0) / recent.length;
  const gustRatio = avgGust / (avgSpeed || 1);
  
  // Check gustiness first
  if (gustRatio > 1.5) {
    return { type: 'gusty', description: 'Variable gusts, stay alert' };
  }
  
  // Check trend over next few hours
  const next = hourlyData.slice(0, 6);
  const firstHalf = next.slice(0, 3).reduce((sum, h) => sum + h.windSpeed, 0) / 3;
  const secondHalfData = next.slice(3, 6);
  const secondHalf = secondHalfData.length > 0 
    ? secondHalfData.reduce((sum, h) => sum + h.windSpeed, 0) / secondHalfData.length
    : firstHalf;
  
  const change = secondHalf - firstHalf;
  
  if (change > 5) {
    return { type: 'building', description: `Building to ${Math.round(secondHalf)} km/h` };
  } else if (change < -5) {
    return { type: 'dropping', description: `Easing to ${Math.round(secondHalf)} km/h` };
  }
  
  return { type: 'steady', description: 'Holding steady' };
}

// ===========================================
// BEST WINDOW CALCULATION (Improved)
// ===========================================

export function findBestWindow(
  hourlyScores: Array<{ hour: number; score: number }>
): { start: string; end: string; avgScore: number } {
  // Only consider daylight hours (6am - 6pm)
  const daylight = hourlyScores.filter(h => h.hour >= 6 && h.hour <= 18);
  
  if (daylight.length === 0) {
    return { start: '10:00', end: '14:00', avgScore: 0 };
  }

  let bestStart = 10;
  let bestEnd = 14;
  let maxScore = 0;
  
  // Find window with best combination of score AND duration (min 2 hours)
  for (let start = 6; start <= 16; start++) {
    for (let end = start + 2; end <= 18; end++) {
      const window = daylight.filter(h => h.hour >= start && h.hour <= end);
      if (window.length === 0) continue;
      
      const avgScore = window.reduce((sum, h) => sum + h.score, 0) / window.length;
      const minScore = Math.min(...window.map(h => h.score));
      
      // Penalize windows with low minimums (inconsistent conditions)
      const consistencyBonus = minScore >= 50 ? 10 : minScore >= 30 ? 5 : 0;
      
      // Bonus for longer windows (up to 4 hours)
      const durationBonus = Math.min(window.length - 2, 2) * 3;
      
      const finalScore = avgScore + consistencyBonus + durationBonus;
      
      if (finalScore > maxScore) {
        maxScore = finalScore;
        bestStart = start;
        bestEnd = end;
      }
    }
  }
  
  const windowScores = daylight.filter(h => h.hour >= bestStart && h.hour <= bestEnd);
  const avgScore = windowScores.length > 0
    ? Math.round(windowScores.reduce((sum, h) => sum + h.score, 0) / windowScores.length)
    : 0;
  
  return {
    start: `${bestStart.toString().padStart(2, '0')}:00`,
    end: `${bestEnd.toString().padStart(2, '0')}:00`,
    avgScore,
  };
}

// ===========================================
// COMING UP GOOD - Dynamic calculation
// ===========================================

export interface UpcomingGoodCondition {
  date: Date;
  hour: number;
  siteName: string;
  siteSlug: string;
  score: number;
  reason: string;
  timeLabel: string;
}

export function findUpcomingGoodConditions(
  allSitesWeather: Map<string, SiteWeather>,
  sites: Array<{ id: string; name: string; slug: string; directions: string[] }>,
  skill: SkillLevel,
  maxResults: number = 3
): UpcomingGoodCondition[] {
  const results: UpcomingGoodCondition[] = [];
  const now = new Date();
  const currentHour = now.getHours();
  
  // Scan next 7 days
  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const targetDate = new Date(now);
    targetDate.setDate(now.getDate() + dayOffset);
    targetDate.setHours(0, 0, 0, 0);
    
    for (const site of sites) {
      const weather = allSitesWeather.get(site.id);
      if (!weather) continue;
      
      // Check hours 6am-6pm
      for (let hour = 6; hour <= 18; hour++) {
        // Skip past hours on today
        if (dayOffset === 0 && hour <= currentHour) continue;
        
        const hourWeather = getWeatherAtHour(weather, targetDate, hour);
        if (!hourWeather) continue;
        
        const { score } = calculateSuitability(
          hourWeather.windSpeed,
          hourWeather.windGusts,
          hourWeather.windDirection,
          site.directions,
          skill
        );
        
        // Only include if score is good (>= 70) and better than what we might have already
        if (score >= 70) {
          // Generate reason based on conditions
          const windDir = degreesToDirection(hourWeather.windDirection);
          const windKnots = toKnots(hourWeather.windSpeed);
          let reason = '';
          
          if (site.name.includes('Stanwell') || site.name.includes('Long') || site.name.includes('Hill')) {
            reason = `${windDir} sea breeze at ${windKnots}kt`;
          } else if (site.name === 'Blackheath' || site.name === 'Manilla') {
            if (hour >= 10 && hour <= 14) {
              reason = `Prime thermal conditions`;
            } else {
              reason = `${windDir} at ${windKnots}kt`;
            }
          } else {
            reason = `Good ${windDir} at ${windKnots}kt`;
          }
          
          // Time label
          let timeLabel = '';
          if (dayOffset === 0) {
            timeLabel = `Today ${hour}:00`;
          } else if (dayOffset === 1) {
            timeLabel = `Tomorrow ${hour}:00`;
          } else {
            timeLabel = `${targetDate.toLocaleDateString('en-AU', { weekday: 'short' })} ${hour}:00`;
          }
          
          results.push({
            date: new Date(targetDate.setHours(hour)),
            hour,
            siteName: site.name,
            siteSlug: site.slug,
            score,
            reason,
            timeLabel,
          });
        }
      }
    }
  }
  
  // Sort by score (descending), then by time (ascending)
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.date.getTime() - b.date.getTime();
  });
  
  // Deduplicate by site (only show best time for each site)
  const seen = new Set<string>();
  const deduped: UpcomingGoodCondition[] = [];
  
  for (const result of results) {
    if (!seen.has(result.siteName)) {
      seen.add(result.siteName);
      deduped.push(result);
    }
    if (deduped.length >= maxResults) break;
  }
  
  return deduped;
}

// ===========================================
// EXPORTS
// ===========================================

export { toKnots, degreesToDirection, angularDifference };
