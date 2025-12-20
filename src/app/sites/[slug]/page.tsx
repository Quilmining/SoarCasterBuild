'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface HourlyForecast {
  hour: number;
  score: number;
  wind: number;
  gust: number;
  direction: string;
  precipProbability?: number;
}

interface Site {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  latitude: number;
  longitude: number;
  elevation: number | null;
  directions: string[];
  launchType: string;
  status: string;
  minSkill: string;
  siteType?: string;
  suitability?: number;
  confidence?: number;
  confidenceReason?: string;
  wind?: { speed: number; direction: string; gust: number; precipProbability?: number };
  trend?: { type: string; description: string };
  hourlyForecast?: HourlyForecast[];
  bestWindow?: { start: string; end: string };
  sunrise?: string;
  sunset?: string;
  warning?: string;
  driveTime?: number;
}

// Score styling
function getScoreStyle(score: number) {
  if (score >= 75) return { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200', accent: 'bg-emerald-400', label: 'Excellent' };
  if (score >= 50) return { bg: 'bg-lime-100', text: 'text-lime-700', border: 'border-lime-200', accent: 'bg-lime-400', label: 'Good' };
  if (score >= 30) return { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200', accent: 'bg-amber-400', label: 'Marginal' };
  return { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', accent: 'bg-red-300', label: 'Poor' };
}

function getConfidenceStyle(score: number) {
  if (score >= 70) return { label: 'High', color: 'text-emerald-600', bg: 'bg-emerald-50' };
  if (score >= 40) return { label: 'Medium', color: 'text-amber-600', bg: 'bg-amber-50' };
  return { label: 'Low', color: 'text-red-600', bg: 'bg-red-50' };
}

const TREND_CONFIG: Record<string, { icon: string; label: string; color: string; bgColor: string }> = {
  building: { icon: '↗', label: 'Building', color: 'text-amber-600', bgColor: 'bg-amber-50' },
  dropping: { icon: '↘', label: 'Easing', color: 'text-sky-600', bgColor: 'bg-sky-50' },
  steady: { icon: '→', label: 'Steady', color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
  shifting: { icon: '⟳', label: 'Shifting', color: 'text-purple-600', bgColor: 'bg-purple-50' },
  gusty: { icon: '⚡', label: 'Gusty', color: 'text-red-600', bgColor: 'bg-red-50' },
};

// Convert km/h to knots
function toKnots(kmh: number): number {
  return Math.round(kmh / 1.852);
}

function formatDriveTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// ===========================================
// LARGE HOURLY TIMELINE COMPONENT WITH DAY SELECTOR
// ===========================================

import { SparkWaveLarge } from '@/components/SparkWave';
import { RainForecast } from '@/components/RainForecast';

function LargeHourlyTimeline({ 
  forecast, 
  sunrise = '05:30', 
  sunset = '20:00', 
  bestWindow = { start: '10:00', end: '14:00' },
  selectedHour,
  onHourSelect,
  selectedDate,
  onDateSelect,
}: { 
  forecast: HourlyForecast[]; 
  sunrise?: string; 
  sunset?: string;
  bestWindow?: { start: string; end: string };
  selectedHour: number;
  onHourSelect: (hour: number) => void;
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
}) {
  // Get selected hour data for detail display
  const selectedData = forecast.find(h => h.hour === selectedHour);

  // Generate date options
  const dateOptions = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dateOptions.push(date);
  }

  const formatDateLabel = (date: Date, index: number) => {
    if (index === 0) return 'Today';
    if (index === 1) return 'Tomorrow';
    return date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric' });
  };

  const isSelectedDate = (date: Date) => {
    if (!selectedDate) return date.toDateString() === today.toDateString();
    return date.toDateString() === selectedDate.toDateString();
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      {/* Header with day selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <h3 className="text-lg font-semibold text-gray-900">Hourly Forecast</h3>
        
        {/* Day selector pills */}
        {onDateSelect && (
          <div className="flex gap-1 overflow-x-auto pb-1">
            {dateOptions.map((date, i) => (
              <button
                key={i}
                onClick={() => onDateSelect(date)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isSelectedDate(date)
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {formatDateLabel(date, i)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Time info row */}
      <div className="flex items-center justify-between mb-4 text-sm">
        <span className="text-gray-500">🌅 {sunrise}</span>
        <span className="text-emerald-600 font-semibold">Best: {bestWindow.start}–{bestWindow.end}</span>
        <span className="text-gray-500">🌇 {sunset}</span>
      </div>

      {/* Selected hour detail */}
      {selectedData && (
        <div className="mb-5 p-4 rounded-xl bg-sky-50 border border-sky-200">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-sky-600 font-medium">{selectedHour}:00</span>
              <div className="flex items-center gap-4 mt-1">
                <span className="text-2xl font-bold text-gray-900">{toKnots(selectedData.wind)} kt {selectedData.direction}</span>
                <span className="text-gray-500">Gusts: {toKnots(selectedData.gust)} kt</span>
              </div>
            </div>
            <div className={`rounded-xl px-4 py-2 ${getScoreStyle(selectedData.score).bg}`}>
              <span className={`text-3xl font-bold ${getScoreStyle(selectedData.score).text}`}>
                {selectedData.score}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Interactive bar graph with hover tooltips */}
      <SparkWaveLarge
        data={forecast}
        height={140}
        selectedHour={selectedHour}
        onHourSelect={onHourSelect}
        bestWindow={bestWindow}
        sunrise={sunrise}
        sunset={sunset}
      />
    </div>
  );
}

// ===========================================
// MAIN SITE DETAIL PAGE
// ===========================================

export default function SiteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedHour, setSelectedHour] = useState(new Date().getHours());
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Fetch site data - refetches when date or hour changes
  useEffect(() => {
    async function fetchSite() {
      setLoading(true);
      try {
        const dashRes = await fetch(
          `/api/dashboard?skill=intermediate&hour=${selectedHour}&date=${selectedDate.toISOString()}`
        );
        if (dashRes.ok) {
          const dashData = await dashRes.json();
          // Handle both new format { sites: [...] } and legacy array format
          const sitesArray = dashData.sites || dashData;
          if (Array.isArray(sitesArray)) {
            const found = sitesArray.find((s: Site) => s.slug === params.slug);
            if (found) {
              setSite(found);
              setLoading(false);
              return;
            }
          }
        }
        
        // Fallback to direct site API
        const res = await fetch(`/api/sites/${params.slug}?hour=${selectedHour}&date=${selectedDate.toISOString()}`);
        if (res.ok) {
          const data = await res.json();
          if (!data.error) {
            setSite(data);
          }
        }
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    }
    
    if (params.slug) {
      fetchSite();
    }
  }, [params.slug, selectedHour, selectedDate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-sky-200 border-t-sky-500" />
          <span className="text-sm text-gray-500">Loading site...</span>
        </div>
      </div>
    );
  }

  if (!site) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">🔍</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Site not found</h1>
          <Link href="/dashboard" className="inline-flex h-11 items-center justify-center rounded-xl bg-sky-500 px-6 text-sm font-medium text-white">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const scoreStyle = site.suitability ? getScoreStyle(site.suitability) : null;
  const confStyle = site.confidence ? getConfidenceStyle(site.confidence) : null;
  const trend = site.trend ? TREND_CONFIG[site.trend.type] || TREND_CONFIG.steady : null;
  
  const dirInRange = site.wind ? site.directions.some(d => 
    d === site.wind?.direction || 
    d.includes(site.wind?.direction || '') || 
    (site.wind?.direction || '').includes(d)
  ) : false;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/50 to-white">
      <div className="pointer-events-none fixed inset-0 bg-topo opacity-30" />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600">
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
            <span className="text-lg font-bold text-gray-900">SoarCaster</span>
          </Link>

          <Link href="/explore" className="text-sm font-medium text-gray-500 hover:text-gray-900">
            View on Map
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-6">
        {/* Hero Section with Photo Placeholder */}
        <div className="relative rounded-2xl overflow-hidden mb-6">
          {/* Photo placeholder - ready for real images */}
          <div className="h-48 md:h-64 bg-gradient-to-br from-sky-100 to-emerald-50 flex items-center justify-center">
            <div className="text-center">
              <span className="text-6xl">🪂</span>
              <p className="text-sm text-gray-400 mt-2">Site photo coming soon</p>
            </div>
          </div>
          
          {/* Overlay with scores */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-6">
            <div className="flex items-end justify-between">
              <div>
                <h1 className="text-3xl font-bold text-white">{site.name}</h1>
                <p className="text-white/80 mt-1">
                  {site.siteType || site.launchType} • {site.minSkill} • {site.elevation ? `${site.elevation}m` : ''}
                  {site.driveTime && ` • ${formatDriveTime(site.driveTime)} from Sydney`}
                </p>
              </div>
              
              {/* Score Cards */}
              {site.suitability !== undefined && scoreStyle && (
                <div className="flex gap-2">
                  <div className={`flex flex-col items-center rounded-xl px-4 py-3 ${scoreStyle.bg} backdrop-blur-sm`}>
                    <span className={`text-3xl font-bold ${scoreStyle.text}`}>{site.suitability}</span>
                    <span className={`text-xs font-semibold uppercase ${scoreStyle.text}`}>Suitability</span>
                    <span className={`text-[10px] ${scoreStyle.text} opacity-80`}>{scoreStyle.label}</span>
                  </div>
                  
                  {site.confidence !== undefined && confStyle && (
                    <div className={`flex flex-col items-center rounded-xl px-3 py-3 bg-white/90 backdrop-blur-sm`}>
                      <span className={`text-2xl font-semibold ${confStyle.color}`}>{site.confidence}</span>
                      <span className="text-xs font-medium text-gray-500 uppercase">Confidence</span>
                      <span className={`text-[10px] ${confStyle.color}`}>{confStyle.label}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Wind directions badge */}
        <div className="mb-6 flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-500">Works in:</span>
          {site.directions.map(dir => (
            <span 
              key={dir} 
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                site.wind?.direction === dir || dir.includes(site.wind?.direction || '') 
                  ? 'bg-emerald-100 text-emerald-700' 
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {dir}
            </span>
          ))}
          <span className={`ml-2 text-sm ${site.status === 'ACTIVE' ? 'text-emerald-600' : 'text-amber-600'}`}>
            • {site.status === 'ACTIVE' ? 'Open' : site.status}
          </span>
        </div>

        {/* Large Hourly Timeline */}
        {site.hourlyForecast && site.hourlyForecast.length > 0 && (
          <div className="mb-6">
            <LargeHourlyTimeline
              forecast={site.hourlyForecast}
              sunrise={site.sunrise}
              sunset={site.sunset}
              bestWindow={site.bestWindow}
              selectedHour={selectedHour}
              onHourSelect={setSelectedHour}
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
            />
          </div>
        )}

        {/* Rain Forecast Section */}
        {site.hourlyForecast && site.hourlyForecast.some(h => (h.precipProbability || 0) > 10) && (
          <div className="mb-6">
            <RainForecast 
              hourlyData={site.hourlyForecast.map(h => ({
                hour: h.hour,
                precipProbability: h.precipProbability || 0,
              }))}
            />
          </div>
        )}

        {/* Current Conditions */}
        {site.wind && (
          <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Current Conditions</h2>
            
            <div className="grid gap-4 md:grid-cols-4">
              <div className="text-center p-4 rounded-xl bg-gray-50">
                <span className="text-3xl">💨</span>
                <div className="mt-2">
                  <span className="text-3xl font-bold text-gray-900">{toKnots(site.wind.speed)}</span>
                  <span className="text-lg text-gray-500 ml-1">kt</span>
                </div>
                <p className="text-sm text-gray-500 mt-1">Wind Speed</p>
              </div>
              
              <div className="text-center p-4 rounded-xl bg-gray-50">
                <span className="text-3xl">🧭</span>
                <div className="mt-2">
                  <span className={`text-3xl font-bold ${dirInRange ? 'text-emerald-600' : 'text-red-600'}`}>
                    {site.wind.direction}
                  </span>
                  <span className={`ml-2 text-lg ${dirInRange ? 'text-emerald-500' : 'text-red-500'}`}>
                    {dirInRange ? '✓' : '✗'}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {dirInRange ? 'In range' : 'Out of range'}
                </p>
              </div>
              
              <div className="text-center p-4 rounded-xl bg-gray-50">
                <span className="text-3xl">⚡</span>
                <div className="mt-2">
                  <span className="text-3xl font-bold text-gray-900">{toKnots(site.wind.gust)}</span>
                  <span className="text-lg text-gray-500 ml-1">kt</span>
                </div>
                <p className="text-sm text-gray-500 mt-1">Gusts</p>
              </div>
              
              <div className="text-center p-4 rounded-xl bg-gray-50">
                <span className="text-3xl">💧</span>
                <div className="mt-2">
                  <span className={`text-3xl font-bold ${
                    (site.wind.precipProbability || 0) > 50 ? 'text-blue-600' : 
                    (site.wind.precipProbability || 0) > 20 ? 'text-blue-500' : 'text-gray-900'
                  }`}>
                    {site.wind.precipProbability || 0}
                  </span>
                  <span className="text-lg text-gray-500 ml-1">%</span>
                </div>
                <p className="text-sm text-gray-500 mt-1">Rain Chance</p>
              </div>
            </div>

            {/* Trend */}
            {trend && site.trend && (
              <div className={`mt-4 flex items-center justify-center gap-2 p-3 rounded-xl ${trend.bgColor}`}>
                <span className={`text-xl ${trend.color}`}>{trend.icon}</span>
                <span className={`font-medium ${trend.color}`}>{trend.label}</span>
                <span className="text-gray-500 text-sm">— {site.trend.description}</span>
              </div>
            )}
          </section>
        )}

        {/* Best Window */}
        {site.bestWindow && (
          <section className="mb-6 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6">
            <div className="flex items-center gap-4">
              <span className="text-4xl">⏰</span>
              <div>
                <h3 className="font-semibold text-emerald-800 text-lg">Best Flying Window</h3>
                <p className="text-emerald-700 text-2xl font-bold">
                  {site.bestWindow.start} – {site.bestWindow.end}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Warning */}
        {site.warning && (
          <section className="mb-6 rounded-2xl border-2 border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h3 className="font-semibold text-amber-800">Site Alert</h3>
                <p className="text-amber-700 mt-1">{site.warning}</p>
              </div>
            </div>
          </section>
        )}

        {/* Description */}
        {site.description && (
          <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">About This Site</h2>
            <p className="text-gray-600 leading-relaxed">{site.description}</p>
          </section>
        )}

        {/* Site Info Grid */}
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Site Information</h2>
          
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <span className="text-xl">📍</span>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Location</p>
                <p className="text-sm font-medium text-gray-900">
                  {site.latitude.toFixed(4)}°, {site.longitude.toFixed(4)}°
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <span className="text-xl">⛰️</span>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Elevation</p>
                <p className="text-sm font-medium text-gray-900">
                  {site.elevation ? `${site.elevation}m ASL` : 'Not recorded'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <span className="text-xl">🪂</span>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Launch Type</p>
                <p className="text-sm font-medium text-gray-900">{site.launchType}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
              <span className="text-xl">🎓</span>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Minimum Skill</p>
                <p className="text-sm font-medium text-gray-900">{site.minSkill}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Confidence Breakdown */}
        {site.confidenceReason && (
          <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Confidence Breakdown</h2>
            <p className="text-gray-600">{site.confidenceReason}</p>
          </section>
        )}

        {/* Actions */}
        <section className="flex flex-col sm:flex-row gap-3 mb-6">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-sky-500 text-white font-medium shadow-sm hover:bg-sky-600 transition-all"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Get Directions
          </a>
          
          <a
            href={`https://www.windy.com/?${site.latitude},${site.longitude},12`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-12 rounded-xl border border-gray-200 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-all"
          >
            <span className="text-xl">🌬️</span>
            View in Windy
          </a>
          
          <Link
            href="/dashboard"
            className="flex-1 inline-flex items-center justify-center gap-2 h-12 rounded-xl border border-gray-200 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-all"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Dashboard
          </Link>
        </section>

        {/* Disclaimer */}
        <footer className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-center">
          <p className="text-xs text-amber-800">
            <strong>⚠️ Final decision is always yours.</strong>{' '}
            Always assess conditions yourself and fly within your abilities.
          </p>
        </footer>
      </main>
    </div>
  );
}
