'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SkeletonDashboard, RefreshIndicator } from '@/components/ui/Loading';
import { ErrorDisplay, NoData } from '@/components/ui/Error';
import { 
  toKnots, 
  getScoreStyle, 
  getConfidenceStyle, 
  formatDriveTime,
  TREND_CONFIG 
} from '@/lib/utils';

// ===========================================
// TYPES
// ===========================================

interface HourlyForecast {
  hour: number;
  score: number;
  wind: number;
  gust: number;
  direction: string;
  precipProbability?: number;
}

interface SiteScore {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  latitude: number;
  longitude: number;
  elevation: number | null;
  siteType: string;
  launchType: string;
  directions: string[];
  minSkill: string;
  suitability: number;
  confidence: number;
  confidenceReason: string;
  accessGate: { allowed: boolean; reason: string | null };
  wind: { 
    speed: number; 
    direction: string; 
    directionDegrees?: number;
    gust: number; 
    offAxis?: number; 
    directionStatus?: 'green' | 'yellow' | 'red';
    precipProbability?: number;
  };
  idealDirection?: number;
  trend: { type: 'building' | 'dropping' | 'steady' | 'shifting' | 'gusty'; description: string };
  hourlyForecast: HourlyForecast[];
  bestWindow: { start: string; end: string };
  sunrise: string;
  sunset: string;
  driveTime: number;
  warning: string | null;
  alternatives: { name: string; slug: string; score: number }[];
}

type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
type SiteType = 'coastal' | 'thermal' | 'mountain' | 'hike_fly' | 'training';

interface UserPreferences {
  skillLevel: SkillLevel;
  location: { lat: number; lng: number; name: string } | null;
  driveTime: number;
  siteTypes: SiteType[];
}

// ===========================================
// CONSTANTS
// ===========================================

const DEFAULT_PREFERENCES: UserPreferences = {
  skillLevel: 'intermediate',
  location: { lat: -33.8688, lng: 151.2093, name: 'Sydney' },
  driveTime: 180,
  siteTypes: ['coastal', 'thermal', 'mountain', 'hike_fly', 'training'],
};

const SKILL_CONFIG: Record<SkillLevel, { label: string; short: string; desc: string; color: string }> = {
  beginner: { label: 'Beginner', short: 'PG2', desc: 'Lighter conditions • Forgiving sites', color: 'bg-emerald-100 text-emerald-700' },
  intermediate: { label: 'Intermediate', short: 'PG3', desc: 'Moderate conditions • Most sites', color: 'bg-sky-100 text-sky-700' },
  advanced: { label: 'Advanced', short: 'PG4+', desc: 'Full conditions • All sites', color: 'bg-purple-100 text-purple-700' },
};

const SITE_TYPES: Record<SiteType, { label: string; icon: string }> = {
  coastal: { label: 'Coastal', icon: '🌊' },
  thermal: { label: 'Thermal', icon: '☀️' },
  mountain: { label: 'Mountain', icon: '⛰️' },
  hike_fly: { label: 'Hike & Fly', icon: '🥾' },
  training: { label: 'Training', icon: '🎓' },
};

// ===========================================
// TIME PLANNING COMPONENT
// ===========================================

