# SoarCaster 🪂

**NSW-First Paragliding Site Intelligence Platform**

> "Where can I safely fly today?"

SoarCaster answers the fundamental question every paraglider pilot asks by delivering trusted local site intelligence with skill-appropriate recommendations.

## 🎯 The Wedge Strategy

Rather than competing head-to-head with established flight instruments, SoarCaster focuses on an underserved wedge:

**Trusted Local Site Intelligence + Access Rules + Skill-Gated Flyability**

This is the part competitors consistently struggle to keep fresh.

## ✨ Key Features (MVP)

- **Best 3 Sites in 3 Hours** — Given your location and skill level, see the top 3 flyable sites
- **Site Pages** — Wind windows, nearest stations, rules/sensitivity, verification timestamps
- **Skill Gating** — PG2/PG3/PG4+ thresholds that tighten acceptable conditions
- **Confidence Meter** — Station coverage + forecast agreement + variability scoring
- **Governance System** — Club ownership, edit permissions, complete audit trail
- **Data Provenance** — Source + license tracking per field

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion |
| Backend | Next.js API Routes, tRPC |
| Database | PostgreSQL + PostGIS, Prisma ORM |
| Caching | Redis |
| Job Queue | BullMQ |
| Maps | Mapbox GL JS |
| Auth | NextAuth.js |

## 📁 Project Structure

```
soarcaster/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/            # Auth routes (login, register)
│   │   ├── (main)/            # Main app routes
│   │   ├── api/               # API routes
│   │   └── layout.tsx         # Root layout
│   ├── components/            # React components
│   │   ├── ui/               # Base UI components
│   │   ├── map/              # Map-related components
│   │   ├── site/             # Site-related components
│   │   └── weather/          # Weather components
│   ├── lib/                   # Utility libraries
│   │   ├── db/               # Database utilities
│   │   ├── weather/          # Weather API clients
│   │   └── flyability/       # Flyability calculation engine
│   ├── hooks/                # Custom React hooks
│   ├── types/                # TypeScript type definitions
│   └── styles/               # Global styles
├── prisma/
│   ├── schema.prisma         # Database schema
│   ├── migrations/           # Database migrations
│   └── seed.ts               # Seed data
├── public/                   # Static assets
├── docs/                     # Documentation
├── scripts/                  # Utility scripts
└── tests/                    # Test files
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- pnpm 8+
- PostgreSQL 15+ with PostGIS
- Redis 7+

### Development Setup

```bash
# Clone repository
git clone https://github.com/Quilmining/SoarCasterBuild.git
cd SoarCasterBuild

# Install dependencies
pnpm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
# DATABASE_URL, REDIS_URL, MAPBOX_TOKEN, etc.

# Run database migrations
pnpm db:migrate

# Seed initial data
pnpm db:seed

# Start development server
pnpm dev
```

### Production Deployment

See `docs/deployment.md` for complete VPS setup instructions.

## 📊 Development Phases

### Phase 1: Foundation (Weeks 1-4)
- [x] Project setup, monorepo structure
- [ ] Database schema with PostGIS
- [ ] Authentication flow
- [ ] Interactive map component

### Phase 2: Site Intelligence (Weeks 5-10)
- [ ] NSW site database (50+ sites)
- [ ] Weather integration (Open-Meteo, Holfuy)
- [ ] Flyability calculation engine
- [ ] Governance and audit system
- [ ] Site detail pages

### Phase 3: Polish + Launch (Weeks 11-14)
- [ ] Home screen hero experience
- [ ] PWA optimization
- [ ] Beta testing with NSW pilots
- [ ] Production deployment

## 🔑 Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/soarcaster"

# Redis
REDIS_URL="redis://localhost:6379"

# Auth
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# Maps
NEXT_PUBLIC_MAPBOX_TOKEN="your-mapbox-token"

# Weather APIs
OPEN_METEO_API_URL="https://api.open-meteo.com/v1"
```

## 📝 License

Proprietary - All rights reserved

## 🤝 Contributing

This is a private project. Contact for collaboration inquiries.

---

**Built for NSW pilots, by pilots.** 🇦🇺
