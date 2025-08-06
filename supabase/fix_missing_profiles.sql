-- =====================================================
-- FIX MISSING PROFILES FOR EXISTING USERS
-- =====================================================
-- This script creates profiles for any authenticated users who don't have one

-- Create profiles for all existing auth users that don't have a profile
INSERT INTO public.profiles (id, email, created_at, updated_at)
SELECT 
    auth.users.id,
    auth.users.email,
    auth.users.created_at,
    NOW()
FROM auth.users
LEFT JOIN public.profiles ON auth.users.id = public.profiles.id
WHERE public.profiles.id IS NULL;

-- Also create missing user_progress entries
INSERT INTO public.user_progress (user_id, profile_id, created_at)
SELECT 
    auth.users.id,
    auth.users.id,
    auth.users.created_at
FROM auth.users
LEFT JOIN public.user_progress ON auth.users.id = public.user_progress.user_id
WHERE public.user_progress.user_id IS NULL;

-- Create missing user_proficiency entries
INSERT INTO public.user_proficiency (user_id, language_code)
SELECT 
    auth.users.id,
    'it' -- Default to Italian
FROM auth.users
LEFT JOIN public.user_proficiency ON auth.users.id = public.user_proficiency.user_id
WHERE public.user_proficiency.user_id IS NULL;

-- Create missing user_learning_profile entries
INSERT INTO public.user_learning_profile (user_id)
SELECT 
    auth.users.id
FROM auth.users
LEFT JOIN public.user_learning_profile ON auth.users.id = public.user_learning_profile.user_id
WHERE public.user_learning_profile.user_id IS NULL;

-- Count how many profiles were created
DO $$ 
DECLARE
    profile_count INTEGER;
    user_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO profile_count FROM public.profiles;
    SELECT COUNT(*) INTO user_count FROM auth.users;
    
    RAISE NOTICE 'Profile sync complete. % profiles exist for % users.', profile_count, user_count;
END $$;

-- Verify that all users now have profiles
SELECT 
    'Users without profiles' as check_type,
    COUNT(*) as count
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
WHERE p.id IS NULL
UNION ALL
SELECT 
    'Total users' as check_type,
    COUNT(*) as count
FROM auth.users
UNION ALL
SELECT 
    'Total profiles' as check_type,
    COUNT(*) as count
FROM public.profiles;
