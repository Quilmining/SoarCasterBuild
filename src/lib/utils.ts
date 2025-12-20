/**
 * ===========================================
 * SOARCASTER SHARED UTILITIES
 * Single source of truth for all helper functions
 * ===========================================
 */

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// ===========================================
// TAILWIND UTILITIES
// ===========================================

/**
 * Merge Tailwind classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ===========================================
// WIND CONVERSIONS
// ===========================================

/**
 * Convert km/h to knots (1 knot = 1.852 km/h)
 */
export function toKnots(kmh: number): number {
  return Math.round(kmh / 1.852);
}

/**
 * Convert knots to km/h
 */
export function toKmh(knots: number): number {
  return Math.round(knots * 1.852);
}

/**
 * Convert m/s to km/h
 */
export function msToKmh(ms: number): number {
  return ms * 3.6;
}

// ===========================================
// DIRECTION UTILITIES
// ===========================================

/**
 * Direction degrees lookup - comprehensive 16-point compass
 */
export const DIRECTION_DEGREES: Record<string, number> = {
  'N': 0, 'NNE': 22.5, 'NE': 45, 'ENE': 67.5,
  'E': 90, 'ESE': 112.5, 'SE': 135, 'SSE': 157.5,
  'S': 180, 'SSW': 202.5, 'SW': 225, 'WSW': 247.5,
  'W': 270, 'WNW': 292.5, 'NW': 315, 'NNW': 337.5,
};

/**
 * Convert degrees to compass direction (16-point)
 */
