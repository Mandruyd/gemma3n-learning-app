-- =====================================================
-- ACHIEVEMENTS AND USER_ACHIEVEMENTS POLICIES
-- =====================================================

-- Achievements are viewable by everyone
CREATE POLICY "Achievements are viewable by everyone" ON public.achievements
  FOR SELECT USING (true);

-- Users can view own achievement progress
CREATE POLICY "Users can view own achievement progress" ON public.user_achievements
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert own achievements
CREATE POLICY "Users can insert own achievements" ON public.user_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update own achievements
CREATE POLICY "Users can update own achievements" ON public.user_achievements
  FOR UPDATE USING (auth.uid() = user_id);
