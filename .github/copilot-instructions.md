# Project Overview

This is an AI-powered language learning application built as a Turborepo monorepo. The app focuses on Italian and Spanish language learning with gamification, multiplayer features, and AI-powered adaptive content generation.

## Folder Structure

- `/apps/web`: Next.js 15 app (port 3005) - Main learning platform
- `/apps/api`: Express.js API service (ESM modules) - Rate limiting & real-time features  
- `/apps/docs`: Next.js documentation site (port 3002)
- `/apps/mobile`: React Native app (excluded from pnpm workspace)
- `/packages`: Shared libraries (eslint-config, typescript-config, ui, utils)
- `/supabase`: Database schema & migrations
- `/supabase-docker`: Local development environment with Docker Compose
- `/prisma`: Database schema & Prisma client (root level)
- `/courses`: Static course content for Italian/Spanish
- `/memory-bank`: Project documentation and context

## Libraries and Frameworks

- **Frontend**: Next.js 15.2.4 with App Router, React 19, TypeScript 5.8.2, Tailwind CSS 4
- **UI Components**: Radix UI primitives, Framer Motion 12 for animations
- **State Management**: Zustand 5 for client state, TanStack Query 5 for server state
- **Backend**: Express.js (ESM), Supabase (PostgreSQL, Auth, Real-time), Prisma 6.10 ORM
- **AI Services**: Vercel AI SDK 4.3, OpenAI GPT, Google Gemini, Ollama for local LLMs
- **Speech**: ElevenLabs, LMNT, OpenAI TTS for text-to-speech synthesis
- **Caching**: Redis (ioredis 5.6) for AI content caching and rate limiting
- **Real-time**: Socket.IO 4.8 for multiplayer features, Supabase subscriptions

## Package Manager and Development

- **Use PNPM exclusively** (version 9.0.0) - never use npm or yarn
- **Turborepo 2.5.4** for monorepo task orchestration
- **Workspace dependencies**: Use `"@repo/utils": "workspace:*"` syntax
- **Development**: `pnpm dev` (all), `pnpm dev:web`, `pnpm dev:api`
- **Database**: `pnpm db:setup`, `pnpm db:push`, `pnpm db:reset`
- **Docker**: `pnpm docker:up` for Supabase + Redis local environment

## Coding Standards

- **TypeScript only** - no JavaScript files allowed
- **Import order**: React hooks, Next.js, UI components, stores, services
- **Components**: Function declarations, hooks first, then state, then event handlers
- **State management**: Zustand with persist middleware for client state
- **Database**: Prisma client with proper error handling and transactions
- **AI integration**: Use unified `aiServiceClient` with provider/model selection
- **Error handling**: Graceful degradation for AI/speech service failures
- **Performance**: TanStack Query for caching, lazy loading for heavy components

## UI Guidelines

- **Design system**: Radix UI components with Tailwind CSS styling
- **Responsive**: Mobile-first approach with consistent spacing
- **Animations**: Framer Motion for smooth transitions
- **Loading states**: Consistent spinner patterns with proper ARIA labels
- **Error states**: User-friendly error messages with retry mechanisms

## Database and Security

- **Schema location**: `prisma/schema.prisma` (root level)
- **Authentication**: Supabase Auth with Row Level Security (RLS) enabled
- **Real-time**: Use Supabase subscriptions, not polling
- **Caching**: Store AI-generated content in Redis to avoid regeneration costs
- **File storage**: Supabase Storage for user uploads and audio files
