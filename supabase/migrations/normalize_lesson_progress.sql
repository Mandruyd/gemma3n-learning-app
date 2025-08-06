-- Migration: Normalize lesson progress structure
-- This migration creates a new user_lesson_progress table to replace language-specific columns

-- Create the new user_lesson_progress table
CREATE TABLE IF NOT EXISTS user_lesson_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    course_code TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('locked', 'unlocked', 'completed')),
    completed_at TIMESTAMPTZ,
    unlocked_at TIMESTAMPTZ,
    xp_earned INTEGER DEFAULT 0,
    score REAL,
    metadata JSONB DEFAULT '{}',
    
    -- Ensure each user-lesson combination is unique
    UNIQUE(user_id, lesson_id)
);

-- Create indexes for efficient querying
CREATE INDEX idx_user_lesson_progress_user_course ON user_lesson_progress(user_id, course_code);
CREATE INDEX idx_user_lesson_progress_user_status ON user_lesson_progress(user_id, status);
CREATE INDEX idx_user_lesson_progress_completed ON user_lesson_progress(user_id, completed_at);

-- Enable RLS
ALTER TABLE user_lesson_progress ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own lesson progress" ON user_lesson_progress
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own lesson progress" ON user_lesson_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lesson progress" ON user_lesson_progress
    FOR UPDATE USING (auth.uid() = user_id);

-- Create a function to migrate existing data
CREATE OR REPLACE FUNCTION migrate_lesson_progress_data()
RETURNS void AS $$
DECLARE
    progress_record RECORD;
    lesson_record RECORD;
    lesson_codes TEXT[];
    lesson_code TEXT;
    course_code TEXT;
