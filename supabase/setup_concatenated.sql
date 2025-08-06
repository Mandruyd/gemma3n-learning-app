-- =====================================================
-- MASTER SETUP SCRIPT FOR LEARNING APP DATABASE
-- =====================================================
-- This script contains all SQL concatenated in the correct order
-- Execute this file in your Supabase SQL Editor to set up the entire database
-- Note: For Supabase SQL Editor, use this file instead of setup.sql

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. UTILITY FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate user level based on XP
CREATE OR REPLACE FUNCTION calculate_user_level(total_xp INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- Simple level calculation: level = floor(sqrt(xp / 100))
    RETURN FLOOR(SQRT(total_xp::FLOAT / 100));
END;
$$ LANGUAGE plpgsql;

-- Function to update profile link in user_progress
CREATE OR REPLACE FUNCTION link_profile_to_progress()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.user_progress
    SET profile_id = NEW.id
    WHERE user_id = NEW.id AND profile_id IS NULL;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 2. USER MANAGEMENT FUNCTIONS
-- =====================================================

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile entry
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  
  -- Create user_progress entry
  INSERT INTO public.user_progress (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Create user_proficiency entry
  INSERT INTO public.user_proficiency (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Create user_learning_profile entry
  INSERT INTO public.user_learning_profile (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 3. LEADERBOARD FUNCTIONS
-- =====================================================

-- Function to update leaderboard entries
CREATE OR REPLACE FUNCTION update_leaderboard_entry(
    p_user_id UUID,
    p_xp_earned INTEGER,
    p_lessons_completed INTEGER DEFAULT 0,
    p_perfect_lessons INTEGER DEFAULT 0
)
RETURNS VOID AS $$
DECLARE
    v_today DATE := CURRENT_DATE;
    v_week_start DATE := DATE_TRUNC('week', CURRENT_DATE)::DATE;
    v_month_start DATE := DATE_TRUNC('month', CURRENT_DATE)::DATE;
BEGIN
    -- Update daily leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'daily', v_today, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();

    -- Update weekly leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'weekly', v_week_start, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();

    -- Update monthly leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'monthly', v_month_start, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();

    -- Update all-time leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'all-time', '2024-01-01'::DATE, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Function to calculate leaderboard ranks
CREATE OR REPLACE FUNCTION update_leaderboard_ranks()
RETURNS VOID AS $$
BEGIN
    -- Update ranks for each period type
    WITH ranked_users AS (
        SELECT 
            id,
            ROW_NUMBER() OVER (
                PARTITION BY period_type, period_start 
                ORDER BY xp_earned DESC, lessons_completed DESC
            ) as new_rank
        FROM public.leaderboard
    )
    UPDATE public.leaderboard l
    SET rank = r.new_rank
    FROM ranked_users r
    WHERE l.id = r.id;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Note: Run the individual table, trigger, policy, and seed files
-- or use the complete_database_setup.sql for a single-file setup
-- =====================================================
