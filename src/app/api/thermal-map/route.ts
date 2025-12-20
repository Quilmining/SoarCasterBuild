/**
 * ===========================================
 * SOARCASTER THERMAL MAP API
 * ===========================================
 * 
 * Returns thermal forecast data for all grid points.
 * KEY FEATURE: Returns ALL hours in one response so slider is INSTANT.
 * 
 * GET /api/thermal-map?date=YYYY-MM-DD
 * 
 * Returns:
 * - All grid points with thermal indices for hours 6-20
 * - Day summary with XC potential and best window
 * - Convergence zone predictions
 */

import { NextRequest, NextResponse } from 'next/server';
import { NSW_THERMAL_GRID, SITE_METADATA, type ThermalGridPoint } from '@/lib/thermal-grid';
import { getCache, weatherCacheKey, CACHE_TTL } from '@/lib/cache';
import { toKnots, degreesToDirection } from '@/lib/utils';

// ===========================================
// TYPES
// ===========================================

interface ThermalPointData extends ThermalGridPoint {
  thermalIndex: number;
  thermalStrength: 'none' | 'weak' | 'moderate' | 'strong' | 'epic';
  climbRate: number; // m/s estimated
  cloudBase: number; // meters AGL
  topOfLift: number; // meters AGL
  surfaceTemp: number;
  triggerTemp: number | null;
  cape: number;
  liftedIndex: number;
  lapseRate: number;
  surfaceWind: { speed: number; direction: number; gust: number };
  wind850: { speed: number; direction: number; altitude: number };
  stormRisk: 'none' | 'low' | 'moderate' | 'high';
  isConvergenceZone: boolean;
}

interface HourlyForecast {
  hour: number;
  points: ThermalPointData[];
  summary: {
    avgThermalIndex: number;
    maxClimbRate: number;
    avgCloudBase: number;
    convergenceActive: boolean;
  };
}

interface ThermalMapResponse {
  metadata: {
    fetchedAt: string;
    targetDate: string;
    gridPointCount: number;
    siteGroups: string[];
    processingTime: number;
  };
  currentHour: {
    points: ThermalPointData[];
    summary: {
      avgThermalIndex: number;
      maxClimbRate: number;
      avgCloudBase: number;
      bestRegions: string[];
    };
  };
  daySummary: {
    date: string;
    xcPotential: {
      rating: string;
      score: number;
      maxDistance: number;
      bestDirection: string;
      suggestedRoute: string[];
    };
    bestWindow: {
      start: number;
      end: number;
      peakHour: number;
    };
    convergenceZones: Array<{
      type: string;
      region: string;
      name: string;
      timing: string;
    }>;
    stormOutlook: {
      risk: string;
      regions: string[];
    };
    highlights: string[];
  };
  hourlyForecasts: HourlyForecast[];
}

// ===========================================
// OPEN-METEO THERMAL PARAMETERS
// ===========================================

async function fetchThermalWeather(
  points: ThermalGridPoint[],
  date: string
): Promise<Map<string, any>> {
  const results = new Map();
  
  // Batch fetch - group nearby points to reduce API calls
  // For now, fetch individually (Open-Meteo is free and fast)
  const fetchPromises = points.map(async (point) => {
    try {
      const params = new URLSearchParams({
        latitude: point.lat.toString(),
        longitude: point.lon.toString(),
        hourly: [
          'temperature_2m',
          'temperature_850hPa',
          'wind_speed_10m',
          'wind_direction_10m',
          'wind_gusts_10m',
          'wind_speed_850hPa',
          'wind_direction_850hPa',
          'cape',
          'lifted_index',
          'cloud_cover',
          'precipitation_probability',
          'surface_pressure',
          'geopotential_height_850hPa',
        ].join(','),
        timezone: 'Australia/Sydney',
        start_date: date,
        end_date: date,
      });

      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
        next: { revalidate: 900 }, // 15 min cache
      });

      if (!response.ok) {
        console.error(`[ThermalMap] Open-Meteo error for ${point.name}: ${response.status}`);
        return null;
      }

      const data = await response.json();
      results.set(point.id, data);
      return { id: point.id, data };
    } catch (error) {
      console.error(`[ThermalMap] Fetch error for ${point.name}:`, error);
      return null;
    }
  });

  await Promise.all(fetchPromises);
  return results;
}

// ===========================================
// THERMAL INDEX CALCULATION
// ===========================================

