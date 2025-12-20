# SoarCaster v17 - Comprehensive Refactoring

## Overview
This release addresses the 25 audit issues identified in v16, focusing on security, performance, code quality, and UX improvements.

---

## Critical Fixes (🔴)

### 1. API Key Security (Issue #1)
- **Before**: Tomorrow.io API key was hardcoded in `src/lib/tomorrow.ts`
- **After**: API key moved to environment variable `TOMORROW_API_KEY`
- **Files changed**: `src/lib/tomorrow.ts`, `.env.example`, `.env`
- **Action required**: Set `TOMORROW_API_KEY` in production environment

### 2. Rate Limiting & Caching (Issue #2)
- **Created**: New caching system in `src/lib/cache.ts`
- **Features**:
  - In-memory cache with TTL (configurable per data type)
  - Rate limiter to prevent Tomorrow.io API overuse (25 calls/hour limit)
  - Cache keys for weather forecasts, dashboard data, site data
  - Automatic cleanup of expired entries
- **Cache TTLs**:
  - Current weather: 10 minutes
  - Weather forecast: 30 minutes
  - Hourly data: 15 minutes
  - Dashboard: 5 minutes
  - Site data: 1 hour

### 3. Site Detail API Fixed (Issue #3)
- **Before**: `src/app/api/sites/[slug]/route.ts` returned mock data
- **After**: Properly fetches real weather from Open-Meteo + Tomorrow.io
- **Features**: Caching, proper error handling, full weather breakdown

---

## Code Quality Fixes (🟠)

### 4. Consolidated Utilities (Issue #4)
- **Created**: `src/lib/utils.ts` as single source of truth
- **Consolidated**:
  - Wind conversions: `toKnots()`, `toKmh()`, `msToKmh()`
  - Direction utilities: `DIRECTION_DEGREES`, `degreesToDirection()`, `angularDifference()`
  - Scoring: `SCORE_THRESHOLDS`, `getScoreStyle()`, `getScoreColor()`, `getConfidenceStyle()`
  - Trend config: `TREND_CONFIG` with icons, colors, descriptions
  - Time/date: `formatDriveTime()`, `getDateLabel()`, `formatTime()`
  - Skill levels: `SKILL_CONFIG` with wind limits per level
  - Site types: `SITE_TYPES`, `LAUNCH_TYPE_TO_SITE_TYPE` mapping
  - Drive times: `DRIVE_TIMES_FROM_SYDNEY` constant
  - Distance: `calculateDistance()` (Haversine)
- **Removed duplicates from**:
  - `src/app/dashboard/page.tsx` - removed local `toKnots`, `getScoreStyle`, `getConfidenceStyle`, `formatDriveTime`, `TREND_CONFIG`
  - `src/lib/tomorrow.ts` - re-exports `toKnots` from utils
  - `src/lib/weather.ts` - re-exports direction utilities from utils

### 5. Coming Up Good - Dynamic (Issue #5)
- **Before**: Hardcoded suggestions
- **After**: `findUpcomingGoodConditions()` in `weather-service.ts` calculates from real forecast data
- **Algorithm**: Scans 7 days, 6am-6pm, checks direction alignment, wind speed, gusts, precipitation

### 14. Direction Checkmark - Angular Math (Issue #14)
- **Before**: String matching (`d === site.wind.direction` or `includes()`)
- **After**: Uses `directionStatus` from API which calculates proper angular difference
- **Status levels**:
  - `green` (✓): ≤20° off axis - excellent alignment
  - `yellow` (~): ≤45° off axis - marginal
  - `red` (✗): >45° off axis - poor
- **Shows offset**: Displays degrees off axis (e.g., "15°")

---

## UX Improvements (🟡)

