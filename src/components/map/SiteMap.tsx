'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { cn } from '@/lib/utils';

// Set mapbox token - check if it's available
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
if (MAPBOX_TOKEN) {
  mapboxgl.accessToken = MAPBOX_TOKEN;
} else {
  console.warn('[SiteMap] NEXT_PUBLIC_MAPBOX_TOKEN is not set');
}

export interface SiteWindData {
  speed: number;        // km/h
  direction: number;    // degrees
  gust: number;         // km/h
  status: 'good' | 'marginal' | 'poor';
  trend?: 'building' | 'steady' | 'dropping';
  precipProbability?: number;
}

export interface MapSite {
  id: string;
  name: string;
  slug: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
  directions?: string[];
  flyabilityScore: number | null;
  flyabilityStatus: 'EXCELLENT' | 'GOOD' | 'MARGINAL' | 'POOR' | 'UNFLYABLE' | 'UNKNOWN';
  wind?: SiteWindData;
}

interface SiteMapProps {
  sites: MapSite[];
  onSiteClick?: (site: MapSite) => void;
  className?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
  selectedHour?: number;
  selectedDate?: Date;
  selectedSiteId?: string | null;  // When set, flies to this site and shows popup
}

const WIND_STATUS_COLORS = {
  good: '#10b981',      // emerald
  marginal: '#f59e0b',  // amber
  poor: '#ef4444',      // red
};

const SCORE_COLORS = {
  EXCELLENT: '#10b981',
  GOOD: '#84cc16',
  MARGINAL: '#f59e0b',
  POOR: '#f97316',
  UNFLYABLE: '#ef4444',
  UNKNOWN: '#6b7280',
};

// Convert km/h to knots
function toKnots(kmh: number): number {
  return Math.round(kmh / 1.852);
}

// Get cardinal direction from degrees
function getCardinal(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(degrees / 45) % 8];
}

// Get trend arrow
function getTrendArrow(trend?: string): string {
  if (trend === 'building') return '↑';
  if (trend === 'dropping') return '↓';
  return '';
}