function calculateThermalIndex(
  surfaceTemp: number,
  temp850: number,
  cape: number,
  liftedIndex: number,
  windSpeed: number,
  cloudCover: number,
  hour: number,
  elevation: number
): { index: number; strength: ThermalPointData['thermalStrength']; climbRate: number } {
  // Base score from temperature gradient (lapse rate)
  // Higher surface temp relative to 850hPa = more instability
  const lapseRate = (surfaceTemp - temp850) / 1.5; // Approximate 1500m difference
  let lapseScore = 0;
  
  // Ideal lapse rate for thermals is ~3°C per 1000ft (9.8°C/km dry adiabatic)
  // In practice, ~6-8°C/km indicates good instability
  if (lapseRate >= 7) lapseScore = 30;
  else if (lapseRate >= 5) lapseScore = 20;
  else if (lapseRate >= 3) lapseScore = 10;
  else lapseScore = 0;
  
  // CAPE contribution (0-3000+ J/kg)
  let capeScore = 0;
  if (cape >= 1500) capeScore = 25;
  else if (cape >= 800) capeScore = 20;
  else if (cape >= 400) capeScore = 15;
  else if (cape >= 100) capeScore = 10;
  else capeScore = 5;
  
  // Lifted Index contribution (negative = more unstable)
  let liScore = 0;
  if (liftedIndex <= -4) liScore = 20; // Very unstable
  else if (liftedIndex <= -2) liScore = 15;
  else if (liftedIndex <= 0) liScore = 10;
  else if (liftedIndex <= 2) liScore = 5;
  else liScore = 0; // Stable
  
  // Time of day factor (thermals peak 11am-3pm local)
  let timeScore = 0;
  if (hour >= 11 && hour <= 15) timeScore = 15;
  else if (hour >= 10 && hour <= 16) timeScore = 10;
  else if (hour >= 9 && hour <= 17) timeScore = 5;
  else timeScore = 0;
  
  // Wind penalty (strong wind = broken thermals)
  let windPenalty = 0;
  if (windSpeed > 35) windPenalty = 30;
  else if (windSpeed > 28) windPenalty = 20;
  else if (windSpeed > 22) windPenalty = 10;
  else if (windSpeed > 15) windPenalty = 5;
  
  // Cloud cover penalty (overcast = no heating)
  let cloudPenalty = 0;
  if (cloudCover > 80) cloudPenalty = 30;
  else if (cloudCover > 60) cloudPenalty = 15;
  else if (cloudCover > 40) cloudPenalty = 5;
  
  // Calculate total index
  const rawIndex = lapseScore + capeScore + liScore + timeScore - windPenalty - cloudPenalty;
  const index = Math.max(0, Math.min(100, rawIndex));
  
  // Determine strength category
  let strength: ThermalPointData['thermalStrength'];
  if (index >= 80) strength = 'epic';
  else if (index >= 60) strength = 'strong';
  else if (index >= 40) strength = 'moderate';
  else if (index >= 20) strength = 'weak';
  else strength = 'none';
  
  // Estimate climb rate (m/s)
  // Very rough approximation based on CAPE and thermal index
  let climbRate = 0;
  if (strength === 'epic') climbRate = 4 + (cape / 1000);
  else if (strength === 'strong') climbRate = 2.5 + (cape / 1500);
  else if (strength === 'moderate') climbRate = 1.5 + (cape / 2000);
  else if (strength === 'weak') climbRate = 0.5 + (cape / 3000);
  
  return { index, strength, climbRate: Math.round(climbRate * 10) / 10 };
}

// ===========================================
// CLOUD BASE CALCULATION
// ===========================================

function calculateCloudBase(
  surfaceTemp: number,
  dewPoint: number,
  surfaceElevation: number
): { cloudBase: number; topOfLift: number } {
  // Spread (temp - dewpoint) x 122m = cloud base AGL
  // Using approximation since we don't have dewpoint
  const estimatedSpread = surfaceTemp * 0.3; // Rough approximation
  const cloudBaseAGL = estimatedSpread * 122;
  
  // Top of lift usually 200-500m below cloud base
  const topOfLift = cloudBaseAGL - 300;
  
  return {
    cloudBase: Math.round(cloudBaseAGL),
    topOfLift: Math.round(Math.max(topOfLift, surfaceElevation + 500)),
  };
}

// ===========================================
// XC POTENTIAL CALCULATION
// ===========================================

