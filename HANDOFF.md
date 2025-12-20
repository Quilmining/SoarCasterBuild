# SOARCASTER COMPLETE PROJECT HANDOFF
## Everything Needed to Continue Development

---

# 🔐 CREDENTIALS (SAVE THESE!)

## VPS Server
```
IP Address: 185.189.46.100
Username: root
Password: 9R9Nkg5c
SSH Command: ssh root@185.189.46.100
```

## PostgreSQL Database
```
Host: localhost (on VPS)
Port: 5432
Database: soarcaster
Username: soarcaster
Password: SoarCaster2025!
Full URL: postgresql://soarcaster:SoarCaster2025!@localhost:5432/soarcaster?schema=public
```

## API Keys

### Mapbox (Maps)
```
Public Token: pk.eyJ1IjoiamRhbGdldHkiLCJhIjoiY21qOXU2ZmczMDAxYzNqcHV6djNjMnhieCJ9.Q9Y6tvSdymtEuITPwo6ejQ
```

### Windy (Weather Visualization)
```
Point Forecast PRO: 89VayHagTJMS5TF3mIAmRazAoHJUXqER
Map Forecast PRO: jEGmkW6ml9LAEO4OPdgaAAhq2BQC8dAn
```

### Tomorrow.io (Precipitation Forecasts)
```
API Key: 8kG5s9N8yEsRelJRKqLNwQKGGKAA2YaW
Free Tier: 500 calls/day
```

### Open-Meteo (Wind Data)
```
No key needed - completely free
```

## GitHub
```
Repository: https://github.com/Quilmining/SoarCasterBuild
```

## Domain
```
Domain: soarcaster.com (purchased, not yet configured)
```

---

# 🌐 LIVE URLS

- **App**: http://185.189.46.100:3000
- **Dashboard**: http://185.189.46.100:3000/dashboard
- **Map View**: http://185.189.46.100:3000/explore
- **API Test**: http://185.189.46.100:3000/api/dashboard?skill=intermediate

---

# 📁 PROJECT STRUCTURE

```
SoarCasterBuild/
├── prisma/
│   ├── schema.prisma              # Database schema (full schema below)
│   └── seed.ts                    # Seeds 6 NSW paragliding sites
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── dashboard/route.ts     # MAIN API - returns scored sites
│   │   │   └── sites/[slug]/route.ts  # Single site API
│   │   ├── dashboard/page.tsx         # Dashboard with cards + timeline
│   │   ├── explore/page.tsx           # Map view with sidebar
│   │   ├── sites/[slug]/page.tsx      # Individual site detail
│   │   ├── page.tsx                   # Landing/home page
│   │   └── layout.tsx                 # Root layout
│   │
│   ├── components/
│   │   ├── map/
│   │   │   ├── SiteMap.tsx            # Mapbox map with markers
│   │   │   └── index.ts               # Export
│   │   ├── SparkWave.tsx              # Hourly timeline visualizations
│   │   ├── TimeSelector.tsx           # Date/time picker component
│   │   ├── Providers.tsx              # Theme provider wrapper
│   │   └── theme-provider.tsx         # Dark/light theme
│   │
│   ├── lib/
│   │   ├── weather.ts                 # Open-Meteo API integration
│   │   ├── tomorrow.ts                # Tomorrow.io API integration
│   │   ├── unified-weather.ts         # Combined weather (future use)
│   │   ├── db/index.ts                # Prisma client singleton
│   │   └── utils.ts                   # Utilities (cn, toKnots, etc.)
│   │
│   ├── contexts/
│   │   └── TimeContext.tsx            # Time state context (partial)
│   │
│   ├── styles/
│   │   └── globals.css                # Tailwind + topo background
│   │
│   └── types/
│       └── index.ts                   # TypeScript interfaces
│
├── public/                            # Static assets, favicon
├── package.json                       # Dependencies
├── tailwind.config.ts                 # Tailwind configuration
├── next.config.ts                     # Next.js configuration
└── tsconfig.json                      # TypeScript config
```

---

# 🗄️ DATABASE

## 6 Seeded Sites

