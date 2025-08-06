-- =====================================================
-- MASTER SETUP SCRIPT FOR LEARNING APP DATABASE
-- =====================================================
-- This script runs all individual SQL files in the correct order
-- Execute this file in your Supabase SQL Editor to set up the entire database

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. FUNCTIONS (must be created before triggers)
-- =====================================================
\i functions/01_utility_functions.sql
\i functions/02_user_management.sql
\i functions/03_leaderboard_functions.sql

-- =====================================================
-- 2. TABLES (in dependency order)
-- =====================================================
\i tables/01_profiles.sql
\i tables/02_user_progress.sql
\i tables/03_achievements.sql
\i tables/04_user_achievements.sql
\i tables/05_leaderboard.sql
\i tables/06_friendships.sql
\i tables/07_shop_items.sql
\i tables/08_user_purchases.sql
\i tables/09_api_usage.sql
\i tables/10_exercise_attempts.sql
\i tables/11_concept_reviews.sql
\i tables/12_user_proficiency.sql
\i tables/13_learning_sessions.sql
\i tables/14_user_learning_profile.sql

-- =====================================================
-- 3. TRIGGERS
-- =====================================================
\i triggers/01_user_triggers.sql

-- =====================================================
-- 4. POLICIES
-- =====================================================
\i policies/01_profiles_policies.sql
\i policies/02_user_progress_policies.sql
\i policies/03_achievements_policies.sql
\i policies/04_leaderboard_policies.sql
\i policies/05_social_policies.sql
\i policies/06_shop_policies.sql
\i policies/07_adaptive_learning_policies.sql

-- =====================================================
-- 5. SEED DATA
-- =====================================================
\i seed/01_achievements.sql

-- =====================================================
-- 6. VIEWS (none yet, but placeholder for future)
-- =====================================================
-- \i views/01_user_stats.sql

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- =====================================================
-- SETUP COMPLETE
-- =====================================================
