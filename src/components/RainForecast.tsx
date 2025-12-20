'use client';

/**
 * RainForecast - Comprehensive rain display component
 * Shows hourly rain probability, intensity, and timing
 */

import { useMemo } from 'react';

interface HourlyRain {
  hour: number;
  precipProbability: number;
  precipIntensity?: number;  // mm/hr
}

interface RainForecastProps {
  hourlyData: HourlyRain[];
  className?: string;
  compact?: boolean;
}

// Rain intensity levels
function getRainLevel(probability: number, intensity?: number): {
  level: 'none' | 'light' | 'moderate' | 'heavy';
  label: string;
  color: string;
  bgColor: string;
  icon: string;
} {
  if (probability < 20) {
    return { level: 'none', label: 'Dry', color: 'text-emerald-600', bgColor: 'bg-emerald-50', icon: '☀️' };
  }
  if (probability < 40 || (intensity && intensity < 0.5)) {
    return { level: 'light', label: 'Light', color: 'text-sky-500', bgColor: 'bg-sky-50', icon: '🌦️' };
  }
  if (probability < 70 || (intensity && intensity < 2)) {
    return { level: 'moderate', label: 'Moderate', color: 'text-blue-600', bgColor: 'bg-blue-50', icon: '🌧️' };
  }
  return { level: 'heavy', label: 'Heavy', color: 'text-indigo-700', bgColor: 'bg-indigo-50', icon: '⛈️' };
}

// Find dry windows
function findDryWindows(data: HourlyRain[]): { start: number; end: number }[] {
  const windows: { start: number; end: number }[] = [];
  let windowStart: number | null = null;
  
  data.forEach((hour, i) => {
    const isDry = hour.precipProbability < 30;
    
    if (isDry && windowStart === null) {
      windowStart = hour.hour;
    } else if (!isDry && windowStart !== null) {
      if (hour.hour - windowStart >= 2) {  // At least 2 hours
        windows.push({ start: windowStart, end: data[i - 1].hour });
      }
      windowStart = null;
    }
  });
  
  // Handle window extending to end
  if (windowStart !== null && data.length > 0) {
    const lastHour = data[data.length - 1].hour;
    if (lastHour - windowStart >= 2) {
      windows.push({ start: windowStart, end: lastHour });
    }
  }
  
  return windows;
}

// Format hour
function formatHour(hour: number): string {
  if (hour === 0 || hour === 24) return '12am';
  if (hour === 12) return '12pm';
  if (hour < 12) return `${hour}am`;
  return `${hour - 12}pm`;
}

