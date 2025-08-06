-- Create user_progress table
create table public.user_progress (
  user_id uuid not null default auth.uid (),
  created_at timestamp with time zone not null default now(),
  selected_language text not null default 'it'::text,
  total_xp integer not null default 0,
  gems integer not null default 0,
  streak integer not null default 0,
  last_completed_date timestamp with time zone null,
  available_skips integer not null default 0,
  active_boost_multiplier integer not null default 1,
  boost_end_time bigint null,
  daily_progress integer null,
  daily_quests jsonb[] null,
  is_word_bank_enabled boolean not null default true,
  last_lesson_result jsonb null,
  last_quest_reset_date timestamp with time zone null,
  lessons_completed_today integer not null default 0,
  updated_at timestamp with time zone null default now(),
  username text null,
  xp_earned_today integer null default 0,
  completed_lessons_it text[] null default '{}',
  unlocked_lessons_it text[] null default '{basics-1}',
  completed_lessons_es text[] null default '{}',
  unlocked_lessons_es text[] null default '{basics-1}',
  constraint user_progress_pkey primary key (user_id)
) TABLESPACE pg_default;

-- Enable Row Level Security (RLS)
alter table public.user_progress enable row level security;

-- Create policies for user_progress table
-- Users can only view their own progress
create policy "Users can view own progress" on public.user_progress
  for select using (auth.uid() = user_id);

-- Users can only insert their own progress
create policy "Users can insert own progress" on public.user_progress
  for insert with check (auth.uid() = user_id);

-- Users can only update their own progress
create policy "Users can update own progress" on public.user_progress
  for update using (auth.uid() = user_id);

-- Users can only delete their own progress
create policy "Users can delete own progress" on public.user_progress
  for delete using (auth.uid() = user_id);

-- Create an index on user_id for better query performance
create index idx_user_progress_user_id on public.user_progress(user_id);

-- Create an index on selected_language for filtering
create index idx_user_progress_selected_language on public.user_progress(selected_language);
