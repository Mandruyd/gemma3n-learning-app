-- =====================================================
-- SAVED CONTENT TABLE AND AUDIO STORAGE SETUP
-- =====================================================
-- Run this in Supabase Studio SQL Editor to create the saved_content table and audio storage bucket

-- 1. Create the saved_content table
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
CREATE INDEX IF NOT EXISTS idx_saved_content_user_type ON saved_content(user_id, content_type);
CREATE INDEX IF NOT EXISTS idx_saved_content_user_created ON saved_content(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_content_metadata ON saved_content USING GIN (metadata);
CREATE INDEX IF NOT EXISTS idx_saved_content_tags ON saved_content USING GIN (tags);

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

DROP TRIGGER IF EXISTS saved_content_updated_at ON saved_content;
CREATE TRIGGER saved_content_updated_at
    BEFORE UPDATE ON saved_content
    FOR EACH ROW
    EXECUTE FUNCTION update_saved_content_updated_at();

-- 2. Create storage bucket for audio files
INSERT INTO storage.buckets (id, name, public, avif_autodetection, file_size_limit, allowed_mime_types)
VALUES (
    'audio',
    'audio',
    false, -- Private bucket, accessible only through authenticated requests
    false,
    52428800, -- 50MB limit
    ARRAY['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/webm']
) ON CONFLICT (id) DO NOTHING;

-- Storage policies for audio bucket
-- Users can upload audio files to their own folder
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'storage' 
        AND tablename = 'objects' 
        AND policyname = 'Users can upload own audio'
    ) THEN
        CREATE POLICY "Users can upload own audio" ON storage.objects
            FOR INSERT WITH CHECK (
                bucket_id = 'audio' AND 
                auth.uid()::text = (string_to_array(name, '/'))[1]
            );
    END IF;
END $$;

-- Users can view their own audio files
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'storage' 
        AND tablename = 'objects' 
        AND policyname = 'Users can view own audio'
    ) THEN
        CREATE POLICY "Users can view own audio" ON storage.objects
            FOR SELECT USING (
                bucket_id = 'audio' AND 
                auth.uid()::text = (string_to_array(name, '/'))[1]
            );
    END IF;
END $$;

-- Users can update their own audio files
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'storage' 
        AND tablename = 'objects' 
        AND policyname = 'Users can update own audio'
    ) THEN
        CREATE POLICY "Users can update own audio" ON storage.objects
            FOR UPDATE USING (
                bucket_id = 'audio' AND 
                auth.uid()::text = (string_to_array(name, '/'))[1]
            );
    END IF;
END $$;

-- Users can delete their own audio files
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'storage' 
        AND tablename = 'objects' 
        AND policyname = 'Users can delete own audio'
    ) THEN
        CREATE POLICY "Users can delete own audio" ON storage.objects
            FOR DELETE USING (
                bucket_id = 'audio' AND 
                auth.uid()::text = (string_to_array(name, '/'))[1]
            );
    END IF;
END $$;

-- Grant necessary permissions
GRANT ALL ON saved_content TO authenticated;
GRANT ALL ON saved_content TO service_role;

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE 'Setup completed successfully! The saved_content table and audio storage bucket have been created.';
END $$;
