-- =====================================================
-- ACHIEVEMENTS TABLE
-- =====================================================
-- Defines available achievements in the system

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

-- Create index for category lookups
CREATE INDEX IF NOT EXISTS idx_achievements_category ON public.achievements(category);
CREATE INDEX IF NOT EXISTS idx_achievements_code ON public.achievements(code);

-- Enable RLS
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.achievements IS 'Defines all available achievements in the system';
