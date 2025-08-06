-- =====================================================
-- COMPLETE DATABASE SETUP FOR LEARNING APP
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. USER PROFILES TABLE (extends auth.users)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_premium BOOLEAN DEFAULT FALSE,
  subscription_end_date TIMESTAMP WITH TIME ZONE,
  preferred_language TEXT DEFAULT 'en',
  timezone TEXT DEFAULT 'UTC',
  notification_preferences JSONB DEFAULT '{"email": true, "push": false}'::jsonb,
  CONSTRAINT username_length CHECK (char_length(username) >= 3 AND char_length(username) <= 30)
);

-- Create trigger to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  
  -- Also create user_progress entry
  INSERT INTO public.user_progress (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 2. UPDATE USER_PROGRESS TABLE (add missing columns)
-- =====================================================
ALTER TABLE public.user_progress 
ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS current_course TEXT DEFAULT 'it',
ADD COLUMN IF NOT EXISTS courses_progress JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS achievements JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS total_study_time INTEGER DEFAULT 0, -- in minutes
ADD COLUMN IF NOT EXISTS last_study_session TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS preferred_study_time TEXT DEFAULT 'anytime',
ADD COLUMN IF NOT EXISTS study_reminders_enabled BOOLEAN DEFAULT TRUE;

-- Update existing rows to link with profiles
UPDATE public.user_progress up
SET profile_id = p.id
FROM public.profiles p
WHERE up.user_id = p.id AND up.profile_id IS NULL;

-- =====================================================
-- 3. ACHIEVEMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT,
  category TEXT NOT NULL, -- 'streak', 'lessons', 'xp', 'special'
  requirement_type TEXT NOT NULL, -- 'count', 'streak', 'milestone'
  requirement_value INTEGER NOT NULL,
  xp_reward INTEGER DEFAULT 0,
  gem_reward INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User achievements tracking
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  achievement_id UUID REFERENCES public.achievements(id) ON DELETE CASCADE NOT NULL,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  progress INTEGER DEFAULT 0,
  UNIQUE(user_id, achievement_id)
);

-- =====================================================
-- 4. LEADERBOARD TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.leaderboard (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  period_type TEXT NOT NULL, -- 'daily', 'weekly', 'monthly', 'all-time'
  period_start DATE NOT NULL,
  xp_earned INTEGER DEFAULT 0,
  lessons_completed INTEGER DEFAULT 0,
  perfect_lessons INTEGER DEFAULT 0,
  rank INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, period_type, period_start)
);

-- =====================================================
-- 5. FRIENDS AND SOCIAL FEATURES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  friend_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'blocked'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, friend_id),
  CHECK (user_id != friend_id)
);

-- =====================================================
-- 6. SHOP ITEMS AND PURCHASES
-- =====================================================
CREATE TABLE IF NOT EXISTS public.shop_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL, -- 'power-ups', 'cosmetics', 'subscriptions'
  price_gems INTEGER,
  price_usd DECIMAL(10,2),
  is_active BOOLEAN DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.shop_items(id) NOT NULL,
  purchase_type TEXT NOT NULL, -- 'gems', 'money'
  amount_paid DECIMAL(10,2),
  gems_spent INTEGER,
  purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- =====================================================
-- 7. API USAGE TRACKING (for rate limiting analytics)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.api_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL,
  status_code INTEGER,
  response_time INTEGER, -- milliseconds
  tokens_used INTEGER,
  cost_estimate DECIMAL(10,6),
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 8. UPDATE ADAPTIVE LEARNING TABLES
-- =====================================================
-- Update exercise_attempts to use UUID for user_id
ALTER TABLE public.exercise_attempts 
ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

ALTER TABLE public.exercise_attempts
ADD CONSTRAINT fk_exercise_attempts_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Update other adaptive learning tables similarly
ALTER TABLE public.concept_reviews 
ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

ALTER TABLE public.concept_reviews
ADD CONSTRAINT fk_concept_reviews_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.user_proficiency 
ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

ALTER TABLE public.user_proficiency
ADD CONSTRAINT fk_user_proficiency_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.learning_sessions 
ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

ALTER TABLE public.learning_sessions
ADD CONSTRAINT fk_learning_sessions_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.user_learning_profile 
ALTER COLUMN user_id TYPE UUID USING user_id::UUID;

ALTER TABLE public.user_learning_profile
ADD CONSTRAINT fk_user_learning_profile_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.concept_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_proficiency ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_learning_profile ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- User progress policies (already exist, but let's ensure they're correct)
DROP POLICY IF EXISTS "Users can view own progress" ON public.user_progress;
CREATE POLICY "Users can view own progress" ON public.user_progress
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own progress" ON public.user_progress;
CREATE POLICY "Users can update own progress" ON public.user_progress
  FOR UPDATE USING (auth.uid() = user_id);

-- Achievements policies
CREATE POLICY "Achievements are viewable by everyone" ON public.achievements
  FOR SELECT USING (true);

CREATE POLICY "Users can view own achievement progress" ON public.user_achievements
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements" ON public.user_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Leaderboard policies
CREATE POLICY "Leaderboard is viewable by everyone" ON public.leaderboard
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own leaderboard entries" ON public.leaderboard
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own leaderboard entries" ON public.leaderboard
  FOR UPDATE USING (auth.uid() = user_id);

