/**
 * useThermalData Hook
 * 
 * PERFORMANCE FIX:
 * The thermal API returns ALL hours in one response.
 * This hook fetches once and caches, so slider moves are instant.
 * 
 * Before: Slider move → API call → 8 second wait → Render
 * After:  Page load → API call once → Slider move → Instant filter → Render
 */

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';

// ===========================================
// TYPES
// ===========================================

export interface ThermalPoint {
  id: string;
  lat: number;
  lon: number;
  name: string;
  elevation: number;
  type: string;
  siteGroup: string;
  thermalIndex: number;
  thermalStrength: 'none' | 'weak' | 'moderate' | 'strong' | 'epic';
  climbRate: number;
  cloudBase: number;
  topOfLift: number;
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

export interface HourlyForecast {
  hour: number;
  points: ThermalPoint[];
  summary: {
    avgThermalIndex: number;
    maxClimbRate: number;
    avgCloudBase: number;
    convergenceActive: boolean;
  };
}

export interface ThermalAPIResponse {
  metadata: {
    fetchedAt: string;
    targetDate: string;
    gridPointCount: number;
    siteGroups: string[];
    processingTime: number;
  };
  currentHour: {
    points: ThermalPoint[];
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

interface UseThermalDataOptions {
  date: Date;
  autoRefreshMinutes?: number;
}

interface UseThermalDataReturn {
  // Data
  data: ThermalAPIResponse | null;
  currentHourData: HourlyForecast | null;
  
  // Loading states
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
  
  // Actions
  getHourData: (hour: number) => HourlyForecast | null;
  refresh: () => Promise<void>;
  
  // Metadata
  lastFetched: Date | null;
  pointCount: number;
  cacheStatus: 'hit' | 'miss' | null;
}

// ===========================================
// HOOK IMPLEMENTATION
// ===========================================

export function useThermalData(
  selectedHour: number,
  options: UseThermalDataOptions
): UseThermalDataReturn {
  const { date, autoRefreshMinutes = 30 } = options;
  
  // State
  const [data, setData] = useState<ThermalAPIResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  const [cacheStatus, setCacheStatus] = useState<'hit' | 'miss' | null>(null);
  
  // Format date for API
  const dateString = useMemo(() => {
    return date.toISOString().split('T')[0];
  }, [date]);
  
  // Fetch data function
  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);
    
    try {
      const response = await fetch(`/api/thermal-map?date=${dateString}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      // Check cache header
      const cacheHeader = response.headers.get('X-Cache');
      setCacheStatus(cacheHeader === 'HIT' ? 'hit' : 'miss');
      
      const json: ThermalAPIResponse = await response.json();
      setData(json);
      setLastFetched(new Date());
      
    } catch (err) {
      console.error('[useThermalData] Fetch error:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch thermal data'));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [dateString]);
  
  // Initial fetch when date changes
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  // Auto-refresh
  useEffect(() => {
    if (autoRefreshMinutes <= 0) return;
    
    const interval = setInterval(() => {
      fetchData(true);
    }, autoRefreshMinutes * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [fetchData, autoRefreshMinutes]);
  
  // Get data for specific hour (INSTANT - no API call!)
  const getHourData = useCallback((hour: number): HourlyForecast | null => {
    if (!data?.hourlyForecasts) return null;
    return data.hourlyForecasts.find(h => h.hour === hour) || null;
  }, [data]);
  
  // Current hour data (memoized - changes instantly when selectedHour changes)
  const currentHourData = useMemo(() => {
    return getHourData(selectedHour);
  }, [getHourData, selectedHour]);
  
  // Manual refresh
  const refresh = useCallback(async () => {
    await fetchData(true);
  }, [fetchData]);
  
  return {
    data,
    currentHourData,
    isLoading,
    isRefreshing,
    error,
    getHourData,
    refresh,
    lastFetched,
    pointCount: data?.metadata.gridPointCount || 0,
    cacheStatus,
  };
}

// ===========================================
// HELPER HOOKS
// ===========================================

/**
 * Get thermal strength color
 */
export function getThermalColor(strength: ThermalPoint['thermalStrength']): string {
  switch (strength) {
    case 'epic': return '#ff4444'; // Red
    case 'strong': return '#ff8800'; // Orange
    case 'moderate': return '#ffcc00'; // Yellow
    case 'weak': return '#88cc00'; // Light green
    case 'none': return '#888888'; // Gray
  }
}

/**
 * Get thermal marker size based on strength
 */
export function getThermalMarkerSize(strength: ThermalPoint['thermalStrength']): number {
  switch (strength) {
    case 'epic': return 24;
    case 'strong': return 20;
    case 'moderate': return 16;
    case 'weak': return 12;
    case 'none': return 8;
  }
}

/**
 * Format climb rate for display
 */
export function formatClimbRate(climbRate: number): string {
  if (climbRate <= 0) return '-';
  return `${climbRate.toFixed(1)} m/s`;
}

/**
 * Get XC potential badge color
 */
export function getXCPotentialColor(rating: string): string {
  switch (rating.toLowerCase()) {
    case 'epic': return 'bg-red-500';
    case 'excellent': return 'bg-orange-500';
    case 'good': return 'bg-yellow-500';
    case 'moderate': return 'bg-green-500';
    case 'poor': return 'bg-gray-500';
    default: return 'bg-gray-400';
  }
}

export default useThermalData;
