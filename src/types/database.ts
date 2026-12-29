export type ThemeMode = 'light' | 'soft-dark';

export interface Profile {
  user_id: string;
  full_name: string;
  display_name: string;
  degree: string;
  college: string;
  batch_span: string;
  year_of_study: string;
  cgpa: number | null;
  goal: string;
  github_username: string;
  birthday_date: string; // YYYY-MM-DD
  turning_age_2027: number;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  user_id: string;
  theme: ThemeMode;
  reduced_motion: boolean;
  decorations_enabled: boolean;
  music_enabled: boolean;
  eod_prompt_time: string;
  daily_water_goal_ml: number;
  dsa_daily_target: number;
  dsa_weekly_target: number;
  dsa_monthly_target: number;
  widget_prefs: {
    alwaysOnTop: boolean;
    launchAtStartup: boolean;
    x: number | null;
    y: number | null;
    width: number;
    height: number;
    habitTemplates?: string[];
  };
  created_at: string;
  updated_at: string;
}

export type DsaStatus = 'Not Started' | 'Attempted' | 'Solved' | 'Needs Revision';

export const DSA_TOPICS = [
  'Basics',
  'Sorting',
  'Arrays',
  'Binary Search',
  'Strings',
  'Linked Lists',
  'Recursion',
  'Bit Manipulation',
  'Stack/Queue',
  'Sliding Window/Two Pointers',
  'Heaps',
  'Greedy',
  'Binary Trees',
  'BST',
  'Graphs',
  'DP',
  'Tries',
] as const;

export type DsaTopic = (typeof DSA_TOPICS)[number];

export const LIFE_UNLOCKED_DEFAULTS = [
  'First internship and offer',
  'Clear all subjects',
  'Certification',
  'Hackathon',
  'Stage talk',
  'Live app',
  'Resume',
  'Open-source contribution',
  'Mock interview',
  'Referral',
  'Budget',
  'Savings',
  'First income',
  'Gift for parents',
  'Cook a meal',
  'Bank task',
  'Organise documents',
  'First aid',
  'Independent trip',
  'Learn to drive or ride',
  'Health check-up',
  'Digital detox',
  'Say no kindly',
  'New hobby',
  'Read a book',
  'Family photo',
  'Watch a sunrise',
] as const;

export const IDEOLOGY_PRINCIPLE_DEFAULTS = [
  'Independence',
  'Make parents proud',
  'Consistency',
  'No comparing',
  'Self-appreciation',
  'Celebrate small wins',
  'Balance',
  'Keep learning',
  'Express myself',
  'Make memories',
  'Explore',
  'Build independently',
  'Lead and collaborate',
  'Enjoy college',
  'Grow in every way',
] as const;

export interface AmSkincareState {
  cleanse: boolean;
  moisturise: boolean;
  sunscreen: boolean;
  custom: Array<{ name: string; done: boolean }>;
}

export interface PmSkincareState {
  cleanse: boolean;
  moisturise: boolean;
  custom: Array<{ name: string; done: boolean }>;
}

export interface HabitEntry {
  name: string;
  done: boolean;
}

export interface DailyLog {
  id: string;
  user_id: string;
  day_date: string;
  what_i_did: string;
  learned: string;
  mood: string;
  energy: number | null;
  one_win: string;
  tomorrow_top3: string[];
  water_ml: number;
  am_skincare: AmSkincareState;
  pm_skincare: PmSkincareState;
  skincare_products: string;
  skin_condition: string;
  acne_notes: string;
  texture_notes: string;
  skincare_notes: string;
  sleep_hours: number | null;
  exercise_minutes: number | null;
  screen_time_minutes: number | null;
  study_minutes: number;
  habits: HabitEntry[];
  photo_paths: string[];
  created_at: string;
  updated_at: string;
}

export type JournalEntryKind = 'eod' | 'long_diary' | 'note';

