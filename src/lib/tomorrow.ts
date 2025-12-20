/**
 * Tomorrow.io Weather API Integration
 * Premium precipitation forecasts and weather data
 * 
 * NOTE: This file should ONLY be imported server-side!
 * API key is stored in environment variable for security.
 */

import { getCache, weatherCacheKey, CACHE_TTL, canCallTomorrowApi, getTomorrowApiRemaining } from './cache';

// API key from environment - NEVER expose in client bundle
const TOMORROW_API_KEY = process.env.TOMORROW_API_KEY || '';
const TOMORROW_BASE_URL = 'https://api.tomorrow.io/v4';

// Validate we have an API key
if (!TOMORROW_API_KEY && typeof window === 'undefined') {
  console.warn('[Tomorrow.io] No API key found. Set TOMORROW_API_KEY environment variable.');
}

export interface TomorrowHourlyForecast {
  time: string;
  temperature: number;
  temperatureApparent: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  windGust: number;
  precipitationProbability: number;
  precipitationIntensity: number;
  rainIntensity: number;
  cloudCover: number;
  visibility: number;
  uvIndex: number;
  weatherCode: number;
}

export interface TomorrowForecast {
  latitude: number;
  longitude: number;
  timezone: string;
  hourly: TomorrowHourlyForecast[];
}

// Weather code descriptions
export const TOMORROW_WEATHER_CODES: Record<number, { description: string; icon: string }> = {
  0: { description: 'Unknown', icon: '❓' },
  1000: { description: 'Clear', icon: '☀️' },
  1001: { description: 'Cloudy', icon: '☁️' },
  1100: { description: 'Mostly Clear', icon: '🌤️' },
  1101: { description: 'Partly Cloudy', icon: '⛅' },
  1102: { description: 'Mostly Cloudy', icon: '🌥️' },
  2000: { description: 'Fog', icon: '🌫️' },
  2100: { description: 'Light Fog', icon: '🌫️' },
  3000: { description: 'Light Wind', icon: '💨' },
  3001: { description: 'Wind', icon: '💨' },
  3002: { description: 'Strong Wind', icon: '🌬️' },
  4000: { description: 'Drizzle', icon: '🌦️' },
  4001: { description: 'Rain', icon: '🌧️' },
  4200: { description: 'Light Rain', icon: '🌦️' },
  4201: { description: 'Heavy Rain', icon: '🌧️' },
  5000: { description: 'Snow', icon: '🌨️' },
  5001: { description: 'Flurries', icon: '🌨️' },
  5100: { description: 'Light Snow', icon: '🌨️' },
  5101: { description: 'Heavy Snow', icon: '❄️' },
  6000: { description: 'Freezing Drizzle', icon: '🌧️' },
  6001: { description: 'Freezing Rain', icon: '🌧️' },
  6200: { description: 'Light Freezing Rain', icon: '🌧️' },
  6201: { description: 'Heavy Freezing Rain', icon: '🌧️' },
  7000: { description: 'Ice Pellets', icon: '🌨️' },
  7101: { description: 'Heavy Ice Pellets', icon: '🌨️' },
  7102: { description: 'Light Ice Pellets', icon: '🌨️' },
  8000: { description: 'Thunderstorm', icon: '⛈️' },
};

/**
 * Fetch forecast from Tomorrow.io for a single location
 * Includes caching and rate limiting to prevent API overuse
 */
