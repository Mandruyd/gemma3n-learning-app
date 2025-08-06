#!/bin/bash
echo "🚀 Starting Learning App with Docker..."
echo ""

# --- Helper Functions ---------------------------------------------------------

# Generate a secure random secret
generate_secret() {
    openssl rand -hex 40 | head -c 40
}

# Base64 URL‑safe encoding (for JWTs)
base64_urlencode() {
    openssl base64 -e -A | tr '+' '-' | tr '/' '_' | tr -d '='
}

# Generate a JWT for Supabase (anon or service_role)
generate_jwt() {
    local role=$1
    local secret=$2

    local header='{"alg":"HS256","typ":"JWT"}'
    # Use fixed timestamps as per Supabase local dev standard
    local payload=$(printf '{"role":"%s","iss":"supabase","iat":1754427600,"exp":1912194000}' "$role")

    local b64_header=$(echo -n "$header" | base64_urlencode)
    local b64_payload=$(echo -n "$payload" | base64_urlencode)

    local signature=$(echo -n "$b64_header.$b64_payload" | openssl dgst -sha256 -hmac "$secret" -binary | base64_urlencode)

    echo "$b64_header.$b64_payload.$signature"
}

# Helper to set an environment variable in a file
set_env_var() {
    local file=$1
    local key=$2
    local value=$3
    
    if grep -q "^${key}=" "$file"; then
        # Update existing variable (handle values with special characters)
        sed -i "s|^${key}=.*|${key}=${value}|" "$file"
    else
        # Add new variable
        echo "${key}=${value}" >> "$file"
    fi
}

# --- Environment Setup -------------------------------------------------------

echo "📝 Setting up environment configuration..."

# Check if .env exists, if not copy from appropriate template
if [[ ! -f ".env" ]]; then
    if [[ -f ".env.docker.example" ]]; then
        cp .env.docker.example .env
        echo "   ✅ Created .env from .env.docker.example"
    elif [[ -f ".env.example" ]]; then
        cp .env.example .env
        echo "   ✅ Created .env from .env.example"
    else
        echo "   ❌ No .env template found!"
        exit 1
    fi
fi

# Load current environment variables
if [[ -f ".env" ]]; then
    export $(grep -v '^#' .env | xargs)
fi

# Configure environment for Docker mode (use container service names)
echo "   🔧 Configuring for Docker container networking..."

# Update database URLs to use Docker service names
set_env_var ".env" "DATABASE_URL" "postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@db:5432/postgres"
set_env_var ".env" "DIRECT_URL" "postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@db:5432/postgres"

# Update Redis URL for Docker
set_env_var ".env" "REDIS_URL" "redis://redis:6379"

# Update API URL for Docker internal communication
set_env_var ".env" "NEXT_PUBLIC_API_URL" "http://localhost:3001"

# Update Ollama URL for custom host
set_env_var ".env" "OLLAMA_BASE_URL" "http://100.69.14.125:11434"

# --- Security Setup ----------------------------------------------------------

echo "🔐 Checking and generating security tokens..."

GENERATED_SOMETHING=false

# Reload env vars after potential updates
if [[ -f ".env" ]]; then
    export $(grep -v '^#' .env | xargs)
fi

# Generate JWT secret if using default
if [[ "$JWT_SECRET" == *"this-is-a-super-secret"* ]] || [[ -z "$JWT_SECRET" ]]; then
    JWT_SECRET=$(generate_secret)
    set_env_var ".env" "JWT_SECRET" "$JWT_SECRET"
    echo "   ✅ Generated new JWT_SECRET"
    GENERATED_SOMETHING=true
fi

# Generate Postgres password if using default
if [[ "$POSTGRES_PASSWORD" == "postgres" ]] || [[ -z "$POSTGRES_PASSWORD" ]]; then
    POSTGRES_PASSWORD=$(generate_secret)
    set_env_var ".env" "POSTGRES_PASSWORD" "$POSTGRES_PASSWORD"
    echo "   ✅ Generated new POSTGRES_PASSWORD"
    GENERATED_SOMETHING=true
fi

