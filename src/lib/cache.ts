/**
 * ===========================================
 * SOARCASTER CACHING SYSTEM
 * In-memory cache with TTL for weather data
 * Prevents API rate limit issues
 * ===========================================
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface CacheStats {
  hits: number;
  misses: number;
  size: number;
}

class MemoryCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private stats: CacheStats = { hits: 0, misses: 0, size: 0 };
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Run cleanup every 5 minutes
    if (typeof setInterval !== 'undefined') {
      this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000);
    }
  }

  /**
   * Get item from cache
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    
    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.size = this.cache.size;
      return null;
    }

    this.stats.hits++;
    return entry.data;
  }

  /**
   * Set item in cache with TTL (in seconds)
   */
  set<T>(key: string, data: T, ttlSeconds: number = 1800): void {
    const now = Date.now();
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + (ttlSeconds * 1000),
    });
    this.stats.size = this.cache.size;
  }

  /**
   * Check if key exists and is valid
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Delete specific key
   */
  delete(key: string): boolean {
    const result = this.cache.delete(key);
    this.stats.size = this.cache.size;
    return result;
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
    this.stats.size = 0;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats & { hitRate: string } {
    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? ((this.stats.hits / total) * 100).toFixed(1) + '%' : '0%';
    return { ...this.stats, hitRate };
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        cleaned++;
      }
    }
    
    this.stats.size = this.cache.size;
    
    if (cleaned > 0) {
      console.log(`[Cache] Cleaned ${cleaned} expired entries. Size: ${this.cache.size}`);
    }
  }

  /**
   * Stop cleanup interval (for testing/shutdown)
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

// Singleton instance
let cacheInstance: MemoryCache | null = null;

export function getCache(): MemoryCache {
  if (!cacheInstance) {
    cacheInstance = new MemoryCache();
  }
  return cacheInstance;
}

// ===========================================
// WEATHER-SPECIFIC CACHE HELPERS
// ===========================================

export const CACHE_TTL = {
  WEATHER_CURRENT: 10 * 60,      // 10 minutes for current conditions
  WEATHER_FORECAST: 30 * 60,     // 30 minutes for forecasts
  WEATHER_HOURLY: 15 * 60,       // 15 minutes for hourly data
  SITE_DATA: 60 * 60,            // 1 hour for site info
  DASHBOARD: 5 * 60,             // 5 minutes for dashboard
  PRECIPITATION: 10 * 60,        // 10 minutes for rain data
} as const;

/**
 * Generate cache key for weather data
 */
export function weatherCacheKey(
  lat: number,
  lng: number,
  type: 'current' | 'forecast' | 'hourly' = 'forecast'
): string {
  // Round coordinates to 2 decimal places (~1km precision)
  const latRounded = Math.round(lat * 100) / 100;
  const lngRounded = Math.round(lng * 100) / 100;
  return `weather:${type}:${latRounded}:${lngRounded}`;
}

/**
 * Generate cache key for dashboard data
 */
export function dashboardCacheKey(
  skill: string,
  date: string,
  hour: number
): string {
  return `dashboard:${skill}:${date}:${hour}`;
}

/**
 * Generate cache key for site weather
 */
export function siteWeatherCacheKey(siteSlug: string, date: string): string {
  return `site:${siteSlug}:${date}`;
}

// ===========================================
// RATE LIMITER
// ===========================================

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private limits: Map<string, RateLimitEntry> = new Map();

  /**
   * Check if request is allowed under rate limit
   * @param key - Unique identifier for the rate limit bucket
   * @param maxRequests - Maximum requests allowed in window
   * @param windowSeconds - Time window in seconds
   */
  isAllowed(key: string, maxRequests: number, windowSeconds: number): boolean {
    const now = Date.now();
    const entry = this.limits.get(key);

    if (!entry || now > entry.resetAt) {
      // New window
      this.limits.set(key, {
        count: 1,
        resetAt: now + (windowSeconds * 1000),
      });
      return true;
    }

    if (entry.count >= maxRequests) {
      return false;
    }

    entry.count++;
    return true;
  }

  /**
   * Get remaining requests in current window
   */
  getRemaining(key: string, maxRequests: number): number {
    const entry = this.limits.get(key);
    if (!entry || Date.now() > entry.resetAt) {
      return maxRequests;
    }
    return Math.max(0, maxRequests - entry.count);
  }

  /**
   * Get time until rate limit resets (in seconds)
   */
  getResetIn(key: string): number {
    const entry = this.limits.get(key);
    if (!entry) return 0;
    return Math.max(0, Math.ceil((entry.resetAt - Date.now()) / 1000));
  }
}

// Singleton rate limiter
let rateLimiterInstance: RateLimiter | null = null;

export function getRateLimiter(): RateLimiter {
  if (!rateLimiterInstance) {
    rateLimiterInstance = new RateLimiter();
  }
  return rateLimiterInstance;
}

// Tomorrow.io specific limits
export const TOMORROW_RATE_LIMIT = {
  MAX_REQUESTS: 25,        // Per hour (free tier is 500/day, so ~20/hour to be safe)
  WINDOW_SECONDS: 3600,    // 1 hour
  KEY: 'tomorrow.io',
};

/**
 * Check if Tomorrow.io API call is allowed
 */
export function canCallTomorrowApi(): boolean {
  return getRateLimiter().isAllowed(
    TOMORROW_RATE_LIMIT.KEY,
    TOMORROW_RATE_LIMIT.MAX_REQUESTS,
    TOMORROW_RATE_LIMIT.WINDOW_SECONDS
  );
}

/**
 * Get Tomorrow.io API remaining calls
 */
export function getTomorrowApiRemaining(): number {
  return getRateLimiter().getRemaining(
    TOMORROW_RATE_LIMIT.KEY,
    TOMORROW_RATE_LIMIT.MAX_REQUESTS
  );
}
