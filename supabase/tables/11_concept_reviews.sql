-- =====================================================
-- CONCEPT REVIEWS TABLE
-- =====================================================
-- Tracks spaced repetition for language concepts

CREATE TABLE IF NOT EXISTS public.concept_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  concept_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  last_reviewed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  review_count INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  next_review TIMESTAMP WITH TIME ZONE,
  strength DECIMAL(3,2) DEFAULT 1.0,
  UNIQUE(user_id, concept_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_reviews_user_next ON public.concept_reviews(user_id, next_review);
CREATE INDEX IF NOT EXISTS idx_reviews_concept ON public.concept_reviews(concept_id);

-- Enable RLS
ALTER TABLE public.concept_reviews ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.concept_reviews IS 'Tracks spaced repetition data for language concepts';
