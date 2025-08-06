#!/bin/bash

# =====================================================
# Supabase Database Setup Script
# =====================================================
# This script applies all SQL files in the correct order
# Requires: Supabase CLI or PostgreSQL connection

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_info() {
    echo -e "${YELLOW}[→]${NC} $1"
}

# Load environment variables from .env files
# Check both current directory and parent directory
if [ -f "../.env.local" ]; then
    export $(cat ../.env.local | grep -v '^#' | xargs)
elif [ -f ".env.local" ]; then
    export $(cat .env.local | grep -v '^#' | xargs)
fi

if [ -f "../.env" ]; then
    export $(cat ../.env | grep -v '^#' | xargs)
elif [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Build database URL from Supabase environment variables if not provided
if [ -z "$DATABASE_URL" ] && [ -n "$NEXT_PUBLIC_SUPABASE_URL" ] && [ -n "$SUPABASE_SERVICE_KEY" ]; then
    # Extract project ref from Supabase URL
    PROJECT_REF=$(echo $NEXT_PUBLIC_SUPABASE_URL | sed -n 's/https:\/\/\(.*\)\.supabase\.co/\1/p')
    if [ -n "$PROJECT_REF" ]; then
        # Build database URL using service key for full access
        DATABASE_URL="postgresql://postgres.${PROJECT_REF}:${SUPABASE_SERVICE_KEY}@aws-0-us-west-1.pooler.supabase.com:6543/postgres"
        print_info "Using Supabase database URL from environment variables"
    fi
fi

# Check if we have a database URL
if [ -z "$DATABASE_URL" ] && [ -z "$1" ]; then
    print_error "No database connection provided!"
    echo ""
    echo "Options:"
    echo "1. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_KEY in .env.local"
    echo "2. Set DATABASE_URL environment variable"
    echo "3. Pass database URL as argument: ./setup.sh [DATABASE_URL]"
    echo ""
    echo "For Supabase projects, your database URL format is:"
    echo "postgresql://postgres.[PROJECT-REF]:[SERVICE-KEY]@aws-0-us-west-1.pooler.supabase.com:6543/postgres"
    exit 1
fi

# Use provided URL or environment variable
DB_URL="${1:-$DATABASE_URL}"

# Function to run SQL file
run_sql_file() {
    local file=$1
    local description=$2
    
    print_info "Applying $description..."
    
    if command -v supabase &> /dev/null; then
        # Use Supabase CLI if available
        supabase db push --db-url "$DB_URL" < "$file"
    elif command -v psql &> /dev/null; then
        # Use psql if available
        psql "$DB_URL" -f "$file"
    else
        print_error "Neither Supabase CLI nor psql found. Please install one of them."
        exit 1
    fi
    
    if [ $? -eq 0 ]; then
        print_status "$description applied successfully"
    else
        print_error "Failed to apply $description"
        exit 1
    fi
}

# Start setup
echo "======================================"
echo "Starting Supabase Database Setup"
echo "======================================"
echo ""

# 1. Apply Functions (must be created before triggers)
print_info "Setting up functions..."
for file in functions/*.sql; do
    if [ -f "$file" ]; then
        run_sql_file "$file" "$(basename "$file")"
    fi
done

# 2. Apply Tables (in numerical order)
print_info "Creating tables..."
for file in tables/*.sql; do
    if [ -f "$file" ]; then
        run_sql_file "$file" "$(basename "$file")"
    fi
done

# 3. Apply Triggers
print_info "Setting up triggers..."
for file in triggers/*.sql; do
    if [ -f "$file" ]; then
        run_sql_file "$file" "$(basename "$file")"
    fi
done

# 4. Apply Policies
print_info "Applying RLS policies..."
for file in policies/*.sql; do
    if [ -f "$file" ]; then
        run_sql_file "$file" "$(basename "$file")"
    fi
done

# 5. Apply Seed Data
print_info "Seeding initial data..."
for file in seed/*.sql; do
    if [ -f "$file" ]; then
        run_sql_file "$file" "$(basename "$file")"
    fi
done

# 6. Grant permissions
print_info "Granting permissions..."
if command -v supabase &> /dev/null; then
    supabase db push --db-url "$DB_URL" <<EOF
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
EOF
elif command -v psql &> /dev/null; then
    psql "$DB_URL" <<EOF
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
EOF
fi

echo ""
echo "======================================"
print_status "Database setup completed successfully!"
echo "======================================"

# Optional: Run verification queries
read -p "Would you like to verify the setup? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    print_info "Running verification queries..."
    
    if command -v supabase &> /dev/null; then
        supabase db push --db-url "$DB_URL" <<EOF
SELECT 'Tables created:' as info, count(*) as count FROM pg_tables WHERE schemaname = 'public';
SELECT 'RLS enabled tables:' as info, count(*) as count FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true;
SELECT 'Policies created:' as info, count(*) as count FROM pg_policies WHERE schemaname = 'public';
SELECT 'Functions created:' as info, count(*) as count FROM pg_proc WHERE pronamespace = 'public'::regnamespace;
EOF
    elif command -v psql &> /dev/null; then
        psql "$DB_URL" <<EOF
SELECT 'Tables created:' as info, count(*) as count FROM pg_tables WHERE schemaname = 'public';
SELECT 'RLS enabled tables:' as info, count(*) as count FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true;
SELECT 'Policies created:' as info, count(*) as count FROM pg_policies WHERE schemaname = 'public';
SELECT 'Functions created:' as info, count(*) as count FROM pg_proc WHERE pronamespace = 'public'::regnamespace;
EOF
    fi
fi
