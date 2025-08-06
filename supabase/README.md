# Supabase Database Structure

This directory contains the complete database setup for the learning app, organized into modular SQL files for better maintainability.

## Directory Structure

```
supabase/
├── tables/          # Individual table definitions
├── functions/       # Stored procedures and functions
├── triggers/        # Database triggers
├── policies/        # Row Level Security policies
├── seed/           # Initial data
├── views/          # Database views (future)
├── migrations/     # Migration scripts (future)
└── indexes/        # Additional indexes (future)
```

## Setup Options

### Option 1: Use NPM Command (Easiest)

```bash
npm run db:setup
```

This will:
- Automatically load environment variables from `.env.local` and `.env`
- Build database URL from `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_KEY`
- Apply all SQL files in the correct order
- Offer to verify the setup

For debugging:
```bash
npm run db:setup:verbose
```

### Option 2: Use Setup Script Directly

```bash
cd supabase
./setup.sh
```

The script accepts database URLs in multiple ways:
1. From environment variables in `.env.local`
2. From `DATABASE_URL` environment variable
3. As a command-line argument

### Option 3: Use Complete Setup File

For Supabase SQL Editor, use `complete_database_setup.sql` which contains everything in one file.

### Option 4: Use Individual Files (Manual Setup)

Run each SQL file in the correct order:

1. Functions (must be created before triggers)
2. Tables (in dependency order)
3. Triggers
4. Policies
5. Seed data

## File Descriptions

### Tables (14 files)
- `01_profiles.sql` - Extended user profiles
- `02_user_progress.sql` - Learning progress tracking
- `03_achievements.sql` - Achievement definitions
- `04_user_achievements.sql` - User achievement tracking
- `05_leaderboard.sql` - Competitive rankings
- `06_friendships.sql` - Social connections
- `07_shop_items.sql` - Virtual shop items
- `08_user_purchases.sql` - Purchase history
- `09_api_usage.sql` - API usage tracking
- `10_exercise_attempts.sql` - Exercise performance
- `11_concept_reviews.sql` - Spaced repetition
- `12_user_proficiency.sql` - Skill levels
- `13_learning_sessions.sql` - Session tracking
- `14_user_learning_profile.sql` - Learning preferences

### Functions (3 files)
- `01_utility_functions.sql` - Common utility functions
- `02_user_management.sql` - User-related operations
- `03_leaderboard_functions.sql` - Leaderboard calculations

### Triggers (1 file)
- `01_user_triggers.sql` - All database triggers

### Policies (7 files)
- `01_profiles_policies.sql` - Profile access control
- `02_user_progress_policies.sql` - Progress data security
- `03_achievements_policies.sql` - Achievement visibility
- `04_leaderboard_policies.sql` - Leaderboard access
- `05_social_policies.sql` - Friendship management
- `06_shop_policies.sql` - Shop and purchases
- `07_adaptive_learning_policies.sql` - Learning data security

### Seed Data (1 file)
- `01_achievements.sql` - Initial achievements

## Adding New Features

When adding new database objects:

1. **Tables**: Create a new file in `tables/` with the next number
2. **Functions**: Add to appropriate function file or create new one
3. **Policies**: Add to appropriate policy file or create new one
4. **Triggers**: Add to `triggers/01_user_triggers.sql`
5. Update the setup scripts if needed

## Best Practices

1. Always include `IF NOT EXISTS` for tables and `OR REPLACE` for functions
2. Add comments to tables and complex functions
3. Create appropriate indexes for foreign keys and frequently queried columns
4. Enable RLS on all tables
5. Write comprehensive policies for data security
6. Use consistent naming conventions:
   - Tables: `snake_case`
   - Columns: `snake_case`
   - Functions: `snake_case`
   - Policies: `"Descriptive sentence"`

## Troubleshooting

### Common Issues

1. **Dependency errors**: Ensure you're running files in the correct order
2. **Permission errors**: Check that RLS is properly configured
3. **Function not found**: Make sure functions are created before triggers
4. **Duplicate key**: Use `ON CONFLICT` clauses for idempotent operations

### Testing

After setup, test with:
```sql
-- Check tables exist
SELECT tablename FROM pg_tables WHERE schemaname = 'public';

-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND rowsecurity = true;

-- Check policies
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';
