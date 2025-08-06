# Gemma3N Learning App - AI-Powered Language Learning Platform

A comprehensive AI-powered language learning application focusing on Italian and Spanish with gamification and adaptive content generation. Built as a Turborepo monorepo with Next.js, Express, and Supabase.

## ✨ Key Features

- 🤖 **AI-Powered Content**: Dynamic lessons with intelligent content generation
- 🎵 **Text-to-Speech**: Integrated speech synthesis for pronunciation practice
- 🏆 **Gamification**: XP points, streaks, daily quests, and leaderboards
- 📊 **Progress Tracking**: Personalized learning paths with Zustand + Supabase
- 🌍 **Multi-Language**: Italian, Spanish, and Romanian course content
- 🎯 **Interactive Lessons**: Drag-and-drop, translation pairs, and phrase exercises
- 📚 **Reference System**: Grammar guides and vocabulary lookup

## 🏗️ Architecture

```
gemma3n-learning-app/
├── apps/
│   ├── web/                # Next.js 15 app with App Router (port 3005)
│   │   ├── src/app/        # Route handlers and pages
│   │   ├── src/components/ # UI components (Radix + Tailwind)
│   │   ├── src/store/      # Zustand state management
│   │   └── src/lib/        # Services, types, and utilities
│   └── api/                # Express.js API service (port 3001)
│       ├── src/routes/     # REST API endpoints
│       ├── src/services/   # Content generation and caching
│       └── src/utils/      # Utilities and middleware
├── packages/
│   ├── ui/                 # Shared Radix UI components
│   └── utils/              # Shared TypeScript utilities
├── prisma/                 # Database schema and migrations
├── courses/                # Structured lesson content (JSON)
└── supabase/               # Database setup and policies
```

## 🛠️ Tech Stack

**Frontend:** Next.js 15 (App Router) • React 19 • TypeScript 5.8 • Tailwind CSS 4 • Radix UI • Framer Motion  
**Backend:** Express.js (ESM) • Prisma 6.10 ORM • Redis caching  
**Database:** Supabase (PostgreSQL) with Row Level Security  
**AI Services:** Intelligent content generation with speech synthesis  
**State:** Zustand 5 (client) • TanStack Query 5 (server) • Supabase real-time  
**DevOps:** Turborepo 2.5 • PNPM 9.0 • Docker • Jest testing

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose

### Setup & Run

```bash
# Single command setup - handles everything automatically!
./docker-start.sh
```

This script automatically:
- Creates `.env` from template if needed
- Generates secure JWT tokens and passwords
- Builds and starts all Docker services
- Initializes database schema
- Imports course content

**Access your app:**
- Web App: http://localhost:3005

## 📋 Available Scripts

**Docker:** `./docker-start.sh` • `./docker-stop.sh`  
**Utils:** Check logs: `docker compose logs -f`

## 🐳 Docker Setup

```bash
# Start everything (recommended approach)
./docker-start.sh

# Stop all services
./docker-stop.sh

# View logs
docker compose logs -f
```

**What `./docker-start.sh` does:**
✅ Creates `.env` from template  
✅ Generates secure JWT tokens  
✅ Builds and starts all services  
✅ Initializes database schema  
✅ Imports course content  

**Access:** Web app at http://localhost:3005

## 🔧 Configuration

Key environment variables (in `.env`):
```bash
# Database (auto-configured by docker-start.sh)
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379

# Supabase (auto-generated tokens)
NEXT_PUBLIC_SUPABASE_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_ANON_KEY=jwt_token
```

## 🛠️ Development

### Architecture Overview
**Turborepo monorepo** with shared packages and coordinated builds  
**TypeScript** strict mode throughout - no JavaScript files allowed  
**ESLint + Prettier** for consistent code formatting and style  

### Frontend Development
**Next.js 15** with App Router for modern React patterns  
**Tailwind CSS 4** with Radix UI primitives for consistent design  
**Framer Motion** for smooth animations and transitions  
**React 19** with Suspense and concurrent features  

### State Management
**Zustand 5** for client-side state with persistence middleware  
**TanStack Query 5** for server state management and caching  
**Supabase real-time** subscriptions for live data updates  

### Database Architecture  
**PostgreSQL** with Supabase hosting and Row Level Security (RLS)  
**Prisma 6.10 ORM** with generated types for type safety  
**Redis** for content caching and session management  
**Database schema** located in `prisma/schema.prisma`  

### Course Content System
**JSON-based** course structure in `/courses` directory  
**Structured lessons** with metadata, exercises, and translations  
**Multi-language** support (Italian, Spanish, Romanian)  
**Dynamic content** generation and caching system  

### Development Workflow
1. **Docker-first** approach - use `./docker-start.sh` for setup
2. **Hot reload** available for both web and API during development  
3. **Type safety** enforced across the entire monorepo
4. **Shared components** in `/packages` for reusability
5. **Database migrations** handled through Prisma schema changes

### Key Directories
- `apps/web/src/app/` - Next.js App Router pages and API routes
- `apps/web/src/components/` - React components with Radix UI
- `apps/web/src/store/` - Zustand state management stores  
- `apps/api/src/routes/` - Express.js REST API endpoints
- `packages/ui/` - Shared UI components across apps
- `courses/` - Structured language learning content

## 🐛 Troubleshooting

### Common Issues
**Port conflicts:** `lsof -i :3005 -i :3001` then kill processes or change ports  
**Docker network:** `docker network create supabase` then `./docker-start.sh`  
**Reset everything:** `./docker-stop.sh` followed by `./docker-start.sh`  
**Container conflicts:** `docker compose down --remove-orphans --volumes`

### Debugging
**View all logs:** `docker compose logs -f`  
**Specific service:** `docker compose logs -f web` or `docker compose logs -f api`  
**Database logs:** `docker compose logs -f db`  
**Redis logs:** `docker compose logs -f redis`

### Performance
**Database queries:** Check Prisma query performance in logs  
**Redis caching:** Monitor cache hit rates for content  
**Memory usage:** `docker stats` to monitor container resources  
**Build optimization:** Turborepo caches builds across packages

---

Built with ❤️ using Next.js, Supabase, and AI-powered learning technologies.