function calculateXCPotential(
  hourlyData: HourlyForecast[]
): ThermalMapResponse['daySummary']['xcPotential'] {
  // Get peak thermal hours (10-15)
  const peakHours = hourlyData.filter(h => h.hour >= 10 && h.hour <= 15);
  
  if (peakHours.length === 0) {
    return {
      rating: 'Poor',
      score: 0,
      maxDistance: 0,
      bestDirection: 'N/A',
      suggestedRoute: [],
    };
  }
  
  // Calculate average thermal index during peak hours
  const avgIndex = peakHours.reduce((sum, h) => sum + h.summary.avgThermalIndex, 0) / peakHours.length;
  const maxClimbRate = Math.max(...peakHours.map(h => h.summary.maxClimbRate));
  
  // Estimate XC distance based on conditions
  // Very rough: 1 m/s average climb = ~30km XC potential
  const estimatedDistance = Math.round(maxClimbRate * 25);
  
  let rating: string;
  let score: number;
  
  if (avgIndex >= 70 && maxClimbRate >= 3) {
    rating = 'Epic';
    score = 95;
  } else if (avgIndex >= 55 && maxClimbRate >= 2) {
    rating = 'Excellent';
    score = 80;
  } else if (avgIndex >= 40 && maxClimbRate >= 1.5) {
    rating = 'Good';
    score = 65;
  } else if (avgIndex >= 25) {
    rating = 'Moderate';
    score = 45;
  } else {
    rating = 'Poor';
    score = 20;
  }
  
  return {
    rating,
    score,
    maxDistance: estimatedDistance,
    bestDirection: 'W-NW', // TODO: Calculate based on wind at altitude
    suggestedRoute: ['Blackheath', 'Kanimbla Valley', 'Lithgow'], // TODO: Dynamic
  };
}

