# Learning App - Turborepo Monorepo

A comprehensive language learning application built with Next.js, Express, and Supabase.

## 🏗️ Architecture

```
learning_app_lite/
├── apps/
│   ├── web/         # Next.js learning app (port 3005)
│   ├── api/         # Express API service (port 3001)
│   └── docs/        # Documentation site (port 3002)
├── packages/
│   ├── eslint-config/
│   ├── typescript-config/
│   ├── ui/          # Shared UI components
│   └── utils/       # Shared utilities
└── prisma/          # Database schema & client
```

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose (for production mode)
- Node.js 20+ & PNPM 9.0.0 (for development mode)

### Production Mode (Docker) - **Recommended for Testing**

```bash
# This single command starts everything!
bash docker-start.sh
```

That's it! The script handles environment setup, security generation, Docker services, and database setup automatically.

**Access your app:**
- Web App: http://localhost:3005
- API: http://localhost:3001

### Development Mode (Local)

For development with hot reloading:

```bash
# Setup environment for development
bash dev-setup.sh

# Start development servers
pnpm dev              # All services
pnpm dev:web          # Just web app
pnpm dev:api          # Just API
```

**Requirements:**
- PostgreSQL on localhost:5432
- Redis on localhost:6379

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PNPM 9.0.0
- Docker & Docker Compose

### Setup

1. **Clone and install dependencies:**
   ```bash
   git clone <your-repo>
   cd learning_app_turbo
   pnpm install
   ```

2. **Setup environment variables:**
   ```bash
   cp .env.local.example .env.local
   # Edit .env.local with your API keys
   ```

3. **Create Docker network (first time only):**
   ```bash
   docker network create supabase
   ```

4. **Start development environment:**
   ```bash
   # Start everything (Supabase, Redis, all apps)
   pnpm dev

   # Or start individual services
   pnpm dev:web  # Just the web app
   pnpm dev:api  # Just the API
   ```

## 📋 Available Scripts

- `pnpm dev` - Start all apps in development mode
- `pnpm dev:web` - Start only the web app
- `pnpm dev:api` - Start only the API service
- `pnpm build` - Build all apps
- `pnpm lint` - Lint all apps
- `pnpm test` - Run tests
- `pnpm docker:up` - Start Docker services
- `pnpm docker:down` - Stop Docker services
- `pnpm docker:build` - Build and start Docker services
- `pnpm clean` - Clean all build artifacts

## 🐳 Docker Deployment

### Production deployment:
```bash
cd supabase-docker
docker compose up --build
```

### Services will be available at:
- Web App: http://localhost:3001
- API Service: http://localhost:3003
- Supabase Studio: http://localhost:3000
- Supabase API: http://localhost:8000
- Redis: localhost:6379
- PostgreSQL: localhost:5432

## 🔧 Configuration

### Environment Variables

Key environment variables (see `.env.local.example` for full list):
- `REDIS_URL` - Redis connection URL
- `NEXT_PUBLIC_API_URL` - API service URL
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- AI service key (Ollama configuration)

## 🛠️ Development Tips

1. **Hot Reload**: All apps support hot reload in development
2. **Type Safety**: Shared TypeScript configs ensure consistency
3. **Code Sharing**: Use `packages/` for shared code
4. **Independent Scaling**: Each app can be deployed separately

## 📚 Documentation

- [Turborepo Configuration Review](./TURBOREPO_CONFIG_REVIEW.md)
- [API Documentation](./apps/api/README.md)
- [Supabase Setup](./supabase-docker/README.md)

## 🐛 Troubleshooting

### Docker network issues:
```bash
docker network create supabase
```

### Port conflicts:
Check that ports 3001, 3002, 3003, 6379, 5432, 8000 are available

### Redis connection issues:
```bash
# Check Redis is running
docker compose -f supabase-docker/docker-compose.yml ps supabase-redis
```

### Clean install:
```bash
pnpm clean
rm -rf pnpm-lock.yaml
pnpm install