export interface JournalEntry {
  id: string;
  user_id: string;
  day_date: string;
  entry_kind: JournalEntryKind;
  title: string;
  content: string;
  mood: string;
  one_win: string;
  tomorrow_top3: string[];
  happy_moment: string;
  accomplishment: string;
  learning: string;
  dsa_note: string;
  project_note: string;
  self_care_note: string;
  career_note: string;
  gratitude: string;
  improvement: string;
  tags: string[];
  photo_paths: string[];
  created_at: string;
  updated_at: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  title: string;
  due_date: string;
  due_time: string | null;
  source_module: string;
  source_id: string | null;
  is_completed: boolean;
  completed_at: string | null;
  browser_notify: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DsaProblemSummary {
  id: string;
  name: string;
  topic: string;
  difficulty: string;
  status: DsaStatus;
  started_date: string | null;
  solved_date: string | null;
  revision_date: string | null;
}

export interface CareerAppSummary {
  id: string;
  company: string;
  role: string;
  status: string;
  applied_date: string | null;
  deadline_date: string | null;
  follow_up_date: string | null;
  assessment_date: string | null;
  interview_date: string | null;
}

export interface ProjectSummary {
  id: string;
  record_scope: '2027' | 'history';
  title: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
}

export interface NssSummary {
  id: string;
  record_scope: '2027' | 'history';
  name: string;
  activity_date: string | null;
  village: string;
  category: string;
}

export interface HackathonSummary {
  id: string;
  name: string;
  event_date: string | null;
  position: string;
}

export interface AchievementSummary {
  id: string;
  record_scope: '2027' | 'history';
  category: string;
  title: string;
  achieved_date: string | null;
}

export interface MemorySummary {
  id: string;
  record_scope: '2027' | 'history';
  category: string;
  title: string;
  memory_date: string | null;
}

export interface ReadingBook {
  id: string;
  user_id: string;
  title: string;
  author: string;
  total_pages: number;
  current_page: number;
  spine_color: string;
  reflection_note: string;
  status: 'Want to Read' | 'Reading' | 'Finished';
  started_date: string | null;
  finished_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface DsaProblem {
  id: string;
  user_id: string;
  name: string;
  topic: DsaTopic;
  link: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  status: DsaStatus;
  started_date: string | null;
  solved_date: string | null;
  revision_date: string | null;
  time_spent_minutes: number | null;
  notes: string;
  mistakes: string;
  approach: string;
  created_at: string;
  updated_at: string;
}

export type PlacementRoadmapStatus = 'Not Started' | 'In Progress' | 'Reviewing' | 'Ready';

export interface PlacementRoadmapItem {
  id: string;
  user_id: string;
  category: string;
  title: string;
  status: PlacementRoadmapStatus;
  target_date: string | null;
  completed_date: string | null;
  resource_link: string;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type AcademicRecordType = 'cgpa' | 'backlog' | 'attendance' | 'exam' | 'company_eligibility';

export interface AcademicRecord {
  id: string;
  user_id: string;
  record_type: AcademicRecordType;
  title: string;
  subject_or_company: string;
  record_date: string | null;
  metric_value: string;
  rounds_notes: string;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type CareerStatus =
  | 'Interested'
  | 'Preparing'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Selected'
  | 'Rejected'
  | 'No Response';

export interface CareerApplication {
  id: string;
  user_id: string;
  company: string;
  role: string;
  link: string;
  applied_date: string | null;
  deadline_date: string | null;
  follow_up_date: string | null;
  assessment_date: string | null;
  interview_date: string | null;
  status: CareerStatus;
  result: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type ProjectStatus = 'Idea' | 'Planning' | 'In Development' | 'Testing' | 'Completed' | 'Deployed';

export interface ProjectRecord {
  id: string;
  user_id: string;
  record_scope: '2027' | 'history';
  title: string;
  description: string;
  problem: string;
  tech_stack: string[];
  start_date: string | null;
  end_date: string | null;
  github_url: string;
  live_url: string;
  status: ProjectStatus;
  challenges: string;
  lessons: string;
  improvements: string;
  screenshot_paths: string[];
  created_at: string;
  updated_at: string;
}

export type NssCategory =
  | 'Village'
  | 'Health'
  | 'Technology'
  | 'Environment'
  | 'Community'
  | 'Event Organisation'
  | 'Leadership'
  | 'Volunteering'
  | 'Other';

export interface NssActivityRecord {
  id: string;
  user_id: string;
  record_scope: '2027' | 'history';
  name: string;
  activity_date: string | null;
  schedule_note: string;
  village: string;
  category: NssCategory;
  objective: string;
  description: string;
  responsibilities: string;
  participants_count: number | null;
  team: string;
  outcomes: string;
  outcome_status: string;
  achievements: string;
  experience: string;
  lessons: string;
  photo_paths: string[];
  poster_paths: string[];
  report_paths: string[];
  created_at: string;
  updated_at: string;
}

export interface LeadershipRecord {
  id: string;
  user_id: string;
  record_scope: '2027' | 'history';
  role_title: string;
  event_name: string;
  event_date: string | null;
  responsibilities: string;
  participants: string;
  collaborations: string;
  challenges: string;
  lessons: string;
  achievements: string;
  photo_paths: string[];
  created_at: string;
  updated_at: string;
}

export interface HackathonRecord {
  id: string;
  user_id: string;
  name: string;
  event_date: string | null;
  team: string;
  problem: string;
  submission_url: string;
  tech_stack: string[];
  position: string;
  prize: string;
  certificate_path: string | null;
  experience: string;
  lessons: string;
  created_at: string;
  updated_at: string;
}

export type AchievementCategory =
  | 'talk'
  | 'publication'
  | 'competition'
  | 'award'
  | 'certification'
  | 'milestone'
  | 'college_event';

export interface AchievementRecord {
  id: string;
  user_id: string;
  record_scope: '2027' | 'history';
  category: AchievementCategory;
  title: string;
  venue_or_issuer: string;
  achieved_date: string | null;
  details: string;
  link: string;
  certificate_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResearchEntry {
  id: string;
  user_id: string;
  record_scope: '2027' | 'history';
  title: string;
  conference_or_journal: string;
  venue: string;
  event_date: string | null;
  schedule_note: string;
  status: string;
  abstract_notes: string;
  link: string;
  attachment_paths: string[];
  created_at: string;
  updated_at: string;
}

export interface LifeUnlockedItem {
  id: string;
  user_id: string;
  title: string;
  is_unlocked: boolean;
  unlocked_date: string | null;
  photo_path: string | null;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type MemoryCategory = 'friends' | 'family' | 'college' | 'dance' | 'travel' | 'special_days' | 'smile';

export interface MemoryRecord {
  id: string;
  user_id: string;
  record_scope: '2027' | 'history';
  category: MemoryCategory;
  title: string;
  memory_date: string | null;
  outfit: string;
  notes: string;
  photo_paths: string[];
  created_at: string;
  updated_at: string;
}

export interface MonthlyPlan {
  id: string;
  user_id: string;
  month_number: number;
  goals: string;
  academics: string;
  dsa: string;
  self_care: string;
  projects: string;
  internships: string;
  nss: string;
  money: string;
  personal: string;
  important_dates: string;
  achievements: string;
  reflection: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklyPlan {
  id: string;
  user_id: string;
  week_start_date: string;
  priorities: string;
  dsa: string;
  study: string;
  projects: string;
  personal: string;
  wins: string;
  improvements: string;
  created_at: string;
  updated_at: string;
}

export interface PersonalDevRating {
  id: string;
  user_id: string;
  month_number: number;
  technical: number | null;
  english: number | null;
  vocabulary: number | null;
  speaking: number | null;
  confidence: number | null;
  networking: number | null;
  fashion: number | null;
  styling: number | null;
  ui_ux: number | null;
  canva: number | null;
  figma: number | null;
  photography: number | null;
  discipline: number | null;
  time_management: number | null;
  independence: number | null;
  self_respect: number | null;
  emotional_growth: number | null;
  reflection: string;
  created_at: string;
  updated_at: string;
}

export interface IdeologyRecord {
  id: string;
  user_id: string;
  kind: 'principle' | 'becoming';
  section: string;
  title: string;
  content: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BirthdayItem {
  id: string;
  user_id: string;
  section: 'bucket_list' | 'before_20' | 'birthday_journal' | 'letter_future_self';
  title: string;
  content: string;
  is_completed: boolean;
  completed_date: string | null;
  photo_paths: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface YearbookNotes {
  user_id: string;
  starter_letter: string;
  lessons_summary: string;
  created_at: string;
  updated_at: string;
}
