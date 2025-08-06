-- Create user vocabulary tracking table
CREATE TABLE IF NOT EXISTS user_vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  word VARCHAR(100) NOT NULL,
  translation VARCHAR(100) NOT NULL,
  language_code VARCHAR(10) NOT NULL,
  
  -- Learning context
  first_seen_lesson_id VARCHAR(100),
  first_seen_at TIMESTAMPTZ DEFAULT now(),
  last_reviewed_at TIMESTAMPTZ,
  
  -- Mastery tracking
  times_seen INTEGER DEFAULT 1,
  times_correct INTEGER DEFAULT 0,
  mastery_level INTEGER DEFAULT 0, -- 0-5 scale (NEW, LEARNING, FAMILIAR, PROFICIENT, MASTERED, EXPERT)
  confidence_score FLOAT DEFAULT 0.0, -- 0.0-1.0
  
  -- Spaced repetition
  next_review_at TIMESTAMPTZ,
  review_interval_days INTEGER DEFAULT 1,
  ease_factor FLOAT DEFAULT 2.5,
  
  -- Additional data
  part_of_speech VARCHAR(50),
  gender VARCHAR(20), -- for gendered languages
  pronunciation VARCHAR(200),
  audio_url TEXT,
  notes TEXT, -- user's personal notes
  tags TEXT[] DEFAULT '{}',
  
  -- AI exercise tracking
  ai_exercise_count INTEGER DEFAULT 0,
  last_ai_exercise_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Unique constraint to prevent duplicates
  UNIQUE(user_id, word, language_code)
);

-- Create indexes for performance
CREATE INDEX idx_user_vocab_review ON user_vocabulary(user_id, next_review_at);
CREATE INDEX idx_user_vocab_mastery ON user_vocabulary(user_id, mastery_level);
CREATE INDEX idx_user_vocab_language ON user_vocabulary(user_id, language_code);

-- Create vocabulary context examples table
CREATE TABLE IF NOT EXISTS vocabulary_contexts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vocabulary_id UUID REFERENCES user_vocabulary(id) ON DELETE CASCADE,
  context_type VARCHAR(50), -- 'lesson', 'ai_exercise', 'user_added'
  example_sentence TEXT NOT NULL,
  translation TEXT,
  source_id VARCHAR(100), -- lesson_id or exercise_id
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_vocab_contexts ON vocabulary_contexts(vocabulary_id);

-- Create AI exercise generation history table
CREATE TABLE IF NOT EXISTS vocabulary_ai_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  vocabulary_ids UUID[] NOT NULL, -- words used in this exercise
  exercise_type VARCHAR(50) NOT NULL, -- 'story', 'conversation', 'fill_blank', etc.
  difficulty VARCHAR(20) NOT NULL,
  content JSONB NOT NULL, -- exercise content
  user_response JSONB,
  score FLOAT,
  feedback JSONB,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_ai_exercises_user ON vocabulary_ai_exercises(user_id, created_at);

-- Enable Row Level Security
ALTER TABLE user_vocabulary ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE vocabulary_ai_exercises ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_vocabulary
CREATE POLICY "Users can view own vocabulary" ON user_vocabulary
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own vocabulary" ON user_vocabulary
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own vocabulary" ON user_vocabulary
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own vocabulary" ON user_vocabulary
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for vocabulary_contexts
CREATE POLICY "Users can view own vocabulary contexts" ON vocabulary_contexts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_vocabulary 
      WHERE user_vocabulary.id = vocabulary_contexts.vocabulary_id 
      AND user_vocabulary.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own vocabulary contexts" ON vocabulary_contexts
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_vocabulary 
      WHERE user_vocabulary.id = vocabulary_contexts.vocabulary_id 
      AND user_vocabulary.user_id = auth.uid()
    )
  );

-- RLS Policies for vocabulary_ai_exercises
CREATE POLICY "Users can view own AI exercises" ON vocabulary_ai_exercises
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own AI exercises" ON vocabulary_ai_exercises
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own AI exercises" ON vocabulary_ai_exercises
  FOR UPDATE USING (auth.uid() = user_id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_vocabulary_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_vocabulary_updated_at
  BEFORE UPDATE ON user_vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION update_vocabulary_updated_at();
