-- =====================================================
-- EXERCISE ATTEMPTS TABLE
-- =====================================================
-- Tracks each exercise attempt for adaptive learning

CREATE TABLE IF NOT EXISTS public.exercise_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  exercise_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  response_time INTEGER NOT NULL, -- milliseconds
  attempt_number INTEGER DEFAULT 1,
  hint_used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_attempts_user_exercise ON public.exercise_attempts(user_id, exercise_id);
CREATE INDEX IF NOT EXISTS idx_attempts_user_time ON public.exercise_attempts(user_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.exercise_attempts ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.exercise_attempts IS 'Tracks all exercise attempts for adaptive learning';
