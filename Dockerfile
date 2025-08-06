# --- Base Stage ---
FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.14.0 --activate

# --- Dependencies Stage ---
FROM base AS deps
WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json ./apps/web/
COPY apps/api/package.json ./apps/api/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/ui/package.json ./packages/ui/
COPY packages/utils/package.json ./packages/utils/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# --- Builder Stage ---
FROM base AS builder
WORKDIR /app

# Declare build arguments passed from docker-compose.yml
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY

# Copy installed node_modules from the 'deps' stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules

# Copy all source files
COPY . .

# Ensure scripts directory is copied
COPY scripts/ ./scripts/

# Re-run install to link workspaces correctly
RUN pnpm install --frozen-lockfile

# Generate Prisma client
RUN npx prisma generate

# Create a .env.local file inside the web app's directory to provide
# environment variables specifically for the Next.js build process.
# Use fallback values if build args are empty
RUN echo "NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL:-http://localhost:54321}" > apps/web/.env.local
RUN echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY:-eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NDI5NzE2NzUsImV4cCI6MTgwMDc0NzY3NX0.n22vT-aLGzI2-4z2J9Tz_2Z_i5dASR4e_G2E-0_z-bA}" >> apps/web/.env.local

# Build the web application with Docker build flag to disable static optimization
ENV DOCKER_BUILD=true
ENV SKIP_STATIC_OPTIMIZATION=true
RUN cd apps/web && pnpm build:docker

# Build the API
RUN pnpm turbo build --filter=api

# --- Web Runner Stage ---
FROM base AS web-runner
WORKDIR /app

# Copy dependencies and built app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/web ./apps/web
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/src/generated ./src/generated
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/turbo.json ./turbo.json

WORKDIR /app/apps/web
EXPOSE 3005

# Use regular Next.js start command
CMD ["pnpm", "start"]

# --- API Runner Stage ---
FROM base AS api-runner
WORKDIR /app

# Copy dependencies and built app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api ./apps/api
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/src/generated ./src/generated
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/turbo.json ./turbo.json
# Copy Prisma schema for database operations
COPY --from=builder /app/prisma ./prisma

WORKDIR /app/apps/api
EXPOSE 3001
CMD ["pnpm", "start"]
