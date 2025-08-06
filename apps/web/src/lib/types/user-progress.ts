export interface UserProgress {
  user_id: string;
  created_at: string;
  selected_language: string;
  total_xp: number;
  gems: number;
  streak: number;
  last_completed_date: string | null;
  available_skips: number;
  active_boost_multiplier: number;
  boost_end_time: number | null;
  daily_progress: number | null;
  daily_quests: any[] | null;
  is_word_bank_enabled: boolean;
  last_lesson_result: any | null;
  last_quest_reset_date: string | null;
  lessons_completed_today: number;
  updated_at: string | null;
  username: string | null;
  xp_earned_today: number | null;
  completed_lessons_it: string[] | null;
  unlocked_lessons_it: string[] | null;
  completed_lessons_es: string[] | null;
  unlocked_lessons_es: string[] | null;
}

export type UserProgressInsert = Omit<UserProgress, 'user_id' | 'created_at'> & {
  user_id?: string;
  created_at?: string;
};

export type UserProgressUpdate = Partial<Omit<UserProgress, 'user_id' | 'created_at'>>;
