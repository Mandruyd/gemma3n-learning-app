-- Create storage bucket for audio files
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
CREATE POLICY "Users can upload own audio" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'audio' AND 
        auth.uid()::text = (string_to_array(name, '/'))[1]
    );

-- Users can view their own audio files
CREATE POLICY "Users can view own audio" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'audio' AND 
        auth.uid()::text = (string_to_array(name, '/'))[1]
    );

-- Users can update their own audio files
CREATE POLICY "Users can update own audio" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'audio' AND 
        auth.uid()::text = (string_to_array(name, '/'))[1]
    );

-- Users can delete their own audio files
CREATE POLICY "Users can delete own audio" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'audio' AND 
        auth.uid()::text = (string_to_array(name, '/'))[1]
    );
