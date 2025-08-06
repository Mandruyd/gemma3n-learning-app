-- =====================================================
-- USER RELATED TRIGGERS
-- =====================================================

-- Trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger to update profiles.updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update user_progress.updated_at
DROP TRIGGER IF EXISTS update_user_progress_updated_at ON public.user_progress;
CREATE TRIGGER update_user_progress_updated_at
  BEFORE UPDATE ON public.user_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update leaderboard.updated_at
DROP TRIGGER IF EXISTS update_leaderboard_updated_at ON public.leaderboard;
CREATE TRIGGER update_leaderboard_updated_at
  BEFORE UPDATE ON public.leaderboard
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update user_learning_profile.updated_at
DROP TRIGGER IF EXISTS update_user_learning_profile_updated_at ON public.user_learning_profile;
CREATE TRIGGER update_user_learning_profile_updated_at
  BEFORE UPDATE ON public.user_learning_profile
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update user_proficiency.updated_at
DROP TRIGGER IF EXISTS update_user_proficiency_updated_at ON public.user_proficiency;
CREATE TRIGGER update_user_proficiency_updated_at
  BEFORE UPDATE ON public.user_proficiency
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to link profile to user_progress when profile is created
DROP TRIGGER IF EXISTS link_profile_progress ON public.profiles;
CREATE TRIGGER link_profile_progress
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION link_profile_to_progress();
