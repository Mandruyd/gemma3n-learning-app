-- =====================================================
-- USER PROFICIENCY TABLE
-- =====================================================
-- Tracks user skill levels across different areas

CREATE TABLE IF NOT EXISTS public.user_proficiency (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  vocabulary_level INTEGER DEFAULT 0,
  grammar_level INTEGER DEFAULT 0,
  listening_level INTEGER DEFAULT 0,
  reading_level INTEGER DEFAULT 0,
  overall_level INTEGER DEFAULT 0,
  total_exercises INTEGER DEFAULT 0,
  average_accuracy DECIMAL(3,2) DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_proficiency ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.user_proficiency IS 'Tracks user proficiency levels across different language skills';