# Generate ANON_KEY if using demo key
if [[ "$NEXT_PUBLIC_SUPABASE_ANON_KEY" == *"supabase-demo"* ]] || [[ -z "$NEXT_PUBLIC_SUPABASE_ANON_KEY" ]]; then
    ANON_KEY=$(generate_jwt "anon" "$JWT_SECRET")
    set_env_var ".env" "NEXT_PUBLIC_SUPABASE_ANON_KEY" "$ANON_KEY"
    echo "   ✅ Generated new ANON_KEY"
    GENERATED_SOMETHING=true
fi

# Generate SERVICE_ROLE_KEY if using demo key
if [[ "$SUPABASE_SERVICE_KEY" == *"supabase-demo"* ]] || [[ -z "$SUPABASE_SERVICE_KEY" ]]; then
    SERVICE_KEY=$(generate_jwt "service_role" "$JWT_SECRET")
    set_env_var ".env" "SUPABASE_SERVICE_KEY" "$SERVICE_KEY"
    echo "   ✅ Generated new SERVICE_ROLE_KEY"
    GENERATED_SOMETHING=true
fi

# Generate dashboard credentials if using defaults
if [[ -z "$DASHBOARD_USERNAME" ]] || [[ "$DASHBOARD_USERNAME" == "supabase" ]]; then
    set_env_var ".env" "DASHBOARD_USERNAME" "admin"
    echo "   ✅ Set DASHBOARD_USERNAME to 'admin'"
    GENERATED_SOMETHING=true
fi

if [[ "$DASHBOARD_PASSWORD" == *"insecure"* ]] || [[ -z "$DASHBOARD_PASSWORD" ]]; then
    DASHBOARD_PASSWORD=$(generate_secret)
    set_env_var ".env" "DASHBOARD_PASSWORD" "$DASHBOARD_PASSWORD"
    echo "   ✅ Generated new DASHBOARD_PASSWORD"
    GENERATED_SOMETHING=true
fi

if [[ "$GENERATED_SOMETHING" == "true" ]]; then
    echo ""
    echo "✅ Security configuration updated!"
    # Reload env vars after updates
    export $(grep -v '^#' .env | xargs)
fi

# --- Docker Environment Check ------------------------------------------------

echo ""
echo "🐳 Checking Docker environment..."

# Check if Docker is running
if ! docker info >/dev/null 2>&1; then
    echo "   ❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if Docker Compose is available
if ! command -v docker-compose >/dev/null 2>&1 && ! docker compose version >/dev/null 2>&1; then
    echo "   ❌ Docker Compose is not available. Please install Docker Compose."
    exit 1
fi

echo "   ✅ Docker environment ready"

# --- Clean Previous Containers -----------------------------------------------

echo ""
echo "🧹 Cleaning up any existing containers..."

# Stop and remove existing containers (ignore errors if they don't exist)
docker compose down --remove-orphans >/dev/null 2>&1 || true

echo "   ✅ Cleanup complete"

# --- Build and Start Services ------------------------------------------------

echo ""
echo "🏗️ Building and starting Docker services..."
echo "   This may take a few minutes on first run..."

# First, start only database and Redis
echo "   🗄️ Starting database and Redis first..."
if docker compose up --build -d db redis; then
    echo "   ✅ Database and Redis started!"
else
    echo "   ❌ Failed to start database and Redis. Check the logs above."
    exit 1
fi

# --- Wait for Services -------------------------------------------------------

echo ""
echo "⏳ Waiting for services to be ready..."

# Wait for database
echo "   🗄️ Waiting for database..."
max_attempts=30
attempt=1
while [ $attempt -le $max_attempts ]; do
    if docker compose exec -T db pg_isready -U postgres >/dev/null 2>&1; then
        echo "   ✅ Database ready"
        break
    fi
    if [ $attempt -eq $max_attempts ]; then
        echo "   ❌ Database failed to start within timeout"
        docker compose logs db
        exit 1
    fi
    sleep 2
    ((attempt++))
done

# Wait for Redis
echo "   📦 Waiting for Redis..."
max_attempts=15
attempt=1
while [ $attempt -le $max_attempts ]; do
    if docker compose exec -T redis redis-cli ping >/dev/null 2>&1; then
        echo "   ✅ Redis ready"
        break
    fi
    if [ $attempt -eq $max_attempts ]; then
        echo "   ❌ Redis failed to start within timeout"
        docker compose logs redis
        exit 1
    fi
    sleep 1
    ((attempt++))
done

# --- Database Setup ----------------------------------------------------------

