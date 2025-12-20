'use client';

/**
 * SiteMap V2 - Rebuilt with GeoJSON layers for stability
 * Uses Mapbox's native data-driven styling instead of DOM markers
 * 
 * ARCHITECTURE:
 * - Single GeoJSON source with all site data
 * - Circle layer for markers (GPU-rendered)
 * - Symbol layer for labels (GPU-rendered)
 * - Selection ring layer with filter
 * - All updates via setData() - no DOM manipulation
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { cn } from '@/lib/utils';

// ===========================================
// CONFIGURATION
// ===========================================

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
if (MAPBOX_TOKEN) {
  mapboxgl.accessToken = MAPBOX_TOKEN;
}

const SOURCE_ID = 'sites-source';
const LAYER_ID = 'sites-layer';
const LABEL_LAYER_ID = 'sites-labels';
const SELECTED_LAYER_ID = 'sites-selected';
const RAIN_LAYER_ID = 'rain-indicators';

const DEFAULT_CENTER: [number, number] = [151.0, -33.5]; // NSW, Australia

// ===========================================
// TYPES
// ===========================================

export interface SiteWindData {
  speed: number;
  direction: number;
  gust: number;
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
  selectedSiteId?: string | null;
}

// ===========================================
// COLOR SCHEMES
// ===========================================

const STATUS_COLORS: Record<string, string> = {
  EXCELLENT: '#10b981',
  GOOD: '#84cc16',
  MARGINAL: '#f59e0b',
  POOR: '#f97316',
  UNFLYABLE: '#ef4444',
  UNKNOWN: '#6b7280',
};

const WIND_STATUS_COLORS: Record<string, string> = {
  good: '#10b981',
  marginal: '#f59e0b',
  poor: '#ef4444',
};

// ===========================================
// UTILITY FUNCTIONS
// ===========================================

function toKnots(kmh: number): number {
  return Math.round(kmh / 1.852);
}

function getCardinal(degrees: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(degrees / 22.5) % 16];
}

// ===========================================
// GEOJSON CONVERSION
// ===========================================

function sitesToGeoJSON(sites: MapSite[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: sites.map(site => ({
      type: 'Feature' as const,
      id: site.id,
      geometry: {
        type: 'Point' as const,
        coordinates: [site.longitude, site.latitude],
      },
      properties: {
        id: site.id,
        name: site.name,
        slug: site.slug,
        elevation: site.elevation,
        score: site.flyabilityScore ?? 0,
        status: site.flyabilityStatus,
        color: site.wind 
          ? WIND_STATUS_COLORS[site.wind.status] 
          : STATUS_COLORS[site.flyabilityStatus],
        windSpeed: site.wind?.speed ?? 0,
        windSpeedKt: site.wind ? toKnots(site.wind.speed) : 0,
        windDirection: site.wind?.direction ?? 0,
        windCardinal: site.wind ? getCardinal(site.wind.direction) : '',
        windGust: site.wind?.gust ?? 0,
        windGustKt: site.wind ? toKnots(site.wind.gust) : 0,
        windStatus: site.wind?.status ?? 'marginal',
        rainChance: site.wind?.precipProbability ?? 0,
        directions: site.directions?.join(', ') ?? '',
        label: site.wind 
          ? `${toKnots(site.wind.speed)} ${getCardinal(site.wind.direction)}`
          : `${site.flyabilityScore ?? '?'}`,
      },
    })),
  };
}

// ===========================================
// LAYER DEFINITIONS (reusable)
// ===========================================

function getLayerDefinitions(selectedSiteId: string | null) {
  return {
    circles: {
      id: LAYER_ID,
      type: 'circle' as const,
      source: SOURCE_ID,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 14, 10, 20, 14, 26],
        'circle-color': ['get', 'color'],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 3,
        'circle-opacity': 0.95,
      },
    },
    labels: {
      id: LABEL_LAYER_ID,
      type: 'symbol' as const,
      source: SOURCE_ID,
      layout: {
        'text-field': ['get', 'label'],
        'text-font': ['DIN Pro Bold', 'Arial Unicode MS Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 6, 11, 10, 13, 14, 15],
        'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
      paint: {
        'text-color': '#ffffff',
        'text-halo-color': 'rgba(0,0,0,0.4)',
        'text-halo-width': 1,
      },
    },
    selection: {
      id: SELECTED_LAYER_ID,
      type: 'circle' as const,
      source: SOURCE_ID,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 20, 10, 28, 14, 36],
        'circle-color': 'transparent',
        'circle-stroke-color': '#0ea5e9',
        'circle-stroke-width': 4,
      },
      filter: ['==', ['get', 'id'], selectedSiteId || ''],
    },
    rain: {
      id: RAIN_LAYER_ID,
      type: 'symbol' as const,
      source: SOURCE_ID,
      filter: ['>', ['get', 'rainChance'], 30],
      layout: {
        'text-field': '💧',
        'text-size': 16,
        'text-offset': [1.8, -1.8],
        'text-allow-overlap': true,
      },
    },
  };
}

// ===========================================
// POPUP HTML GENERATOR
// ===========================================

function createPopupHTML(site: MapSite): string {
  const hasWind = site.wind && site.wind.speed > 0;
  const windColor = site.wind ? WIND_STATUS_COLORS[site.wind.status] : '#6b7280';
  const scoreColor = STATUS_COLORS[site.flyabilityStatus];
  const rainChance = site.wind?.precipProbability ?? 0;

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;min-width:260px;max-width:300px;">
      <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
        <div>
          <h3 style="margin:0;font-size:17px;font-weight:700;color:#111;">${site.name}</h3>
          <p style="margin:4px 0 0;font-size:12px;color:#666;">
            ${site.elevation ? `${site.elevation}m` : ''}
            ${site.directions?.length ? ` • Works in: ${site.directions.slice(0, 4).join(', ')}` : ''}
          </p>
        </div>
        <div style="background:${scoreColor};color:white;padding:8px 14px;border-radius:12px;font-weight:700;font-size:20px;min-width:45px;text-align:center;">
          ${site.flyabilityScore ?? '?'}
        </div>
      </div>
      
      ${hasWind ? `
        <div style="background:${windColor}15;border:1px solid ${windColor}40;border-radius:12px;padding:14px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-around;text-align:center;">
            <div>
              <div style="font-size:22px;font-weight:700;color:#111;">${toKnots(site.wind!.speed)}</div>
              <div style="font-size:10px;color:#666;text-transform:uppercase;font-weight:600;">knots</div>
            </div>
            <div style="width:1px;background:#e5e7eb;margin:0 8px;"></div>
            <div>
              <div style="font-size:22px;font-weight:700;color:#111;">${getCardinal(site.wind!.direction)}</div>
              <div style="font-size:10px;color:#666;text-transform:uppercase;font-weight:600;">direction</div>
            </div>
            <div style="width:1px;background:#e5e7eb;margin:0 8px;"></div>
            <div>
              <div style="font-size:22px;font-weight:700;color:#111;">G${toKnots(site.wind!.gust)}</div>
              <div style="font-size:10px;color:#666;text-transform:uppercase;font-weight:600;">gusts</div>
            </div>
          </div>
        </div>
      ` : ''}

      ${rainChance > 0 ? `
        <div style="background:${rainChance > 50 ? '#fef2f2' : rainChance > 20 ? '#fffbeb' : '#f0fdf4'};border:1px solid ${rainChance > 50 ? '#fecaca' : rainChance > 20 ? '#fde68a' : '#bbf7d0'};border-radius:10px;padding:10px 14px;margin-bottom:12px;display:flex;align-items:center;gap:10px;">
          <span style="font-size:18px;">💧</span>
          <span style="font-size:13px;color:#555;"><strong>${rainChance}%</strong> chance of rain</span>
        </div>
      ` : ''}
      
      <div style="display:flex;gap:8px;">
        <a href="/sites/${site.slug}" 
           style="flex:1;display:flex;align-items:center;justify-content:center;background:#0ea5e9;color:white;padding:12px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
          View Details →
        </a>
        <a href="https://www.windy.com/?${site.latitude},${site.longitude},12" 
           target="_blank"
           style="display:flex;align-items:center;justify-content:center;width:48px;background:#f1f5f9;border-radius:10px;text-decoration:none;font-size:18px;"
           title="Open in Windy">
          🌬️
        </a>
      </div>
    </div>
  `;
}

// ===========================================
// MAIN COMPONENT
// ===========================================

export function SiteMapV2({
  sites,
  onSiteClick,
  className,
  initialCenter,
  initialZoom = 8,
  selectedSiteId,
}: SiteMapProps) {
  // Refs
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const popup = useRef<mapboxgl.Popup | null>(null);
  
  // State
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [show3D, setShow3D] = useState(false);
  const [mapStyle, setMapStyle] = useState<'outdoors' | 'satellite'>('outdoors');

  // Memoize GeoJSON to prevent unnecessary recalculations
  const geoJSON = useMemo(() => sitesToGeoJSON(sites), [sites]);

  // Store sites in a ref for use in callbacks without re-attaching event handlers
  const sitesRef = useRef(sites);
  sitesRef.current = sites;

  // Store callbacks in refs to avoid re-attaching event handlers
  const onSiteClickRef = useRef(onSiteClick);
  onSiteClickRef.current = onSiteClick;

  // ===========================================
  // POPUP DISPLAY
  // ===========================================

  const showPopup = useCallback((site: MapSite) => {
    if (!map.current) return;

    // Remove existing popup
    popup.current?.remove();

    // Create and show new popup
    popup.current = new mapboxgl.Popup({
      offset: 25,
      closeButton: true,
      maxWidth: '340px',
      className: 'site-popup',
    })
      .setLngLat([site.longitude, site.latitude])
      .setHTML(createPopupHTML(site))
      .addTo(map.current);
  }, []); // No dependencies - uses only the site parameter

  // ===========================================
  // MAP INITIALIZATION (runs once)
  // ===========================================

  useEffect(() => {
    if (!mapContainer.current || map.current) return;
    
    if (!MAPBOX_TOKEN) {
      setMapError('Map configuration missing');
      return;
    }

    try {
      // Create map instance
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12',
        center: initialCenter || DEFAULT_CENTER,
        zoom: initialZoom,
        pitch: 0,
        antialias: true,
      });

      // Add controls
      map.current.addControl(
        new mapboxgl.NavigationControl({ visualizePitch: true }),
        'top-right'
      );

      map.current.addControl(
        new mapboxgl.ScaleControl({ maxWidth: 100, unit: 'metric' }),
        'bottom-left'
      );

      // Setup on map load
      map.current.on('load', () => {
        if (!map.current) return;
        
        // Add empty GeoJSON source
        map.current.addSource(SOURCE_ID, {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        // Add all layers
        const layers = getLayerDefinitions(null);
        map.current.addLayer(layers.circles as mapboxgl.CircleLayerSpecification);
        map.current.addLayer(layers.labels as mapboxgl.SymbolLayerSpecification);
        map.current.addLayer(layers.selection as mapboxgl.CircleLayerSpecification);
        map.current.addLayer(layers.rain as mapboxgl.SymbolLayerSpecification);

        // Setup click handlers (using refs to avoid re-attaching)
        const handleClick = (e: mapboxgl.MapLayerMouseEvent) => {
          const features = e.features;
          if (!features?.length) return;

          const siteId = features[0].properties?.id;
          const site = sitesRef.current.find(s => s.id === siteId);
          
          if (site) {
            showPopup(site);
            onSiteClickRef.current?.(site);
          }
        };

        const handleMouseEnter = () => {
          if (map.current) map.current.getCanvas().style.cursor = 'pointer';
        };

        const handleMouseLeave = () => {
          if (map.current) map.current.getCanvas().style.cursor = '';
        };

        // Attach event listeners
        map.current.on('click', LAYER_ID, handleClick);
        map.current.on('click', LABEL_LAYER_ID, handleClick);
        map.current.on('mouseenter', LAYER_ID, handleMouseEnter);
        map.current.on('mouseleave', LAYER_ID, handleMouseLeave);

        setMapLoaded(true);
      });

      map.current.on('error', (e) => {
        console.error('[SiteMap] Error:', e);
      });

    } catch (err) {
      console.error('[SiteMap] Init error:', err);
      setMapError('Failed to initialize map');
    }

    // Cleanup on unmount
    return () => {
      popup.current?.remove();
      map.current?.remove();
      map.current = null;
    };
  }, []); // Empty deps - only run once

  // ===========================================
  // DATA UPDATES
  // ===========================================

  // Update GeoJSON data when sites change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const source = map.current.getSource(SOURCE_ID) as mapboxgl.GeoJSONSource;
    if (source) {
      source.setData(geoJSON);
    }
  }, [geoJSON, mapLoaded]);

  // ===========================================
  // SELECTION UPDATES
  // ===========================================

  // Update selection filter when selectedSiteId changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    if (map.current.getLayer(SELECTED_LAYER_ID)) {
      map.current.setFilter(SELECTED_LAYER_ID, ['==', ['get', 'id'], selectedSiteId || '']);
    }
  }, [selectedSiteId, mapLoaded]);

  // Fly to selected site
  useEffect(() => {
    if (!map.current || !mapLoaded || !selectedSiteId) return;

    const site = sitesRef.current.find(s => s.id === selectedSiteId);
    if (site) {
      map.current.flyTo({
        center: [site.longitude, site.latitude],
        zoom: 11,
        duration: 800,
      });

      // Show popup after fly animation completes
      const timeoutId = setTimeout(() => {
        if (site) showPopup(site);
      }, 850);

      return () => clearTimeout(timeoutId);
    }
  }, [selectedSiteId, mapLoaded, showPopup]);

  // ===========================================
  // CONTROL FUNCTIONS
  // ===========================================

  // Toggle 3D terrain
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
      map.current.easeTo({ pitch: 60, duration: 1000 });
    } else {
      map.current.setTerrain(null);
      map.current.easeTo({ pitch: 0, duration: 1000 });
    }
  }, [show3D, mapLoaded]);

  // Toggle map style (with layer restoration)
  const toggleStyle = useCallback(() => {
    if (!map.current) return;
    
    const newStyle = mapStyle === 'outdoors' ? 'satellite' : 'outdoors';
    setMapStyle(newStyle);
    
    // Store current state before style change
    const currentGeoJSON = geoJSON;
    const currentSelectedId = selectedSiteId;
    
    // Re-add layers after style loads
    map.current.once('style.load', () => {
      if (!map.current) return;
      
      // Re-add source
      map.current.addSource(SOURCE_ID, { type: 'geojson', data: currentGeoJSON });

      // Re-add all layers
      const layers = getLayerDefinitions(currentSelectedId || null);
      map.current.addLayer(layers.circles as mapboxgl.CircleLayerSpecification);
      map.current.addLayer(layers.labels as mapboxgl.SymbolLayerSpecification);
      map.current.addLayer(layers.selection as mapboxgl.CircleLayerSpecification);
      map.current.addLayer(layers.rain as mapboxgl.SymbolLayerSpecification);
    });

    // Change style (this removes all layers)
    map.current.setStyle(
      newStyle === 'outdoors'
        ? 'mapbox://styles/mapbox/outdoors-v12'
        : 'mapbox://styles/mapbox/satellite-streets-v12'
    );
  }, [mapStyle, geoJSON, selectedSiteId]);

  // Fit map to show all sites
  const fitToSites = useCallback(() => {
    if (!map.current || sites.length === 0) return;

    const bounds = new mapboxgl.LngLatBounds();
    sites.forEach(site => bounds.extend([site.longitude, site.latitude]));
    
    map.current.fitBounds(bounds, {
      padding: { top: 80, bottom: 80, left: 350, right: 80 },
      maxZoom: 10,
      duration: 800,
    });
  }, [sites]);

  // Open current view in Windy
  const openInWindy = useCallback(() => {
    if (!map.current) return;
    const center = map.current.getCenter();
    const zoom = Math.round(map.current.getZoom());
    window.open(`https://www.windy.com/?${center.lat.toFixed(3)},${center.lng.toFixed(3)},${zoom}`, '_blank');
  }, []);

  // ===========================================
  // INITIAL FIT TO SITES
  // ===========================================

  useEffect(() => {
    if (mapLoaded && sites.length > 0 && !initialCenter && !selectedSiteId) {
      const timeoutId = setTimeout(fitToSites, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [mapLoaded, sites.length, initialCenter, selectedSiteId, fitToSites]);

  // ===========================================
  // RENDER
  // ===========================================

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
      {/* Map container */}
      <div ref={mapContainer} className="h-full w-full" />

      {/* Loading overlay */}
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100/80 z-20">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-sky-200 border-t-sky-500" />
            <span className="text-sm text-gray-500">Loading map...</span>
          </div>
        </div>
      )}

      {/* Control buttons */}
      <div className="absolute left-4 top-4 flex flex-col gap-1.5 z-10">
        <button
          onClick={toggle3D}
          className={cn(
            'flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold transition-all hover:bg-white',
            show3D && 'ring-2 ring-sky-500 text-sky-600'
          )}
          aria-label="Toggle 3D terrain"
        >
          🏔️ 3D
        </button>

        <button
          onClick={toggleStyle}
          className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold hover:bg-white"
          aria-label="Toggle satellite view"
        >
          🛰️ {mapStyle === 'outdoors' ? 'Satellite' : 'Map'}
        </button>

        <button
          onClick={fitToSites}
          className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold hover:bg-white"
          aria-label="Fit map to all sites"
        >
          📍 Fit All
        </button>

        <div className="h-px bg-gray-300 my-1 mx-2" />

        <button
          onClick={openInWindy}
          className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white/95 backdrop-blur shadow-md text-xs font-semibold hover:bg-white"
          aria-label="Open in Windy"
        >
          🌬️ Windy
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-6 right-4 bg-white/95 backdrop-blur rounded-xl shadow-lg p-3 w-44 z-10">
        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Wind Status
        </h4>
        <div className="space-y-1.5">
          {[
            { label: 'Good for site', color: WIND_STATUS_COLORS.good },
            { label: 'Marginal', color: WIND_STATUS_COLORS.marginal },
            { label: 'Wrong direction', color: WIND_STATUS_COLORS.poor },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-2">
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
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex items-center gap-2 text-[11px] text-gray-600">
            <span>💧</span>
            <span>Rain chance &gt;30%</span>
          </div>
        </div>
        <p className="text-[9px] text-gray-400 mt-2">
          Speed in knots • Direction shown
        </p>
      </div>
    </div>
  );
}

export default SiteMapV2;
