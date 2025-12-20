// ===========================================
// SOARCASTER TYPE DEFINITIONS
// ===========================================

// Enums (mirror Prisma schema)
export type SkillLevel = 'STUDENT' | 'PG2' | 'PG3' | 'PG4' | 'PG5' | 'TANDEM';
export type UserRole = 'PILOT' | 'EDITOR' | 'ADMIN';
export type LaunchType = 'FOOT' | 'WINCH' | 'TOW' | 'CLIFF' | 'DUNE';
export type SiteStatus = 'ACTIVE' | 'SEASONAL' | 'RESTRICTED' | 'CLOSED' | 'ARCHIVED';
export type SiteSensitivity = 'PUBLIC' | 'REGISTERED' | 'SENSITIVE' | 'PRIVATE';
export type DataSource = 'DHV' | 'FFVL' | 'NSWHPA' | 'CLUB' | 'USER' | 'ADMIN' | 'IMPORT';
export type DataLicense = 'PUBLIC' | 'CC_BY' | 'CC_BY_SA' | 'RESTRICTED' | 'PROPRIETARY';
export type FlyabilityStatus = 'EXCELLENT' | 'GOOD' | 'MARGINAL' | 'POOR' | 'UNFLYABLE' | 'UNKNOWN';
export type EditStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'AUTO';

// Wind directions
export type WindDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

// ===========================================
// SITE TYPES
// ===========================================

export interface Site {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  latitude: number;
  longitude: number;
  elevation: number | null;
  launchType: LaunchType;
  directions: WindDirection[];
  minSkill: SkillLevel;
  status: SiteStatus;
  sensitivity: SiteSensitivity;
  accessNotes: string | null;
  capacityMax: number | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  contactUrl: string | null;
  externalLinks: Record<string, string> | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteWithRelations extends Site {
  windWindows: SiteWindWindow[];
  attributes: SiteAttribute[];
  weatherStations: SiteWeatherStationWithStation[];
}

export interface SiteWindWindow {
  id: string;
  siteId: string;
  direction: WindDirection;
  minWind: number;
  maxWind: number;
  idealMin: number;
  idealMax: number;
  pg2MaxWind: number | null;
  pg3MaxWind: number | null;
  maxGust: number | null;
  source: DataSource;
  sourceUrl: string | null;
  license: DataLicense;
  lastVerified: Date | null;
  verifiedById: string | null;
}

export interface SiteAttribute {
  id: string;
  siteId: string;
  key: string;
  value: string;
  source: DataSource;
  sourceUrl: string | null;
  license: DataLicense;
  lastVerified: Date | null;
  verifiedById: string | null;
}

// ===========================================
// WEATHER TYPES
// ===========================================

export interface WeatherStation {
  id: string;
  name: string;
  provider: string;
  externalId: string;
  latitude: number;
  longitude: number;
  elevation: number | null;
  reliability: number;
  isActive: boolean;
  lastSeen: Date | null;
}

export interface SiteWeatherStationWithStation {
  id: string;
  siteId: string;
  stationId: string;
  distance: number;
  isPrimary: boolean;
  station: WeatherStation;
}

export interface WeatherObservation {
  id: string;
  stationId: string;
  observedAt: Date;
  windSpeed: number | null;
  windDirection: number | null;
  windGust: number | null;
  temperature: number | null;
  humidity: number | null;
  pressure: number | null;
}

export interface CurrentWeather {
  windSpeed: number;
  windDirection: number;
  windGust: number | null;
  temperature: number | null;
  humidity: number | null;
  observedAt: Date;
  stationName: string;
  stationDistance: number;
}

// ===========================================
// FLYABILITY TYPES
// ===========================================

export interface FlyabilityScore {
  score: number; // 0-100
  confidence: number; // 0-100
  status: FlyabilityStatus;
  breakdown: FlyabilityBreakdown;
  validFor: Date;
  expiresAt: Date;
}

export interface FlyabilityBreakdown {
  windScore: number;
  gustScore: number;
  directionScore: number;
  precipScore: number;
  cloudBaseScore: number | null;
}

export interface SkillAdjustedFlyability extends FlyabilityScore {
  skillLevel: SkillLevel;
  adjustedMaxWind: number;
  adjustedMaxGust: number;
  warnings: string[];
}

// ===========================================
// API RESPONSE TYPES
// ===========================================

export interface BestSitesResponse {
  sites: RankedSite[];
  location: {
    latitude: number;
    longitude: number;
  };
  skillLevel: SkillLevel;
  calculatedAt: Date;
}

export interface RankedSite {
  site: Site;
  flyability: SkillAdjustedFlyability;
  currentWeather: CurrentWeather | null;
  distance: number; // km from user
  rank: number;
}

export interface SiteDetailResponse {
  site: SiteWithRelations;
  flyability: SkillAdjustedFlyability;
  currentWeather: CurrentWeather | null;
  forecast: HourlyForecast[];
  nearbyStations: WeatherStation[];
}

export interface HourlyForecast {
  time: Date;
  windSpeed: number;
  windDirection: number;
  windGust: number;
  precipitation: number;
  cloudCover: number;
  temperature: number;
  flyability: FlyabilityStatus;
}

// ===========================================
// USER TYPES
// ===========================================

export interface User {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  skillLevel: SkillLevel;
  skillVerified: boolean;
  role: UserRole;
  preferredUnits: 'metric' | 'imperial';
  theme: 'light' | 'dark' | 'system';
}

export interface UserPreferences {
  units: 'metric' | 'imperial';
  theme: 'light' | 'dark' | 'system';
  defaultLocation: {
    latitude: number;
    longitude: number;
  } | null;
  favoriteSites: string[];
  notifications: {
    flyableAlerts: boolean;
    weatherChanges: boolean;
  };
}

// ===========================================
// FORM TYPES
// ===========================================

export interface SiteEditForm {
  name?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  elevation?: number;
  launchType?: LaunchType;
  directions?: WindDirection[];
  minSkill?: SkillLevel;
  status?: SiteStatus;
  sensitivity?: SiteSensitivity;
  accessNotes?: string;
  capacityMax?: number;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  contactUrl?: string;
}

export interface WindWindowForm {
  direction: WindDirection;
  minWind: number;
  maxWind: number;
  idealMin: number;
  idealMax: number;
  pg2MaxWind?: number;
  pg3MaxWind?: number;
  maxGust?: number;
}

// ===========================================
// UTILITY TYPES
// ===========================================

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