function TimePlanningBar({ 
  selectedDate, 
  selectedHour, 
  onDateChange, 
  onHourChange,
  onNowClick 
}: {
  selectedDate: Date;
  selectedHour: number;
  onDateChange: (date: Date) => void;
  onHourChange: (hour: number) => void;
  onNowClick: () => void;
}) {
  const now = new Date();
  const isNow = selectedDate.toDateString() === now.toDateString() && selectedHour === now.getHours();
  
  // Generate date options (today + next 6 days)
  const dateOptions = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    dateOptions.push(date);
  }

  const getDateLabel = (date: Date, index: number) => {
    if (index === 0) return 'Today';
    if (index === 1) return 'Tomorrow';
    return date.toLocaleDateString('en-AU', { weekday: 'short' });
  };

  // Hours 6am to 8pm (flyable hours)
  const hours = Array.from({ length: 15 }, (_, i) => i + 6);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <span className="text-xl">📅</span>
          <h3 className="text-lg font-semibold text-gray-900">Plan Your Flight</h3>
        </div>
        <button
          onClick={onNowClick}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            isNow 
              ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200' 
              : 'bg-sky-500 text-white shadow-sm hover:bg-sky-600'
          }`}
        >
          {isNow ? '● Live Now' : '← Back to Now'}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Date Selection */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Date
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {dateOptions.map((date, i) => {
              const isSelected = date.toDateString() === selectedDate.toDateString();
              return (
                <button
                  key={i}
                  onClick={() => onDateChange(date)}
                  className={`flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-xl transition-all min-w-[60px] ${
                    isSelected
                      ? 'bg-sky-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <span className="text-[10px] font-medium uppercase">{getDateLabel(date, i)}</span>
                  <span className={`text-xl font-bold ${isSelected ? 'text-white' : 'text-gray-900'}`}>
                    {date.getDate()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hour Selection */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Time
            </label>
            <span className="text-sm font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded">
              {selectedHour.toString().padStart(2, '0')}:00
            </span>
          </div>
          
          {/* Scrollable hour buttons */}
          <div className="overflow-x-auto pb-1 scrollbar-hide">
            <div className="flex gap-1" style={{ minWidth: 'max-content' }}>
              {hours.map((hour) => {
                const isSelected = hour === selectedHour;
                const isPeak = hour >= 10 && hour <= 15;
                
                return (
                  <button
                    key={hour}
                    onClick={() => onHourChange(hour)}
                    className={`w-9 h-9 flex-shrink-0 rounded-lg text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-sky-500 text-white shadow-md ring-2 ring-sky-300'
                        : isPeak
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    {hour}
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="flex justify-between mt-1.5 text-[10px] text-gray-400 px-0.5">
            <span>🌅 6am</span>
            <span className="text-emerald-600 font-medium">● Peak 10-15</span>
            <span>🌇 8pm</span>
          </div>
        </div>
      </div>

      {/* Forecast indicator - more subtle */}
      {!isNow && (
        <div className="mt-4 flex items-center gap-2 text-sm text-amber-700">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>
            Showing forecast for <strong>{getDateLabel(selectedDate, dateOptions.findIndex(d => d.toDateString() === selectedDate.toDateString()))}</strong> at <strong>{selectedHour}:00</strong>
          </span>
        </div>
      )}
    </div>
  );
}

// ===========================================
// COMPACT HOURLY TIMELINE FOR CARDS (bar graph with hover)
// ===========================================

import { SparkWaveMini } from '@/components/SparkWave';

function HourlyTimeline({ 
  forecast, 
  bestWindow,
}: { 
  forecast: HourlyForecast[]; 
  sunrise?: string; 
  sunset?: string;
  bestWindow: { start: string; end: string };
  selectedHour?: number;
  onHourSelect?: (hour: number) => void;
}) {
  return (
    <div className="mt-3 relative" style={{ overflow: 'visible' }}>
      {/* Label row */}
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] text-gray-400 uppercase tracking-wider">Timeline</span>
        <span className="text-[10px] font-semibold text-emerald-600">
          Best: {bestWindow.start}–{bestWindow.end}
        </span>
      </div>

      {/* Bar graph with hover tooltips */}
      <SparkWaveMini 
        data={forecast} 
        height={36} 
        showLabels={false}
      />
      
      {/* Time labels */}
      <div className="flex justify-between mt-1 text-[9px] text-gray-400">
        <span>6am</span>
        <span>8pm</span>
      </div>
    </div>
  );
}


// ===========================================
// SITE CARD COMPONENT
// ===========================================

function SiteCard({ 
  site, 
  rank, 
  isExpanded, 
  onToggleExpand,
  selectedHour,
  onHourSelect,
}: { 
  site: SiteScore; 
  rank: number; 
  isExpanded: boolean;
  onToggleExpand: () => void;
  selectedHour: number;
  onHourSelect: (hour: number) => void;
}) {
  const router = useRouter();
  const scoreStyle = getScoreStyle(site.suitability);
  const confStyle = getConfidenceStyle(site.confidence);
  const trendType = (site.trend?.type || 'steady') as keyof typeof TREND_CONFIG;
  const trend = TREND_CONFIG[trendType];
  
  // Use directionStatus from API which uses proper angular math
  // 'green' = on direction (≤20° off), 'yellow' = marginal (≤45°), 'red' = poor
  const dirInRange = site.wind.directionStatus === 'green' || site.wind.directionStatus === 'yellow';
  const directionGood = site.wind.directionStatus === 'green';

  return (
    <article 
      className={`relative rounded-2xl border bg-white shadow-card transition-all duration-300 hover:shadow-card-hover ${
        rank === 0 ? 'border-emerald-200 ring-2 ring-emerald-100' : 'border-gray-200'
      }`}
      style={{ overflow: 'visible' }}
    >
      {/* Top Pick Badge */}
      {rank === 0 && (
        <div className="absolute -top-3 left-4 z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white uppercase tracking-wider shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            Top Pick
          </span>
        </div>
      )}

      <div className="p-5">
        {/* Header Row */}
        <div className="flex items-start gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-900 truncate">{site.name}</h3>
            <p className="mt-0.5 text-sm text-gray-500">
              {site.siteType} • {formatDriveTime(site.driveTime)} from Sydney
            </p>
          </div>
          
          {/* Dual Scores */}
          <div className="flex gap-2">
            <div className={`flex flex-col items-center rounded-xl px-3 py-2 border ${scoreStyle.bg} ${scoreStyle.border}`}>
              <span className={`text-2xl font-bold leading-none ${scoreStyle.text}`}>
                {site.suitability}
              </span>
              <span className={`text-[9px] font-semibold uppercase tracking-wider mt-0.5 ${scoreStyle.text} opacity-80`}>
                Suit
              </span>
            </div>
            <div className={`flex flex-col items-center rounded-xl px-2.5 py-2 border border-gray-200 ${confStyle.bg}`}>
              <span className={`text-xl font-semibold leading-none ${confStyle.color}`}>
                {site.confidence}
              </span>
              <span className="text-[9px] font-medium uppercase tracking-wider mt-0.5 text-gray-400">
                Conf
              </span>
            </div>
          </div>
        </div>

        {/* Conditions Row */}
        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-gray-400">💨</span>
            <span className="font-semibold text-gray-900">{toKnots(site.wind.speed)}</span>
            <span className="text-gray-500 text-xs">kt</span>
            <span className={`font-medium ${
              site.wind.directionStatus === 'green' ? 'text-emerald-600' : 
              site.wind.directionStatus === 'yellow' ? 'text-amber-600' : 'text-red-600'
            }`}>
              {site.wind.direction}
            </span>
            <span className={`text-xs ${
              site.wind.directionStatus === 'green' ? 'text-emerald-500' : 
              site.wind.directionStatus === 'yellow' ? 'text-amber-500' : 'text-red-500'
            }`}>
              {site.wind.directionStatus === 'green' ? '✓' : 
               site.wind.directionStatus === 'yellow' ? '~' : '✗'}
            </span>
            {site.wind.offAxis !== undefined && site.wind.offAxis > 0 && (
              <span className="text-xs text-gray-400">({site.wind.offAxis}°)</span>
            )}
          </div>
          
          <span className="text-gray-200">|</span>
          
          <div className="flex items-center gap-1 text-sm">
            <span className="text-gray-500 text-xs">G</span>
            <span className="text-gray-700">{toKnots(site.wind.gust)}</span>
          </div>
          
          <span className="text-gray-200">|</span>
          
          <div className={`flex items-center gap-1 text-sm ${trend.color}`}>
            <span className="font-medium">{trend.icon}</span>
            <span className="text-xs">{trend.label}</span>
          </div>
          
          {/* Rain probability if significant */}
          {site.wind.precipProbability !== undefined && site.wind.precipProbability > 20 && (
            <>
              <span className="text-gray-200">|</span>
              <div className={`flex items-center gap-1 text-sm ${
                site.wind.precipProbability > 60 ? 'text-sky-600' : 'text-sky-400'
              }`}>
                <span>💧</span>
                <span className="text-xs">{site.wind.precipProbability}%</span>
              </div>
            </>
          )}
        </div>

        {/* Hourly Timeline - LARGER */}
        {site.hourlyForecast && site.hourlyForecast.length > 0 && (
          <HourlyTimeline 
            forecast={site.hourlyForecast}
            sunrise={site.sunrise || '05:30'}
            sunset={site.sunset || '20:00'}
            bestWindow={site.bestWindow || { start: '10:00', end: '14:00' }}
            selectedHour={selectedHour}
            onHourSelect={onHourSelect}
          />
        )}

        {/* Warning */}
        {site.warning && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
            <span className="text-amber-500 text-sm">⚠️</span>
            <span className="text-xs text-amber-800">{site.warning}</span>
          </div>
        )}

        {/* Expand Toggle */}
        <button
          onClick={onToggleExpand}
          className={`mt-3 w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors rounded-lg ${
            isExpanded ? 'bg-gray-100 text-gray-600' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
          }`}
        >
          <span>{isExpanded ? 'Less detail' : 'Why this score?'}</span>
          <svg 
            className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="mt-3 p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-3 animate-fade-in">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-2 rounded-lg bg-white">
                <span className="text-[10px] font-medium text-gray-400 uppercase">Direction</span>
                <p className={`text-sm font-semibold ${
                  site.wind.directionStatus === 'green' ? 'text-emerald-600' : 
                  site.wind.directionStatus === 'yellow' ? 'text-amber-600' : 'text-red-600'
                }`}>
                  {site.wind.direction} {site.wind.directionStatus === 'green' ? '✓' : 
                   site.wind.directionStatus === 'yellow' ? '~' : '✗'}
                </p>
                <p className={`text-xs mt-0.5 ${
                  (site.wind.offAxis || 0) <= 10 ? 'text-emerald-600' :
                  (site.wind.offAxis || 0) <= 30 ? 'text-amber-600' : 'text-red-600'
                }`}>
                  {site.wind.offAxis !== undefined ? (
                    site.wind.offAxis === 0 ? '✨ Perfect alignment' :
                    site.wind.offAxis <= 10 ? `${site.wind.offAxis}° off - excellent` :
                    site.wind.offAxis <= 20 ? `${site.wind.offAxis}° off - good` :
                    site.wind.offAxis <= 30 ? `${site.wind.offAxis}° off - marginal` :
                    `${site.wind.offAxis}° off - poor`
                  ) : 'N/A'}
                </p>
                <p className="text-[10px] text-gray-400 mt-1">
                  Ideal: {site.directions.join(', ')}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-white">
                <span className="text-[10px] font-medium text-gray-400 uppercase">Confidence</span>
                <p className={`text-sm font-semibold ${confStyle.color}`}>
                  {confStyle.label}
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              {site.confidenceReason || '2 weather stations nearby, forecast models agree'}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => router.push(`/sites/${site.slug}`)}
            className="flex-1 inline-flex items-center justify-center h-11 rounded-xl bg-sky-500 text-white font-medium text-sm shadow-sm hover:bg-sky-600 transition-all hover:shadow-md active:scale-[0.98]"
          >
            View Details
            <svg className="ml-1.5 w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <a
            href={`https://www.windy.com/?${site.latitude},${site.longitude},12`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 w-11 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-lg hover:bg-gray-50 transition-colors"
            title="View in Windy"
          >
            🌬️
          </a>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 w-11 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
            title="Get directions"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </a>
        </div>

        {/* Plan B */}
        {site.alternatives && site.alternatives.length > 0 && (
          <div className="mt-3 text-xs text-gray-400">
            Plan B:{' '}
            {site.alternatives.slice(0, 2).map((alt, i) => (
              <span key={alt.slug}>
                <Link href={`/sites/${alt.slug}`} className="text-gray-500 hover:text-sky-600 transition-colors">
                  {alt.name} ({alt.score})
                </Link>
                {i === 0 && site.alternatives.length > 1 && ' • '}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

// ===========================================
// MAIN DASHBOARD PAGE
// ===========================================

export default function DashboardPage() {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [sites, setSites] = useState<SiteScore[]>([]);
  const [upcomingGood, setUpcomingGood] = useState<{ time: string; site: string; slug: string; reason: string; score: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [locationInput, setLocationInput] = useState('Sydney');
  
  // Time planning state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedHour, setSelectedHour] = useState(new Date().getHours());

  const handleNowClick = () => {
    const now = new Date();
    setSelectedDate(now);
    setSelectedHour(now.getHours());
  };

  // Load preferences
  useEffect(() => {
    const saved = localStorage.getItem('soarcaster_prefs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setPreferences({ ...DEFAULT_PREFERENCES, ...parsed });
        setLocationInput(parsed.location?.name || 'Sydney');
      } catch (e) {
        console.error('Failed to parse preferences');
      }
    }
  }, []);

  // Save preferences
  useEffect(() => {
    localStorage.setItem('soarcaster_prefs', JSON.stringify(preferences));
  }, [preferences]);

  // Fetch data
  const fetchSites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        skill: preferences.skillLevel,
        lat: String(preferences.location?.lat || -33.8688),
        lng: String(preferences.location?.lng || 151.2093),
        driveTime: String(preferences.driveTime),
        types: preferences.siteTypes.join(','),
        hour: String(selectedHour),
        date: selectedDate.toISOString(),
      });
      
      const res = await fetch(`/api/dashboard?${params}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.message || errorData.error || 'Failed to fetch sites');
      }
      const data = await res.json();
      setSites(data.sites || data);
      setUpcomingGood(data.upcomingGood || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching sites:', err);
      setError(err instanceof Error ? err.message : 'Failed to load flying sites. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [preferences, selectedHour, selectedDate]);

  useEffect(() => {
    fetchSites();
  }, [fetchSites]);

  // Filter sites
  // Filter sites - show sites with score >= 20 (was 30)
  const topSites = sites.filter(s => s.accessGate.allowed && s.suitability >= 20).slice(0, 6);
  const otherSites = sites.filter(s => !s.accessGate.allowed || s.suitability < 20);

  const skillConfig = SKILL_CONFIG[preferences.skillLevel];
  const now = new Date();
  const isNow = selectedDate.toDateString() === now.toDateString() && selectedHour === now.getHours();

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/50 via-white to-white">
      <div className="pointer-events-none fixed inset-0 bg-topo opacity-30" />
      
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 shadow-md shadow-sky-500/20">
              <svg className="h-4.5 w-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
            <span className="text-lg font-bold text-gray-900">SoarCaster</span>
          </Link>

          <nav className="flex items-center rounded-full bg-gray-100 p-1">
            <span className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-900 shadow-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              Dashboard
            </span>
            <Link href="/explore" className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              Map
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-6">
        {/* Time Planning Bar */}
        <TimePlanningBar
          selectedDate={selectedDate}
          selectedHour={selectedHour}
          onDateChange={setSelectedDate}
          onHourChange={setSelectedHour}
          onNowClick={handleNowClick}
        />

        {/* Preferences Bar */}
        <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end gap-5">
            {/* Location */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                From
              </label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <span className="text-red-500 text-sm">📍</span>
                <input
                  type="text"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  onBlur={() => setPreferences(p => ({ ...p, location: { ...p.location!, name: locationInput } }))}
                  className="w-24 border-0 bg-transparent text-sm font-medium text-gray-900 focus:outline-none"
                  placeholder="Location"
                />
              </div>
            </div>

            {/* Drive Time */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Max Drive
              </label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <span className="text-gray-400 text-sm">🚗</span>
                <select
                  value={preferences.driveTime}
                  onChange={(e) => setPreferences(p => ({ ...p, driveTime: Number(e.target.value) }))}
                  className="border-0 bg-transparent text-sm font-medium text-gray-900 focus:outline-none cursor-pointer pr-6"
                >
                  <option value={60}>1 hr</option>
                  <option value={120}>2 hr</option>
                  <option value={180}>3 hr</option>
                  <option value={300}>5 hr</option>
                  <option value={999}>Any</option>
                </select>
              </div>
            </div>

            {/* Skill Level */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Skill Level
              </label>
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <span className="text-gray-400 text-sm">👤</span>
                <select
                  value={preferences.skillLevel}
                  onChange={(e) => setPreferences(p => ({ ...p, skillLevel: e.target.value as SkillLevel }))}
                  className="border-0 bg-transparent text-sm font-medium text-gray-900 focus:outline-none cursor-pointer pr-6"
                >
                  {Object.entries(SKILL_CONFIG).map(([key, { label }]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Divider on larger screens */}
            <div className="h-10 w-px bg-gray-200 hidden lg:block" />

            {/* Site Type Chips */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Site Types
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {Object.entries(SITE_TYPES).map(([key, { label, icon }]) => {
                  const isSelected = preferences.siteTypes.includes(key as SiteType);
                  return (
                    <button
                      key={key}
                      onClick={() => {
                        setPreferences(p => ({
                          ...p,
                          siteTypes: isSelected
                            ? p.siteTypes.filter(t => t !== key)
                            : [...p.siteTypes, key as SiteType]
                        }));
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-sky-100 text-sky-700 ring-1 ring-sky-200'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      <span>{icon}</span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <div className="mb-6 flex items-center gap-3 flex-wrap">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${skillConfig.color}`}>
            {skillConfig.short}
          </span>
          <span className="text-sm text-gray-500">{skillConfig.desc}</span>
          <span className="text-gray-300">•</span>
          <RefreshIndicator isRefreshing={loading} lastUpdated={lastUpdated || undefined} />
          {!loading && !isNow && (
            <span className="text-sm text-amber-600">Forecast mode</span>
          )}
        </div>

        {/* Error State */}
        {error && !loading && (
          <ErrorDisplay
            title="Unable to load flying sites"
            message={error}
            onRetry={fetchSites}
            className="mb-8"
          />
        )}

        {/* Loading */}
        {loading && <SkeletonDashboard />}

        {/* Content */}
        {!loading && !error && (
          <>
            {/* Rain Warning Banner */}
            {(() => {
              const maxRain = Math.max(...sites.map(s => s.wind?.precipProbability || 0));
              const rainyCount = sites.filter(s => (s.wind?.precipProbability || 0) > 40).length;
              
              if (maxRain >= 50 || rainyCount >= 2) {
                return (
                  <div className="mb-6 rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 to-blue-50 p-4 flex items-center gap-4">
                    <span className="text-3xl">🌧️</span>
                    <div className="flex-1">
                      <h3 className="font-semibold text-sky-900">Rain Expected</h3>
                      <p className="text-sm text-sky-700">
                        {rainyCount > 0 
                          ? `${rainyCount} site${rainyCount > 1 ? 's' : ''} showing ${maxRain}%+ rain chance. Check hourly forecasts for dry windows.`
                          : `Up to ${maxRain}% rain chance today. Check individual site forecasts.`}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-sky-600">{maxRain}%</span>
                      <p className="text-xs text-sky-500">max chance</p>
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            {/* Best Sites Section */}
            <section className="mb-8">
              <h2 className="mb-4 text-xl font-semibold text-gray-900">
                {isNow ? 'Best sites right now' : `Best sites for ${selectedDate.toLocaleDateString('en-AU', { weekday: 'short' })} ${selectedHour}:00`}
              </h2>
              
              {topSites.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
                  <div className="text-5xl mb-4">🌧️</div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No great options {isNow ? 'right now' : 'at this time'}
                  </h3>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto">
                    Try a different time or expand your search.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {topSites.map((site, i) => (
                    <SiteCard
                      key={site.id}
                      site={site}
                      rank={i}
                      isExpanded={expandedCard === site.id}
                      onToggleExpand={() => setExpandedCard(expandedCard === site.id ? null : site.id)}
                      selectedHour={selectedHour}
                      onHourSelect={setSelectedHour}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Coming Up Good */}
            {upcomingGood.length > 0 && (
              <section className="mb-8">
                <h2 className="mb-4 text-xl font-semibold text-gray-900">Coming up good</h2>
                <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                  {upcomingGood.slice(0, 5).map((item, i) => {
                    const style = getScoreStyle(item.score);
                    return (
                      <Link 
                        key={i}
                        href={`/sites/${item.slug}`}
                        className={`flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors ${i > 0 ? 'border-t border-gray-100' : ''}`}
                      >
                        <div className="flex items-center gap-5">
                          <span className="text-sm text-gray-400 w-32">{item.time}</span>
                          <div>
                            <span className="font-semibold text-gray-900">{item.site}</span>
                            <span className="text-gray-500 text-sm ml-2 hidden sm:inline">— {item.reason}</span>
                          </div>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-sm font-bold ${style.bg} ${style.text}`}>
                          {item.score}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Not Recommended */}
            {otherSites.length > 0 && (
              <section className="mb-8">
                <details className="group">
                  <summary className="flex cursor-pointer items-center gap-2 text-gray-400 hover:text-gray-600 transition-colors">
                    <h2 className="text-lg font-semibold">Not recommended {isNow ? 'right now' : 'at this time'}</h2>
                    <svg className="w-4 h-4 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {otherSites.slice(0, 6).map((site) => {
                      const style = getScoreStyle(site.suitability);
                      return (
                        <div key={site.id} className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 opacity-70">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-medium text-gray-700">{site.name}</h3>
                              <p className="text-xs text-gray-400 mt-0.5">{site.siteType}</p>
                            </div>
                            <span className={`rounded-lg px-2 py-1 text-sm font-bold ${style.bg} ${style.text}`}>
                              {site.suitability}
                            </span>
                          </div>
                          {!site.accessGate.allowed && site.accessGate.reason && (
                            <p className="mt-2 text-xs text-amber-600">⚠️ {site.accessGate.reason}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </details>
              </section>
            )}

            {/* Map CTA */}
            <section className="py-6 border-t border-gray-100 text-center">
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 hover:border-gray-300 transition-all"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                Explore all sites on map
              </Link>
            </section>
          </>
        )}

        {/* Disclaimer */}
        <footer className="mt-8 rounded-xl bg-amber-50 border border-amber-200 p-4 text-center">
          <p className="text-xs text-amber-800">
            <strong>⚠️ Final decision is always yours.</strong>{' '}
            Always assess conditions yourself and fly within your abilities.
          </p>
        </footer>
      </main>
    </div>
  );
}
