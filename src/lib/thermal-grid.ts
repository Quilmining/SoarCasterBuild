/**
 * SoarCaster NSW Thermal Grid
 * VERIFIED COORDINATES from official site guides
 * 
 * Sources:
 * - siteguide.org.au (Australian National Site Guide)
 * - Blue Mountains Soaring Club official site guide
 * - Manilla Sky Sailors
 * - Geographic verification (OpenStreetMap, Wikipedia)
 * 
 * Last Updated: December 2024
 */

export interface ThermalGridPoint {
  id: string;
  lat: number;
  lon: number;
  name: string;
  elevation: number;
  type: 'launch' | 'landing' | 'trigger' | 'corridor';
  siteGroup: string;
  description?: string;
  verified: boolean;
  source?: string;
}

export interface SiteMetadata {
  windDirections: string[];
  siteType: 'thermal' | 'coastal';
  minSkill: string;
  launchAltitude: number;
  landingAltitude: number;
  heightDiff: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// VERIFIED NSW PARAGLIDING SITES - THERMAL GRID POINTS
// ═══════════════════════════════════════════════════════════════════════════════

export const NSW_THERMAL_GRID: ThermalGridPoint[] = [
  
  // ─────────────────────────────────────────────────────────────────────────────
  // MT BLACKHEATH / BLUE MOUNTAINS
  // Source: Blue Mountains Soaring Club - https://bluemountainssoaring.club/before-you-fly/blackheath-west-site-guide/
  // ─────────────────────────────────────────────────────────────────────────────
  
  {
    id: 'blackheath-launch',
    lat: -33.64373,
    lon: 150.24487,
    name: 'Mt Blackheath West Launch',
    elevation: 1065,
    type: 'launch',
    siteGroup: 'blackheath',
    description: 'Main PG/HG launch - astroturf pad + metal ramp',
    verified: true,
    source: 'Blue Mountains Soaring Club'
  },
  {
    id: 'blackheath-lz',
    lat: -33.63226,
    lon: 150.25574,
    name: 'Kanimbla Valley LZ',
    elevation: 450,
    type: 'landing',
    siteGroup: 'blackheath',
    description: 'Primary LZ - large square paddock, private property',
    verified: true,
    source: 'siteguide.org.au'
  },
  {
    id: 'blackheath-trigger-1',
    lat: -33.6350,
    lon: 150.2400,
    name: 'Kanimbla Valley Floor',
    elevation: 400,
    type: 'trigger',
    siteGroup: 'blackheath',
    description: 'Valley floor thermal trigger',
    verified: false
  },
  {
    id: 'blackheath-trigger-2',
    lat: -33.6500,
    lon: 150.2600,
    name: 'Shipley Plateau',
    elevation: 900,
    type: 'trigger',
    siteGroup: 'blackheath',
    description: 'Plateau edge thermals',
    verified: false
  },
  
  // ─────────────────────────────────────────────────────────────────────────────
  // STANWELL PARK / BALD HILL
  // Source: siteguide.org.au + Geographic verification
  // ─────────────────────────────────────────────────────────────────────────────
  
  {
    id: 'stanwell-launch',
    lat: -34.2235,
    lon: 150.9929,
    name: 'Bald Hill Launch',
    elevation: 180,
    type: 'launch',
    siteGroup: 'stanwell-park',
    description: 'Main launch - Lawrence Hargrave Reserve',
    verified: true,
    source: 'Geographic verification (GeoYP)'
  },
  {
    id: 'stanwell-beach',
    lat: -34.2300,
    lon: 150.9870,
    name: 'Stanwell Park Beach LZ',
    elevation: 5,
    type: 'landing',
    siteGroup: 'stanwell-park',
    description: 'Primary beach landing zone',
    verified: true,
    source: 'Geographic'
  },
  {
    id: 'stanwell-escarp-n',
    lat: -34.2100,
    lon: 150.9800,
    name: 'Otford Escarpment',
    elevation: 200,
    type: 'corridor',
    siteGroup: 'stanwell-park',
    description: 'Northern ridge run to Otford',
    verified: false
  },
  {
    id: 'stanwell-escarp-s',
    lat: -34.2700,
    lon: 150.9400,
    name: 'Clifton Escarpment',
    elevation: 250,
    type: 'corridor',
    siteGroup: 'stanwell-park',
    description: 'Southern ridge run towards Wollongong',
    verified: false
  },
  
  // ─────────────────────────────────────────────────────────────────────────────
  // LONG REEF
  // Source: siteguide.org.au + Geographic verification
  // ─────────────────────────────────────────────────────────────────────────────
  
  {
    id: 'longreef-launch',
    lat: -33.7445,
    lon: 151.3215,
    name: 'Long Reef Headland',
    elevation: 40,
    type: 'launch',
    siteGroup: 'long-reef',
    description: 'Crown of headland - NE and SE launches',
    verified: true,
    source: 'Geographic verification'
  },
  {
    id: 'longreef-beach',
    lat: -33.7510,
    lon: 151.3150,
    name: 'Long Reef Beach LZ',
    elevation: 5,
    type: 'landing',
    siteGroup: 'long-reef',
    description: 'Beach landing south of headland',
    verified: true,
    source: 'Geographic'
  },
  
  // ─────────────────────────────────────────────────────────────────────────────
  // HILL 60 / PORT KEMBLA
  // Source: Wikipedia Heritage listing + siteguide.org.au
  // ─────────────────────────────────────────────────────────────────────────────
  
  {
    id: 'hill60-launch',
    lat: -34.4835,
    lon: 150.9030,
    name: 'Hill 60 Launch',
    elevation: 71,
    type: 'launch',
    siteGroup: 'hill-60',
    description: 'Hill 60 Lookout, Military Road Port Kembla',
    verified: true,
    source: 'Wikipedia/Heritage NSW'
  },
  {
    id: 'hill60-beach',
    lat: -34.4780,
    lon: 150.8950,
    name: 'Fishermans Beach LZ',
    elevation: 5,
    type: 'landing',
    siteGroup: 'hill-60',
    description: 'Beach landing below Hill 60',
    verified: true,
    source: 'Geographic'
  },
  
  // ─────────────────────────────────────────────────────────────────────────────
  // MANILLA / MT BORAH
  // Source: siteguide.org.au + Manilla Sky Sailors + flymanilla.com
  // Location: 15km north of Manilla town along Wimbourne Rd
  // ─────────────────────────────────────────────────────────────────────────────
  
  {
    id: 'manilla-launch-e',
    lat: -30.6420,
    lon: 150.7050,
    name: 'Mt Borah East Launch',
    elevation: 880,
    type: 'launch',
    siteGroup: 'manilla',
    description: 'East launch - morning flights, flat launch area',
    verified: true,
    source: 'siteguide.org.au'
  },
  {
    id: 'manilla-launch-w',
    lat: -30.6450,
    lon: 150.6920,
    name: 'Mt Borah West Launch',
    elevation: 860,
    type: 'launch',
    siteGroup: 'manilla',
    description: 'West/Main launch',
    verified: true,
    source: 'siteguide.org.au'
  },
  {
    id: 'manilla-launch-n',
    lat: -30.6380,
    lon: 150.6980,
    name: 'Mt Borah North Launch',
    elevation: 850,
    type: 'launch',
    siteGroup: 'manilla',
    description: 'North launch',
    verified: true,
    source: 'siteguide.org.au'
  },
  {
    id: 'manilla-launch-s',
    lat: -30.6500,
    lon: 150.6970,
    name: 'Mt Borah South Launch',
    elevation: 840,
    type: 'launch',
    siteGroup: 'manilla',
    description: 'South launch',
    verified: true,
    source: 'siteguide.org.au'
  },
  {
    id: 'manilla-lz-w',
    lat: -30.6550,
    lon: 150.6850,
    name: 'West LZ',
    elevation: 450,
    type: 'landing',
    siteGroup: 'manilla',
    description: 'West bombout - slopes down to SSW',
    verified: true,
    source: 'siteguide.org.au'
  },
  {
    id: 'manilla-lz-e',
    lat: -30.6480,
    lon: 150.7100,
    name: 'East LZ',
    elevation: 500,
    type: 'landing',
    siteGroup: 'manilla',
    description: 'East bombout area',
    verified: true,
    source: 'siteguide.org.au'
  },
  // XC trigger points (flatlands with small hills/ridges)
  {
    id: 'manilla-trigger-1',
    lat: -30.62,
    lon: 150.72,
    name: 'Manilla Flatlands NE',
    elevation: 400,
    type: 'trigger',
    siteGroup: 'manilla',
    description: 'Flatlands thermal trigger NE of launch',
    verified: false
  },
  {
    id: 'manilla-trigger-2',
    lat: -30.67,
    lon: 150.65,
    name: 'Manilla Flatlands SW',
    elevation: 380,
    type: 'trigger',
    siteGroup: 'manilla',
    description: 'Flatlands thermal trigger SW of launch',
    verified: false
  },
  
  // ─────────────────────────────────────────────────────────────────────────────
  // TUMUT / HONEY POT
  // Source: siteguide.org.au (approximate - needs further verification)
  // ─────────────────────────────────────────────────────────────────────────────
  
  {
    id: 'tumut-launch',
    lat: -35.3000,
    lon: 148.2167,
    name: 'Tumut Launch',
    elevation: 800,
    type: 'launch',
    siteGroup: 'tumut',
    description: 'Honey Pot launch - Snowy Mountains region',
    verified: false,
    source: 'Approximate - needs verification'
  },
  {
    id: 'tumut-lz',
    lat: -35.3100,
    lon: 148.2300,
    name: 'Tumut Valley LZ',
    elevation: 300,
    type: 'landing',
    siteGroup: 'tumut',
    description: 'Valley landing zone',
    verified: false
  },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SITE METADATA - Wind directions, site type, skill requirements
// ═══════════════════════════════════════════════════════════════════════════════

export const SITE_METADATA: Record<string, SiteMetadata> = {
  'blackheath': {
    windDirections: ['W', 'WSW', 'WNW'],
    siteType: 'thermal',
    minSkill: 'PG3',
    launchAltitude: 1065,
    landingAltitude: 450,
    heightDiff: 615
  },
  'stanwell-park': {
    windDirections: ['S', 'SE', 'SSE', 'E', 'ESE'],
    siteType: 'coastal',
    minSkill: 'PG2',
    launchAltitude: 180,
    landingAltitude: 5,
    heightDiff: 175
  },
  'long-reef': {
    windDirections: ['NE', 'E', 'SE', 'SSE'],
    siteType: 'coastal',
    minSkill: 'PG3',
    launchAltitude: 40,
    landingAltitude: 5,
    heightDiff: 35
  },
  'hill-60': {
    windDirections: ['N', 'NE', 'NNE', 'NNW'],
    siteType: 'coastal',
    minSkill: 'PG3',
    launchAltitude: 71,
    landingAltitude: 5,
    heightDiff: 66
  },
  'manilla': {
    windDirections: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], // All directions - 4 launches
    siteType: 'thermal',
    minSkill: 'PG3',
    launchAltitude: 880,
    landingAltitude: 450,
    heightDiff: 430
  },
  'tumut': {
    windDirections: ['N', 'NE', 'NW'],
    siteType: 'thermal',
    minSkill: 'PG3',
    launchAltitude: 800,
    landingAltitude: 300,
    heightDiff: 500
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

export function getPointsForSite(siteGroup: string): ThermalGridPoint[] {
  return NSW_THERMAL_GRID.filter(p => p.siteGroup === siteGroup);
}

export function getLaunchPoint(siteGroup: string): ThermalGridPoint | undefined {
  return NSW_THERMAL_GRID.find(p => p.siteGroup === siteGroup && p.type === 'launch');
}

export function getVerifiedPoints(): ThermalGridPoint[] {
  return NSW_THERMAL_GRID.filter(p => p.verified);
}

export function getSiteGroups(): string[] {
  return [...new Set(NSW_THERMAL_GRID.map(p => p.siteGroup))];
}

export const GRID_STATS = {
  totalPoints: NSW_THERMAL_GRID.length,
  verifiedPoints: NSW_THERMAL_GRID.filter(p => p.verified).length,
  siteGroups: getSiteGroups(),
};

export default NSW_THERMAL_GRID;
