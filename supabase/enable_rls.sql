-- Enable Row Level Security on all tables
-- Run this script in your Supabase SQL editor

-- Enable RLS on all tables
ALTER TABLE IF EXISTS profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS api_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS exercise_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS concept_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_proficiency ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS learning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_learning_profile ENABLE ROW LEVEL SECURITY;

-- Verify RLS is enabled (run this query to check)
SELECT 
    schemaname,
    tablename,
    rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- If you need to enable RLS on all tables at once (alternative approach)
DO $$ 
DECLARE 
    r RECORD;
BEGIN 
    FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' 
    LOOP
        EXECUTE 'ALTER TABLE ' || quote_ident(r.tablename) || ' ENABLE ROW LEVEL SECURITY;';
        RAISE NOTICE 'Enabled RLS on table: %', r.tablename;
    END LOOP;
END $$;
