const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, Header, Footer, 
        AlignmentType, PageOrientation, LevelFormat, HeadingLevel, BorderStyle, WidthType, 
        PageNumber, PageBreak, ShadingType } = require('docx');
const fs = require('fs');

// Table border style
const tableBorder = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const cellBorders = { top: tableBorder, bottom: tableBorder, left: tableBorder, right: tableBorder };

// Header cell helper
const headerCell = (text, width = 4680) => new TableCell({
  borders: cellBorders,
  width: { size: width, type: WidthType.DXA },
  shading: { fill: "1a365d", type: ShadingType.CLEAR },
  children: [new Paragraph({ 
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text, bold: true, color: "FFFFFF", size: 22, font: "Arial" })]
  })]
});

// Data cell helper
const dataCell = (text, width = 4680) => new TableCell({
  borders: cellBorders,
  width: { size: width, type: WidthType.DXA },
  children: [new Paragraph({ children: [new TextRun({ text, size: 22, font: "Arial" })] })]
});

const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal",
        run: { size: 56, bold: true, color: "1a365d", font: "Arial" },
        paragraph: { spacing: { before: 0, after: 200 }, alignment: AlignmentType.CENTER } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 32, bold: true, color: "1a365d", font: "Arial" },
        paragraph: { spacing: { before: 400, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 26, bold: true, color: "2d4a6f", font: "Arial" },
        paragraph: { spacing: { before: 300, after: 150 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, color: "3d5a80", font: "Arial" },
        paragraph: { spacing: { before: 200, after: 100 }, outlineLevel: 2 } },
    ]
  },
  numbering: {
    config: [
      { reference: "bullet-list",
        levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbered-mvp",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbered-phase2",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbered-vps",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ]
  },
  sections: [{
    properties: {
      page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } }
    },
    headers: {
      default: new Header({ children: [new Paragraph({ 
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: "SoarCaster Strategic Plan", italics: true, size: 20, color: "666666" })]
      })] })
    },
    footers: {
      default: new Footer({ children: [new Paragraph({ 
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "Page ", size: 20 }), new TextRun({ children: [PageNumber.CURRENT], size: 20 }), new TextRun({ text: " of ", size: 20 }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 20 })]
      })] })
    },
    children: [
      // TITLE PAGE
      new Paragraph({ spacing: { before: 2000 }, children: [] }),
      new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("SOARCASTER")] }),
      new Paragraph({ 
        alignment: AlignmentType.CENTER, 
        spacing: { after: 400 },
        children: [new TextRun({ text: "Strategic Development Plan", size: 36, color: "3d5a80" })] 
      }),
      new Paragraph({ 
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [new TextRun({ text: "NSW-First Paragliding Intelligence Platform", size: 28, italics: true, color: "666666" })] 
      }),
      new Paragraph({ 
        alignment: AlignmentType.CENTER,
        spacing: { before: 800 },
        children: [new TextRun({ text: "Version 2.0 — Revised Strategy", size: 24, color: "666666" })] 
      }),
      new Paragraph({ 
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "December 2025", size: 24, color: "666666" })] 
      }),
      new Paragraph({ 
        alignment: AlignmentType.CENTER,
        spacing: { before: 1200 },
        children: [new TextRun({ text: "soarcaster.com", size: 24, bold: true, color: "1a365d" })] 
      }),
      
      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),
      
      // EXECUTIVE SUMMARY
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Executive Summary")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("SoarCaster is a next-generation paragliding site intelligence platform designed to answer the fundamental question every pilot asks: \"Where can I safely fly today?\" Unlike existing solutions that fragment information across multiple apps, SoarCaster delivers trusted local site intelligence with skill-appropriate recommendations.")] 
      }),
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("The Wedge Strategy")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("Rather than competing head-to-head with established flight instruments (XCTrack, FlySkyHy) or attempting to build everything at once, SoarCaster focuses on an underserved wedge: ")] 
      }),
      new Paragraph({ 
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 200 },
        children: [new TextRun({ text: "Trusted Local Site Intelligence + Access Rules + Skill-Gated Flyability", bold: true, size: 24, color: "1a365d" })] 
      }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("This is the part competitors consistently struggle to keep fresh. By solving governance (who can edit, audit trails, verification timestamps) and sensitivity (private sites, access requirements), SoarCaster builds a defensible moat before expanding.")] 
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Key Differentiators")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Site Governance: ", bold: true }), new TextRun("Club ownership of sites, edit permissions, audit trails, verification timestamps")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Sensitivity Controls: ", bold: true }), new TextRun("Private/sensitive site flags, access requirements, capacity limits")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Confidence Meter: ", bold: true }), new TextRun("Station coverage + forecast agreement + variability scoring")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Data Provenance: ", bold: true }), new TextRun("Source + license tracking per field (legal protection + trust)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Skill Gating: ", bold: true }), new TextRun("PG2/PG3/PG4+ thresholds that tighten acceptable conditions")] }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // MARKET CONTEXT
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Market Context")] }),
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("The Problem")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("Pilots currently use 4-6 different tools to plan a single flight: weather apps, site databases, webcams, NOTAM checkers, and club forums. This fragmentation creates friction and increases the chance of missing critical information.")] 
      }),
      
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Competitor Landscape (Updated)")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("The market is more crowded than initially assessed. Key players include:")] 
      }),

      new Table({
        columnWidths: [2340, 3510, 3510],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Competitor", 2340),
            headerCell("Strengths", 3510),
            headerCell("Weaknesses", 3510)
          ]}),
          new TableRow({ children: [
            dataCell("ParaglidingMap", 2340),
            dataCell("15K+ sites, 39K webcams, NOTAM, time slider, huge DB", 3510),
            dataCell("Clunky UI, aggressive paywall, slow, outdated data", 3510)
          ]}),
          new TableRow({ children: [
            dataCell("Gaggle", 2340),
            dataCell("Modern UI, groups, 'Ask' chatbot, live tracking", 3510),
            dataCell("PPG-focused, newer (less data), subscription fatigue", 3510)
          ]}),
          new TableRow({ children: [
            dataCell("XCTrack", 2340),
            dataCell("Best flight computer, free, open source", 3510),
            dataCell("Android only, steep learning curve, no site discovery", 3510)
          ]}),
          new TableRow({ children: [
            dataCell("FlySkyHy", 2340),
            dataCell("Excellent flight instrument, iOS native", 3510),
            dataCell("iOS only, no site DB, dated UI", 3510)
          ]}),
          new TableRow({ children: [
            dataCell("Wingman", 2340),
            dataCell("Modern, Apple Watch, record/analyze/improve", 3510),
            dataCell("iOS only, no site intelligence", 3510)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("NSW Market Size")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("NSW has approximately 1,000-1,100 active NSWHPA members. This is perfect for product-market fit validation but requires national/global expansion for meaningful ARR.")] 
      }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // MVP SPECIFICATION
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("MVP Specification (Phase 1)")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("The MVP is deliberately tight to reduce failure modes and accelerate time-to-feedback.")] 
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Core Features (Keep)")] }),
      new Paragraph({ numbering: { reference: "numbered-mvp", level: 0 }, children: [new TextRun({ text: "\"Best 3 sites in the next 3 hours\" ", bold: true }), new TextRun("— The hero feature. Given your location and skill level, show the top 3 flyable sites with a simple flyability score.")] }),
      new Paragraph({ numbering: { reference: "numbered-mvp", level: 0 }, children: [new TextRun({ text: "Site Pages ", bold: true }), new TextRun("— Wind window (site-specific acceptable ranges), nearest weather stations, rules/sensitivity flags, last verified timestamp, data provenance per field.")] }),
      new Paragraph({ numbering: { reference: "numbered-mvp", level: 0 }, children: [new TextRun({ text: "Skill Gating ", bold: true }), new TextRun("— PG2/PG3/PG4+ skill levels that tighten acceptable wind/gust thresholds. Beginners see safer defaults.")] }),
      new Paragraph({ numbering: { reference: "numbered-mvp", level: 0 }, children: [new TextRun({ text: "Confidence Meter ", bold: true }), new TextRun("— Visual indicator showing: station coverage (how many nearby?), forecast model agreement, condition variability.")] }),
      new Paragraph({ numbering: { reference: "numbered-mvp", level: 0 }, children: [new TextRun({ text: "Governance System ", bold: true }), new TextRun("— Who can edit site rules/wind windows, complete audit trail, verification workflow.")] }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Deferred Features (Phase 2)")] }),
      new Paragraph({ numbering: { reference: "numbered-phase2", level: 0 }, children: [new TextRun({ text: "\"Local Chatter\" and \"Ask a Local\" ", bold: true }), new TextRun("— Moderation, liability, and toxicity risks. Start with deep-links to existing local channels (WhatsApp/Telegram groups, club contacts).")] }),
      new Paragraph({ numbering: { reference: "numbered-phase2", level: 0 }, children: [new TextRun({ text: "Full Flight Instrument ", bold: true }), new TextRun("— Don't fight XCTrack/FlySkyHy early. Consider integration partnerships instead.")] }),
      new Paragraph({ numbering: { reference: "numbered-phase2", level: 0 }, children: [new TextRun({ text: "ML Thermal Prediction ", bold: true }), new TextRun("— Start with site-specific wind windows (like Flybubble Weather). ML requires data and iteration.")] }),
      new Paragraph({ numbering: { reference: "numbered-phase2", level: 0 }, children: [new TextRun({ text: "School SaaS Platform ", bold: true }), new TextRun("— Focus on site intelligence first. Schools can be Phase 3.")] }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // TECHNICAL ARCHITECTURE
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Technical Architecture")] }),
      
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Stack Overview")] }),
      new Table({
        columnWidths: [3120, 6240],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Layer", 3120),
            headerCell("Technology", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Frontend", 3120),
            dataCell("Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Backend", 3120),
            dataCell("Next.js API Routes, tRPC for type-safe APIs", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Database", 3120),
            dataCell("PostgreSQL + PostGIS (geospatial), Prisma ORM", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Caching", 3120),
            dataCell("Redis (weather + flyability queries)", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Job Queue", 3120),
            dataCell("BullMQ (ingestion, station pulls, recomputes)", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Maps", 3120),
            dataCell("Mapbox GL JS (3D terrain, markers, layers)", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Auth", 3120),
            dataCell("NextAuth.js (social login + magic links)", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Deployment", 3120),
            dataCell("Ubuntu VPS, Docker, Nginx, Let's Encrypt SSL", 6240)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("Database Schema (Core Tables)")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("The schema emphasizes data provenance and audit trails as first-class concerns:")] 
      }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "sites ", bold: true }), new TextRun("— Core site data with geospatial point, elevation, launch directions")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "site_wind_windows ", bold: true }), new TextRun("— Per-direction wind ranges (min, max, ideal) with skill level modifiers")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "site_attributes ", bold: true }), new TextRun("— Flexible key-value with source, license, last_verified, verified_by")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "site_sensitivity ", bold: true }), new TextRun("— Privacy flags, access requirements, capacity, contact pathways")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "weather_stations ", bold: true }), new TextRun("— Station metadata with reliability scoring")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "weather_observations ", bold: true }), new TextRun("— Time-series observations (wind speed, direction, gusts, temp)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "audit_log ", bold: true }), new TextRun("— Complete change history for governance compliance")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "users, user_skills ", bold: true }), new TextRun("— User profiles with verified skill levels")] }),

      // PAGE BREAK  
      new Paragraph({ children: [new PageBreak()] }),

      // DESIGN PRINCIPLES
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Design Principles")] }),
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Premium + Functional")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("The #1 constraint for paragliding apps is outdoor readability. The design must be \"instantly scannable\" rather than \"UI candy\".")] 
      }),

      new Table({
        columnWidths: [3120, 6240],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Principle", 3120),
            headerCell("Implementation", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Dual Themes", 3120),
            dataCell("Ship both dark + light from day 1. Dark mode on a bright day can be worse than light.", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("WCAG Compliance", 3120),
            dataCell("Contrast ≥ 4.5:1 for all core text. Big tap targets (min 44px). Reduced motion support.", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Minimal Glassmorphism", 3120),
            dataCell("Frosted cards reduce contrast on busy map backgrounds. Use sparingly.", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("3D Terrain", 3120),
            dataCell("In the map experience only, not as a heavy hero. Performance and battery matter.", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Typography", 3120),
            dataCell("Premium but readable. Geist or Satoshi for headings, system fonts for body.", 6240)
          ]}),
          new TableRow({ children: [
            dataCell("Color Palette", 3120),
            dataCell("Sky blues, sunset oranges, aurora greens. Muted for readability, vibrant for accents.", 6240)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("Information Hierarchy")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("The home screen must answer \"Can I fly today?\" within 3 seconds:")] 
      }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Hero: ", bold: true }), new TextRun("Best site right now with flyability score (0-100) and confidence indicator")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Cards: ", bold: true }), new TextRun("Top 3 sites sorted by flyability, skill-appropriate")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Map: ", bold: true }), new TextRun("Color-coded markers (red=no, amber=marginal, green=flyable)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Timeline: ", bold: true }), new TextRun("Scrubber showing conditions for next 3 hours")] }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // DEVELOPMENT PHASES
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Development Phases")] }),
      
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Phase 1: Foundation (Weeks 1-4)")] }),
      new Table({
        columnWidths: [1560, 4680, 3120],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Module", 1560),
            headerCell("Description", 4680),
            headerCell("Deliverables", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("1.1", 1560),
            dataCell("Project Setup: Monorepo, Next.js 14, TypeScript, Tailwind, CI/CD", 4680),
            dataCell("Running dev environment", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("1.2", 1560),
            dataCell("Database: PostgreSQL + PostGIS schema, Prisma, Redis, migrations", 4680),
            dataCell("Complete schema + seeds", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("1.3", 1560),
            dataCell("Auth: NextAuth.js, social login, magic links, user profiles", 4680),
            dataCell("Working auth flow", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("1.4", 1560),
            dataCell("Map: Mapbox GL, 3D terrain toggle, markers, offline caching", 4680),
            dataCell("Interactive map component", 3120)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("Phase 2: Site Intelligence (Weeks 5-10)")] }),
      new Table({
        columnWidths: [1560, 4680, 3120],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Module", 1560),
            headerCell("Description", 4680),
            headerCell("Deliverables", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("2.1", 1560),
            dataCell("Site Database: NSW sites, wind windows, attributes, provenance tracking", 4680),
            dataCell("50+ NSW sites seeded", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("2.2", 1560),
            dataCell("Weather Integration: Open-Meteo, Holfuy stations, BullMQ jobs", 4680),
            dataCell("Real-time weather feed", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("2.3", 1560),
            dataCell("Flyability Engine: Wind window matching, skill gating, confidence scoring", 4680),
            dataCell("Working flyability API", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("2.4", 1560),
            dataCell("Governance: Edit permissions, audit log, verification workflow", 4680),
            dataCell("Admin + editor roles", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("2.5", 1560),
            dataCell("Site Pages: Detail views, rules, sensitivity, station coverage", 4680),
            dataCell("Complete site UI", 3120)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("Phase 3: Polish + Launch (Weeks 11-14)")] }),
      new Table({
        columnWidths: [1560, 4680, 3120],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Module", 1560),
            headerCell("Description", 4680),
            headerCell("Deliverables", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("3.1", 1560),
            dataCell("Home Screen: Best 3 sites hero, timeline scrubber, quick actions", 4680),
            dataCell("Hero experience", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("3.2", 1560),
            dataCell("Mobile Optimization: PWA, responsive, offline-first critical paths", 4680),
            dataCell("PWA installable", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("3.3", 1560),
            dataCell("Beta Program: 20-50 NSW pilots, feedback collection, iteration", 4680),
            dataCell("Beta feedback doc", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("3.4", 1560),
            dataCell("Production Deploy: SSL, monitoring, backups, error tracking", 4680),
            dataCell("Live at soarcaster.com", 3120)
          ]}),
        ]
      }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // VPS SETUP GUIDE
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("VPS Setup Guide")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("Complete instructions for setting up the Ubuntu VPS at 185.189.46.100.")] 
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Step 1: Initial Server Setup")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("SSH into server: ssh root@185.189.46.100")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Update system: apt update && apt upgrade -y")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Install essentials: apt install -y curl git build-essential")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Install Node.js 20: curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt install -y nodejs")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Install pnpm: npm install -g pnpm")] }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Step 2: PostgreSQL + PostGIS")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Install PostgreSQL: apt install -y postgresql postgresql-contrib postgis")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Create database and user (see setup script in repository)")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Enable PostGIS extension: CREATE EXTENSION postgis;")] }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Step 3: Redis")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Install Redis: apt install -y redis-server")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Enable and start: systemctl enable redis-server && systemctl start redis-server")] }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Step 4: Clone and Configure")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Clone repo: git clone https://github.com/Quilmining/SoarCasterBuild.git /var/www/soarcaster")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Copy environment file: cp .env.example .env")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Edit .env with database credentials, API keys, etc.")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Install dependencies: pnpm install")] }),
      new Paragraph({ numbering: { reference: "numbered-vps", level: 0 }, children: [new TextRun("Run migrations: pnpm db:migrate")] }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // DATA STRATEGY
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Data Strategy")] }),
      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Data Provenance Model")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("Every piece of site data tracks its source, license, and verification status. This is both a legal protection and a trust signal to users.")] 
      }),

      new Table({
        columnWidths: [2340, 3120, 3900],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Field", 2340),
            headerCell("Type", 3120),
            headerCell("Purpose", 3900)
          ]}),
          new TableRow({ children: [
            dataCell("source", 2340),
            dataCell("enum (dhv, ffvl, club, user, admin)", 3120),
            dataCell("Where did this data come from?", 3900)
          ]}),
          new TableRow({ children: [
            dataCell("source_url", 2340),
            dataCell("string (nullable)", 3120),
            dataCell("Link to original source for attribution", 3900)
          ]}),
          new TableRow({ children: [
            dataCell("license", 2340),
            dataCell("enum (public, cc-by, restricted, proprietary)", 3120),
            dataCell("What can we do with this data?", 3900)
          ]}),
          new TableRow({ children: [
            dataCell("last_verified", 2340),
            dataCell("timestamp", 3120),
            dataCell("When was this last confirmed accurate?", 3900)
          ]}),
          new TableRow({ children: [
            dataCell("verified_by", 2340),
            dataCell("user_id (nullable)", 3120),
            dataCell("Who verified it? (audit trail)", 3900)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("NSW Site Data Sources")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "NSWHPA Site Guide: ", bold: true }), new TextRun("Official NSW sites with rules (permission required)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Club Contributions: ", bold: true }), new TextRun("Local clubs verify and maintain their sites")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Paragliding Earth: ", bold: true }), new TextRun("Open database (check license terms)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "User Reports: ", bold: true }), new TextRun("Crowdsourced updates with verification workflow")] }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("Weather Data Sources")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Open-Meteo: ", bold: true }), new TextRun("Free forecast API, multiple models (GFS, ECMWF, ICON)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "Holfuy: ", bold: true }), new TextRun("Real-time stations popular with paragliders")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "BOM (Bureau of Meteorology): ", bold: true }), new TextRun("Australian official data")] }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // RISK ASSESSMENT
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Risk Assessment")] }),

      new Table({
        columnWidths: [2340, 1560, 2340, 3120],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Risk", 2340),
            headerCell("Likelihood", 1560),
            headerCell("Impact", 2340),
            headerCell("Mitigation", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("Data licensing disputes", 2340),
            dataCell("Medium", 1560),
            dataCell("High", 2340),
            dataCell("Provenance tracking, link-out to sources, prioritize user-generated content", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("Sensitive site exposure", 2340),
            dataCell("High", 1560),
            dataCell("High", 2340),
            dataCell("Sensitivity flags, club ownership, access requirements, audit trails", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("Flyability score liability", 2340),
            dataCell("Medium", 1560),
            dataCell("High", 2340),
            dataCell("Confidence meter, clear disclaimers, \"decision support not permission\"", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("User acquisition", 2340),
            dataCell("Medium", 1560),
            dataCell("Medium", 2340),
            dataCell("Club partnerships, instructor relationships, word-of-mouth in small community", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("Competitor response", 2340),
            dataCell("Low", 1560),
            dataCell("Low", 2340),
            dataCell("Governance moat is hard to replicate, speed to NSW market", 3120)
          ]}),
          new TableRow({ children: [
            dataCell("Weather API costs", 2340),
            dataCell("Low", 1560),
            dataCell("Medium", 2340),
            dataCell("Open-Meteo free tier, Redis caching, rate limiting", 3120)
          ]}),
        ]
      }),

      // PAGE BREAK
      new Paragraph({ children: [new PageBreak()] }),

      // SUCCESS METRICS
      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Success Metrics")] }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Phase 1 (MVP) Success Criteria")] }),
      new Table({
        columnWidths: [4680, 4680],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Metric", 4680),
            headerCell("Target", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("NSW sites with complete data", 4680),
            dataCell("50+ sites (covering major flying areas)", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Beta users (active in last 7 days)", 4680),
            dataCell("30+ pilots", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Flyability accuracy (user-reported)", 4680),
            dataCell(">75% \"helpful\" ratings", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Page load time (LCP)", 4680),
            dataCell("<2.5 seconds", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Club partnerships", 4680),
            dataCell("2+ NSW clubs actively contributing", 4680)
          ]}),
        ]
      }),

      new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun("Year 1 Goals")] }),
      new Table({
        columnWidths: [4680, 4680],
        rows: [
          new TableRow({ tableHeader: true, children: [
            headerCell("Metric", 4680),
            headerCell("Target", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Registered users", 4680),
            dataCell("500+ (50% of NSW pilot population)", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Monthly active users", 4680),
            dataCell("200+", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Sites with governance (club-owned)", 4680),
            dataCell("30+", 4680)
          ]}),
          new TableRow({ children: [
            dataCell("Expansion to other states", 4680),
            dataCell("VIC + QLD pilot data", 4680)
          ]}),
        ]
      }),

      // FINAL PAGE
      new Paragraph({ children: [new PageBreak()] }),

      new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Next Steps")] }),
      new Paragraph({ 
        spacing: { after: 200 },
        children: [new TextRun("Immediate actions to begin development:")] 
      }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "1. VPS Setup: ", bold: true }), new TextRun("Run setup script on 185.189.46.100 (commands in this document)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "2. DNS Configuration: ", bold: true }), new TextRun("Point soarcaster.com A record to 185.189.46.100")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "3. API Keys: ", bold: true }), new TextRun("Obtain Mapbox token (free tier sufficient for MVP)")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "4. Module 1.1: ", bold: true }), new TextRun("Begin project setup with AI-assisted development")] }),
      new Paragraph({ numbering: { reference: "bullet-list", level: 0 }, children: [new TextRun({ text: "5. Site Data: ", bold: true }), new TextRun("Begin compiling NSW site information from NSWHPA and clubs")] }),

      new Paragraph({ 
        alignment: AlignmentType.CENTER,
        spacing: { before: 600 },
        children: [new TextRun({ text: "—— End of Strategic Plan ——", italics: true, color: "666666" })] 
      }),
    ]
  }]
});

Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("/home/claude/SoarCasterBuild/docs/SoarCaster_Strategic_Plan_v2.docx", buffer);
  console.log("Strategic plan generated successfully!");
});
