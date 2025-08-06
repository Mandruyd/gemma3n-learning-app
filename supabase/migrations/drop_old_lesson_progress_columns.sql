-- Drop the old lesson progress array columns from user_progress table
-- These have been migrated to the normalized user_lesson_progress table

ALTER TABLE public.user_progress 
DROP COLUMN IF EXISTS completed_lessons_it,
DROP COLUMN IF EXISTS unlocked_lessons_it,
DROP COLUMN IF EXISTS completed_lessons_es,
DROP COLUMN IF EXISTS unlocked_lessons_es,
DROP COLUMN IF EXISTS completed_lessons_ro,
DROP COLUMN IF EXISTS unlocked_lessons_ro,
DROP COLUMN IF EXISTS lessons_completed_today,
DROP COLUMN IF EXISTS xp_earned_today;

-- Also drop any deprecated timestamp columns if they exist
ALTER TABLE public.user_progress
DROP COLUMN IF EXISTS created_at,
DROP COLUMN IF EXISTS updated_at;
