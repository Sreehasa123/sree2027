import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Circle,
  Code2,
  Droplets,
  FolderGit2,
  HeartHandshake,
  ListChecks,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { diffDaysIso, getIstSnapshot } from '../lib/dateIst';
import { addDaysIso } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState, WashiTape } from '../components/ui/EditorialPrimitives';
import { LivingSkyHero } from '../components/home/LivingSkyHero';
import { HabitTilesGrid } from '../components/home/HabitTilesGrid';
import { PouringWaterCard } from '../components/home/PouringWaterCard';
import { GrowthTreeCard } from '../components/home/GrowthTreeCard';
import { BreatheCard } from '../components/home/BreatheCard';
import { ReadingShelfCard } from '../components/home/ReadingShelfCard';
import type { DailyLog, JournalEntry, Reminder } from '../types/database';

const MOTIVATIONS = [
  'Romanticize your routine. Build your dreams. Become her.',
  'Little progress every day. A completely different me by December.',
  'One problem today is better than zero.',
  'Soft days count just as much as big milestone days.',
  'Consistency quietly builds the life you prayed for.',
];

export function HomePage() {
  const { user, profile, settings, updateSettings, localReducedMotion, localDecorations } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [quoteIndex, setQuoteIndex] = useState(0);

  const [todayLog, setTodayLog] = useState<DailyLog | null>(null);
  const [todayJournals, setTodayJournals] = useState<JournalEntry[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [recentActiveDates, setRecentActiveDates] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState({
    dsaToday: 0,
    dsaTotalSolved: 0,
    journalsTotal: 0,
    projects2027: 0,
    careerActive: 0,
    nss2027: 0,
  });
  const [loading, setLoading] = useState(true);
  const [winInput, setWinInput] = useState('');
  const [savingWin, setSavingWin] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const birthdayMmDd = profile?.birthday_date?.slice(5, 10) || '10-03';
  const ist = useMemo(() => getIstSnapshot(now, birthdayMmDd), [now, birthdayMmDd]);
  const todayIso = ist.dateIso;

  const dateWindow = useMemo(
    () => Array.from({ length: 28 }, (_, idx) => addDaysIso(todayIso, idx - 27)),
    [todayIso]
  );

  const loadHomeData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    const [
      logRes,
      journalRes,
      remRes,
      dsaTodayRes,
      dsaTotalRes,
      journalsTotalRes,
      projRes,
      careerRes,
      nssRes,
      allLogDatesRes,
      allJournalDatesRes,
    ] = await Promise.all([
      supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('day_date', todayIso)
        .maybeSingle(),
      supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .eq('day_date', todayIso)
        .order('created_at', { ascending: false }),
      supabase
        .from('reminders')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_completed', false)
        .order('due_date', { ascending: true })
        .limit(6),
      supabase
        .from('dsa_problems')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'Solved')
        .eq('solved_date', todayIso),
      supabase
        .from('dsa_problems')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'Solved'),
      supabase
        .from('journal_entries')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id),
      supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('record_scope', '2027'),
      supabase
        .from('career_applications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .in('status', ['Interested', 'Preparing', 'Applied', 'Assessment', 'Interview']),
      supabase
        .from('nss_activities')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('record_scope', '2027'),
      supabase
        .from('daily_logs')
        .select('day_date, water_ml, one_win, what_i_did, study_minutes, sleep_hours')
        .eq('user_id', user.id),
      supabase.from('journal_entries').select('day_date').eq('user_id', user.id),
    ]);

    const loadedLog = (logRes.data as DailyLog | null) ?? null;
    setTodayLog(loadedLog);
    setWinInput(loadedLog?.one_win ?? '');
    setTodayJournals((journalRes.data as JournalEntry[] | null) ?? []);
    setReminders((remRes.data as Reminder[] | null) ?? []);

    const activeSet = new Set<string>();
    for (const row of allLogDatesRes.data ?? []) {
      if (
        (row.water_ml ?? 0) > 0 ||
        row.one_win?.trim() ||
        row.what_i_did?.trim() ||
        (row.study_minutes ?? 0) > 0 ||
        row.sleep_hours !== null
      ) {
        activeSet.add(row.day_date);
      }
    }
    for (const j of allJournalDatesRes.data ?? []) {
      activeSet.add(j.day_date);
    }
    setRecentActiveDates(activeSet);

    setCounts({
      dsaToday: dsaTodayRes.count ?? 0,
      dsaTotalSolved: dsaTotalRes.count ?? 0,
      journalsTotal: journalsTotalRes.count ?? 0,
      projects2027: projRes.count ?? 0,
      careerActive: careerRes.count ?? 0,
      nss2027: nssRes.count ?? 0,
    });
    setLoading(false);
  }, [user, todayIso]);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  async function upsertTodayLog(patch: Partial<DailyLog>) {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('daily_logs')
      .upsert(
        { user_id: user.id, day_date: todayIso, ...patch },
        { onConflict: 'user_id,day_date' }
      )
      .select('*')
      .single();
    if (data) {
      setTodayLog(data as DailyLog);
      setRecentActiveDates((prev) => new Set(prev).add(todayIso));
    }
  }

  async function handleQuickWater(addMl: number) {
    await upsertTodayLog({ water_ml: (todayLog?.water_ml ?? 0) + addMl });
  }

  async function handleToggleSkincare(period: 'am' | 'pm') {
    if (period === 'am') {
      const current = todayLog?.am_skincare ?? {
        cleanse: false,
        moisturise: false,
        sunscreen: false,
        custom: [],
      };
      const allDone = current.cleanse && current.moisturise && current.sunscreen;
      await upsertTodayLog({
        am_skincare: {
          ...current,
          cleanse: !allDone,
          moisturise: !allDone,
          sunscreen: !allDone,
        },
      });
    } else {
      const current = todayLog?.pm_skincare ?? {
        cleanse: false,
        moisturise: false,
        custom: [],
      };
      const allDone = current.cleanse && current.moisturise;
      await upsertTodayLog({
        pm_skincare: {
          ...current,
          cleanse: !allDone,
          moisturise: !allDone,
        },
      });
    }
  }

  async function handleToggleCustomHabit(name: string) {
    const existing = todayLog?.habits ?? [];
    const found = existing.find((h) => h.name === name);
    const nextHabits = found
      ? existing.map((h) => (h.name === name ? { ...h, done: !h.done } : h))
      : [...existing, { name, done: true }];
    await upsertTodayLog({ habits: nextHabits });
  }

  async function handleAddHabitTemplate(name: string) {
    if (!settings) return;
    const current = settings.widget_prefs?.habitTemplates ?? [];
    if (current.includes(name)) return;
    await updateSettings({
      widget_prefs: {
        ...settings.widget_prefs,
        habitTemplates: [...current, name],
      },
    });
  }

  async function handleRemoveHabitTemplate(name: string) {
    if (!settings) return;
    const current = settings.widget_prefs?.habitTemplates ?? [];
    await updateSettings({
      widget_prefs: {
        ...settings.widget_prefs,
        habitTemplates: current.filter((item) => item !== name),
      },
    });
  }

  async function handleSaveWin(e: React.FormEvent) {
    e.preventDefault();
    setSavingWin(true);
    await upsertTodayLog({ one_win: winInput.trim() });
    setSavingWin(false);
  }

  async function handleCompleteReminder(rem: Reminder) {
    if (!supabase || !user) return;
    await supabase
      .from('reminders')
      .update({ is_completed: true, completed_at: new Date().toISOString() })
      .eq('id', rem.id)
      .eq('user_id', user.id);
    setReminders((prev) => prev.filter((item) => item.id !== rem.id));
  }

  const waterGoal = settings?.daily_water_goal_ml ?? 2500;
  const waterMl = todayLog?.water_ml ?? 0;
  const amDone =
    (todayLog?.am_skincare?.cleanse ? 1 : 0) +
    (todayLog?.am_skincare?.moisturise ? 1 : 0) +
    (todayLog?.am_skincare?.sunscreen ? 1 : 0);
  const pmDone =
    (todayLog?.pm_skincare?.cleanse ? 1 : 0) +
    (todayLog?.pm_skincare?.moisturise ? 1 : 0);
  const habitsList = todayLog?.habits ?? [];
  const habitsDone = habitsList.filter((h) => h.done).length;
  const habitTemplates = settings?.widget_prefs?.habitTemplates ?? [];

  const dailySignals = [
    waterMl >= waterGoal ? 1 : waterMl > 0 ? waterMl / waterGoal : 0,
    amDone + pmDone >= 3 ? 1 : (amDone + pmDone) / 5,
    (todayLog?.study_minutes ?? 0) > 0 || counts.dsaToday > 0 ? 1 : 0,
    todayJournals.length > 0 || Boolean(todayLog?.one_win?.trim()) ? 1 : 0,
    todayLog?.sleep_hours !== null && todayLog?.sleep_hours !== undefined ? 1 : 0,
  ];
  const dailyProgressPct = Math.round(
    (dailySignals.reduce((acc, v) => acc + v, 0) / dailySignals.length) * 100
  );

  const eodTime = settings?.eod_prompt_time ?? '21:30';
  const hasEodToday = todayJournals.some((j) => j.entry_kind === 'eod');
  const showEodNudge = ist.time24 >= eodTime && !hasEodToday;

  const daysUntil2027 = diffDaysIso(todayIso, '2027-01-01');
  const displayName = (profile?.display_name || 'Sreehasa').toUpperCase();

  const littleWins: string[] = [];
  if (todayLog?.one_win?.trim()) littleWins.push(todayLog.one_win.trim());
  for (const j of todayJournals) {
    if (j.one_win?.trim() && !littleWins.includes(j.one_win.trim())) {
      littleWins.push(j.one_win.trim());
    }
  }
  if (counts.dsaToday > 0) {
    littleWins.push(`Solved ${counts.dsaToday} DSA problem${counts.dsaToday > 1 ? 's' : ''} today`);
  }
  if (habitsDone > 0) {
    littleWins.push(`Completed ${habitsDone} custom habit${habitsDone > 1 ? 's' : ''} today`);
  }

  return (
    <motion.div
      initial={localReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Living Sky Garden Hero */}
      <LivingSkyHero
        displayName={displayName}
        ist={ist}
        daysUntil2027={daysUntil2027}
        dailyProgressPct={dailyProgressPct}
        motivation={MOTIVATIONS[quoteIndex]}
        onCycleMotivation={() => setQuoteIndex((i) => (i + 1) % MOTIVATIONS.length)}
        reducedMotion={localReducedMotion}
        decorationsEnabled={localDecorations}
      />

      {/* End-of-Day 9:30 PM Prompt Banner */}
      {showEodNudge && (
        <EditorialCard className="flex flex-wrap items-center justify-between gap-4 border-[var(--accent-cherry)]/40">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-pink)] text-[var(--accent-cherry)]">
              <Moon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-editorial text-lg font-semibold text-[var(--text-plum)]">
                What did you do today?
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                It’s past {eodTime} IST — take 2 quiet minutes for your mood, one win & tomorrow’s top 3.
              </p>
            </div>
          </div>
          <Link
            to="/journal?tab=eod"
            className="rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
          >
            Write End-of-Day Check-In
          </Link>
        </EditorialCard>
      )}

      {/* Tactile Pastel Habit Tiles */}
      <HabitTilesGrid
        habits={habitsList}
        habitTemplates={habitTemplates}
        waterMl={waterMl}
        waterGoal={waterGoal}
        amSkincareDone={amDone === 3}
        pmSkincareDone={pmDone === 2}
        dsaTodayCount={counts.dsaToday}
        studyMinutes={todayLog?.study_minutes ?? 0}
        sleepLogged={todayLog?.sleep_hours !== null && todayLog?.sleep_hours !== undefined}
        onToggleCustomHabit={handleToggleCustomHabit}
        onAddHabitTemplate={handleAddHabitTemplate}
        onRemoveHabitTemplate={handleRemoveHabitTemplate}
        onQuickWater={() => handleQuickWater(250)}
        onToggleSkincare={handleToggleSkincare}
      />

      {/* Interactive Studio Row: Pouring Water + Mood, Growth Tree, Breathe */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <PouringWaterCard
          waterMl={waterMl}
          waterGoal={waterGoal}
          mood={todayLog?.mood ?? ''}
          onAddWater={handleQuickWater}
          onSelectMood={(m) => upsertTodayLog({ mood: m })}
        />

        <GrowthTreeCard
          activeDaysCount={recentActiveDates.size}
          dsaSolvedTotal={counts.dsaTotalSolved}
          journalsTotal={counts.journalsTotal}
          recentActiveDates={recentActiveDates}
          dateWindow={dateWindow}
        />

        <BreatheCard />
      </div>

      {/* Interactive Wooden Reading Shelf */}
      <ReadingShelfCard />

      {/* All 10 Summary Cards */}
      <section aria-label="Daily and module overview">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
            Today at a Glance
          </h2>
          <Link
            to={`/calendar/${ist.year === 2027 ? todayIso : '2027-01-01'}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cherry)] hover:underline"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Open {ist.year === 2027 ? "Today's Page" : '1 Jan 2027 Page'}</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            icon={Code2}
            title="DSA"
            value={`${counts.dsaToday} / ${settings?.dsa_daily_target ?? 2}`}
            subtext={`${counts.dsaTotalSolved} solved total`}
            to="/dsa"
          />

          <EditorialCard className="flex flex-col justify-between p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">Water</p>
                <p className="font-editorial mt-1 text-xl font-semibold text-[var(--text-plum)]">
                  {waterMl} ml
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Goal: {waterGoal} ml</p>
              </div>
              <Droplets className="h-4 w-4 text-[var(--accent-cherry)]" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void handleQuickWater(250)}
                className="rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-cherry)] transition hover:opacity-90"
              >
                +250 ml
              </button>
              <Link to="/glow-up" className="text-[11px] font-medium text-[var(--text-muted)] hover:underline">
                Glow-Up →
              </Link>
            </div>
          </EditorialCard>

          <StatCard
            icon={Sun}
            title="Skincare"
            value={`${amDone + pmDone} / 5`}
            subtext={`AM ${amDone}/3 · PM ${pmDone}/2`}
            to="/glow-up"
          />

          <StatCard
            icon={Moon}
            title="Sleep"
            value={
              todayLog?.sleep_hours !== null && todayLog?.sleep_hours !== undefined
                ? `${todayLog.sleep_hours} hrs`
                : 'Not logged'
            }
            subtext="Rest & recovery"
            to={`/calendar/${ist.year === 2027 ? todayIso : '2027-01-01'}`}
          />

          <StatCard
            icon={BookOpen}
            title="Study"
            value={`${todayLog?.study_minutes ?? 0} min`}
            subtext="Logged today"
            to={`/calendar/${ist.year === 2027 ? todayIso : '2027-01-01'}`}
          />

          <StatCard
            icon={ListChecks}
            title="Habits"
            value={habitTemplates.length ? `${habitsDone} / ${habitTemplates.length}` : '0 custom'}
            subtext="Daily rituals"
            to={`/calendar/${ist.year === 2027 ? todayIso : '2027-01-01'}`}
          />

          <StatCard
            icon={FolderGit2}
            title="Projects"
            value={`${counts.projects2027}`}
            subtext="2027 builds"
            to="/projects"
          />

          <StatCard
            icon={Briefcase}
            title="Career"
            value={`${counts.careerActive}`}
            subtext="Active applications"
            to="/career"
          />

          <StatCard
            icon={HeartHandshake}
            title="NSS"
            value={`${counts.nss2027}`}
            subtext="2027 diaries"
            to="/nss"
          />

          <StatCard
            icon={BookOpen}
            title="Journal"
            value={`${todayJournals.length}`}
            subtext={todayJournals.length ? 'Notes today' : 'Blank page ready'}
            to="/journal"
          />
        </div>
      </section>

      {/* Bottom Grid: Little Wins + Upcoming Reminders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard variant="paper" paperStyle="lined" className="relative pt-8">
          <WashiTape tone="gingham" rotate={-1.5} />
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
            Your Little Wins Today
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Real moments you logged today — celebrate small progress gently.
          </p>

          <form onSubmit={handleSaveWin} className="mt-4 flex gap-2">
            <input
              type="text"
              value={winInput}
              onChange={(e) => setWinInput(e.target.value)}
              placeholder="Add today's little win..."
              className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)]/90 px-3.5 py-2 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
            />
            <motion.button
              type="submit"
              disabled={savingWin}
              whileTap={localReducedMotion ? undefined : { scale: 0.96 }}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{savingWin ? 'Saving' : 'Save'}</span>
            </motion.button>
          </form>

          <div className="mt-4 space-y-2">
            {loading ? (
              <p className="text-xs text-[var(--text-muted)]">Loading today&apos;s wins...</p>
            ) : littleWins.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)]/75 p-4 text-xs text-[var(--text-muted)]">
                Nothing logged yet today — even drinking a glass of water or reading one page counts.
              </p>
            ) : (
              littleWins.map((win, idx) => (
                <motion.div
                  key={`${win}-${idx}`}
                  initial={localReducedMotion ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-pink)]/70 px-3.5 py-2.5 text-sm text-[var(--text-plum)] shadow-xs"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-cherry)]" />
                  <span className="font-handwritten text-lg leading-snug">{win}</span>
                </motion.div>
              ))
            )}
          </div>
        </EditorialCard>

        <EditorialCard variant="paper" paperStyle="dot" className="relative pt-8">
          <WashiTape tone="lilac" rotate={1.5} />
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
                Upcoming Reminders
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Date-based reminders from Career, Calendar & Quick Add.
              </p>
            </div>
            <Bell className="h-5 w-5 text-[var(--accent-rose)]" />
          </div>

          <div className="mt-4 space-y-2.5">
            {reminders.length === 0 ? (
              <KindEmptyState
                title="All Clear Right Now"
                description="No pending reminders. Use the + Quick Add button anytime to schedule one."
              />
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => void handleCompleteReminder(rem)}
                    className="flex flex-1 items-center gap-3 text-left"
                  >
                    <Circle className="h-4 w-4 shrink-0 text-[var(--accent-rose)] hover:text-[var(--accent-cherry)]" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-plum)]">
                        {rem.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Due {rem.due_date}
                        {rem.due_time ? ` · ${rem.due_time}` : ''} · {rem.source_module}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCompleteReminder(rem)}
                    title="Mark done"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-pink)] hover:text-[var(--accent-cherry)]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </EditorialCard>
      </div>
    </motion.div>
  );
}

function StatCard({
  icon: Icon,
  title,
  value,
  subtext,
  to,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  subtext: string;
  to: string;
}) {
  return (
    <Link to={to} className="block">
      <EditorialCard className="flex h-full flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-[var(--accent-rose)]">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">{title}</p>
            <p className="font-editorial mt-1 text-xl font-semibold text-[var(--text-plum)]">
              {value}
            </p>
          </div>
          <Icon className="h-4 w-4 text-[var(--accent-rose)]" />
        </div>
        <p className="mt-3 text-[11px] text-[var(--text-muted)]">{subtext}</p>
      </EditorialCard>
    </Link>
  );
}