echo ""
echo "🗃️ Setting up database..."

# Start web container temporarily for database setup
echo "   🏗️ Starting web container for database setup..."
if docker compose up -d web; then
    echo "   ✅ Web container started"
else
    echo "   ❌ Failed to start web container"
    exit 1
fi

# Wait a moment for web container to be ready
sleep 3

# Push Prisma schema to create tables
echo "   📊 Creating database tables..."
if docker compose exec -T web npx prisma db push --accept-data-loss >/dev/null 2>&1; then
    echo "   ✅ Database tables created"
else
    echo "   ❌ Failed to create database tables"
    echo "   🔍 Checking if database is accessible..."
    docker compose exec -T web npx prisma db push --accept-data-loss
    exit 1
fi

# Generate Prisma client
echo "   🔧 Generating Prisma client..."
if docker compose exec -T web npx prisma generate >/dev/null 2>&1; then
    echo "   ✅ Prisma client generated"
else
    echo "   ❌ Prisma client generation failed"
    exit 1
fi

# Import course data (run inside API container so schema matches production service)
echo "   📚 Importing course data via API container..."
# Start API temporarily for seeding context (uses same DATABASE_URL as production)
if docker compose up -d api >/dev/null 2>&1; then
    # Give API a brief moment to be ready for prisma generate/env
    sleep 2
    # Generate Prisma client in API container
    echo "   🔧 Generating Prisma client in API container..."
    if docker compose exec -T api sh -c "cd /app && npx prisma generate" >/dev/null 2>&1; then
        echo "   ✅ Prisma client generated in API container"
    else
        echo "   ❌ Failed to generate Prisma client in API container"
        docker compose exec -T api sh -c "cd /app && npx prisma generate"
        exit 1
    fi
    # Import courses from the root level where scripts and Prisma schema are available
    if docker compose exec -T api sh -c "cd /app && node scripts/import-courses.js" >/dev/null 2>&1; then
        echo "   ✅ Course data imported (api)"
    else
        echo "   ⚠️ Course data import failed in api, checking errors..."
        docker compose exec -T api sh -c "cd /app && node scripts/import-courses.js"
        echo "   ❌ Course import failed - continuing without course data"
    fi
    # Stop API after seeding if web will be started alongside later
    docker compose stop api >/devnull 2>&1 || true
else
    echo "   ❌ Failed to start API for seeding"
fi

# Stop web container after setup
echo "   🛑 Stopping web container after database setup..."
docker compose stop web >/dev/null 2>&1

# --- Start Remaining Services ------------------------------------------------

echo ""
echo "🚀 Starting API and Web services..."

# Now start the remaining services
if docker compose up -d api web; then
    echo "   ✅ All services started successfully!"
else
    echo "   ❌ Failed to start API/Web services. Check the logs above."
    exit 1
fi

# --- Final Status Check ------------------------------------------------------

echo ""
echo "🔍 Checking service status..."

# Check if all services are running
services=("db" "redis" "api" "web")
all_healthy=true

for service in "${services[@]}"; do
    if docker compose ps --services --filter status=running | grep -q "^${service}$"; then
        echo "   ✅ $service: Running"
    else
        echo "   ❌ $service: Not running"
        all_healthy=false
    fi
done

# --- Success Message ---------------------------------------------------------

if [ "$all_healthy" = true ]; then
    echo ""
    echo "🎉 Learning App is now running!"
    echo ""
    echo "📱 Access your application:"
    echo "   Web App:      http://localhost:${WEB_PORT:-3005}"
    echo "   API:          http://localhost:${API_PORT:-3001}"
    echo "   Database:     postgres://postgres:***@localhost:${DB_PORT:-5432}/postgres"
    echo "   Redis:        redis://localhost:${REDIS_PORT:-6379}"
    echo ""
    echo "🛠️ Management commands:"
    echo "   View logs:    docker compose logs -f"
    echo "   Stop:         docker compose down"
    echo "   Restart:      bash docker-start.sh"
    echo ""
    echo "💡 For development mode (without Docker):"
    echo "   Run:          bash dev-setup.sh && pnpm dev"
    echo ""
else
    echo ""
    echo "❌ Some services failed to start properly."
    echo "📋 Check logs with: docker compose logs"
    echo "🔄 Try restarting with: bash docker-start.sh"
    exit 1
fi
