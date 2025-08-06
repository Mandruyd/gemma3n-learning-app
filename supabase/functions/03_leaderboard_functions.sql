-- =====================================================
-- LEADERBOARD FUNCTIONS
-- =====================================================

-- Function to update leaderboard entries
CREATE OR REPLACE FUNCTION update_leaderboard_entry(
    p_user_id UUID,
    p_xp_earned INTEGER,
    p_lessons_completed INTEGER DEFAULT 0,
    p_perfect_lessons INTEGER DEFAULT 0
)
RETURNS VOID AS $$
DECLARE
    v_today DATE := CURRENT_DATE;
    v_week_start DATE := DATE_TRUNC('week', CURRENT_DATE)::DATE;
    v_month_start DATE := DATE_TRUNC('month', CURRENT_DATE)::DATE;
BEGIN
    -- Update daily leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'daily', v_today, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();

    -- Update weekly leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'weekly', v_week_start, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();

    -- Update monthly leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'monthly', v_month_start, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();

    -- Update all-time leaderboard
    INSERT INTO public.leaderboard (user_id, period_type, period_start, xp_earned, lessons_completed, perfect_lessons)
    VALUES (p_user_id, 'all-time', '2024-01-01'::DATE, p_xp_earned, p_lessons_completed, p_perfect_lessons)
    ON CONFLICT (user_id, period_type, period_start)
    DO UPDATE SET
        xp_earned = leaderboard.xp_earned + EXCLUDED.xp_earned,
        lessons_completed = leaderboard.lessons_completed + EXCLUDED.lessons_completed,
        perfect_lessons = leaderboard.perfect_lessons + EXCLUDED.perfect_lessons,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Function to calculate leaderboard ranks
CREATE OR REPLACE FUNCTION update_leaderboard_ranks()
RETURNS VOID AS $$
BEGIN
    -- Update ranks for each period type
    WITH ranked_users AS (
        SELECT 
            id,
            ROW_NUMBER() OVER (
                PARTITION BY period_type, period_start 
                ORDER BY xp_earned DESC, lessons_completed DESC
            ) as new_rank
        FROM public.leaderboard
    )
    UPDATE public.leaderboard l
    SET rank = r.new_rank
    FROM ranked_users r
    WHERE l.id = r.id;
END;
$$ LANGUAGE plpgsql;
