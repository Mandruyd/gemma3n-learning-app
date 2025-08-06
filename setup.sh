#!/bin/bash

# Learning App Turborepo Setup Script

echo "🚀 Setting up Learning App Turborepo..."

# Check if pnpm is installed
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm is not installed. Please install it first:"
    echo "   npm install -g pnpm@9.0.0"
    exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Create .env.local from example if it doesn't exist
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local from example..."
    cp .env.local.example .env.local
    echo "✅ Created .env.local - Please update it with your API keys!"
else
    echo "✅ .env.local already exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Create Docker network if it doesn't exist
if ! docker network ls | grep -q supabase; then
    echo "🔧 Creating Docker network..."
    docker network create supabase
else
    echo "✅ Docker network 'supabase' already exists"
fi

# Start Redis and PostgreSQL
echo "🐳 Starting Redis and PostgreSQL..."
docker compose -f supabase-docker/docker-compose.yml up -d supabase-db supabase-redis

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 5

echo "✅ Setup complete!"
echo ""
echo "🎯 Next steps:"
echo "1. Edit .env.local with your API keys"
echo "2. Run 'pnpm dev' to start all services"
echo "3. Visit http://localhost:3001 for the web app"
echo "4. Visit http://localhost:3003/health for the API health check"
echo ""
echo "📚 For more information, see README.md"