export function RainForecast({ hourlyData, className = '', compact = false }: RainForecastProps) {
  // Calculate summary stats
  const summary = useMemo(() => {
    if (!hourlyData.length) return null;
    
    const maxRain = Math.max(...hourlyData.map(h => h.precipProbability));
    const avgRain = Math.round(hourlyData.reduce((a, b) => a + b.precipProbability, 0) / hourlyData.length);
    const rainyHours = hourlyData.filter(h => h.precipProbability >= 30).length;
    const dryWindows = findDryWindows(hourlyData);
    const peakRainHour = hourlyData.find(h => h.precipProbability === maxRain);
    
    return {
      maxRain,
      avgRain,
      rainyHours,
      dryWindows,
      peakRainHour,
      overallLevel: getRainLevel(maxRain),
    };
  }, [hourlyData]);

  if (!summary) return null;

  // Compact version for cards
  if (compact) {
    const level = summary.overallLevel;
    
    if (summary.maxRain < 20) {
      return (
        <div className={`flex items-center gap-1.5 text-emerald-600 ${className}`}>
          <span className="text-sm">☀️</span>
          <span className="text-xs font-medium">Dry all day</span>
        </div>
      );
    }

    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <span className="text-sm">{level.icon}</span>
        <div className="flex flex-col">
          <span className={`text-xs font-semibold ${level.color}`}>
            {summary.maxRain}% max
          </span>
          {summary.dryWindows.length > 0 && (
            <span className="text-[10px] text-gray-500">
              Dry: {formatHour(summary.dryWindows[0].start)}–{formatHour(summary.dryWindows[0].end)}
            </span>
          )}
        </div>
      </div>
    );
  }

  // Full version
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden ${className}`}>
      {/* Header */}
      <div className={`p-4 ${summary.overallLevel.bgColor} border-b border-gray-100`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{summary.overallLevel.icon}</span>
            <div>
              <h3 className="font-semibold text-gray-900">Rain Forecast</h3>
              <p className={`text-sm ${summary.overallLevel.color}`}>
                {summary.rainyHours === 0 
                  ? 'Dry conditions expected'
                  : `${summary.rainyHours} hour${summary.rainyHours > 1 ? 's' : ''} with rain likely`}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${summary.overallLevel.color}`}>
              {summary.maxRain}%
            </div>
            <div className="text-xs text-gray-500">peak chance</div>
          </div>
        </div>
      </div>

      {/* Hourly bars */}
      <div className="p-4">
        <div className="flex items-end gap-0.5 h-20">
          {hourlyData.map((hour) => {
            const level = getRainLevel(hour.precipProbability, hour.precipIntensity);
            const height = Math.max(4, (hour.precipProbability / 100) * 100);
            
            return (
              <div
                key={hour.hour}
                className="flex-1 flex flex-col items-center group relative"
              >
                {/* Bar */}
                <div
                  className={`w-full rounded-t transition-all ${
                    hour.precipProbability < 20 ? 'bg-gray-200' :
                    hour.precipProbability < 40 ? 'bg-sky-300' :
                    hour.precipProbability < 70 ? 'bg-blue-400' :
                    'bg-indigo-500'
                  }`}
                  style={{ height: `${height}%` }}
                />
                
                {/* Tooltip */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block z-10">
                  <div className="bg-gray-900 text-white text-xs rounded-lg px-2 py-1 whitespace-nowrap">
                    {formatHour(hour.hour)}: {hour.precipProbability}%
                    {hour.precipIntensity !== undefined && ` (${hour.precipIntensity.toFixed(1)}mm/h)`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Time labels */}
        <div className="flex justify-between mt-1 text-[10px] text-gray-400">
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
        </div>
      </div>

      {/* Dry windows */}
      {summary.dryWindows.length > 0 && (
        <div className="px-4 pb-4">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-emerald-600">✓</span>
              <span className="text-sm font-semibold text-emerald-800">Best Flying Windows</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.dryWindows.map((window, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white text-sm text-emerald-700 font-medium"
                >
                  ☀️ {formatHour(window.start)} – {formatHour(window.end)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Peak rain warning */}
      {summary.maxRain >= 50 && summary.peakRainHour && (
        <div className="px-4 pb-4">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="flex items-center gap-2">
              <span>⚠️</span>
              <span className="text-sm text-amber-800">
                Peak rain expected around <strong>{formatHour(summary.peakRainHour.hour)}</strong> ({summary.peakRainHour.precipProbability}% chance)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple inline rain indicator
export function RainIndicator({ 
  probability, 
  size = 'sm' 
}: { 
  probability: number; 
  size?: 'xs' | 'sm' | 'md';
}) {
  if (probability < 20) return null;
  
  const level = getRainLevel(probability);
  const sizeClasses = {
    xs: 'text-xs px-1.5 py-0.5',
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-2.5 py-1.5',
  };
  
  return (
    <span className={`inline-flex items-center gap-1 rounded-full ${level.bgColor} ${sizeClasses[size]}`}>
      <span>{level.icon}</span>
      <span className={`font-medium ${level.color}`}>{probability}%</span>
    </span>
  );
}

// Rain timeline mini (for cards)
export function RainTimelineMini({ 
  hourlyData 
}: { 
  hourlyData: { hour: number; precipProbability: number }[] 
}) {
  return (
    <div className="flex items-end gap-px h-4">
      {hourlyData.slice(0, 15).map((hour, i) => (
        <div
          key={i}
          className={`flex-1 rounded-t ${
            hour.precipProbability < 20 ? 'bg-gray-200' :
            hour.precipProbability < 40 ? 'bg-sky-300' :
            hour.precipProbability < 70 ? 'bg-blue-400' :
            'bg-indigo-500'
          }`}
          style={{ 
            height: `${Math.max(15, hour.precipProbability)}%`,
            minHeight: '2px'
          }}
        />
      ))}
    </div>
  );
}

export default RainForecast;
