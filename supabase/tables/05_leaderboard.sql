-- =====================================================
-- LEADERBOARD TABLE
-- =====================================================
-- Tracks user rankings for different time periods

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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_leaderboard_period ON public.leaderboard(period_type, period_start);
CREATE INDEX IF NOT EXISTS idx_leaderboard_xp ON public.leaderboard(period_type, xp_earned DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_user ON public.leaderboard(user_id);

-- Enable RLS
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.leaderboard IS 'Tracks user rankings and scores for different time periods';
