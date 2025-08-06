-- =====================================================
-- USER PROGRESS TABLE
-- =====================================================
-- Tracks user progress, XP, streaks, and learning data

CREATE TABLE IF NOT EXISTS public.user_progress (
  user_id UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  selected_language TEXT NOT NULL DEFAULT 'it'::text,
  total_xp INTEGER NOT NULL DEFAULT 0,
  gems INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  last_completed_date TIMESTAMP WITH TIME ZONE NULL,
  available_skips INTEGER NOT NULL DEFAULT 0,
  active_boost_multiplier INTEGER NOT NULL DEFAULT 1,
  boost_end_time BIGINT NULL,
  daily_progress INTEGER NULL,
  daily_quests JSONB[] NULL,
  is_word_bank_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_lesson_result JSONB NULL,
  last_quest_reset_date TIMESTAMP WITH TIME ZONE NULL,
  lessons_completed_today INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
  username TEXT NULL,
  xp_earned_today INTEGER NULL DEFAULT 0,
  completed_lessons_it TEXT[] NULL DEFAULT '{}',
  unlocked_lessons_it TEXT[] NULL DEFAULT '{greetings-essentials}',
  completed_lessons_es TEXT[] NULL DEFAULT '{}',
  unlocked_lessons_es TEXT[] NULL DEFAULT '{basics-1}',
  -- New columns
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_course TEXT DEFAULT 'it',
  courses_progress JSONB DEFAULT '{}'::jsonb,
  achievements JSONB DEFAULT '[]'::jsonb,
  total_study_time INTEGER DEFAULT 0, -- in minutes
  last_study_session TIMESTAMP WITH TIME ZONE,
  preferred_study_time TEXT DEFAULT 'anytime',
  study_reminders_enabled BOOLEAN DEFAULT TRUE,
  CONSTRAINT user_progress_pkey PRIMARY KEY (user_id)
) TABLESPACE pg_default;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON public.user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_selected_language ON public.user_progress(selected_language);

-- Enable RLS
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.user_progress IS 'Tracks user learning progress, XP, streaks, and course completion';
