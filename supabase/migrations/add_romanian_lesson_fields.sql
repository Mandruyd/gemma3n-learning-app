-- Add Romanian lesson tracking fields to user_progress table
ALTER TABLE user_progress
ADD COLUMN IF NOT EXISTS completed_lessons_ro text[] DEFAULT ARRAY[]::text[],
ADD COLUMN IF NOT EXISTS unlocked_lessons_ro text[] DEFAULT ARRAY[]::text[];

-- Update any existing records to have empty arrays for Romanian lessons
UPDATE user_progress
SET completed_lessons_ro = ARRAY[]::text[],
    unlocked_lessons_ro = ARRAY[]::text[]
WHERE completed_lessons_ro IS NULL OR unlocked_lessons_ro IS NULL;
