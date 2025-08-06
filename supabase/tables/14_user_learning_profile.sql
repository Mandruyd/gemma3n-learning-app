-- =====================================================
-- USER LEARNING PROFILE TABLE
-- =====================================================
-- Stores user learning preferences and patterns

CREATE TABLE IF NOT EXISTS public.user_learning_profile (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  preferred_exercise_types TEXT[] DEFAULT '{}',
  optimal_session_length INTEGER DEFAULT 15, -- minutes
  best_performance_time VARCHAR(20) DEFAULT 'afternoon',
  strength_areas TEXT[] DEFAULT '{}',
  weakness_areas TEXT[] DEFAULT '{}',
  learning_style VARCHAR(20) DEFAULT 'balanced',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_learning_profile ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.user_learning_profile IS 'Stores personalized learning preferences and patterns for each user';
