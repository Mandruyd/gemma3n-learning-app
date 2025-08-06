-- =====================================================
-- SAVED CONTENT TABLE
-- =====================================================
-- Stores user-generated content like stories, exercises, etc.
CREATE TABLE IF NOT EXISTS saved_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content_type TEXT NOT NULL, -- 'story', 'exercise', 'conversation', etc.
    title TEXT NOT NULL,
    content JSONB NOT NULL, -- Flexible JSON to store different content structures
    metadata JSONB NOT NULL, -- Theme, difficulty, language, settings, etc.
    audio_urls JSONB, -- Map of content IDs to audio file URLs
    is_favorite BOOLEAN DEFAULT false,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX idx_saved_content_user_type ON saved_content(user_id, content_type);
CREATE INDEX idx_saved_content_user_created ON saved_content(user_id, created_at DESC);
CREATE INDEX idx_saved_content_metadata ON saved_content USING GIN (metadata);
CREATE INDEX idx_saved_content_tags ON saved_content USING GIN (tags);

-- Add RLS policies
ALTER TABLE saved_content ENABLE ROW LEVEL SECURITY;

-- Users can only see their own saved content
CREATE POLICY "Users can view own saved content" ON saved_content
    FOR SELECT USING (auth.uid() = user_id);

-- Users can create their own saved content
CREATE POLICY "Users can create own saved content" ON saved_content
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own saved content
CREATE POLICY "Users can update own saved content" ON saved_content
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own saved content
CREATE POLICY "Users can delete own saved content" ON saved_content
    FOR DELETE USING (auth.uid() = user_id);

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_saved_content_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER saved_content_updated_at
    BEFORE UPDATE ON saved_content
    FOR EACH ROW
    EXECUTE FUNCTION update_saved_content_updated_at();