### 8. Loading States (Issue #8)
- **Created**: `src/components/ui/Loading.tsx`
- **Components**:
  - `Spinner` - configurable size loading spinner
  - `LoadingOverlay` - full-screen loading with message
  - `PageLoading` - centered page loader
  - `Skeleton` - base skeleton component
  - `SkeletonCard` - site card skeleton
  - `SkeletonDashboard` - full dashboard skeleton
  - `SkeletonMap` - map loading state
  - `RefreshIndicator` - shows last update time or refreshing status

### 17. Error States (Issue #17)
- **Created**: `src/components/ui/Error.tsx`
- **Components**:
  - `ErrorDisplay` - full error with retry button
  - `InlineError` - compact dismissible error
  - `WarningBanner` - warning messages
  - `NoData` - empty state with action
  - `OfflineIndicator` - connection lost notice
  - `RateLimitWarning` - API limit warning
  - `ConnectionStatusBadge` - live/connecting/disconnected

### Dashboard Improvements
- Added `RefreshIndicator` showing last update time
- Added `ErrorDisplay` with retry functionality
- Added `SkeletonDashboard` during loading
- Added proper error state handling in `fetchSites`
- Tracks `lastUpdated` timestamp

### 11. Time Sync (Issue #11)
- `TimeContext` already exists with URL persistence
- Added `TimeProvider` to `Providers.tsx` wrapper
- Time selection persists across page navigation via URL params

---

## Accessibility & Polish (🟢)

### 24. Favicon & PWA (Issue #24)
- **Created**: `public/icon.svg` - Paraglider SVG favicon
- **Created**: `public/manifest.json` - PWA manifest with:
  - App name and description
  - Theme colors (sky blue)
  - Icons configuration
  - Shortcuts for Dashboard and Map
- Layout already references these files

---

## Files Changed Summary

### New Files
- `src/lib/cache.ts` - Caching system
- `src/lib/utils.ts` - Consolidated utilities (expanded)
- `src/components/ui/Loading.tsx` - Loading components
- `src/components/ui/Error.tsx` - Error components
- `public/icon.svg` - Favicon
- `public/manifest.json` - PWA manifest

### Modified Files
- `src/lib/tomorrow.ts` - Environment variable, caching, rate limiting
- `src/lib/weather.ts` - Caching, removed duplicates
- `src/lib/weather-service.ts` - Already comprehensive
- `src/app/api/sites/[slug]/route.ts` - Real weather data
- `src/app/api/dashboard/route.ts` - Caching integration
- `src/app/dashboard/page.tsx` - Loading/error states, imports from utils
- `src/components/Providers.tsx` - Added TimeProvider
- `.env.example` - Added Tomorrow.io key placeholder

---

## Deployment Notes

### Environment Variables Required
```bash
TOMORROW_API_KEY="your-api-key-here"  # Get from tomorrow.io
```

### VPS Deployment Steps
1. Push code to VPS: `/root/soarcaster/`
2. Update `.env` with `TOMORROW_API_KEY`
3. Run `npm install`
4. Run `npx prisma generate`
5. Run `npm run build`
6. Restart PM2: `pm2 restart soarcaster`

---

## Remaining Items (For v17.2+)

### Still TODO:
- Issue #7: Map popup duplicate code
- Issue #10: Rain radar z-index
- Issue #12: Mobile overflow fixes
- Issue #13: Best window algorithm improvements
- Issue #15: "Why this score?" complete breakdown
- Issue #16: Touch targets 44px minimum
- Issue #18: SEO dynamic meta tags
- Issue #19: Code splitting for map
- Issue #20: TypeScript any types cleanup
- Issue #21: Remove unused code
- Issue #22: Landing page real data
- Issue #23: Mapbox logo visibility

---

## Testing Checklist
- [ ] Dashboard loads with skeleton
- [ ] Error displays on API failure
- [ ] Retry button works
- [ ] Time selection persists across pages
- [ ] Direction checkmark shows proper status
- [ ] Off-axis degrees shown
- [ ] Cache prevents excessive API calls
- [ ] Site detail page shows real weather
- [ ] PWA installable on mobile