-- Friendships policies
CREATE POLICY "Users can view own friendships" ON public.friendships
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can create friendship requests" ON public.friendships
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update friendships they're part of" ON public.friendships
  FOR UPDATE USING (auth.uid() = user_id OR auth.uid() = friend_id);

-- Shop policies
CREATE POLICY "Shop items are viewable by everyone" ON public.shop_items
  FOR SELECT USING (is_active = true);

CREATE POLICY "Users can view own purchases" ON public.user_purchases
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can make purchases" ON public.user_purchases
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- API usage policies
CREATE POLICY "Users can view own API usage" ON public.api_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert API usage" ON public.api_usage
  FOR INSERT WITH CHECK (true); -- Will be inserted by service role

-- Adaptive learning policies
CREATE POLICY "Users can view own exercise attempts" ON public.exercise_attempts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exercise attempts" ON public.exercise_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own concept reviews" ON public.concept_reviews
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own concept reviews" ON public.concept_reviews
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own proficiency" ON public.user_proficiency
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own proficiency" ON public.user_proficiency
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own learning sessions" ON public.learning_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own learning sessions" ON public.learning_sessions
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own learning profile" ON public.user_learning_profile
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own learning profile" ON public.user_learning_profile
  FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON public.user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_period ON public.leaderboard(period_type, period_start);
CREATE INDEX IF NOT EXISTS idx_leaderboard_xp ON public.leaderboard(period_type, xp_earned DESC);
CREATE INDEX IF NOT EXISTS idx_friendships_user ON public.friendships(user_id, status);
CREATE INDEX IF NOT EXISTS idx_friendships_friend ON public.friendships(friend_id, status);
CREATE INDEX IF NOT EXISTS idx_api_usage_user_time ON public.api_usage(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_endpoint ON public.api_usage(endpoint, created_at DESC);

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_progress_updated_at BEFORE UPDATE ON public.user_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_leaderboard_updated_at BEFORE UPDATE ON public.leaderboard
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate and update user level
CREATE OR REPLACE FUNCTION calculate_user_level(total_xp INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- Simple level calculation: level = floor(sqrt(xp / 100))
    RETURN FLOOR(SQRT(total_xp::FLOAT / 100));
END;
$$ LANGUAGE plpgsql;

-- Function to update leaderboard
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

-- =====================================================
-- SAMPLE DATA FOR ACHIEVEMENTS
-- =====================================================
INSERT INTO public.achievements (code, name, description, category, requirement_type, requirement_value, xp_reward, gem_reward)
VALUES 
    ('first_lesson', 'First Steps', 'Complete your first lesson', 'lessons', 'count', 1, 10, 5),
    ('streak_3', 'On Fire!', 'Maintain a 3-day streak', 'streak', 'streak', 3, 50, 10),
    ('streak_7', 'Week Warrior', 'Maintain a 7-day streak', 'streak', 'streak', 7, 100, 25),
    ('streak_30', 'Dedicated Learner', 'Maintain a 30-day streak', 'streak', 'streak', 30, 500, 100),
    ('xp_100', 'Century Club', 'Earn 100 XP', 'xp', 'milestone', 100, 25, 10),
    ('xp_1000', 'XP Master', 'Earn 1000 XP', 'xp', 'milestone', 1000, 100, 50),
    ('perfect_10', 'Perfectionist', 'Complete 10 lessons without mistakes', 'special', 'count', 10, 200, 50),
    ('night_owl', 'Night Owl', 'Complete a lesson after midnight', 'special', 'milestone', 1, 25, 10),
    ('early_bird', 'Early Bird', 'Complete a lesson before 6 AM', 'special', 'milestone', 1, 25, 10)
ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- VIEWS FOR EASIER QUERYING
-- =====================================================

-- User stats view
CREATE OR REPLACE VIEW public.user_stats AS
SELECT 
    p.id as user_id,
    p.username,
    p.full_name,
    p.avatar_url,
    up.total_xp,
    up.streak,
    up.selected_language,
    calculate_user_level(up.total_xp) as level,
    COUNT(DISTINCT ua.achievement_id) as achievements_unlocked,
    COALESCE(l_today.xp_earned, 0) as xp_today,
    COALESCE(l_week.xp_earned, 0) as xp_this_week,
    COALESCE(l_month.xp_earned, 0) as xp_this_month
FROM public.profiles p
JOIN public.user_progress up ON p.id = up.user_id
LEFT JOIN public.user_achievements ua ON p.id = ua.user_id
LEFT JOIN public.leaderboard l_today ON p.id = l_today.user_id 
    AND l_today.period_type = 'daily' 
    AND l_today.period_start = CURRENT_DATE
LEFT JOIN public.leaderboard l_week ON p.id = l_week.user_id 
    AND l_week.period_type = 'weekly' 
    AND l_week.period_start = DATE_TRUNC('week', CURRENT_DATE)::DATE
LEFT JOIN public.leaderboard l_month ON p.id = l_month.user_id 
    AND l_month.period_type = 'monthly' 
    AND l_month.period_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
GROUP BY p.id, p.username, p.full_name, p.avatar_url, up.total_xp, up.streak, 
         up.selected_language, l_today.xp_earned, l_week.xp_earned, l_month.xp_earned;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
