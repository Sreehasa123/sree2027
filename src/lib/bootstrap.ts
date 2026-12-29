import { supabase } from './supabase';
import {
  IDEOLOGY_PRINCIPLE_DEFAULTS,
  LIFE_UNLOCKED_DEFAULTS,
} from '../types/database';

const HISTORY_PROJECTS = [
  'Autonomous AI Lab Assistant Using Deep Learning',
  'AI Fashion Design Generator',
  'AI Pattern Generator',
  'Secret Santa, Sorted',
  'Campus Job Finding Agent',
  'Intelligent Timetable Generator',
  'HackPilot',
];

const HISTORY_NSS_ACTIVITIES: Array<{
  name: string;
  category: string;
  activity_date: string | null;
  schedule_note: string;
  village: string;
  outcome_status: string;
}> = [
  { name: 'Ethics on AI', category: 'Technology', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'Awareness on Organic Farming', category: 'Environment', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'Safe Water, Healthy Village', category: 'Health', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'Mosquito-Free Village', category: 'Health', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'Awareness on Emerging AI Technologies', category: 'Technology', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'AI for Disaster Management and Early Warning', category: 'Technology', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'Bringing AI to Villages', category: 'Village', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  { name: 'PCOD Awareness', category: 'Health', activity_date: null, schedule_note: '', village: '', outcome_status: '' },
  {
    name: 'YOGA GRAM – Building a Healthy Village',
    category: 'Health',
    activity_date: '2026-12-23',
    schedule_note: 'Planned 22 Dec 2026, postponed to 23 Dec, 1:30-3:30 PM',
    village: 'Angalakuduru',
    outcome_status: 'confirm outcome',
  },
  {
    name: 'AI Yuva Shakti – Introducing Career Opportunities in AI to Rural Youth',
    category: 'Technology',
    activity_date: '2026-12-23',
    schedule_note: 'Planned 22 Dec 2026, postponed to 23 Dec, 1:30-3:30 PM',
    village: 'Angalakuduru',
    outcome_status: 'confirm outcome',
  },
];

const HISTORY_LEADERSHIP_ROLES = [
  'NSS Chief Organizer',
  'NSS Coordinator',
  'ACSE Chief Organizer',
  'Dance Club Coordinator',
  'VISIT Technical Competitions Coordinator',
];

const HISTORY_DANCE_MEMORIES = [
  'Mahosthav',
  'Bala Mahosthav',
  'Dance Club coordination, teaching juniors, and choreography',
];

const HISTORY_NSS_ROLES = [
  'Chief Organizer',
  'Coordinator',
  'Department leadership',
  'Volunteering',
  'Village awareness',
  'Event planning',
  'Student coordination',
  'Public awareness',
];

export async function bootstrapUserWorkspace(userId: string): Promise<void> {
  if (!supabase) return;

  // Check if profile already exists so this is strictly idempotent and never overwrites user edits
  const { data: existingProfile, error: checkError } = await supabase
    .from('profiles')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (checkError || existingProfile) {
    return;
  }

  await supabase.from('profiles').insert({
    user_id: userId,
    full_name: 'Mandalapu Gnana Sreehasa',
    display_name: 'Sreehasa',
    degree: 'B.Tech CSE (AI & ML)',
    college: "Vignan's Foundation for Science, Technology and Research",
    batch_span: '2024-2028',
    year_of_study: 'Third year',
    cgpa: 8.09,
    goal: 'AI/ML Engineer, preparing for placements',
    github_username: 'Sreehasa123',
    birthday_date: '2027-10-03',
    turning_age_2027: 20,
  });

  await supabase.from('user_settings').insert({
    user_id: userId,
    theme: 'light',
    reduced_motion: false,
    decorations_enabled: true,
    music_enabled: false,
    eod_prompt_time: '21:30',
    daily_water_goal_ml: 2500,
    dsa_daily_target: 2,
    dsa_weekly_target: 14,
    dsa_monthly_target: 50,
  });

  await supabase.from('yearbook_notes').insert({
    user_id: userId,
    starter_letter: '',
    lessons_summary: '',
  });

  // 27 Life Unlocked items — always initially unticked, blanks stay blank
  await supabase.from('life_unlocked').insert(
    LIFE_UNLOCKED_DEFAULTS.map((title, idx) => ({
      user_id: userId,
      title,
      is_unlocked: false,
      unlocked_date: null,
      photo_path: null,
      notes: '',
      sort_order: idx + 1,
    }))
  );

  // 15 Editable Ideologies
  await supabase.from('ideologies').insert(
    IDEOLOGY_PRINCIPLE_DEFAULTS.map((title, idx) => ({
      user_id: userId,
      kind: 'principle',
      section: 'core',
      title,
      content: '',
      sort_order: idx + 1,
    }))
  );

  // 12 Blank Monthly Plans for 2027
  await supabase.from('monthly_plans').insert(
    Array.from({ length: 12 }, (_, idx) => ({
      user_id: userId,
      month_number: idx + 1,
    }))
  );

  // Separate History Records (Pre-2027 / Baseline — blanks stay blank)
  await supabase.from('projects').insert(
    HISTORY_PROJECTS.map((title) => ({
      user_id: userId,
      record_scope: 'history',
      title,
      status: 'Completed',
    }))
  );

  await supabase.from('research_entries').insert([
    {
      user_id: userId,
      record_scope: 'history',
      title: 'Final Shot Prompting: Structured Single-Pass Prompt Engineering Framework',
    },
    {
      user_id: userId,
      record_scope: 'history',
      title: 'Final Shot Prompting: A Completeness-Driven Framework for Structured AI Code and UI Generation',
      conference_or_journal: '3rd International Conference on Sustainable Computing and Intelligent Systems (SCIS 2026)',
      venue: 'University of Canberra',
      event_date: '2026-11-21',
      schedule_note: '21-22 November 2026',
    },
  ]);

  await supabase.from('nss_activities').insert(
    HISTORY_NSS_ACTIVITIES.map((item) => ({
      user_id: userId,
      record_scope: 'history',
      name: item.name,
      category: item.category,
      activity_date: item.activity_date,
      schedule_note: item.schedule_note,
      village: item.village,
      outcome_status: item.outcome_status,
    }))
  );

  await supabase.from('leadership_records').insert([
    ...HISTORY_LEADERSHIP_ROLES.map((role_title) => ({
      user_id: userId,
      record_scope: 'history',
      role_title,
    })),
    ...HISTORY_NSS_ROLES.map((role_title) => ({
      user_id: userId,
      record_scope: 'history',
      role_title: `NSS — ${role_title}`,
    })),
  ]);

  await supabase.from('memories').insert(
    HISTORY_DANCE_MEMORIES.map((title) => ({
      user_id: userId,
      record_scope: 'history',
      category: 'dance',
      title,
    }))
  );
}
