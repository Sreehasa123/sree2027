-- MY 2027: The Year of Becoming
-- Initial PostgreSQL Schema, Row Level Security (RLS), and Private Storage Bucket
-- All calendar days are stored as ISO YYYY-MM-DD (`date`) columns.
-- Timezone convention across the app: Asia/Kolkata (IST, UTC+05:30).

create extension if not exists "pgcrypto";

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Profiles (ME - editable)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  full_name text not null default 'Mandalapu Gnana Sreehasa',
  display_name text not null default 'Sreehasa',
  degree text not null default 'B.Tech CSE (AI & ML)',
  college text not null default 'Vignan''s Foundation for Science, Technology and Research',
  batch_span text not null default '2024-2028',
  year_of_study text not null default 'Third year',
  cgpa numeric(4,2) default 8.09,
  goal text not null default 'AI/ML Engineer, preparing for placements',
  github_username text not null default 'Sreehasa123',
  birthday_date date not null default '2027-10-03',
  turning_age_2027 integer not null default 20,
  avatar_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. User Settings & Preferences
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  theme text not null default 'light' check (theme in ('light', 'soft-dark')),
  reduced_motion boolean not null default false,
  decorations_enabled boolean not null default true,
  music_enabled boolean not null default false,
  eod_prompt_time text not null default '21:30',
  daily_water_goal_ml integer not null default 2500 check (daily_water_goal_ml > 0),
  dsa_daily_target integer not null default 2 check (dsa_daily_target >= 0),
  dsa_weekly_target integer not null default 14 check (dsa_weekly_target >= 0),
  dsa_monthly_target integer not null default 50 check (dsa_monthly_target >= 0),
  widget_prefs jsonb not null default '{"alwaysOnTop": true, "launchAtStartup": false, "x": null, "y": null, "width": 340, "height": 440}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. Daily Logs (Single source of truth per YYYY-MM-DD across Calendar, Home, EOD, Glow-Up)
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  day_date date not null,
  what_i_did text default '',
  learned text default '',
  mood text default '',
  energy integer check (energy between 1 and 10),
  one_win text default '',
  tomorrow_top3 jsonb not null default '[]'::jsonb,
  water_ml integer not null default 0 check (water_ml >= 0),
  am_skincare jsonb not null default '{"cleanse": false, "moisturise": false, "sunscreen": false, "custom": []}'::jsonb,
  pm_skincare jsonb not null default '{"cleanse": false, "moisturise": false, "custom": []}'::jsonb,
  skincare_products text default '',
  skin_condition text default '',
  acne_notes text default '',
  texture_notes text default '',
  skincare_notes text default '',
  sleep_hours numeric(4,2) check (sleep_hours >= 0 and sleep_hours <= 24),
  exercise_minutes integer check (exercise_minutes >= 0),
  screen_time_minutes integer check (screen_time_minutes >= 0),
  study_minutes integer not null default 0 check (study_minutes >= 0),
  habits jsonb not null default '[]'::jsonb,
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, day_date)
);

-- 4. Journal Entries (multiple notes per day, EOD check-ins, and 9-prompt long diary)
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  day_date date not null,
  entry_kind text not null default 'note' check (entry_kind in ('eod', 'long_diary', 'note')),
  title text default '',
  content text default '',
  mood text default '',
  one_win text default '',
  tomorrow_top3 jsonb not null default '[]'::jsonb,
  happy_moment text default '',
  accomplishment text default '',
  learning text default '',
  dsa_note text default '',
  project_note text default '',
  self_care_note text default '',
  career_note text default '',
  gratitude text default '',
  improvement text default '',
  tags text[] not null default '{}',
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. Reminders (date-based reminders across Career, Calendar, Custom)
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  due_date date not null,
  due_time text,
  source_module text not null default 'custom',
  source_id uuid,
  is_completed boolean not null default false,
  completed_at timestamptz,
  browser_notify boolean not null default false,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. DSA Problems (Striver A2Z)
create table if not exists public.dsa_problems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  topic text not null check (topic in (
    'Basics', 'Sorting', 'Arrays', 'Binary Search', 'Strings', 'Linked Lists',
    'Recursion', 'Bit Manipulation', 'Stack/Queue', 'Sliding Window/Two Pointers',
    'Heaps', 'Greedy', 'Binary Trees', 'BST', 'Graphs', 'DP', 'Tries'
  )),
  link text default '',
  difficulty text not null default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  status text not null default 'Not Started' check (status in ('Not Started', 'Attempted', 'Solved', 'Needs Revision')),
  started_date date,
  solved_date date,
  revision_date date,
  time_spent_minutes integer check (time_spent_minutes >= 0),
  notes text default '',
  mistakes text default '',
  approach text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. Placement Roadmap (Editable 2027 roadmap)