// ===========================================
// MAIN API HANDLER
// ===========================================

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Parse date parameter
    const searchParams = request.nextUrl.searchParams;
    const dateParam = searchParams.get('date');
    
    const targetDate = dateParam 
      ? new Date(dateParam) 
      : new Date();
    
    const dateString = targetDate.toISOString().split('T')[0];
    
    // Check cache
    const cache = getCache();
    const cacheKey = `thermal-map:${dateString}`;
    const cached = cache.get<ThermalMapResponse>(cacheKey);
    
    if (cached) {
      return NextResponse.json(cached, {
        headers: { 'X-Cache': 'HIT' },
      });
    }
    
    // Fetch weather data for all grid points
    const weatherData = await fetchThermalWeather(NSW_THERMAL_GRID, dateString);
    
    // Process each hour (6-20)
    const hourlyForecasts: HourlyForecast[] = [];
    const currentHour = new Date().getHours();
    
    for (let hour = 6; hour <= 20; hour++) {
      const hourPoints: ThermalPointData[] = [];
      
      for (const point of NSW_THERMAL_GRID) {
        const weather = weatherData.get(point.id);
        
        if (!weather?.hourly) {
          // Generate placeholder if no data
          hourPoints.push({
            ...point,
            thermalIndex: 0,
            thermalStrength: 'none',
            climbRate: 0,
            cloudBase: 1500,
            topOfLift: 1200,
            surfaceTemp: 20,
            triggerTemp: null,
            cape: 0,
            liftedIndex: 2,
            lapseRate: 0,
            surfaceWind: { speed: 0, direction: 0, gust: 0 },
            wind850: { speed: 0, direction: 0, altitude: 1500 },
            stormRisk: 'none',
            isConvergenceZone: false,
          });
          continue;
        }
        
        const hourIndex = hour; // Hours in Open-Meteo data start at 0
        
        const surfaceTemp = weather.hourly.temperature_2m?.[hourIndex] ?? 20;
        const temp850 = weather.hourly.temperature_850hPa?.[hourIndex] ?? 10;
        const windSpeed = weather.hourly.wind_speed_10m?.[hourIndex] ?? 0;
        const windDir = weather.hourly.wind_direction_10m?.[hourIndex] ?? 0;
        const windGust = weather.hourly.wind_gusts_10m?.[hourIndex] ?? 0;
        const wind850Speed = weather.hourly.wind_speed_850hPa?.[hourIndex] ?? 0;
        const wind850Dir = weather.hourly.wind_direction_850hPa?.[hourIndex] ?? 0;
        const cape = weather.hourly.cape?.[hourIndex] ?? 0;
        const liftedIndex = weather.hourly.lifted_index?.[hourIndex] ?? 2;
        const cloudCover = weather.hourly.cloud_cover?.[hourIndex] ?? 0;
        const geoHeight850 = weather.hourly.geopotential_height_850hPa?.[hourIndex] ?? 1500;
        
        // Calculate thermal metrics
        const thermal = calculateThermalIndex(
          surfaceTemp,
          temp850,
          cape,
          liftedIndex,
          windSpeed,
          cloudCover,
          hour,
          point.elevation
        );
        
        const { cloudBase, topOfLift } = calculateCloudBase(
          surfaceTemp,
          surfaceTemp - 10, // Approximation
          point.elevation
        );
        
        // Storm risk based on CAPE
        let stormRisk: ThermalPointData['stormRisk'] = 'none';
        if (cape >= 2500) stormRisk = 'high';
        else if (cape >= 1500) stormRisk = 'moderate';
        else if (cape >= 800) stormRisk = 'low';
        
        // Convergence detection (simplified)
        // Sea breeze convergence typically in afternoon on coastal sites
        const isConvergenceZone = 
          point.siteGroup === 'stanwell-park' && 
          hour >= 13 && hour <= 16 &&
          thermal.index >= 30;
        
        hourPoints.push({
          ...point,
          thermalIndex: thermal.index,
          thermalStrength: thermal.strength,
          climbRate: thermal.climbRate,
          cloudBase,
          topOfLift,
          surfaceTemp,
          triggerTemp: surfaceTemp + 3, // Approximate trigger temp
          cape,
          liftedIndex,
          lapseRate: (surfaceTemp - temp850) / 1.5,
          surfaceWind: { speed: windSpeed, direction: windDir, gust: windGust },
          wind850: { speed: wind850Speed, direction: wind850Dir, altitude: geoHeight850 },
          stormRisk,
          isConvergenceZone,
        });
      }
      
      // Calculate hour summary
      const avgIndex = hourPoints.reduce((sum, p) => sum + p.thermalIndex, 0) / hourPoints.length;
      const maxClimb = Math.max(...hourPoints.map(p => p.climbRate));
      const avgCloudBase = hourPoints.reduce((sum, p) => sum + p.cloudBase, 0) / hourPoints.length;
      const convergenceActive = hourPoints.some(p => p.isConvergenceZone);
      
      hourlyForecasts.push({
        hour,
        points: hourPoints,
        summary: {
          avgThermalIndex: Math.round(avgIndex),
          maxClimbRate: maxClimb,
          avgCloudBase: Math.round(avgCloudBase),
          convergenceActive,
        },
      });
    }
    
    // Find best window
    const bestHour = hourlyForecasts.reduce((best, curr) => 
      curr.summary.avgThermalIndex > best.summary.avgThermalIndex ? curr : best
    );
    
    // Build response
    const currentHourData = hourlyForecasts.find(h => h.hour === Math.max(6, Math.min(20, currentHour))) 
      || hourlyForecasts[6];
    
    // Find best regions for current hour
    const siteScores = new Map<string, number>();
    for (const point of currentHourData.points) {
      const current = siteScores.get(point.siteGroup) || 0;
      siteScores.set(point.siteGroup, Math.max(current, point.thermalIndex));
    }
    const bestRegions = [...siteScores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([region]) => region);
    
    const response: ThermalMapResponse = {
      metadata: {
        fetchedAt: new Date().toISOString(),
        targetDate: dateString,
        gridPointCount: NSW_THERMAL_GRID.length,
        siteGroups: [...new Set(NSW_THERMAL_GRID.map(p => p.siteGroup))],
        processingTime: Date.now() - startTime,
      },
      currentHour: {
        points: currentHourData.points,
        summary: {
          ...currentHourData.summary,
          bestRegions,
        },
      },
      daySummary: {
        date: dateString,
        xcPotential: calculateXCPotential(hourlyForecasts),
        bestWindow: {
          start: 10,
          end: 15,
          peakHour: bestHour.hour,
        },
        convergenceZones: [
          {
            type: 'sea_breeze',
            region: 'Illawarra',
            name: 'Sea Breeze Front',
            timing: '13:00-16:00',
          },
        ],
        stormOutlook: {
          risk: hourlyForecasts.some(h => h.points.some(p => p.stormRisk === 'high')) 
            ? 'High' 
            : hourlyForecasts.some(h => h.points.some(p => p.stormRisk === 'moderate'))
              ? 'Moderate'
              : 'Low',
          regions: [],
        },
        highlights: [
          `Peak thermals at ${bestHour.hour}:00`,
          `Max climb rate: ${bestHour.summary.maxClimbRate} m/s`,
          `Cloud base: ${Math.round(bestHour.summary.avgCloudBase)}m AGL`,
        ],
      },
      hourlyForecasts,
    };
    
    // Cache for 15 minutes
    cache.set(cacheKey, response, 900);
    
    return NextResponse.json(response, {
      headers: { 
        'X-Cache': 'MISS',
        'X-Processing-Time': `${Date.now() - startTime}ms`,
      },
    });
    
  } catch (error) {
    console.error('[ThermalMap] API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch thermal data', details: String(error) },
      { status: 500 }
    );
  }
}
