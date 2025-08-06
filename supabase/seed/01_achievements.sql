-- =====================================================
-- SEED DATA FOR ACHIEVEMENTS
-- =====================================================

INSERT INTO public.achievements (code, name, description, category, requirement_type, requirement_value, xp_reward, gem_reward)
VALUES 
    ('first_lesson', 'First Steps', 'Complete your first lesson', 'lessons', 'count', 1, 10, 5),
    ('streak_3', 'On Fire!', 'Maintain a 3-day streak', 'streak', 'streak', 3, 50, 10),
    ('streak_7', 'Week Warrior', 'Maintain a 7-day streak', 'streak', 'streak', 7, 100, 25),
    ('streak_30', 'Dedicated Learner', 'Maintain a 30-day streak', 'streak', 'streak', 30, 500, 100),
    ('xp_100', 'Century Club', 'Earn 100 XP', 'xp', 'milestone', 100, 25, 10),
    ('xp_1000', 'XP Master', 'Earn 1000 XP', 'xp', 'milestone', 1000, 100, 50),
    ('xp_10000', 'XP Legend', 'Earn 10000 XP', 'xp', 'milestone', 10000, 500, 200),
    ('perfect_10', 'Perfectionist', 'Complete 10 lessons without mistakes', 'special', 'count', 10, 200, 50),
    ('night_owl', 'Night Owl', 'Complete a lesson after midnight', 'special', 'milestone', 1, 25, 10),
    ('early_bird', 'Early Bird', 'Complete a lesson before 6 AM', 'special', 'milestone', 1, 25, 10),
    ('speed_demon', 'Speed Demon', 'Complete a lesson in under 60 seconds', 'special', 'milestone', 1, 50, 20),
    ('social_butterfly', 'Social Butterfly', 'Add 5 friends', 'special', 'count', 5, 75, 30),
    ('multilingual', 'Multilingual', 'Complete lessons in 2 languages', 'special', 'milestone', 2, 150, 50)
ON CONFLICT (code) DO NOTHING;
