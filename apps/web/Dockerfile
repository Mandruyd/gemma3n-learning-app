# Build stage
FROM node:20-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install turbo globally
RUN npm install -g turbo

# Copy package files
COPY . .

# Prune workspace to only include web app and its dependencies
RUN turbo prune web --docker

# Install dependencies
FROM node:20-alpine AS installer
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy pruned lockfile and package.json files
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml

# Install pnpm and dependencies
RUN npm install -g pnpm
RUN pnpm install --frozen-lockfile

# Build the project
FROM node:20-alpine AS runner
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy everything from installer
COPY --from=installer /app/ .

# Copy source code
COPY --from=builder /app/out/full/ .

# Build the app
RUN npm run build -- --filter=web

# Production image
FROM node:20-alpine AS production
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Don't run as root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Copy built application
COPY --from=runner /app/apps/web/.next/standalone ./
COPY --from=runner /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=runner /app/apps/web/public ./apps/web/public

USER nextjs

EXPOSE 3001

ENV PORT 3001
ENV HOSTNAME "0.0.0.0"

CMD ["node", "apps/web/server.js"]