| Site | Type | Skill | Wind Directions | Drive from Sydney |
|------|------|-------|-----------------|-------------------|
| Stanwell Park | Coastal/Cliff | PG2 | SE, S, SSE | 55 min |
| Hill 60 | Coastal/Cliff | PG3 | E, SE, NE | 95 min |
| Blackheath | Thermal | PG3 | NW, W, N | 100 min |
| Long Reef | Coastal/Cliff | PG3 | NE, E, ENE | 25 min |
| Manilla | Thermal/XC | PG3 | N, NE, NW, W | 330 min |
| Tumut | Thermal | PG3 | N, NE, NW, W | 300 min |

## Key Tables

### Site
- id, name, slug, description
- latitude, longitude, elevation
- launchType (FOOT, CLIFF, WINCH, TOW, DUNE)
- directions[] (flyable wind directions)
- minSkill (STUDENT, PG2, PG3, PG4, PG5)
- status (ACTIVE, SEASONAL, RESTRICTED, CLOSED)

### SiteWindWindow
- direction (N, NE, E, etc.)
- minWind, maxWind, idealMin, idealMax (km/h)
- pg2MaxWind, pg3MaxWind (skill-specific limits)
- maxGust

### SiteAttribute
- key/value pairs (parking, hazards, best_time, etc.)

---

# 🔧 ENVIRONMENT VARIABLES

Create this `.env` file on the server:

```env
DATABASE_URL="postgresql://soarcaster:SoarCaster2025!@localhost:5432/soarcaster?schema=public"
REDIS_URL="redis://localhost:6379"
NEXTAUTH_SECRET="kX9mP2vL8qR5tY7wA3nB6jH4cF1eD0gI"
NEXTAUTH_URL="http://185.189.46.100"
NEXT_PUBLIC_MAPBOX_TOKEN="pk.eyJ1IjoiamRhbGdldHkiLCJhIjoiY21qOXU2ZmczMDAxYzNqcHV6djNjMnhieCJ9.Q9Y6tvSdymtEuITPwo6ejQ"
NODE_ENV="production"
```

---

# 🚀 DEPLOYMENT COMMANDS

## Full Deploy (from scratch)
```bash
# 1. On YOUR machine - create package
cd ~/path/to/SoarCasterBuild
tar --exclude='node_modules' --exclude='.next' --exclude='.git' -czvf SoarCasterBuild.tar.gz .

# 2. Upload to server
scp SoarCasterBuild.tar.gz root@185.189.46.100:~/

# 3. SSH to server
ssh root@185.189.46.100

# 4. Deploy
cd /var/www
rm -rf soarcaster
mkdir soarcaster
cd soarcaster
tar -xzf ~/SoarCasterBuild.tar.gz

# 5. Create .env (paste the env vars above)
nano .env

# 6. Install & Build
pnpm install
pnpm prisma generate
pnpm prisma db push
pnpm build

# 7. Start/Restart
pm2 restart soarcaster
# OR if first time:
pm2 start npm --name "soarcaster" -- start
pm2 save
```

## Quick Update (just code changes)
```bash
# Upload new package
scp SoarCasterBuild.tar.gz root@185.189.46.100:~/

# On server
ssh root@185.189.46.100
cd /var/www
rm -rf soarcaster
mkdir soarcaster && cd soarcaster
tar -xzf ~/SoarCasterBuild.tar.gz
# Copy .env from backup or recreate
pnpm install
pnpm prisma generate
pnpm build
pm2 restart soarcaster
```

## Useful Server Commands
```bash
pm2 status                      # Check if app is running
pm2 logs soarcaster             # View live logs
pm2 logs soarcaster --lines 50  # Last 50 log lines
pm2 restart soarcaster          # Restart app
pm2 stop soarcaster             # Stop app

# Database
sudo -u postgres psql soarcaster
\dt                              # List tables
SELECT name, slug FROM "Site";   # List sites
\q                               # Exit

# Check ports
netstat -tlnp | grep 3000
```

---

# ✅ COMPLETED FEATURES (v15)

