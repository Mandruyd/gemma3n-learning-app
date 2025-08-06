-- =====================================================
-- LEADERBOARD TABLE POLICIES
-- =====================================================

-- Leaderboard is viewable by everyone
CREATE POLICY "Leaderboard is viewable by everyone" ON public.leaderboard
  FOR SELECT USING (true);

-- Users can insert own leaderboard entries
CREATE POLICY "Users can insert own leaderboard entries" ON public.leaderboard
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update own leaderboard entries
CREATE POLICY "Users can update own leaderboard entries" ON public.leaderboard
  FOR UPDATE USING (auth.uid() = user_id);
