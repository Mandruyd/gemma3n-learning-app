-- Exercise attempts tracking
CREATE TABLE IF NOT EXISTS exercise_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  response_time INTEGER NOT NULL, -- milliseconds
  attempt_number INTEGER DEFAULT 1,
  hint_used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Spaced repetition tracking
CREATE TABLE IF NOT EXISTS concept_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  concept_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  last_reviewed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  review_count INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  next_review TIMESTAMP WITH TIME ZONE,
  strength DECIMAL(3,2) DEFAULT 1.0,
  UNIQUE(user_id, concept_id)
);

-- User proficiency levels
CREATE TABLE IF NOT EXISTS user_proficiency (
  user_id TEXT PRIMARY KEY,
  vocabulary_level INTEGER DEFAULT 0,
  grammar_level INTEGER DEFAULT 0,
  listening_level INTEGER DEFAULT 0,
  reading_level INTEGER DEFAULT 0,
  overall_level INTEGER DEFAULT 0,
  total_exercises INTEGER DEFAULT 0,
  average_accuracy DECIMAL(3,2) DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Session tracking
CREATE TABLE IF NOT EXISTS learning_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_end TIMESTAMP WITH TIME ZONE,
  exercises_completed INTEGER DEFAULT 0,
  correct_answers INTEGER DEFAULT 0,
  average_response_time INTEGER DEFAULT 0,
  difficulty_adjustments INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- User learning preferences
CREATE TABLE IF NOT EXISTS user_learning_profile (
  user_id TEXT PRIMARY KEY,
  preferred_exercise_types TEXT[] DEFAULT '{}',
  optimal_session_length INTEGER DEFAULT 15, -- minutes
  best_performance_time VARCHAR(20) DEFAULT 'afternoon',
  strength_areas TEXT[] DEFAULT '{}',
  weakness_areas TEXT[] DEFAULT '{}',
  learning_style VARCHAR(20) DEFAULT 'balanced',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_attempts_user_exercise ON exercise_attempts(user_id, exercise_id);
CREATE INDEX idx_attempts_user_time ON exercise_attempts(user_id, created_at DESC);
CREATE INDEX idx_reviews_user_next ON concept_reviews(user_id, next_review);
CREATE INDEX idx_reviews_concept ON concept_reviews(concept_id);
CREATE INDEX idx_sessions_user ON learning_sessions(user_id, session_start DESC);

-- Views for analytics
CREATE OR REPLACE VIEW user_performance_summary AS
SELECT 
  ea.user_id,
  COUNT(DISTINCT ea.lesson_id) as lessons_attempted,
  COUNT(*) as total_attempts,
  SUM(CASE WHEN ea.is_correct THEN 1 ELSE 0 END)::FLOAT / COUNT(*) as accuracy_rate,
  AVG(ea.response_time) as avg_response_time,
  MAX(ea.created_at) as last_activity
FROM exercise_attempts ea
GROUP BY ea.user_id;

CREATE OR REPLACE VIEW concepts_due_for_review AS
SELECT 
  cr.user_id,
  cr.concept_id,
  cr.lesson_id,
  cr.last_reviewed,
  cr.review_count,
  cr.strength,
  EXTRACT(EPOCH FROM (NOW() - cr.last_reviewed))/3600 as hours_since_review
FROM concept_reviews cr
WHERE cr.next_review <= NOW()
ORDER BY cr.next_review ASC;