export async function fetchTomorrowForecast(
  latitude: number,
  longitude: number,
  skipCache: boolean = false
): Promise<TomorrowForecast | null> {
  const cache = getCache();
  const cacheKey = weatherCacheKey(latitude, longitude, 'forecast');

  // Check cache first (unless skipping)
  if (!skipCache) {
    const cached = cache.get<TomorrowForecast>(cacheKey);
    if (cached) {
      console.log(`[Tomorrow.io] Cache hit for ${latitude.toFixed(2)},${longitude.toFixed(2)}`);
      return cached;
    }
  }

  // Check rate limit before making API call
  if (!canCallTomorrowApi()) {
    console.warn(`[Tomorrow.io] Rate limit reached. Remaining: ${getTomorrowApiRemaining()}`);
    return null;
  }

  // Validate API key
  if (!TOMORROW_API_KEY) {
    console.error('[Tomorrow.io] No API key configured');
    return null;
  }

  try {
    const params = new URLSearchParams({
      location: `${latitude},${longitude}`,
      apikey: TOMORROW_API_KEY,
      units: 'metric',
      timesteps: 'hourly',
    });

    const response = await fetch(`${TOMORROW_BASE_URL}/weather/forecast?${params}`, {
      next: { revalidate: 1800 }, // Next.js cache for 30 minutes
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      console.error(`[Tomorrow.io] API error ${response.status}: ${errorText}`);
      return null;
    }

    const data = await response.json();
    
    // Parse hourly data with type safety
    const hourly: TomorrowHourlyForecast[] = (data.timelines?.hourly || []).map((item: Record<string, unknown>) => {
      const values = item.values as Record<string, number> || {};
      return {
        time: item.time as string,
        temperature: values.temperature ?? 0,
        temperatureApparent: values.temperatureApparent ?? 0,
        humidity: values.humidity ?? 0,
        windSpeed: (values.windSpeed ?? 0) * 3.6, // m/s to km/h
        windDirection: values.windDirection ?? 0,
        windGust: (values.windGust ?? 0) * 3.6, // m/s to km/h
        precipitationProbability: values.precipitationProbability ?? 0,
        precipitationIntensity: values.precipitationIntensity ?? 0,
        rainIntensity: values.rainIntensity ?? 0,
        cloudCover: values.cloudCover ?? 0,
        visibility: values.visibility ?? 10,
        uvIndex: values.uvIndex ?? 0,
        weatherCode: values.weatherCode ?? 0,
      };
    });

    const result: TomorrowForecast = {
      latitude,
      longitude,
      timezone: data.location?.timezone || 'Australia/Sydney',
      hourly,
    };

    // Store in cache
    cache.set(cacheKey, result, CACHE_TTL.WEATHER_FORECAST);
    console.log(`[Tomorrow.io] Cached forecast for ${latitude.toFixed(2)},${longitude.toFixed(2)}. Remaining calls: ${getTomorrowApiRemaining()}`);

    return result;
  } catch (error) {
    console.error('[Tomorrow.io] Fetch error:', error);
    return null;
  }
}

/**
 * Get weather at a specific hour from Tomorrow forecast
 */
export function getTomorrowWeatherAtHour(
  forecast: TomorrowForecast,
  targetDate: Date,
  targetHour: number
): TomorrowHourlyForecast | null {
  const targetStr = `${targetDate.toISOString().split('T')[0]}T${targetHour.toString().padStart(2, '0')}:00:00`;
  
  return forecast.hourly.find(h => {
    const hourDate = new Date(h.time);
    return hourDate.getHours() === targetHour &&
           hourDate.toDateString() === targetDate.toDateString();
  }) || null;
}

/**
 * Get precipitation forecast for map overlay
 * Returns hourly precipitation probability for a grid of points
 */
export async function getPrecipitationForecast(
  bounds: { north: number; south: number; east: number; west: number },
  targetDate: Date,
  targetHour: number
): Promise<Array<{ lat: number; lng: number; probability: number; intensity: number }>> {
  // Create a grid of points within bounds
  const latStep = (bounds.north - bounds.south) / 4;
  const lngStep = (bounds.east - bounds.west) / 4;
  
  const points: Array<{ lat: number; lng: number }> = [];
  for (let lat = bounds.south; lat <= bounds.north; lat += latStep) {
    for (let lng = bounds.west; lng <= bounds.east; lng += lngStep) {
      points.push({ lat, lng });
    }
  }
  
  // Fetch forecasts for each point (limited to avoid rate limits)
  const results = await Promise.all(
    points.slice(0, 9).map(async (point) => {
      const forecast = await fetchTomorrowForecast(point.lat, point.lng);
      if (!forecast) return null;
      
      const hourData = getTomorrowWeatherAtHour(forecast, targetDate, targetHour);
      if (!hourData) return null;
      
      return {
        lat: point.lat,
        lng: point.lng,
        probability: hourData.precipitationProbability,
        intensity: hourData.precipitationIntensity,
      };
    })
  );
  
  return results.filter((r): r is NonNullable<typeof r> => r !== null);
}

// Re-export toKnots from utils for convenience
export { toKnots } from './utils';

/**
 * Get precipitation risk level
 */
export function getPrecipitationRisk(probability: number): 'none' | 'low' | 'medium' | 'high' {
  if (probability < 20) return 'none';
  if (probability < 40) return 'low';
  if (probability < 70) return 'medium';
  return 'high';
}
