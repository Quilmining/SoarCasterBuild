'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const SiteMap = dynamic(() => import('@/components/map').then(mod => mod.SiteMapV2), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-gray-100">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-sky-200 border-t-sky-500" />
        <span className="text-sm text-gray-500">Loading map...</span>
      </div>
    </div>
  ),
});

interface HourlyForecast {
  hour: number;
  score: number;
  wind?: number;
  gust?: number;
  direction?: string;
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
  wind?: { speed: number; direction: string; gust: number; precipProbability?: number };
  trend?: { type: 'building' | 'steady' | 'dropping'; description: string };
  driveTime?: number;
  hourlyForecast?: HourlyForecast[];
  bestWindow?: { start: string; end: string };
}

function getScoreStyle(score: number) {
  if (score >= 75) return { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500', label: 'Excellent' };
  if (score >= 50) return { bg: 'bg-lime-100', text: 'text-lime-700', border: 'border-lime-200', dot: 'bg-lime-500', label: 'Good' };
  if (score >= 30) return { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500', label: 'Marginal' };
  return { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-500', label: 'Poor' };
}

function formatDriveTime(minutes: number): string {
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h${mins}m` : `${hours}h`;
}

// Convert km/h to knots
function toKnots(kmh: number): number {
  return Math.round(kmh / 1.852);
}

export default function ExplorePage() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [showList, setShowList] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedHour, setSelectedHour] = useState(new Date().getHours());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Generate date options
  const dateOptions: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    dateOptions.push(date);
  }

  const getDateLabel = (date: Date, index: number) => {
    if (index === 0) return 'Today';
    if (index === 1) return 'Tomorrow';
    return date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric' });
  };

  const getCurrentDateLabel = () => {
    const index = dateOptions.findIndex(d => d.toDateString() === selectedDate.toDateString());
    if (index === 0) return 'Today';
    if (index === 1) return 'Tomorrow';
    return selectedDate.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric' });
  };

  useEffect(() => {
    async function fetchSites() {
      try {
        const dashRes = await fetch(`/api/dashboard?skill=intermediate&hour=${selectedHour}&date=${selectedDate.toISOString()}`);
        if (dashRes.ok) {
          const dashData = await dashRes.json();
          // Handle both new format { sites: [...] } and legacy array format
          const sitesArray = dashData.sites || dashData;
          if (Array.isArray(sitesArray)) {
            setSites(sitesArray);
          } else {
            console.error('Invalid sites data:', dashData);
            setSites([]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch sites:', err);
        setSites([]);
      } finally {
        setLoading(false);
      }
    }
    fetchSites();
  }, [selectedHour, selectedDate]);

  // Helper to convert cardinal direction to degrees
  const cardinalToDegrees = (dir: string): number => {
    const directions: Record<string, number> = {
      'N': 0, 'NNE': 22.5, 'NE': 45, 'ENE': 67.5,
      'E': 90, 'ESE': 112.5, 'SE': 135, 'SSE': 157.5,
      'S': 180, 'SSW': 202.5, 'SW': 225, 'WSW': 247.5,
      'W': 270, 'WNW': 292.5, 'NW': 315, 'NNW': 337.5,
    };
    return directions[dir] ?? 0;
  };

  // Check if wind direction is good for a site
  const getWindStatus = (windDegrees: number, siteDirections: string[]): 'good' | 'marginal' | 'poor' => {
    if (!siteDirections.length) return 'marginal';
    
    let minDiff = 180;
    for (const dir of siteDirections) {
      const dirDeg = cardinalToDegrees(dir);
      let diff = Math.abs(windDegrees - dirDeg);
      if (diff > 180) diff = 360 - diff;
      if (diff < minDiff) minDiff = diff;
    }
    
    if (minDiff <= 20) return 'good';
    if (minDiff <= 45) return 'marginal';
    return 'poor';
  };

  // Safety guard: ensure sites is always an array
  const safeSites = Array.isArray(sites) ? sites : [];
  
  const mapSites = safeSites.map(site => {
    const windDegrees = site.wind ? cardinalToDegrees(site.wind.direction) : 0;
    const windStatus = site.wind && site.directions 
      ? getWindStatus(windDegrees, site.directions)
      : 'marginal';

    return {
      id: site.id,
      name: site.name,
      slug: site.slug,
      latitude: site.latitude,
      longitude: site.longitude,
      elevation: site.elevation || null,
      directions: site.directions,
      flyabilityScore: site.suitability ?? null,
      flyabilityStatus: (
        site.suitability !== undefined 
          ? site.suitability >= 75 ? 'EXCELLENT'
            : site.suitability >= 50 ? 'GOOD'
            : site.suitability >= 30 ? 'MARGINAL'
            : site.suitability >= 15 ? 'POOR'
            : 'UNFLYABLE'
          : 'UNKNOWN'
      ) as 'EXCELLENT' | 'GOOD' | 'MARGINAL' | 'POOR' | 'UNFLYABLE' | 'UNKNOWN',
      wind: site.wind ? {
        speed: site.wind.speed,
        direction: windDegrees,
        gust: site.wind.gust,
        status: windStatus,
        trend: site.trend?.type,
        precipProbability: site.wind.precipProbability,
      } : undefined,
    };
  });

  const now = new Date();
  const isNow = selectedDate.toDateString() === now.toDateString() && selectedHour === now.getHours();

  const handleNowClick = () => {
    setSelectedDate(new Date());
    setSelectedHour(new Date().getHours());
  };

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Header */}
      <header className="z-50 border-b border-gray-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-600 shadow-md">
              <svg className="h-4.5 w-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
            <span className="text-lg font-bold text-gray-900 hidden sm:block">SoarCaster</span>
          </Link>

          {/* Date & Time Selector */}
          <div className="flex items-center gap-2">
            {/* Date Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDatePicker(!showDatePicker)}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span>📅</span>
                <span>{getCurrentDateLabel()}</span>
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {showDatePicker && (
                <div className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-200 p-2 z-50">
                  {dateOptions.map((date, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setSelectedDate(date);
                        setShowDatePicker(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                        date.toDateString() === selectedDate.toDateString()
                          ? 'bg-sky-100 text-sky-700 font-medium'
                          : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      {getDateLabel(date, i)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Time Selector */}
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5">
              <button
                onClick={() => setSelectedHour(Math.max(6, selectedHour - 1))}
                className="p-1 rounded hover:bg-gray-100 text-gray-400"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="w-12 text-center font-semibold text-gray-900 text-sm">
                {selectedHour.toString().padStart(2, '0')}:00
              </span>
              <button
                onClick={() => setSelectedHour(Math.min(20, selectedHour + 1))}
                className="p-1 rounded hover:bg-gray-100 text-gray-400"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Now button */}
            {!isNow && (
              <button
                onClick={handleNowClick}
                className="px-3 py-2 rounded-lg bg-sky-500 text-white text-sm font-medium hover:bg-sky-600"
              >
                Now
              </button>
            )}
          </div>

          {/* Nav */}
          <nav className="flex items-center rounded-full bg-gray-100 p-1">
            <Link href="/dashboard" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              <span className="hidden sm:inline">Map</span>
            </span>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Site List */}
        <aside className={`${showList ? 'w-96' : 'w-0'} flex-shrink-0 overflow-hidden transition-all duration-300 border-r border-gray-200 bg-white`}>
          <div className="h-full flex flex-col">
            {/* Sidebar Header */}
            <div className="px-4 py-4 border-b border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-semibold text-gray-900">All Sites</h2>
                <span className="text-sm text-gray-400">{sites.length} sites</span>
              </div>
              
              {!isNow && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs text-amber-700">
                    Forecast: <strong>{getCurrentDateLabel()}</strong> at <strong>{selectedHour}:00</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Site List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {safeSites.sort((a, b) => (b.suitability || 0) - (a.suitability || 0)).map((site) => {
                    const style = site.suitability ? getScoreStyle(site.suitability) : null;
                    const isSelected = selectedSite?.id === site.id;
                    const hasRain = site.wind?.precipProbability && site.wind.precipProbability > 30;
                    
                    return (
                      <button
                        key={site.id}
                        onClick={() => setSelectedSite(site)}
                        className={`w-full text-left px-4 py-3.5 transition-all hover:bg-gray-50 ${
                          isSelected ? 'bg-sky-50 border-l-3 border-l-sky-500' : 'border-l-3 border-l-transparent'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              {style && (
                                <span className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${style.dot}`} />
                              )}
                              <h3 className="font-semibold text-gray-900 truncate">{site.name}</h3>
                              {hasRain && (
                                <span className="text-blue-500 text-xs flex-shrink-0" title={`${site.wind?.precipProbability}% rain chance`}>💧</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {site.siteType || 'site'} • {site.minSkill}
                              {site.driveTime && ` • ${formatDriveTime(site.driveTime)}`}
                            </p>
                            {site.wind && (
                              <div className="flex items-center gap-2 mt-1.5">
                                <p className="text-xs text-gray-600 font-medium">
                                  💨 {toKnots(site.wind.speed)} kt {site.wind.direction}
                                  {site.wind.gust > site.wind.speed * 1.3 && (
                                    <span className="text-amber-600 ml-1">G{toKnots(site.wind.gust)}</span>
                                  )}
                                </p>
                                {site.wind.precipProbability !== undefined && site.wind.precipProbability > 0 && (
                                  <span className={`text-xs px-1.5 py-0.5 rounded ${
                                    site.wind.precipProbability > 50 ? 'bg-blue-100 text-blue-700' :
                                    site.wind.precipProbability > 20 ? 'bg-sky-100 text-sky-600' :
                                    'bg-gray-100 text-gray-500'
                                  }`}>
                                    💧{site.wind.precipProbability}%
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          
                          {site.suitability !== undefined && style && (
                            <div className={`flex flex-col items-center rounded-lg px-2.5 py-1.5 ${style.bg} ${style.border} border min-w-[52px]`}>
                              <span className={`text-lg font-bold ${style.text}`}>{site.suitability}</span>
                              <span className={`text-[9px] uppercase font-medium ${style.text} opacity-80`}>{style.label}</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Toggle List Button */}
        <button
          onClick={() => setShowList(!showList)}
          className="absolute top-1/2 -translate-y-1/2 z-40 rounded-r-lg bg-white border border-l-0 border-gray-200 p-2 shadow-md hover:bg-gray-50 transition-colors"
          style={{ left: showList ? '384px' : '0' }}
        >
          <svg 
            className={`w-4 h-4 text-gray-600 transition-transform ${showList ? '' : 'rotate-180'}`} 
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Map */}
        <div className="flex-1 relative">
          <SiteMap
            sites={mapSites}
            selectedSiteId={selectedSite?.id || null}
            onSiteClick={(site) => {
              const fullSite = safeSites.find(s => s.id === site.id);
              if (fullSite) setSelectedSite(fullSite);
            }}
            initialCenter={[150.5, -33.5]}
            initialZoom={7}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
}
