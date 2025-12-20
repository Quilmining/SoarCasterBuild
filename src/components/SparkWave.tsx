'use client';

import { useMemo, useState } from 'react';

interface HourlyData {
  hour: number;
  score: number;
  wind?: number;
  gust?: number;
  direction?: string;
  precipProbability?: number;
}

// Get color based on score
function getScoreColor(score: number): string {
  if (score >= 75) return '#10b981'; // emerald-500
  if (score >= 50) return '#84cc16'; // lime-500
  if (score >= 30) return '#f59e0b'; // amber-500
  return '#ef4444'; // red-500
}

function getScoreLabel(score: number): string {
  if (score >= 75) return 'Excellent';
  if (score >= 50) return 'Good';
  if (score >= 30) return 'Marginal';
  return 'Poor';
}

// ============================================
// MAIN INTERACTIVE BAR GRAPH WITH HOVER
// ============================================
export function SparkWaveInteractive({
  data,
  height = 32,
  showLabels = true,
  showScores = false,
  bestWindow,
  selectedHour,
  onHourSelect,
  className = '',
}: {
  data: HourlyData[] | undefined | null;
  height?: number;
  showLabels?: boolean;
  showScores?: boolean;
  bestWindow?: { start: string; end: string };
  selectedHour?: number;
  onHourSelect?: (hour: number) => void;
  className?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(d => d.hour >= 6 && d.hour <= 20);
  }, [data]);

  if (filteredData.length === 0) {
    return <div className={`bg-gray-100 rounded-lg ${className}`} style={{ height }} />;
  }

  const hoveredData = hoveredIndex !== null ? filteredData[hoveredIndex] : null;

  // Convert km/h to knots
  const toKnots = (kmh: number) => Math.round(kmh / 1.852);

  return (
    <div className={`relative ${className}`} style={{ overflow: 'visible' }}>
      {/* Hover tooltip - high z-index */}
      {hoveredData && (
        <div 
          className="absolute z-[100] pointer-events-none"
          style={{ 
            bottom: '100%',
            left: `${Math.min(Math.max(((hoveredIndex! + 0.5) / filteredData.length) * 100, 15), 85)}%`,
            transform: 'translateX(-50%)',
            marginBottom: '8px',
          }}
        >
          <div className="bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-2xl whitespace-nowrap">
            <div className="font-bold text-center mb-1">{hoveredData.hour}:00</div>
            <div className="space-y-0.5 text-[10px]">
              {hoveredData.wind !== undefined && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">💨</span>
                  <span>{toKnots(hoveredData.wind)} kt</span>
                  {hoveredData.direction && <span className="text-sky-400">{hoveredData.direction}</span>}
                </div>
              )}
              {hoveredData.gust !== undefined && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">⚡</span>
                  <span>G {toKnots(hoveredData.gust)} kt</span>
                </div>
              )}
              {hoveredData.precipProbability !== undefined && hoveredData.precipProbability > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-blue-400">💧</span>
                  <span className={hoveredData.precipProbability > 50 ? 'text-blue-400' : ''}>{hoveredData.precipProbability}% rain</span>
                </div>
              )}
              <div className="flex items-center gap-2 pt-1 border-t border-gray-700">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: getScoreColor(hoveredData.score) }} />
                <span className="font-medium">{hoveredData.score}</span>
                <span className="text-gray-400">{getScoreLabel(hoveredData.score)}</span>
              </div>
            </div>
          </div>
          {/* Arrow */}
          <div 
            className="absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45"
            style={{ bottom: '-4px' }}
          />
        </div>
      )}

      {/* Bars */}
      <div 
        className="flex items-end gap-[2px] w-full"
        style={{ height }}
      >
        {filteredData.map((point, i) => {
          const barHeight = Math.max(6, (point.score / 100) * height);
          const color = getScoreColor(point.score);
          const isSelected = point.hour === selectedHour;
          const isHovered = i === hoveredIndex;
          const hasRain = (point.precipProbability || 0) > 30;

          return (
            <button
              key={i}
              onClick={() => onHourSelect?.(point.hour)}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`relative flex-1 rounded-sm transition-all duration-100 ${
                onHourSelect ? 'cursor-pointer' : 'cursor-default'
              } ${isSelected ? 'ring-2 ring-sky-500 ring-offset-1 z-10' : ''} ${
                isHovered ? 'brightness-110 scale-y-105' : ''
              }`}
              style={{
                height: `${barHeight}px`,
                backgroundColor: color,
                transformOrigin: 'bottom',
              }}
              type="button"
            >
              {/* Rain indicator */}
              {hasRain && (
                <span 
                  className="absolute -top-3 left-1/2 -translate-x-1/2 text-[8px] leading-none"
                  style={{ opacity: Math.min(1, (point.precipProbability || 0) / 100 + 0.3) }}
                >
                  💧
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Labels */}
      {showLabels && (
        <div className="flex justify-between mt-1.5 text-[9px] text-gray-400">
          <span>6am</span>
          {bestWindow && (
            <span className="text-emerald-600 font-medium">
              Best: {bestWindow.start}–{bestWindow.end}
            </span>
          )}
          <span>8pm</span>
        </div>
      )}

      {/* Optional score labels */}
      {showScores && (
        <div className="flex w-full mt-0.5">
          {filteredData.map((point, i) => (
            <span
              key={i}
              className="flex-1 text-center text-[8px] font-medium"
              style={{ color: getScoreColor(point.score) }}
            >
              {point.score}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================
// SIMPLE MINI VERSION WITH HOVER
// ============================================
export function SparkWaveMini({
  data,
  height = 28,
  bestWindow,
  showLabels = true,
  className = '',
}: {
  data: HourlyData[] | undefined | null;
  height?: number;
  bestWindow?: { start: string; end: string };
  showLabels?: boolean;
  className?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(d => d.hour >= 6 && d.hour <= 20);
  }, [data]);

  if (filteredData.length === 0) {
    return <div className={`bg-gray-100 rounded-lg ${className}`} style={{ height }} />;
  }

  const hoveredData = hoveredIndex !== null ? filteredData[hoveredIndex] : null;

  // Convert km/h to knots
  const toKnots = (kmh: number) => Math.round(kmh / 1.852);

  return (
    <div className={`relative ${className}`} style={{ overflow: 'visible' }}>
      {/* Hover tooltip - high z-index, positioned above */}
      {hoveredData && (
        <div 
          className="absolute z-[100] pointer-events-none"
          style={{ 
            bottom: '100%',
            left: `${Math.min(Math.max(((hoveredIndex! + 0.5) / filteredData.length) * 100, 15), 85)}%`,
            transform: 'translateX(-50%)',
            marginBottom: '8px',
          }}
        >
          <div className="bg-gray-900 text-white text-[10px] rounded-lg px-2.5 py-1.5 shadow-2xl whitespace-nowrap">
            <div className="font-bold">{hoveredData.hour}:00 · Score {hoveredData.score}</div>
            {hoveredData.wind !== undefined && (
              <div className="text-gray-300">
                {toKnots(hoveredData.wind)}kt {hoveredData.direction || ''} 
                {hoveredData.gust ? ` · G${toKnots(hoveredData.gust)}kt` : ''}
              </div>
            )}
          </div>
          {/* Arrow */}
          <div 
            className="absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45"
            style={{ bottom: '-4px' }}
          />
        </div>
      )}

      {/* Bars */}
      <div 
        className="flex items-end gap-[2px] w-full rounded-md overflow-hidden"
        style={{ height }}
      >
        {filteredData.map((point, i) => {
          const barHeight = Math.max(4, (point.score / 100) * height);
          const color = getScoreColor(point.score);
          const isHovered = i === hoveredIndex;

          return (
            <div
              key={i}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`flex-1 rounded-sm transition-all duration-100 cursor-default ${
                isHovered ? 'brightness-110' : ''
              }`}
              style={{
                height: `${barHeight}px`,
                backgroundColor: color,
              }}
            />
          );
        })}
      </div>

      {/* Labels */}
      {showLabels && (
        <div className="flex justify-between mt-1 text-[9px] text-gray-400">
          <span>6am</span>
          {bestWindow && (
            <span className="text-emerald-600 font-medium">
              Best: {bestWindow.start}–{bestWindow.end}
            </span>
          )}
          <span>8pm</span>
        </div>
      )}
    </div>
  );
}

// ============================================
// LARGE DETAILED VERSION FOR SITE PAGES
// ============================================
export function SparkWaveLarge({
  data,
  height = 120,
  selectedHour,
  onHourSelect,
  bestWindow,
  sunrise = '05:30',
  sunset = '20:00',
  className = '',
}: {
  data: HourlyData[] | undefined | null;
  height?: number;
  selectedHour?: number;
  onHourSelect?: (hour: number) => void;
  bestWindow?: { start: string; end: string };
  sunrise?: string;
  sunset?: string;
  className?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(d => d.hour >= 5 && d.hour <= 20);
  }, [data]);

  if (filteredData.length === 0) {
    return <div className={`bg-gray-100 rounded-lg ${className}`} style={{ height }} />;
  }

  const sunriseHour = parseInt(sunrise.split(':')[0]);
  const sunsetHour = parseInt(sunset.split(':')[0]);
  const hoveredData = hoveredIndex !== null ? filteredData[hoveredIndex] : null;

  // Convert km/h to knots
  const toKnots = (kmh: number) => Math.round(kmh / 1.852);

  return (
    <div className={`relative ${className}`} style={{ overflow: 'visible' }}>
      {/* Hover tooltip - high z-index */}
      {hoveredData && (
        <div 
          className="absolute z-[100] pointer-events-none"
          style={{ 
            bottom: '100%',
            left: `${Math.min(Math.max(((hoveredIndex! + 0.5) / filteredData.length) * 100, 12), 88)}%`,
            transform: 'translateX(-50%)',
            marginBottom: '12px',
          }}
        >
          <div className="bg-gray-900 text-white text-xs rounded-xl px-4 py-3 shadow-2xl whitespace-nowrap">
            <div className="font-bold text-base mb-2">{hoveredData.hour}:00</div>
            <div className="space-y-1.5">
              {hoveredData.wind !== undefined && (
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-base">💨</span>
                  <div>
                    <span className="text-lg font-semibold">{toKnots(hoveredData.wind)}</span>
                    <span className="text-gray-400 ml-1">kt</span>
                    {hoveredData.direction && (
                      <span className="ml-2 px-2 py-0.5 bg-sky-500/20 text-sky-400 rounded text-[10px] font-medium">
                        {hoveredData.direction}
                      </span>
                    )}
                  </div>
                </div>
              )}
              {hoveredData.gust !== undefined && (
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-base">⚡</span>
                  <div>
                    <span className="text-lg font-semibold">{toKnots(hoveredData.gust)}</span>
                    <span className="text-gray-400 ml-1">kt gusts</span>
                  </div>
                </div>
              )}
              {hoveredData.precipProbability !== undefined && hoveredData.precipProbability > 0 && (
                <div className="flex items-center gap-3">
                  <span className="text-blue-400 text-base">💧</span>
                  <div>
                    <span className={`text-lg font-semibold ${hoveredData.precipProbability > 50 ? 'text-blue-400' : ''}`}>
                      {hoveredData.precipProbability}%
                    </span>
                    <span className="text-gray-400 ml-1">rain chance</span>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 pt-2 mt-2 border-t border-gray-700">
                <div 
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: getScoreColor(hoveredData.score) }}
                />
                <div>
                  <span className="text-2xl font-bold">{hoveredData.score}</span>
                  <span className="text-gray-400 ml-2">{getScoreLabel(hoveredData.score)}</span>
                </div>
              </div>
            </div>
          </div>
          {/* Arrow */}
          <div 
            className="absolute left-1/2 -translate-x-1/2 w-3 h-3 bg-gray-900 rotate-45"
            style={{ bottom: '-6px' }}
          />
        </div>
      )}

      {/* Bars */}
      <div 
        className="flex items-end gap-1 w-full"
        style={{ height }}
      >
        {filteredData.map((point, i) => {
          const isDark = point.hour < sunriseHour || point.hour > sunsetHour;
          const barHeight = Math.max(12, (point.score / 100) * height);
          const color = isDark ? '#d1d5db' : getScoreColor(point.score);
          const isSelected = point.hour === selectedHour;
          const isHovered = i === hoveredIndex;
          const hasRain = (point.precipProbability || 0) > 30;

          return (
            <button
              key={i}
              onClick={() => onHourSelect?.(point.hour)}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              className={`relative flex-1 rounded-t transition-all duration-150 ${
                onHourSelect ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
              } ${isSelected ? 'ring-2 ring-sky-500 ring-offset-2 scale-105 z-10' : ''} ${
                isHovered && !isSelected ? 'brightness-110 scale-[1.02]' : ''
              } ${isDark ? 'opacity-40' : ''}`}
              style={{
                height: `${barHeight}px`,
                backgroundColor: color,
                transformOrigin: 'bottom',
              }}
              type="button"
            >
              {/* Rain indicator */}
              {hasRain && !isDark && (
                <span 
                  className="absolute -top-4 left-1/2 -translate-x-1/2 text-xs"
                  style={{ opacity: Math.min(1, (point.precipProbability || 0) / 100 + 0.4) }}
                >
                  💧
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Hour labels */}
      <div className="flex w-full mt-2">
        {filteredData.map((point, i) => {
          const isSelected = point.hour === selectedHour;
          return (
            <span
              key={i}
              className={`flex-1 text-center text-[10px] font-medium ${
                isSelected ? 'text-sky-600 font-bold' : 'text-gray-400'
              }`}
            >
              {point.hour}
            </span>
          );
        })}
      </div>

      {/* Score labels */}
      <div className="flex w-full">
        {filteredData.map((point, i) => {
          const isDark = point.hour < sunriseHour || point.hour > sunsetHour;
          return (
            <span
              key={i}
              className="flex-1 text-center text-[9px] font-semibold"
              style={{ color: isDark ? '#9ca3af' : getScoreColor(point.score) }}
            >
              {isDark ? '—' : point.score}
            </span>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-center gap-5 text-[10px]">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          <span className="text-gray-600">75+ Excellent</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-lime-500" />
          <span className="text-gray-600">50-74 Good</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-amber-500" />
          <span className="text-gray-600">30-49 Marginal</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-red-400" />
          <span className="text-gray-600">&lt;30 Poor</span>
        </div>
      </div>
    </div>
  );
}

// ============================================
// LEGACY EXPORTS (for compatibility)
// ============================================
export function SparkWaveBars({
  data,
  height = 28,
  className = '',
}: {
  data: HourlyData[] | undefined | null;
  height?: number;
  className?: string;
}) {
  return <SparkWaveMini data={data} height={height} showLabels={false} className={className} />;
}

export function SparkWaveCurved({
  data,
  height = 50,
  showLabels = true,
  bestWindow,
  className = '',
}: {
  data: HourlyData[] | undefined | null;
  height?: number;
  showLabels?: boolean;
  bestWindow?: { start: string; end: string };
  className?: string;
}) {
  // Now just uses bar style for consistency
  return (
    <SparkWaveMini 
      data={data} 
      height={height} 
      showLabels={showLabels}
      bestWindow={bestWindow}
      className={className} 
    />
  );
}

export default SparkWaveInteractive;
