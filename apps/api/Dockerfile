# Build stage
FROM node:20-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install turbo and pnpm globally
RUN npm install -g turbo pnpm

# Copy package files
COPY . .

# Prune workspace to only include api app and its dependencies
RUN turbo prune api --docker

# Install dependencies
FROM node:20-alpine AS installer
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy pruned lockfile and package.json files
COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/pnpm-lock.yaml ./pnpm-lock.yaml

# Install dependencies
RUN pnpm install --frozen-lockfile

# Build the project
FROM node:20-alpine AS runner
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm and turbo
RUN npm install -g pnpm turbo

# Copy everything from installer
COPY --from=installer /app/ .

# Copy source code
COPY --from=builder /app/out/full/ .

# Build the app
RUN pnpm build --filter=api

# Production image
FROM node:20-alpine AS production
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Don't run as root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S expressjs -u 1001

# Copy built application and dependencies
COPY --from=runner /app/apps/api/dist ./apps/api/dist
COPY --from=runner /app/apps/api/package.json ./apps/api/package.json
COPY --from=runner /app/node_modules ./node_modules
COPY --from=runner /app/apps/api/node_modules ./apps/api/node_modules

USER expressjs

EXPOSE 3003

ENV NODE_ENV production

WORKDIR /app/apps/api

CMD ["node", "dist/index.js"]