export function degreesToDirection(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

/**
 * Convert cardinal direction string to degrees
 */
export function directionToDegrees(direction: string): number {
  return DIRECTION_DEGREES[direction.toUpperCase()] ?? 0;
}

/**
 * Calculate angular difference between two directions (0-180)
 */
export function angularDifference(deg1: number, deg2: number): number {
  let diff = Math.abs(deg1 - deg2);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

/**
 * Check if wind direction is within acceptable range of site directions
 * Returns the minimum angular difference from any ideal direction
 */
export function getWindDirectionOffset(windDegrees: number, siteDirections: string[]): number {
  if (siteDirections.length === 0) return 0;
  
  let minDiff = 180;
  for (const dir of siteDirections) {
    const dirDeg = DIRECTION_DEGREES[dir];
    if (dirDeg === undefined) continue;
    const diff = angularDifference(windDegrees, dirDeg);
    if (diff < minDiff) minDiff = diff;
  }
  return Math.round(minDiff);
}

/**
 * Get wind direction status based on angular offset
 */
export function getWindDirectionStatus(
  windDegrees: number,
  siteDirections: string[]
): { status: 'good' | 'marginal' | 'poor'; offAxis: number; label: string } {
  const offAxis = getWindDirectionOffset(windDegrees, siteDirections);
  
  if (offAxis <= 15) {
    return { status: 'good', offAxis, label: 'Excellent alignment' };
  } else if (offAxis <= 30) {
    return { status: 'good', offAxis, label: 'Good alignment' };
  } else if (offAxis <= 45) {
    return { status: 'marginal', offAxis, label: 'Marginal - cross wind' };
  } else {
    return { status: 'poor', offAxis, label: 'Wrong direction' };
  }
}

// ===========================================
// SCORING & STATUS
// ===========================================

/**
 * Score thresholds - SINGLE SOURCE OF TRUTH
 */
export const SCORE_THRESHOLDS = {
  EXCELLENT: 75,
  GOOD: 50,
  MARGINAL: 30,
  POOR: 0,
} as const;

export type ScoreStatus = 'excellent' | 'good' | 'marginal' | 'poor';
export type FlyabilityStatus = 'EXCELLENT' | 'GOOD' | 'MARGINAL' | 'POOR' | 'UNFLYABLE' | 'UNKNOWN';

/**
 * Get score status from numeric score
 */
export function getScoreStatus(score: number): ScoreStatus {
  if (score >= SCORE_THRESHOLDS.EXCELLENT) return 'excellent';
  if (score >= SCORE_THRESHOLDS.GOOD) return 'good';
  if (score >= SCORE_THRESHOLDS.MARGINAL) return 'marginal';
  return 'poor';
}

/**
 * Convert score (0-100) to flyability status
 */
export function scoreToStatus(score: number): FlyabilityStatus {
  if (score >= 75) return 'EXCELLENT';
  if (score >= 50) return 'GOOD';
  if (score >= 30) return 'MARGINAL';
  if (score >= 15) return 'POOR';
  return 'UNFLYABLE';
}

/**
 * Get styling for a score value
 */
export function getScoreStyle(score: number): {
  bg: string;
  text: string;
  border: string;
  accent: string;
  label: string;
  status: ScoreStatus;
} {
  if (score >= SCORE_THRESHOLDS.EXCELLENT) {
    return {
      bg: 'bg-emerald-100',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      accent: 'bg-emerald-500',
      label: 'Excellent',
      status: 'excellent',
    };
  }
  if (score >= SCORE_THRESHOLDS.GOOD) {
    return {
      bg: 'bg-lime-100',
      text: 'text-lime-700',
      border: 'border-lime-200',
      accent: 'bg-lime-500',
      label: 'Good',
      status: 'good',
    };
  }
  if (score >= SCORE_THRESHOLDS.MARGINAL) {
    return {
      bg: 'bg-amber-100',
      text: 'text-amber-700',
      border: 'border-amber-200',
      accent: 'bg-amber-500',
      label: 'Marginal',
      status: 'marginal',
    };
  }
  return {
    bg: 'bg-red-100',
    text: 'text-red-700',
    border: 'border-red-200',
    accent: 'bg-red-400',
    label: 'Poor',
    status: 'poor',
  };
}

/**
 * Get hex color for score (for charts/markers)
 */
export function getScoreColor(score: number): string {
  if (score >= SCORE_THRESHOLDS.EXCELLENT) return '#10b981'; // emerald-500
  if (score >= SCORE_THRESHOLDS.GOOD) return '#84cc16'; // lime-500
  if (score >= SCORE_THRESHOLDS.MARGINAL) return '#f59e0b'; // amber-500
  return '#ef4444'; // red-500
}

/**
 * Get confidence styling
 */
export function getConfidenceStyle(score: number): {
  label: string;
  color: string;
  bg: string;
} {
  if (score >= 70) {
    return { label: 'High', color: 'text-emerald-600', bg: 'bg-emerald-50' };
  }
  if (score >= 40) {
    return { label: 'Medium', color: 'text-amber-600', bg: 'bg-amber-50' };
  }
  return { label: 'Low', color: 'text-red-600', bg: 'bg-red-50' };
}

/**
 * Get color class for flyability status
 */
export function getFlyabilityColor(status: FlyabilityStatus): string {
  const colors: Record<FlyabilityStatus, string> = {
    EXCELLENT: 'text-emerald-600',
    GOOD: 'text-lime-600',
    MARGINAL: 'text-amber-600',
    POOR: 'text-orange-600',
    UNFLYABLE: 'text-red-600',
    UNKNOWN: 'text-gray-500',
  };
  return colors[status];
}

/**
 * Get human-readable label for flyability status
 */
export function getFlyabilityLabel(status: FlyabilityStatus): string {
  const labels: Record<FlyabilityStatus, string> = {
    EXCELLENT: 'Excellent',
    GOOD: 'Good',
    MARGINAL: 'Marginal',
    POOR: 'Poor',
    UNFLYABLE: 'Unflyable',
    UNKNOWN: 'Unknown',
  };
  return labels[status];
}

// ===========================================
// TREND UTILITIES
// ===========================================

export type TrendType = 'building' | 'dropping' | 'steady' | 'shifting' | 'gusty';

export const TREND_CONFIG: Record<TrendType, { 
  icon: string; 
  label: string; 
  color: string;
  bgColor: string;
  description: string;
}> = {
  building: { 
    icon: '↗', 
    label: 'Building', 
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    description: 'Wind strength increasing'
  },
  dropping: { 
    icon: '↘', 
    label: 'Easing', 
    color: 'text-sky-600',
    bgColor: 'bg-sky-50',
    description: 'Wind strength decreasing'
  },
  steady: { 
    icon: '→', 
    label: 'Steady', 
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    description: 'Stable conditions'
  },
  shifting: { 
    icon: '⟳', 
    label: 'Shifting', 
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    description: 'Direction changing'
  },
  gusty: { 
    icon: '⚡', 
    label: 'Gusty', 
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    description: 'Variable gusts, stay alert'
  },
};

// ===========================================
// TIME & DATE UTILITIES
// ===========================================

/**
 * Format drive time in human-readable format
 */
export function formatDriveTime(minutes: number): string {
  if (minutes < 60) return `${minutes}min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

/**
 * Get date label (Today, Tomorrow, or day name)
 */
export function getDateLabel(date: Date, referenceDate: Date = new Date()): string {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);
  
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  
  return date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric' });
}

/**
 * Format time as HH:MM
 */
export function formatTime(hour: number | Date, minute: number = 0): string {
  if (hour instanceof Date) {
    return hour.toLocaleTimeString('en-AU', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

/**
 * Format relative time (e.g., "2 minutes ago")
 */
export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString();
}

/**
 * Check if a date/hour is "now" (within current hour)
 */
export function isNow(date: Date, hour: number): boolean {
  const now = new Date();
  return date.toDateString() === now.toDateString() && hour === now.getHours();
}

/**
 * Generate array of dates for the next N days
 */
export function getDateRange(days: number = 7): Date[] {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    date.setHours(0, 0, 0, 0);
    return date;
  });
}

/**
 * Get flyable hours array (6am - 8pm)
 */
export function getFlyableHours(): number[] {
  return Array.from({ length: 15 }, (_, i) => i + 6);
}

// ===========================================
// SKILL LEVEL UTILITIES
// ===========================================

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type DBSkillLevel = 'STUDENT' | 'PG2' | 'PG3' | 'PG4' | 'PG5' | 'TANDEM';

export const SKILL_CONFIG: Record<SkillLevel, {
  label: string;
  short: string;
  pgLevel: string;
  description: string;
  color: string;
  maxWind: number;
  maxGust: number;
  gustTolerance: number;
}> = {
  beginner: {
    label: 'Beginner',
    short: 'PG2',
    pgLevel: 'PG2',
    description: 'Lighter conditions • Forgiving sites',
    color: 'bg-emerald-100 text-emerald-700',
    maxWind: 25,
    maxGust: 32,
    gustTolerance: 8,
  },
  intermediate: {
    label: 'Intermediate',
    short: 'PG3',
    pgLevel: 'PG3',
    description: 'Moderate conditions • Most sites',
    color: 'bg-sky-100 text-sky-700',
    maxWind: 35,
    maxGust: 45,
    gustTolerance: 12,
  },
  advanced: {
    label: 'Advanced',
    short: 'PG4+',
    pgLevel: 'PG4+',
    description: 'Full conditions • All sites',
    color: 'bg-purple-100 text-purple-700',
    maxWind: 50,
    maxGust: 60,
    gustTolerance: 18,
  },
};

/**
 * Get human-readable skill level label (DB format)
 */
export function getSkillLabel(skill: DBSkillLevel): string {
  const labels: Record<DBSkillLevel, string> = {
    STUDENT: 'Student',
    PG2: 'PG2 (Novice)',
    PG3: 'PG3 (Intermediate)',
    PG4: 'PG4 (Advanced)',
    PG5: 'PG5 (Master)',
    TANDEM: 'Tandem',
  };
  return labels[skill];
}

/**
 * Check if user skill meets minimum requirement
 */
export function meetsSkillRequirement(userSkill: DBSkillLevel, minSkill: DBSkillLevel): boolean {
  const skillOrder: DBSkillLevel[] = ['STUDENT', 'PG2', 'PG3', 'PG4', 'PG5', 'TANDEM'];
  return skillOrder.indexOf(userSkill) >= skillOrder.indexOf(minSkill);
}

// ===========================================
// SITE TYPE UTILITIES
// ===========================================

export type SiteType = 'coastal' | 'thermal' | 'mountain' | 'hike_fly' | 'training';

export const SITE_TYPES: Record<SiteType, { 
  label: string; 
  icon: string;
  description: string;
}> = {
  coastal: { label: 'Coastal', icon: '🌊', description: 'Sea breeze and cliff soaring' },
  thermal: { label: 'Thermal', icon: '☀️', description: 'Thermal flying conditions' },
  mountain: { label: 'Mountain', icon: '⛰️', description: 'Mountain and ridge soaring' },
  hike_fly: { label: 'Hike & Fly', icon: '🥾', description: 'Hiking access required' },
  training: { label: 'Training', icon: '🎓', description: 'Suitable for training' },
};

// Site type mapping from database LaunchType
export const LAUNCH_TYPE_TO_SITE_TYPE: Record<string, SiteType> = {
  CLIFF: 'coastal',
  FOOT: 'thermal',
  RAMP: 'mountain',
  WINCH: 'training',
  TOW: 'training',
  DUNE: 'coastal',
};

// ===========================================
// DRIVE TIME DATA
// ===========================================

export const DRIVE_TIMES_FROM_SYDNEY: Record<string, number> = {
  'Stanwell Park': 55,
  'Hill 60': 95,
  'Blackheath': 100,
  'Long Reef': 25,
  'Manilla': 330,
  'Tumut': 300,
};

// ===========================================
// DISTANCE UTILITIES
// ===========================================

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Format distance for display
 */
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} km`;
  }
  return `${Math.round(km)} km`;
}

// ===========================================
// VALIDATION UTILITIES
// ===========================================

/**
 * Clamp a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Round to specified decimal places
 */
export function roundTo(value: number, decimals: number = 0): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate coordinates
 */
export function isValidCoordinates(lat: number, lng: number): boolean {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Validate wind speed (reasonable range)
 */
export function isValidWindSpeed(speed: number): boolean {
  return speed >= 0 && speed <= 200; // km/h
}

// ===========================================
// URL UTILITIES
// ===========================================

/**
 * Create URL-friendly slug from string
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Build URL with search params
 */
export function buildUrl(base: string, params: Record<string, string | number | undefined>): string {
  const url = new URL(base, 'http://localhost');
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  });
  return `${url.pathname}${url.search}`;
}
