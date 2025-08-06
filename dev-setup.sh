#!/bin/bash
echo "🛠️ Configuring environment for development mode..."

# Check if .env exists, if not copy from dev template
if [[ ! -f ".env" ]]; then
    if [[ -f ".env.dev.example" ]]; then
        cp .env.dev.example .env
        echo "   ✅ Created .env from .env.dev.example"
    elif [[ -f ".env.example" ]]; then
        cp .env.example .env
        echo "   ✅ Created .env from .env.example"
    else
        echo "   ❌ No .env template found!"
        exit 1
    fi
fi

# Update .env for development mode (use localhost)
echo "📝 Configuring environment for development..."
sed -i 's|DATABASE_URL="postgresql://postgres:[^@]*@db:5432/postgres"|DATABASE_URL="postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@localhost:5432/postgres"|g' .env
sed -i 's|DIRECT_URL="postgresql://postgres:[^@]*@db:5432/postgres"|DIRECT_URL="postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@localhost:5432/postgres"|g' .env
sed -i 's|REDIS_URL=redis://redis:6379|REDIS_URL=redis://localhost:6379|g' .env
sed -i 's|NEXT_PUBLIC_API_URL=http://api:3001|NEXT_PUBLIC_API_URL=http://localhost:3001|g' .env
sed -i 's|OLLAMA_BASE_URL=http://host.docker.internal:11434|OLLAMA_BASE_URL=http://localhost:11434|g' .env

echo ""
echo "✅ Environment configured for development mode!"
echo ""
echo "You can now run:"
echo "  pnpm dev          - Start all services in development"
echo "  pnpm dev:web      - Start just the web app"
echo "  pnpm dev:api      - Start just the API"
echo ""
echo "Make sure you have:"
echo "  - PostgreSQL running on localhost:5432"
echo "  - Redis running on localhost:6379"
echo "  - Supabase running on localhost:54321 (if using)"
echo ""
