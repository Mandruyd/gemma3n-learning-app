-- =====================================================
-- UTILITY FUNCTIONS
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate user level based on XP
CREATE OR REPLACE FUNCTION calculate_user_level(total_xp INTEGER)
RETURNS INTEGER AS $$
BEGIN
    -- Simple level calculation: level = floor(sqrt(xp / 100))
    RETURN FLOOR(SQRT(total_xp::FLOAT / 100));
END;
$$ LANGUAGE plpgsql;

-- Function to update profile link in user_progress
CREATE OR REPLACE FUNCTION link_profile_to_progress()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.user_progress
    SET profile_id = NEW.id
    WHERE user_id = NEW.id AND profile_id IS NULL;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
