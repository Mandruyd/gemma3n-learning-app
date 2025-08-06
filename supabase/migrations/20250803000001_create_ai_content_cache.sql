-- Create table for AI content cache to replace Redis dependency
CREATE TABLE IF NOT EXISTS ai_content_cache (
    id text PRIMARY KEY,
    type text NOT NULL CHECK (type IN ('story', 'conversation', 'detective', 'cooking', 'general')),
    text text NOT NULL,
    language text NOT NULL,
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    metadata jsonb DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    CONSTRAINT ai_content_cache_id_check CHECK (length(id) > 0),
    CONSTRAINT ai_content_cache_text_check CHECK (length(text) > 0),
    CONSTRAINT ai_content_cache_language_check CHECK (length(language) > 0)
);

-- Create index for efficient cleanup of expired content
CREATE INDEX IF NOT EXISTS ai_content_cache_expires_at_idx ON ai_content_cache(expires_at);

-- Create index for user-specific lookups
CREATE INDEX IF NOT EXISTS ai_content_cache_user_id_idx ON ai_content_cache(user_id);

-- Create index for type-based queries
CREATE INDEX IF NOT EXISTS ai_content_cache_type_idx ON ai_content_cache(type);

-- Enable RLS
ALTER TABLE ai_content_cache ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can insert their own content" ON ai_content_cache
    FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view their own content" ON ai_content_cache
    FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can delete their own content" ON ai_content_cache
    FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);

-- Create function to automatically clean up expired content
CREATE OR REPLACE FUNCTION cleanup_expired_ai_content()
RETURNS void AS $$
BEGIN
    DELETE FROM ai_content_cache WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to clean up expired content every hour (if pg_cron is available)
-- Note: This requires the pg_cron extension to be enabled
-- SELECT cron.schedule('cleanup-expired-ai-content', '0 * * * *', 'SELECT cleanup_expired_ai_content();');