export function SiteMap({
  sites,
  onSiteClick,
  className,
  initialCenter,
  initialZoom = 8,
  selectedHour,
  selectedDate,
  selectedSiteId,
}: SiteMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const activePopupSiteId = useRef<string | null>(null);
  
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [show3D, setShow3D] = useState(false);
  const [mapStyle, setMapStyle] = useState<'outdoors' | 'satellite'>('outdoors');
  const [showRadar, setShowRadar] = useState(false);
  const [radarTimestamp, setRadarTimestamp] = useState<string | null>(null);

  const defaultCenter: [number, number] = [151.0, -33.5];

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;
    
    // Check for token
    if (!MAPBOX_TOKEN) {
      setMapError('Map configuration missing. Please check settings.');
      return;
    }

    try {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12',
        center: initialCenter || defaultCenter,
        zoom: initialZoom,
        pitch: 0,
        antialias: true,
      });

      map.current.addControl(
        new mapboxgl.NavigationControl({ visualizePitch: true }),
        'top-right'
      );

      map.current.addControl(
        new mapboxgl.ScaleControl({ maxWidth: 100, unit: 'metric' }),
        'bottom-left'
      );

      map.current.on('load', () => {
        setMapLoaded(true);
      });
      
      map.current.on('error', (e) => {
        console.error('[SiteMap] Map error:', e);
        setMapError('Failed to load map. Please try again.');
      });
    } catch (err) {
      console.error('[SiteMap] Failed to initialize map:', err);
      setMapError('Failed to initialize map.');
    }

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [initialCenter, initialZoom]);

  // Create marker element
  const createMarkerElement = useCallback((site: MapSite): HTMLDivElement => {
    const el = document.createElement('div');
    el.className = 'site-marker';
    
    const hasWind = site.wind && site.wind.speed > 0;
    const windStatus = site.wind?.status || 'marginal';
    const bgColor = hasWind ? WIND_STATUS_COLORS[windStatus] : SCORE_COLORS[site.flyabilityStatus];
    
    const speedKt = hasWind ? toKnots(site.wind!.speed) : null;
    const direction = hasWind ? getCardinal(site.wind!.direction) : null;
    const trend = hasWind ? getTrendArrow(site.wind?.trend) : '';
    const score = site.flyabilityScore ?? '?';
    const arrowRotation = hasWind ? site.wind!.direction : 0;
    
    // Rain indicator
    const hasRain = site.wind?.precipProbability && site.wind.precipProbability > 30;
    const rainIcon = hasRain ? '💧' : '';
    
    el.innerHTML = `
      <div style="
        display: flex;
        align-items: center;
        gap: 4px;
        background: ${bgColor};
        color: white;
        padding: 5px 10px;
        border-radius: 16px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 12px;
        font-weight: 600;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3), 0 0 0 2px rgba(255,255,255,0.9);
        white-space: nowrap;
        cursor: pointer;
        transition: transform 0.15s ease, box-shadow 0.15s ease;
      ">
        ${hasWind ? `
          <span>${speedKt}</span>
          <span style="opacity:0.85;font-weight:500;">${direction}</span>
          <svg width="10" height="10" viewBox="0 0 24 24" style="transform:rotate(${arrowRotation}deg);">
            <path d="M12 4L12 20M12 20L6 14M12 20L18 14" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>
          </svg>
          ${trend ? `<span style="font-size:10px;">${trend}</span>` : ''}
          ${rainIcon}
        ` : `
          <span>${score}</span>
        `}
      </div>
    `;
    
    // Hover effect
    el.addEventListener('mouseenter', () => {
      const inner = el.firstElementChild as HTMLElement;
      if (inner) {
        inner.style.transform = 'scale(1.1)';
        inner.style.boxShadow = '0 4px 12px rgba(0,0,0,0.35), 0 0 0 3px rgba(255,255,255,1)';
      }
    });
    
    el.addEventListener('mouseleave', () => {
      const inner = el.firstElementChild as HTMLElement;
      if (inner) {
        inner.style.transform = 'scale(1)';
        inner.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3), 0 0 0 2px rgba(255,255,255,0.9)';
      }
    });
    
    return el;
  }, []);

  // Create popup content
  const createPopupContent = useCallback((site: MapSite): string => {
    const hasWind = site.wind && site.wind.speed > 0;
    const scoreColor = SCORE_COLORS[site.flyabilityStatus];
    const windColor = site.wind ? WIND_STATUS_COLORS[site.wind.status] : '#gray';
    
    return `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;width:280px;">
        <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:700;color:#111;">${site.name}</h3>
            <p style="margin:3px 0 0;font-size:11px;color:#666;">
              ${site.elevation ? `${site.elevation}m` : ''}
              ${site.directions?.length ? ` • Best: ${site.directions.slice(0, 3).join(', ')}` : ''}
            </p>
          </div>
          <div style="background:${scoreColor};color:white;padding:6px 12px;border-radius:12px;font-weight:700;font-size:18px;">
            ${site.flyabilityScore ?? '?'}
          </div>
        </div>
        
        ${hasWind ? `
          <div style="background:${windColor}15;border:1px solid ${windColor}40;border-radius:10px;padding:12px;margin-bottom:12px;">
            <div style="display:flex;justify-content:space-around;text-align:center;">
              <div>
                <div style="font-size:22px;font-weight:700;color:#111;">${toKnots(site.wind!.speed)}</div>
                <div style="font-size:10px;color:#666;text-transform:uppercase;font-weight:600;">knots</div>
              </div>
              <div style="width:1px;background:#e5e7eb;"></div>
              <div>
                <div style="font-size:22px;font-weight:700;color:#111;">${getCardinal(site.wind!.direction)}</div>
                <div style="font-size:10px;color:#666;text-transform:uppercase;font-weight:600;">direction</div>
              </div>
              <div style="width:1px;background:#e5e7eb;"></div>
              <div>
                <div style="font-size:22px;font-weight:700;color:#111;">${toKnots(site.wind!.gust)}</div>
                <div style="font-size:10px;color:#666;text-transform:uppercase;font-weight:600;">gusts</div>
              </div>
            </div>
            ${site.wind?.precipProbability && site.wind.precipProbability > 20 ? `
              <div style="margin-top:10px;padding-top:8px;border-top:1px solid ${windColor}30;font-size:12px;color:#666;text-align:center;">
                💧 ${site.wind.precipProbability}% chance of rain
              </div>
            ` : ''}
          </div>
        ` : ''}
        
        <div style="display:flex;gap:6px;">
          <a href="/sites/${site.slug}" 
             style="flex:1;display:flex;align-items:center;justify-content:center;background:#0ea5e9;color:white;padding:10px;border-radius:8px;text-decoration:none;font-weight:600;font-size:13px;">
            Full Details →
          </a>
          <a href="https://www.windy.com/?${site.latitude},${site.longitude},12" 
             target="_blank"
             style="display:flex;align-items:center;justify-content:center;width:42px;background:#f1f5f9;border-radius:8px;text-decoration:none;font-size:18px;"
             title="View in Windy">
            🌬️
          </a>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}" 
             target="_blank"
             style="display:flex;align-items:center;justify-content:center;width:42px;background:#f1f5f9;border-radius:8px;text-decoration:none;font-size:16px;"
             title="Get directions">
            📍
          </a>
        </div>
      </div>
    `;
  }, []);

  // Update markers when sites change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Track which sites we've processed
    const currentSiteIds = new Set(sites.map(s => s.id));
    
    // Remove markers for sites that no longer exist
    markersRef.current.forEach((marker, siteId) => {
      if (!currentSiteIds.has(siteId)) {
        marker.remove();
        markersRef.current.delete(siteId);
      }
    });

    // Update or create markers
    sites.forEach(site => {
      const existingMarker = markersRef.current.get(site.id);
      
      if (existingMarker) {
        // Remove old marker completely and create new one
        // This is more reliable than trying to update in place
        existingMarker.remove();
        markersRef.current.delete(site.id);
      }
      
      // Create marker element
      const el = createMarkerElement(site);
      
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        activePopupSiteId.current = site.id;
        
        popupRef.current?.remove();
        popupRef.current = new mapboxgl.Popup({
          offset: 15,
          closeButton: true,
          maxWidth: '320px',
        })
          .setLngLat([site.longitude, site.latitude])
          .setHTML(createPopupContent(site))
          .addTo(map.current!);
        
        onSiteClick?.(site);
      });

      const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
        .setLngLat([site.longitude, site.latitude])
        .addTo(map.current!);

      markersRef.current.set(site.id, marker);
    });
  }, [sites, mapLoaded, createMarkerElement, createPopupContent, onSiteClick]);

  // Check if viewing forecast (not live)
  const isLiveView = useMemo(() => {
    if (!selectedDate || !selectedHour) return true;
    const now = new Date();
    return selectedDate.toDateString() === now.toDateString() && 
           Math.abs(selectedHour - now.getHours()) <= 1;
  }, [selectedDate, selectedHour]);

  // Toggle radar
  const toggleRadar = useCallback(async () => {
    if (!map.current || !mapLoaded) return;

    const layerId = 'weather-radar';
    
    if (showRadar) {
      if (map.current.getLayer(layerId)) map.current.removeLayer(layerId);
      if (map.current.getSource(layerId)) map.current.removeSource(layerId);
      setShowRadar(false);
      setRadarTimestamp(null);
      return;
    }

    try {
      const response = await fetch('https://api.rainviewer.com/public/weather-maps.json');
      const data = await response.json();
      
      if (!data.radar?.past?.length) return;
      
      const latestRadar = data.radar.past[data.radar.past.length - 1];
      const timestamp = new Date(latestRadar.time * 1000).toLocaleTimeString('en-AU', {
        hour: '2-digit',
        minute: '2-digit',
      });
      
      if (map.current.getSource(layerId)) {
        (map.current.getSource(layerId) as mapboxgl.RasterSource).setTiles([
          `https://tilecache.rainviewer.com${latestRadar.path}/256/{z}/{x}/{y}/6/1_1.png`
        ]);
      } else {
        map.current.addSource(layerId, {
          type: 'raster',
          tiles: [`https://tilecache.rainviewer.com${latestRadar.path}/256/{z}/{x}/{y}/6/1_1.png`],
          tileSize: 256,
        });
        
        // Find first symbol layer to insert radar below labels
        const layers = map.current.getStyle().layers;
        let firstSymbolId: string | undefined;
        for (const layer of layers || []) {
          if (layer.type === 'symbol') {
            firstSymbolId = layer.id;
            break;
          }
        }
        
        map.current.addLayer({
          id: layerId,
          type: 'raster',
          source: layerId,
          paint: { 'raster-opacity': 0.6 },
        }, firstSymbolId); // Insert below symbols/labels
      }
      
      setShowRadar(true);
      setRadarTimestamp(timestamp);
    } catch (err) {
      console.error('Failed to load radar:', err);
    }
  }, [showRadar, mapLoaded]);

  // Toggle 3D
  const toggle3D = useCallback(() => {
    if (!map.current || !mapLoaded) return;

    const newShow3D = !show3D;
    setShow3D(newShow3D);

    if (newShow3D) {
      if (!map.current.getSource('mapbox-dem')) {
        map.current.addSource('mapbox-dem', {
          type: 'raster-dem',
          url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
          tileSize: 512,
          maxzoom: 14,
        });
      }
      map.current.setTerrain({ source: 'mapbox-dem', exaggeration: 1.5 });
      map.current.easeTo({ pitch: 45, duration: 1000 });
    } else {
      map.current.setTerrain(null);
      map.current.easeTo({ pitch: 0, duration: 1000 });
    }
  }, [show3D, mapLoaded]);

  // Toggle style
  const toggleStyle = useCallback(() => {
    if (!map.current) return;
    
    const newStyle = mapStyle === 'outdoors' ? 'satellite' : 'outdoors';
    setMapStyle(newStyle);
    
    map.current.setStyle(
      newStyle === 'outdoors'
        ? 'mapbox://styles/mapbox/outdoors-v12'
        : 'mapbox://styles/mapbox/satellite-streets-v12'
    );
  }, [mapStyle]);

  // Fit to sites
  const fitToSites = useCallback(() => {
    if (!map.current || sites.length === 0) return;

    const bounds = new mapboxgl.LngLatBounds();
    sites.forEach(site => bounds.extend([site.longitude, site.latitude]));
    
    map.current.fitBounds(bounds, {
      padding: { top: 80, bottom: 100, left: 380, right: 80 },
      maxZoom: 10,
    });
  }, [sites]);

  // Open Windy
  const openInWindy = useCallback(() => {
    if (!map.current) return;
    const center = map.current.getCenter();
    const zoom = Math.round(map.current.getZoom());
    window.open(`https://www.windy.com/?${center.lat.toFixed(3)},${center.lng.toFixed(3)},${zoom}`, '_blank');
  }, []);

  // Initial fit
  useEffect(() => {
    if (mapLoaded && sites.length > 0 && !initialCenter) {
      setTimeout(() => fitToSites(), 100);
    }
  }, [mapLoaded, sites.length]);

  // Fly to selected site when selectedSiteId changes
  useEffect(() => {
    if (!map.current || !mapLoaded || !selectedSiteId) return;
    
    const site = sites.find(s => s.id === selectedSiteId);
    if (!site) return;
    
    // Fly to the site
    map.current.flyTo({
      center: [site.longitude, site.latitude],
      zoom: 11,
      duration: 1000,
    });
    
    // Show popup after flying
    setTimeout(() => {
      if (!map.current) return;
      
      activePopupSiteId.current = site.id;
      popupRef.current?.remove();
      popupRef.current = new mapboxgl.Popup({
        offset: 15,
        closeButton: true,
        maxWidth: '320px',
      })
        .setLngLat([site.longitude, site.latitude])
        .setHTML(createPopupContent(site))
        .addTo(map.current);
    }, 1000);
  }, [selectedSiteId, mapLoaded, sites, createPopupContent]);

  // Error state
  if (mapError) {
    return (
      <div className={cn('relative h-full w-full flex items-center justify-center bg-gray-100', className)}>
        <div className="text-center p-6">
          <div className="text-5xl mb-4">🗺️</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Map unavailable</h3>
          <p className="text-gray-500 text-sm">{mapError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative h-full w-full', className)}>
      <div ref={mapContainer} className="h-full w-full" />

      {/* Controls */}
      <div className="absolute left-4 top-4 flex flex-col gap-1.5">
        <button
          onClick={toggle3D}
          className={cn(
            'flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold transition-all hover:bg-white',
            show3D && 'ring-2 ring-sky-500 text-sky-600'
          )}
        >
          🏔️ 3D
        </button>

        <button
          onClick={toggleStyle}
          className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold hover:bg-white"
        >
          🛰️ {mapStyle === 'outdoors' ? 'Satellite' : 'Map'}
        </button>

        <button
          onClick={fitToSites}
          className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold hover:bg-white"
        >
          📍 Fit All
        </button>

        <div className="h-px bg-gray-300 my-1 mx-2" />

        <button
          onClick={toggleRadar}
          disabled={!isLiveView && !showRadar}
          className={cn(
            'flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold transition-all hover:bg-white',
            showRadar && 'ring-2 ring-sky-500 text-sky-600',
            !isLiveView && !showRadar && 'opacity-50 cursor-not-allowed'
          )}
          title={isLiveView ? "Shows current rain radar" : "Live radar only - switch to 'Now' to enable"}
        >
          🌧️ {isLiveView ? 'Live Rain' : 'Radar N/A'}
        </button>

        <button
          onClick={openInWindy}
          className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold hover:bg-white"
        >
          🌬️ Windy
        </button>
      </div>

      {/* Radar indicator */}
      {showRadar && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-sky-500 text-white px-4 py-2 rounded-full shadow-lg text-sm font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          Live Radar • {radarTimestamp}
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-6 right-4 bg-white/95 backdrop-blur rounded-xl shadow-lg p-3 w-44">
        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Wind Status
        </h4>
        <div className="space-y-1.5">
          {[
            { status: 'good', label: 'Good for site', color: WIND_STATUS_COLORS.good },
            { status: 'marginal', label: 'Marginal', color: WIND_STATUS_COLORS.marginal },
            { status: 'poor', label: 'Wrong direction', color: WIND_STATUS_COLORS.poor },
          ].map(item => (
            <div key={item.status} className="flex items-center gap-2">
              <div 
                className="w-12 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                style={{ background: item.color }}
              >
                8 SE
              </div>
              <span className="text-[11px] text-gray-600">{item.label}</span>
            </div>
          ))}
        </div>
        <p className="text-[9px] text-gray-400 mt-2 leading-tight">
          Speed in knots • Arrow = wind direction
        </p>
      </div>

      {/* Loading */}
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 border-[3px] border-sky-200 border-t-sky-500 rounded-full animate-spin" />
            <span className="text-sm text-gray-500">Loading map...</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default SiteMap;
