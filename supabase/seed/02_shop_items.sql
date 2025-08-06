-- =====================================================
-- SHOP ITEMS SEED DATA
-- =====================================================
-- Initial shop items for the learning app

-- Clear existing data (if any)
TRUNCATE TABLE public.shop_items CASCADE;

-- Insert shop items
INSERT INTO public.shop_items (code, name, description, category, price_gems, metadata) VALUES
-- Power-ups
('double-xp-30', 'Double XP (30 min)', 'Earn double XP for 30 minutes', 'power-ups', 50, 
  '{"itemType": "boost", "actionType": "activateBoost", "actionValue": 2, "durationMinutes": 30, "sortOrder": 1}'::jsonb),

('double-xp-60', 'Double XP (1 hour)', 'Earn double XP for 1 hour', 'power-ups', 80, 
  '{"itemType": "boost", "actionType": "activateBoost", "actionValue": 2, "durationMinutes": 60, "sortOrder": 2}'::jsonb),

('triple-xp-30', 'Triple XP (30 min)', 'Earn triple XP for 30 minutes', 'power-ups', 100, 
  '{"itemType": "boost", "actionType": "activateBoost", "actionValue": 3, "durationMinutes": 30, "sortOrder": 3, "isNew": true}'::jsonb),

('skip-5', '5 Exercise Skips', 'Skip difficult exercises without losing your streak', 'power-ups', 100, 
  '{"itemType": "skip", "actionType": "addSkips", "actionValue": 5, "sortOrder": 4}'::jsonb),

('skip-10', '10 Exercise Skips', 'Skip difficult exercises without losing your streak', 'power-ups', 180, 
  '{"itemType": "skip", "actionType": "addSkips", "actionValue": 10, "sortOrder": 5, "originalPrice": 200}'::jsonb),

('streak-freeze', 'Streak Freeze', 'Protect your streak for one day', 'power-ups', 150, 
  '{"itemType": "skip", "actionType": "streakFreeze", "actionValue": 1, "sortOrder": 6}'::jsonb),

-- Cosmetics (placeholder for future implementation)
('avatar-cool', 'Cool Avatar', 'Unlock the cool avatar style', 'cosmetics', 200, 
  '{"itemType": "cosmetic", "actionType": "unlock", "unlockType": "avatar", "unlockId": "cool", "sortOrder": 20}'::jsonb),

('theme-dark-blue', 'Dark Blue Theme', 'Unlock the dark blue color theme', 'cosmetics', 150, 
  '{"itemType": "cosmetic", "actionType": "unlock", "unlockType": "theme", "unlockId": "dark-blue", "sortOrder": 21}'::jsonb),

-- Premium features (placeholder for future implementation)
('unlimited-hearts', 'Unlimited Hearts (7 days)', 'Never run out of hearts for a week', 'premium', 500, 
  '{"itemType": "premium", "actionType": "unlock", "unlockType": "unlimited-hearts", "durationDays": 7, "sortOrder": 30, "features": ["Unlimited practice", "No waiting time", "Priority support"]}'::jsonb);