create table if not exists public.placement_roadmap (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  category text not null,
  title text not null,
  status text not null default 'Not Started' check (status in ('Not Started', 'In Progress', 'Reviewing', 'Ready')),
  target_date date,
  completed_date date,
  resource_link text default '',
  notes text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 8. Academic & Company Eligibility Records
create table if not exists public.academic_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_type text not null check (record_type in ('cgpa', 'backlog', 'attendance', 'exam', 'company_eligibility')),
  title text not null,
  subject_or_company text default '',
  record_date date,
  metric_value text default '',
  rounds_notes text default '',
  status text default '',
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 9. Career Applications
create table if not exists public.career_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  company text not null,
  role text not null,
  link text default '',
  applied_date date,
  deadline_date date,
  follow_up_date date,
  assessment_date date,
  interview_date date,
  status text not null default 'Interested' check (status in (
    'Interested', 'Preparing', 'Applied', 'Assessment', 'Interview', 'Selected', 'Rejected', 'No Response'
  )),
  result text default '',
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 10. Projects (2027 & History kept cleanly separated via record_scope)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_scope text not null default '2027' check (record_scope in ('2027', 'history')),
  title text not null,
  description text default '',
  problem text default '',
  tech_stack text[] not null default '{}',
  start_date date,
  end_date date,
  github_url text default '',
  live_url text default '',
  status text not null default 'Idea' check (status in ('Idea', 'Planning', 'In Development', 'Testing', 'Completed', 'Deployed')),
  challenges text default '',
  lessons text default '',
  improvements text default '',
  screenshot_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 11. NSS Activities (2027 Diaries & History)
create table if not exists public.nss_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_scope text not null default '2027' check (record_scope in ('2027', 'history')),
  name text not null,
  activity_date date,
  schedule_note text default '',
  village text default '',
  category text not null default 'Community' check (category in (
    'Village', 'Health', 'Technology', 'Environment', 'Community',
    'Event Organisation', 'Leadership', 'Volunteering', 'Other'
  )),
  objective text default '',
  description text default '',
  responsibilities text default '',
  participants_count integer check (participants_count >= 0),
  team text default '',
  outcomes text default '',
  outcome_status text default '',
  achievements text default '',
  experience text default '',
  lessons text default '',
  photo_paths text[] not null default '{}',
  poster_paths text[] not null default '{}',
  report_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 12. Leadership Records (2027 & History)
create table if not exists public.leadership_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_scope text not null default '2027' check (record_scope in ('2027', 'history')),
  role_title text not null,
  event_name text default '',
  event_date date,
  responsibilities text default '',
  participants text default '',
  collaborations text default '',
  challenges text default '',
  lessons text default '',
  achievements text default '',
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 13. Hackathons
create table if not exists public.hackathons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  event_date date,
  team text default '',
  problem text default '',
  submission_url text default '',
  tech_stack text[] not null default '{}',
  position text default '',
  prize text default '',
  certificate_path text,
  experience text default '',
  lessons text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 14. Achievements, Certificates & College Events
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_scope text not null default '2027' check (record_scope in ('2027', 'history')),
  category text not null default 'milestone' check (category in (
    'talk', 'publication', 'competition', 'award', 'certification', 'milestone', 'college_event'
  )),
  title text not null,
  venue_or_issuer text default '',
  achieved_date date,
  details text default '',
  link text default '',
  certificate_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 15. Research Entries (2027 Journal & History)
create table if not exists public.research_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_scope text not null default '2027' check (record_scope in ('2027', 'history')),
  title text not null,
  conference_or_journal text default '',
  venue text default '',
  event_date date,
  schedule_note text default '',
  status text default '',
  abstract_notes text default '',
  link text default '',
  attachment_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 16. Life Unlocked (27 editable items, initially unticked)
create table if not exists public.life_unlocked (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  is_unlocked boolean not null default false,
  unlocked_date date,
  photo_path text,
  notes text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 17. Memories (friends, family, college, dance, travel, special_days, smile)
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  record_scope text not null default '2027' check (record_scope in ('2027', 'history')),
  category text not null default 'special_days' check (category in (
    'friends', 'family', 'college', 'dance', 'travel', 'special_days', 'smile'
  )),
  title text not null,
  memory_date date,
  outfit text default '',
  notes text default '',
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 18. Monthly Plans (12 pages for 2027)
create table if not exists public.monthly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  month_number integer not null check (month_number between 1 and 12),
  goals text default '',
  academics text default '',
  dsa text default '',
  self_care text default '',
  projects text default '',
  internships text default '',
  nss text default '',
  money text default '',
  personal text default '',
  important_dates text default '',
  achievements text default '',
  reflection text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, month_number)
);

