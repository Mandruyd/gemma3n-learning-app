-- =====================================================
-- ADAPTIVE LEARNING TABLES POLICIES
-- =====================================================

-- API Usage policies
CREATE POLICY "Users can view own API usage" ON public.api_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert API usage" ON public.api_usage
  FOR INSERT WITH CHECK (true); -- Will be inserted by service role

-- Exercise attempts policies
CREATE POLICY "Users can view own exercise attempts" ON public.exercise_attempts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own exercise attempts" ON public.exercise_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Concept reviews policies
CREATE POLICY "Users can view own concept reviews" ON public.concept_reviews
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own concept reviews" ON public.concept_reviews
  FOR ALL USING (auth.uid() = user_id);

-- User proficiency policies
CREATE POLICY "Users can view own proficiency" ON public.user_proficiency
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own proficiency" ON public.user_proficiency
  FOR ALL USING (auth.uid() = user_id);

-- Learning sessions policies
CREATE POLICY "Users can view own learning sessions" ON public.learning_sessions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own learning sessions" ON public.learning_sessions
  FOR ALL USING (auth.uid() = user_id);

-- User learning profile policies
CREATE POLICY "Users can view own learning profile" ON public.user_learning_profile
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own learning profile" ON public.user_learning_profile
  FOR ALL USING (auth.uid() = user_id);
