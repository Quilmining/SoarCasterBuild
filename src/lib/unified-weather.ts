/**
 * Unified Weather Service
 * Combines Open-Meteo (wind) + Tomorrow.io (precipitation) for best results
 */

import { fetchSiteWeather, getWeatherAtHour, toKnots, degreesToDirection, SiteWeather, HourlyWeather } from './weather';
import { fetchTomorrowForecast, getTomorrowWeatherAtHour, TomorrowForecast, getPrecipitationRisk } from './tomorrow';

export interface UnifiedHourlyForecast {
  hour: number;
  timestamp: string;
  // Wind data (from Open-Meteo - more reliable for AU)
  windSpeed: number;       // km/h
  windSpeedKnots: number;
  windDirection: number;   // degrees
  windDirectionCardinal: string;
  windGust: number;        // km/h
  windGustKnots: number;
  // Precipitation (from Tomorrow.io - better forecasts)
  precipProbability: number;  // 0-100
  precipIntensity: number;    // mm/hr
  precipRisk: 'none' | 'low' | 'medium' | 'high';
  // Other
  temperature: number;
  cloudCover: number;
  weatherCode: number;
}

export interface UnifiedSiteForecast {
  siteId: string;
  siteName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  current: UnifiedHourlyForecast;
  hourly: UnifiedHourlyForecast[];
  sunrise: string;
  sunset: string;
  // Data source info
  sources: {
    wind: 'open-meteo' | 'tomorrow';
    precip: 'tomorrow' | 'open-meteo';
  };
}

/**
 * Fetch unified forecast for a site
 * Uses Open-Meteo for wind (better for Australia) and Tomorrow.io for precipitation
 */
export async function fetchUnifiedForecast(
  siteId: string,
  siteName: string,
  latitude: number,
  longitude: number
): Promise<UnifiedSiteForecast | null> {
  // Fetch from both sources in parallel
  const [openMeteo, tomorrow] = await Promise.all([
    fetchSiteWeather(latitude, longitude, siteId, siteName),
    fetchTomorrowForecast(latitude, longitude),
  ]);

  // Need at least Open-Meteo data
  if (!openMeteo) {
    console.error(`Failed to fetch weather for ${siteName}`);
    return null;
  }

  // Merge data, preferring Open-Meteo for wind and Tomorrow for precip
  const hourly: UnifiedHourlyForecast[] = openMeteo.hourly.map((omHour) => {
    // Find matching Tomorrow.io hour
    const tomorrowHour = tomorrow?.hourly.find(th => {
      const thDate = new Date(th.time);
      const omDate = new Date(omHour.timestamp);
      return thDate.getHours() === omDate.getHours() &&
             thDate.toDateString() === omDate.toDateString();
    });

    return {
      hour: omHour.hour,
      timestamp: omHour.timestamp,
      // Wind from Open-Meteo
      windSpeed: omHour.windSpeed,
      windSpeedKnots: toKnots(omHour.windSpeed),
      windDirection: omHour.windDirection,
      windDirectionCardinal: degreesToDirection(omHour.windDirection),
      windGust: omHour.windGusts,
      windGustKnots: toKnots(omHour.windGusts),
      // Precipitation - prefer Tomorrow.io, fallback to Open-Meteo
      precipProbability: tomorrowHour?.precipitationProbability ?? (omHour.precipitation > 0 ? 80 : 10),
      precipIntensity: tomorrowHour?.precipitationIntensity ?? omHour.precipitation,
      precipRisk: getPrecipitationRisk(tomorrowHour?.precipitationProbability ?? (omHour.precipitation > 0 ? 80 : 10)),
      // Other data
      temperature: omHour.temperature,
      cloudCover: tomorrowHour?.cloudCover ?? omHour.cloudCover,
      weatherCode: tomorrowHour?.weatherCode ?? 0,
    };
  });

  // Find current hour
  const now = new Date();
  const currentHour = hourly.find(h => {
    const hourDate = new Date(h.timestamp);
    return hourDate.getHours() === now.getHours() &&
           hourDate.toDateString() === now.toDateString();
  }) || hourly[0];

  return {
    siteId,
    siteName,
    latitude,
    longitude,
    timezone: tomorrow?.timezone || 'Australia/Sydney',
    current: currentHour,
    hourly,
    sunrise: openMeteo.sunrise,
    sunset: openMeteo.sunset,
    sources: {
      wind: 'open-meteo',
      precip: tomorrow ? 'tomorrow' : 'open-meteo',
    },
  };
}

/**
 * Get unified forecast at a specific hour
 */
export function getUnifiedWeatherAtHour(
  forecast: UnifiedSiteForecast,
  targetDate: Date,
  targetHour: number
): UnifiedHourlyForecast | null {
  return forecast.hourly.find(h => {
    const hourDate = new Date(h.timestamp);
    return hourDate.getHours() === targetHour &&
           hourDate.toDateString() === targetDate.toDateString();
  }) || null;
}

/**
 * Fetch forecasts for multiple sites
 */
export async function fetchMultipleSiteForecasts(
  sites: Array<{ id: string; name: string; latitude: number; longitude: number }>
): Promise<Map<string, UnifiedSiteForecast>> {
  const results = new Map<string, UnifiedSiteForecast>();
  
  // Batch in groups of 3 to avoid rate limits
  const batchSize = 3;
  for (let i = 0; i < sites.length; i += batchSize) {
    const batch = sites.slice(i, i + batchSize);
    const promises = batch.map(site => 
      fetchUnifiedForecast(site.id, site.name, site.latitude, site.longitude)
    );
    
    const batchResults = await Promise.all(promises);
    batchResults.forEach((result, index) => {
      if (result) {
        results.set(batch[index].id, result);
      }
    });
    
    // Small delay between batches to be nice to APIs
    if (i + batchSize < sites.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  
  return results;
}