-- 19. Weekly Plans
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  week_start_date date not null,
  priorities text default '',
  dsa text default '',
  study text default '',
  projects text default '',
  personal text default '',
  wins text default '',
  improvements text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, week_start_date)
);

-- 20. Personal Development Monthly Self-Ratings (17 dimensions)
create table if not exists public.personal_dev_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  month_number integer not null check (month_number between 1 and 12),
  technical integer check (technical between 1 and 10),
  english integer check (english between 1 and 10),
  vocabulary integer check (vocabulary between 1 and 10),
  speaking integer check (speaking between 1 and 10),
  confidence integer check (confidence between 1 and 10),
  networking integer check (networking between 1 and 10),
  fashion integer check (fashion between 1 and 10),
  styling integer check (styling between 1 and 10),
  ui_ux integer check (ui_ux between 1 and 10),
  canva integer check (canva between 1 and 10),
  figma integer check (figma between 1 and 10),
  photography integer check (photography between 1 and 10),
  discipline integer check (discipline between 1 and 10),
  time_management integer check (time_management between 1 and 10),
  independence integer check (independence between 1 and 10),
  self_respect integer check (self_respect between 1 and 10),
  emotional_growth integer check (emotional_growth between 1 and 10),
  reflection text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, month_number)
);

-- 21. Ideologies & "The Girl I'm Becoming"
create table if not exists public.ideologies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('principle', 'becoming')),
  section text not null default 'core',
  title text not null,
  content text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 22. Birthday & Bucket List (3 October)
create table if not exists public.birthday_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  section text not null check (section in ('bucket_list', 'before_20', 'birthday_journal', 'letter_future_self')),
  title text not null,
  content text default '',
  is_completed boolean not null default false,
  completed_date date,
  photo_paths text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 23. Yearbook Notes ("TO THE GIRL WHO STARTED 2027...")
create table if not exists public.yearbook_notes (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  starter_letter text default '',
  lessons_summary text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Helpful Indexes for Calendar & Search
create index if not exists idx_daily_logs_user_date on public.daily_logs (user_id, day_date);
create index if not exists idx_journal_entries_user_date on public.journal_entries (user_id, day_date);
create index if not exists idx_reminders_user_due on public.reminders (user_id, due_date, is_completed);
create index if not exists idx_dsa_problems_user_status on public.dsa_problems (user_id, status, solved_date);
create index if not exists idx_career_apps_user_status on public.career_applications (user_id, status);

-- Attach updated_at triggers & enable strict Row Level Security on every table
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'user_settings', 'daily_logs', 'journal_entries', 'reminders',
    'dsa_problems', 'placement_roadmap', 'academic_records', 'career_applications',
    'projects', 'nss_activities', 'leadership_records', 'hackathons', 'achievements',
    'research_entries', 'life_unlocked', 'memories', 'monthly_plans', 'weekly_plans',
    'personal_dev_ratings', 'ideologies', 'birthday_items', 'yearbook_notes'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();', tbl, tbl);
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "%I_owner_all" on public.%I;', tbl, tbl);
    execute format('create policy "%I_owner_all" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl, tbl);
  end loop;
end $$;

-- Private Storage Bucket for photos, certificates, posters & reports
insert into storage.buckets (id, name, public)
values ('private-media', 'private-media', false)
on conflict (id) do nothing;

drop policy if exists "private_media_select_own" on storage.objects;
create policy "private_media_select_own"
on storage.objects for select
using (bucket_id = 'private-media' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "private_media_insert_own" on storage.objects;
create policy "private_media_insert_own"
on storage.objects for insert
with check (bucket_id = 'private-media' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "private_media_update_own" on storage.objects;
create policy "private_media_update_own"
on storage.objects for update
using (bucket_id = 'private-media' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "private_media_delete_own" on storage.objects;
create policy "private_media_delete_own"
on storage.objects for delete
using (bucket_id = 'private-media' and auth.uid()::text = (storage.foldername(name))[1]);