## Dashboard Page (`/dashboard`)
- [x] 7-day date selector
- [x] Hour slider (6am-8pm)
- [x] "Live Now" button
- [x] Skill level filter (Beginner/Intermediate/Advanced)
- [x] Site type filters (Coastal, Thermal, Mountain, Hike & Fly, Training)
- [x] Site cards with suitability score (0-100)
- [x] Confidence score
- [x] Wind speed/direction/gusts display
- [x] Direction checkmark (✓ if wind matches site)
- [x] Trend indicator (building/steady/dropping/gusty)
- [x] Rain probability (💧 when >20%)
- [x] Hourly timeline visualization (SparkWave)
- [x] Best flying window
- [x] "Why this score?" expandable explanation
- [x] View Details / Windy / Directions buttons
- [x] Plan B alternatives

## Map Page (`/explore`)
- [x] Full-screen Mapbox map
- [x] Collapsible site list sidebar
- [x] Date/time selector in header
- [x] Pill-style markers showing: speed (knots) + direction + arrow
- [x] Color-coded markers (green/amber/red based on suitability)
- [x] 3D terrain toggle
- [x] Satellite/Map style toggle
- [x] "Fit All" button
- [x] Rain radar overlay (live only)
- [x] "Open in Windy" button
- [x] Click marker → popup with details
- [x] Popup has: Full Details / Windy / Directions links
- [x] Data refetches when time changes

## Site Detail Page (`/sites/[slug]`)
- [x] Full site information
- [x] Large hourly forecast chart
- [x] Day tabs (Today, Tomorrow, +5 days)
- [x] Wind display with direction status
- [x] Best flying window
- [x] "View in Windy" button
- [x] "Get Directions" button
- [x] Data refetches when day changes

## API (`/api/dashboard`)
- [x] Accepts: skill, hour, date, types, driveTime params
- [x] Fetches Open-Meteo wind data
- [x] Fetches Tomorrow.io precipitation data
- [x] Calculates suitability score
- [x] Calculates confidence
- [x] Returns hourly forecast
- [x] Returns best window
- [x] Returns trend analysis
- [x] Returns alternatives (Plan B)

---

# 🐛 KNOWN BUGS TO FIX

## High Priority

### 1. Sites disappear when clicking Rain button
**Location**: `src/components/map/SiteMap.tsx`
**Problem**: Rain layer is added on top, covering markers
**Fix**: Add rain layer below markers using layer ordering

### 2. Bottom popup on map is redundant
**Location**: `src/app/explore/page.tsx` lines ~396-481
**Problem**: Map popup AND bottom card both show - duplicated info
**Fix**: Delete the bottom popup code block (the `{selectedSite && (` section)

### 3. Rain radar doesn't change with time slider
**Problem**: RainViewer API only provides live radar, not forecast
**Options**: 
  - Change button to "Live Rain" to clarify
  - Or replace with Tomorrow.io precipitation overlay (forecast)
  - Or just remove the feature

## Medium Priority

### 4. No loading indicator during time changes
**Problem**: When changing date/time, no visual feedback while fetching
**Fix**: Add loading spinner overlay

### 5. Tomorrow.io rate limits
**Problem**: Free tier = 500 calls/day, could hit limit
**Fix**: Add caching layer (Redis or simple in-memory)

---

# 🧠 HOW THE SCORING WORKS

## Suitability Score (0-100)

```
Base Score: 100 points

Wind Speed Score (0-40 points):
- In ideal range: 40 points
- Below minimum: penalty based on how far below
- Above maximum: penalty based on how far above

Direction Score (0-30 points):
- Perfect match (within 20°): 30 points
- Good (within 45°): 20 points
- Marginal (within 60°): 10 points
- Poor (>60° off): 0 points

Gust Penalty (0-25 points deducted):
- Gust factor (gust/speed) > 1.5: penalty applied
- Higher penalty for beginners

Precipitation Penalty (0-15 points deducted):
- >60% rain chance: -15 points
- >40% rain chance: -10 points
- >20% rain chance: -5 points

Final Score = Wind + Direction - Gusts - Rain
```

## Confidence Score (0-100)

```
Based on data freshness and reliability:
- Real-time station data: 90%
- Recent forecast (<3h): 85%
- Standard forecast: 75%
- Stale data: 60%
```

---

# 📡 API RESPONSE FORMAT

## GET /api/dashboard

**Parameters:**
- `skill`: beginner | intermediate | advanced
- `hour`: 0-23
- `date`: ISO date string
- `types`: comma-separated (coastal,thermal,mountain,hike_fly,training)
- `driveTime`: max minutes from Sydney

