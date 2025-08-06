-- =====================================================
-- LEARNING SESSIONS TABLE
-- =====================================================
-- Tracks individual learning sessions for analytics

CREATE TABLE IF NOT EXISTS public.learning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_end TIMESTAMP WITH TIME ZONE,
  exercises_completed INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  average_response_time INTEGER DEFAULT 0,
  difficulty_adjustments INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.learning_sessions(user_id, session_start DESC);

-- Enable RLS
ALTER TABLE public.learning_sessions ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.learning_sessions IS 'Tracks individual learning sessions for performance analytics';