BEGIN
    -- Migrate data for each user
    FOR progress_record IN SELECT * FROM user_progress LOOP
        -- Migrate Italian lessons
        IF array_length(progress_record.completed_lessons_it, 1) > 0 OR 
           array_length(progress_record.unlocked_lessons_it, 1) > 0 THEN
            
            -- Process completed lessons
            FOREACH lesson_code IN ARRAY progress_record.completed_lessons_it LOOP
                -- Find the lesson by code
                SELECT l.id INTO lesson_record
                FROM lessons l
                JOIN chapters ch ON l.chapter_id = ch.id
                JOIN sections s ON ch.section_id = s.id
                JOIN courses c ON s.course_id = c.id
                WHERE l.code = lesson_code AND c.code = 'it';
                
                IF lesson_record.id IS NOT NULL THEN
                    INSERT INTO user_lesson_progress (
                        user_id, lesson_id, course_code, status, 
                        completed_at, unlocked_at, xp_earned
                    ) VALUES (
                        progress_record.user_id, lesson_record.id, 'it', 'completed',
                        COALESCE(progress_record.last_completed_date, NOW()),
                        NOW() - INTERVAL '1 day', -- Assume unlocked before completion
                        15 -- Default XP
                    ) ON CONFLICT (user_id, lesson_id) DO NOTHING;
                END IF;
            END LOOP;
            
            -- Process unlocked but not completed lessons
            FOREACH lesson_code IN ARRAY progress_record.unlocked_lessons_it LOOP
                IF NOT (lesson_code = ANY(progress_record.completed_lessons_it)) THEN
                    SELECT l.id INTO lesson_record
                    FROM lessons l
                    JOIN chapters ch ON l.chapter_id = ch.id
                    JOIN sections s ON ch.section_id = s.id
                    JOIN courses c ON s.course_id = c.id
                    WHERE l.code = lesson_code AND c.code = 'it';
                    
                    IF lesson_record.id IS NOT NULL THEN
                        INSERT INTO user_lesson_progress (
                            user_id, lesson_id, course_code, status, unlocked_at
                        ) VALUES (
                            progress_record.user_id, lesson_record.id, 'it', 'unlocked',
                            NOW()
                        ) ON CONFLICT (user_id, lesson_id) DO NOTHING;
                    END IF;
                END IF;
            END LOOP;
        END IF;
        
        -- Migrate Spanish lessons
        IF array_length(progress_record.completed_lessons_es, 1) > 0 OR 
           array_length(progress_record.unlocked_lessons_es, 1) > 0 THEN
            
            -- Process completed lessons
            FOREACH lesson_code IN ARRAY progress_record.completed_lessons_es LOOP
                SELECT l.id INTO lesson_record
                FROM lessons l
                JOIN chapters ch ON l.chapter_id = ch.id
                JOIN sections s ON ch.section_id = s.id
                JOIN courses c ON s.course_id = c.id
                WHERE l.code = lesson_code AND c.code = 'es';
                
                IF lesson_record.id IS NOT NULL THEN
                    INSERT INTO user_lesson_progress (
                        user_id, lesson_id, course_code, status, 
                        completed_at, unlocked_at, xp_earned
                    ) VALUES (
                        progress_record.user_id, lesson_record.id, 'es', 'completed',
                        COALESCE(progress_record.last_completed_date, NOW()),
                        NOW() - INTERVAL '1 day',
                        15
                    ) ON CONFLICT (user_id, lesson_id) DO NOTHING;
                END IF;
            END LOOP;
            
            -- Process unlocked but not completed lessons
            FOREACH lesson_code IN ARRAY progress_record.unlocked_lessons_es LOOP
                IF NOT (lesson_code = ANY(progress_record.completed_lessons_es)) THEN
                    SELECT l.id INTO lesson_record
                    FROM lessons l
                    JOIN chapters ch ON l.chapter_id = ch.id
                    JOIN sections s ON ch.section_id = s.id
                    JOIN courses c ON s.course_id = c.id
                    WHERE l.code = lesson_code AND c.code = 'es';
                    
                    IF lesson_record.id IS NOT NULL THEN
                        INSERT INTO user_lesson_progress (
                            user_id, lesson_id, course_code, status, unlocked_at
                        ) VALUES (
                            progress_record.user_id, lesson_record.id, 'es', 'unlocked',
                            NOW()
                        ) ON CONFLICT (user_id, lesson_id) DO NOTHING;
                    END IF;
                END IF;
            END LOOP;
        END IF;
        
        -- Migrate Romanian lessons
        IF array_length(progress_record.completed_lessons_ro, 1) > 0 OR 
           array_length(progress_record.unlocked_lessons_ro, 1) > 0 THEN
            
            -- Process completed lessons
            FOREACH lesson_code IN ARRAY progress_record.completed_lessons_ro LOOP
                SELECT l.id INTO lesson_record
                FROM lessons l
                JOIN chapters ch ON l.chapter_id = ch.id
                JOIN sections s ON ch.section_id = s.id
                JOIN courses c ON s.course_id = c.id
                WHERE l.code = lesson_code AND c.code = 'ro';
                
                IF lesson_record.id IS NOT NULL THEN
                    INSERT INTO user_lesson_progress (
                        user_id, lesson_id, course_code, status, 
                        completed_at, unlocked_at, xp_earned
                    ) VALUES (
                        progress_record.user_id, lesson_record.id, 'ro', 'completed',
                        COALESCE(progress_record.last_completed_date, NOW()),
                        NOW() - INTERVAL '1 day',
                        15
                    ) ON CONFLICT (user_id, lesson_id) DO NOTHING;
                END IF;
            END LOOP;
            
            -- Process unlocked but not completed lessons
            FOREACH lesson_code IN ARRAY progress_record.unlocked_lessons_ro LOOP
                IF NOT (lesson_code = ANY(progress_record.completed_lessons_ro)) THEN
                    SELECT l.id INTO lesson_record
                    FROM lessons l
                    JOIN chapters ch ON l.chapter_id = ch.id
                    JOIN sections s ON ch.section_id = s.id
                    JOIN courses c ON s.course_id = c.id
                    WHERE l.code = lesson_code AND c.code = 'ro';
                    
                    IF lesson_record.id IS NOT NULL THEN
                        INSERT INTO user_lesson_progress (
                            user_id, lesson_id, course_code, status, unlocked_at
                        ) VALUES (
                            progress_record.user_id, lesson_record.id, 'ro', 'unlocked',
                            NOW()
                        ) ON CONFLICT (user_id, lesson_id) DO NOTHING;
                    END IF;
                END IF;
            END LOOP;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Execute the migration
SELECT migrate_lesson_progress_data();

-- Drop the migration function
DROP FUNCTION migrate_lesson_progress_data();

-- Note: The old columns will be dropped in a future migration after verifying data integrity
-- ALTER TABLE user_progress DROP COLUMN completed_lessons_it;
-- ALTER TABLE user_progress DROP COLUMN unlocked_lessons_it;
-- ALTER TABLE user_progress DROP COLUMN completed_lessons_es;
-- ALTER TABLE user_progress DROP COLUMN unlocked_lessons_es;
-- ALTER TABLE user_progress DROP COLUMN completed_lessons_ro;
-- ALTER TABLE user_progress DROP COLUMN unlocked_lessons_ro;