**Response:**
```typescript
Array<{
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
  
  suitability: number;      // 0-100
  confidence: number;       // 0-100
  confidenceReason: string;
  
  accessGate: {
    allowed: boolean;
    reason: string | null;
  };
  
  wind: {
    speed: number;          // km/h
    speedKnots: number;
    direction: string;      // "SE", "NW", etc.
    directionDegrees: number;
    gust: number;           // km/h
    gustKnots: number;
    offAxis: number;        // degrees off ideal
    directionStatus: 'green' | 'yellow' | 'red';
    precipProbability: number;  // 0-100
  };
  
  trend: {
    type: 'building' | 'dropping' | 'steady' | 'shifting' | 'gusty';
    description: string;
  };
  
  hourlyForecast: Array<{
    hour: number;
    score: number;
    wind: number;
    gust: number;
    direction: string;
  }>;
  
  bestWindow: {
    start: string;  // "10:00"
    end: string;    // "14:00"
  };
  
  sunrise: string;
  sunset: string;
  driveTime: number;
  warning: string | null;
  
  alternatives: Array<{
    name: string;
    slug: string;
    score: number;
  }>;
}>
```

---

# 📋 PREVIOUS CONVERSATION TRANSCRIPTS

Located on Claude's system at `/mnt/transcripts/`:
- `2025-12-18-06-36-58-paragliding-app-strategy.txt` - Initial planning
- `2025-12-18-*` - Various development sessions (v1-v10)
- `2025-12-19-01-35-37-soarcaster-v11-three-features-deployment.txt`
- `2025-12-19-01-58-33-soarcaster-v13-wind-arrows-map-overhaul.txt`
- `2025-12-19-02-20-23-soarcaster-v14-deployment-analysis.txt`

Current session = v15

---

# 🎯 COPY THIS TO START NEW CHAT

```
I'm continuing development of SoarCaster, a paragliding site/weather app for NSW Australia.

## Live App
http://185.189.46.100:3000

## Tech Stack
- Next.js 14 (App Router)
- TypeScript
- Prisma + PostgreSQL
- Tailwind CSS
- Mapbox GL JS
- Open-Meteo (wind) + Tomorrow.io (rain)

## Credentials
- VPS: root@185.189.46.100 (pw: 9R9Nkg5c)
- Database: postgresql://soarcaster:SoarCaster2025!@localhost:5432/soarcaster
- Mapbox: pk.eyJ1IjoiamRhbGdldHkiLCJhIjoiY21qOXU2ZmczMDAxYzNqcHV6djNjMnhieCJ9.Q9Y6tvSdymtEuITPwo6ejQ
- Tomorrow.io: 8kG5s9N8yEsRelJRKqLNwQKGGKAA2YaW
- Windy: 89VayHagTJMS5TF3mIAmRazAoHJUXqER

## Current State (v15)
Working:
- Dashboard with site cards, scores, timelines
- Map with pill-style wind markers
- Site detail pages
- Real weather data (Open-Meteo + Tomorrow.io)
- Time selector that syncs data

Known bugs:
1. Sites disappear when clicking Rain button (z-index issue in SiteMap.tsx)
2. Redundant bottom popup on map page (need to remove from explore/page.tsx lines ~396-481)
3. Rain radar is live-only, doesn't change with time slider

## GitHub
https://github.com/Quilmining/SoarCasterBuild

## What I want to do:
[YOUR REQUEST HERE]
```

---

# 🔮 SUGGESTED NEXT STEPS

## Immediate (Bug Fixes)
1. Fix rain layer z-index
2. Remove duplicate popup
3. Clarify rain is "live" not forecast

## Short Term
4. Add loading spinners during data fetch
5. Cache Tomorrow.io responses
6. Mobile responsive improvements
7. Set up domain (soarcaster.com)
8. SSL certificate

## Medium Term
9. User authentication
10. Save favorite sites
11. Personal home location setting
12. Push notifications for good conditions

## Long Term
13. More sites (all of Australia)
14. Real-time weather station integration
15. Pilot check-in system
16. XC route planning
17. Community features

---

**This document is your complete reference. Save it!**
