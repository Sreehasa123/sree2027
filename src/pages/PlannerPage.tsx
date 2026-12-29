import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Save,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot, parseIsoDate } from '../lib/dateIst';
import {
  addDaysIso,
  getDaysInMonth,
  getMonthGridCells,
  getWeekDatesAround,
  MONTH_NAMES,
  SHORT_MONTH_NAMES,
  WEEKDAYS_SHORT,
} from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import {
  AnimatedSavePill,
  RibbonBookmark,
  SpiralRingRow,
  WashiTape,
} from '../components/ui/EditorialPrimitives';
import type { DailyLog, MonthlyPlan, WeeklyPlan } from '../types/database';

type FieldMeta = {
  key: keyof MonthlyPlan;
  label: string;
  paper: 'lined' | 'dot' | 'plain';
  tape?: 'blush' | 'gingham' | 'lilac' | 'gold';
  rows?: number;
};

const LEFT_MONTH_FIELDS: FieldMeta[] = [
  { key: 'goals', label: 'Monthly Goals', paper: 'lined', tape: 'gingham', rows: 4 },
  { key: 'important_dates', label: 'Important Dates', paper: 'dot', rows: 3 },
  { key: 'money', label: 'Money & Budget', paper: 'plain', rows: 3 },
  { key: 'personal', label: 'Personal', paper: 'lined', rows: 3 },
  { key: 'self_care', label: 'Self-Care', paper: 'dot', tape: 'lilac', rows: 3 },
];

const RIGHT_MONTH_FIELDS: FieldMeta[] = [
  { key: 'academics', label: 'Academics', paper: 'lined', rows: 3 },
  { key: 'dsa', label: 'DSA Focus', paper: 'dot', tape: 'blush', rows: 3 },
  { key: 'projects', label: 'Projects', paper: 'plain', rows: 3 },
  { key: 'internships', label: 'Internships & Career', paper: 'lined', rows: 3 },
  { key: 'nss', label: 'NSS', paper: 'plain', rows: 2 },
  { key: 'achievements', label: 'Achievements', paper: 'dot', rows: 2 },
  { key: 'reflection', label: 'End-of-Month Reflection', paper: 'lined', tape: 'gold', rows: 4 },
];

const LEFT_WEEK_FIELDS: Array<{
  key: keyof WeeklyPlan;
  label: string;
  paper: 'lined' | 'dot' | 'plain';
  tape?: 'blush' | 'gingham' | 'lilac' | 'gold';
}> = [
  { key: 'priorities', label: 'Top Priorities', paper: 'lined', tape: 'gingham' },
  { key: 'dsa', label: 'DSA Plan', paper: 'dot' },
  { key: 'study', label: 'Study & Academics', paper: 'lined' },
];

const RIGHT_WEEK_FIELDS: Array<{
  key: keyof WeeklyPlan;
  label: string;
  paper: 'lined' | 'dot' | 'plain';
  tape?: 'blush' | 'gingham' | 'lilac' | 'gold';
}> = [
  { key: 'projects', label: 'Projects', paper: 'dot' },
  { key: 'personal', label: 'Personal & Self-Care', paper: 'lined', tape: 'lilac' },
  { key: 'wins', label: 'Weekly Wins', paper: 'lined', tape: 'gold' },
  { key: 'improvements', label: 'Gentle Improvements', paper: 'plain' },
];

const MONTH_WHISPERS = [
  'Fresh pages, gentle momentum.',
  'Small quiet steps count.',
  'Bloom where you are planted.',
  'Soft discipline, steady heart.',
  'Build with curiosity and warmth.',
  'Halfway through — honor how far you came.',
  'Deep focus, calm evenings.',
  'Momentum built on kind routines.',
  'Autumn clarity & steady growth.',
  'Your birthday month — celebrate softly.',
  'Gratitude, courage & calm finish.',
  'Close 2027 proud of who you became.',
];

const TAB_TINTS = [
  'bg-[#FBE4EA]',
  'bg-[#F3E5FA]',
  'bg-[#FDEEE2]',
  'bg-[#E6F4EC]',
  'bg-[#E7EFFA]',
  'bg-[#FBE4EA]',
];

export function PlannerPage() {
  const { user, localReducedMotion, localDecorations } = useApp();
  const ist = useMemo(() => getIstSnapshot(), []);
  const [tab, setTab] = useState<'monthly' | 'weekly'>('monthly');

  const [monthNum, setMonthNum] = useState<number>(() =>
    ist.year === 2027 ? ist.month : 1
  );
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);
  const [monthlyPlan, setMonthlyPlan] = useState<Partial<MonthlyPlan>>({});

  const defaultWeekStart = useMemo(() => {
    const anchor = ist.dateIso.startsWith('2027-') ? ist.dateIso : '2027-01-03';
    return getWeekDatesAround(anchor)[0];
  }, [ist.dateIso]);

  const [weekStart, setWeekStart] = useState(defaultWeekStart);
  const [weeklyPlan, setWeeklyPlan] = useState<Partial<WeeklyPlan>>({});
  const [monthActiveDays, setMonthActiveDays] = useState<Set<string>>(new Set());
  const [weekLogsByDate, setWeekLogsByDate] = useState<Record<string, Partial<DailyLog>>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadMonth = useCallback(async () => {
    if (!supabase || !user) return;
    const monthPrefix = `2027-${String(monthNum).padStart(2, '0')}`;
    const startIso = `${monthPrefix}-01`;
    const endIso = `${monthPrefix}-${String(getDaysInMonth(2027, monthNum)).padStart(2, '0')}`;

    const [planRes, logsRes, journalsRes] = await Promise.all([
      supabase
        .from('monthly_plans')
        .select('*')
        .eq('user_id', user.id)
        .eq('month_number', monthNum)
        .maybeSingle(),
      supabase
        .from('daily_logs')
        .select('day_date, water_ml, one_win, what_i_did, study_minutes, sleep_hours')
        .eq('user_id', user.id)
        .gte('day_date', startIso)
        .lte('day_date', endIso),
      supabase
        .from('journal_entries')
        .select('day_date')
        .eq('user_id', user.id)
        .gte('day_date', startIso)
        .lte('day_date', endIso),
    ]);

    setMonthlyPlan((planRes.data as MonthlyPlan | null) ?? { month_number: monthNum });
    const active = new Set<string>();
    for (const row of logsRes.data ?? []) {
      if (
        (row.water_ml ?? 0) > 0 ||
        row.one_win?.trim() ||
        row.what_i_did?.trim() ||
        (row.study_minutes ?? 0) > 0 ||
        row.sleep_hours !== null
      ) {
        active.add(row.day_date);
      }
    }
    for (const j of journalsRes.data ?? []) {
      active.add(j.day_date);
    }
    setMonthActiveDays(active);
  }, [user, monthNum]);

  const loadWeek = useCallback(async () => {
    if (!supabase || !user) return;
    const weekEnd = addDaysIso(weekStart, 6);
    const [planRes, logsRes] = await Promise.all([
      supabase
        .from('weekly_plans')
        .select('*')
        .eq('user_id', user.id)
        .eq('week_start_date', weekStart)
        .maybeSingle(),
      supabase
        .from('daily_logs')
        .select('day_date, mood, water_ml, one_win, study_minutes')
        .eq('user_id', user.id)
        .gte('day_date', weekStart)
        .lte('day_date', weekEnd),
    ]);

    setWeeklyPlan((planRes.data as WeeklyPlan | null) ?? { week_start_date: weekStart });
    const byDate: Record<string, Partial<DailyLog>> = {};
    for (const row of logsRes.data ?? []) {
      byDate[row.day_date] = row as Partial<DailyLog>;
    }
    setWeekLogsByDate(byDate);
  }, [user, weekStart]);

  useEffect(() => {
    void loadMonth();
  }, [loadMonth]);

  useEffect(() => {
    void loadWeek();
  }, [loadWeek]);

  async function saveMonth() {
    if (!supabase || !user) return;
    setSaving(true);
    const { error } = await supabase.from('monthly_plans').upsert(
      {
        user_id: user.id,
        month_number: monthNum,
        goals: monthlyPlan.goals ?? '',
        academics: monthlyPlan.academics ?? '',
        dsa: monthlyPlan.dsa ?? '',
        self_care: monthlyPlan.self_care ?? '',
        projects: monthlyPlan.projects ?? '',
        internships: monthlyPlan.internships ?? '',
        nss: monthlyPlan.nss ?? '',
        money: monthlyPlan.money ?? '',
        personal: monthlyPlan.personal ?? '',
        important_dates: monthlyPlan.important_dates ?? '',
        achievements: monthlyPlan.achievements ?? '',
        reflection: monthlyPlan.reflection ?? '',
      },
      { onConflict: 'user_id,month_number' }
    );
    setSaving(false);
    setSavedMsg(error ? error.message : `${MONTH_NAMES[monthNum - 1]} 2027 spread sealed & saved.`);
  }

  async function saveWeek() {
    if (!supabase || !user) return;
    setSaving(true);
    const { error } = await supabase.from('weekly_plans').upsert(
      {
        user_id: user.id,
        week_start_date: weekStart,
        priorities: weeklyPlan.priorities ?? '',
        dsa: weeklyPlan.dsa ?? '',
        study: weeklyPlan.study ?? '',
        projects: weeklyPlan.projects ?? '',
        personal: weeklyPlan.personal ?? '',
        wins: weeklyPlan.wins ?? '',
        improvements: weeklyPlan.improvements ?? '',
      },
      { onConflict: 'user_id,week_start_date' }
    );
    setSaving(false);
    setSavedMsg(error ? error.message : `Week of ${weekStart} spread sealed & saved.`);
  }

  function selectMonth(nextMonth: number) {
    setFlipDirection(nextMonth >= monthNum ? 1 : -1);
    setMonthNum(nextMonth);
    setSavedMsg(null);
  }

  function shiftWeek(deltaDays: number) {
    setFlipDirection(deltaDays > 0 ? 1 : -1);
    setWeekStart(addDaysIso(weekStart, deltaDays));
    setSavedMsg(null);
  }

  const monthCells = useMemo(() => getMonthGridCells(2027, monthNum), [monthNum]);
  const weekDates = useMemo(() => getWeekDatesAround(weekStart), [weekStart]);

  const monthFilledCount = useMemo(() => {
    const keys = [...LEFT_MONTH_FIELDS, ...RIGHT_MONTH_FIELDS].map((f) => f.key);
    return keys.filter((k) => String(monthlyPlan[k] ?? '').trim().length > 0).length;
  }, [monthlyPlan]);

  const weekFilledCount = useMemo(() => {
    const keys = [...LEFT_WEEK_FIELDS, ...RIGHT_WEEK_FIELDS].map((f) => f.key);
    return keys.filter((k) => String(weeklyPlan[k] ?? '').trim().length > 0).length;
  }, [weeklyPlan]);

  return (
    <div className="space-y-5">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Hardcover Two-Page Spread · 2027 Edition
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Monthly & Weekly Planner
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-pink)] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setTab('monthly');
                setSavedMsg(null);
              }}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                tab === 'monthly'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-cherry)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              12 Monthly Spreads
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('weekly');
                setSavedMsg(null);
              }}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
                tab === 'weekly'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-cherry)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Weekly Spreads
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {savedMsg && (
          <AnimatedSavePill message={savedMsg} onClear={() => setSavedMsg(null)} />
        )}
      </AnimatePresence>

      {/* Die-Cut Laminated Month Index Tabs (Monthly Mode) */}
      {tab === 'monthly' && (
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="2027 Months">
            {MONTH_NAMES.map((m, idx) => {
              const active = monthNum === idx + 1;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectMonth(idx + 1)}
                  className={`relative rounded-t-xl border border-b-0 px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'z-10 -translate-y-0.5 border-[var(--accent-rose)]/45 bg-[var(--bg-paper)] text-[var(--accent-cherry)] shadow-xs'
                      : `border-[var(--border-soft)] ${TAB_TINTS[idx % TAB_TINTS.length]} text-[var(--text-muted)] hover:-translate-y-0.5 hover:text-[var(--text-plum)]`
                  }`}
                >
                  {SHORT_MONTH_NAMES[idx]}
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            disabled={saving}
            whileTap={localReducedMotion ? undefined : { scale: 0.96 }}
            onClick={() => void saveMonth()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Sealing...' : `Save ${MONTH_NAMES[monthNum - 1]}`}</span>
          </motion.button>
        </div>
      )}

      {/* Weekly Header Controls */}
      {tab === 'weekly' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 shadow-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2 hover:bg-[var(--bg-pink)]"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-plum)]">
              <CalendarDays className="h-4 w-4 text-[var(--accent-cherry)]" />
              <span>
                Week of {weekStart} — {addDaysIso(weekStart, 6)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2 hover:bg-[var(--bg-pink)]"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[var(--text-muted)]">
              {weekFilledCount} / 7 sections filled
            </span>
            <motion.button
              type="button"
              disabled={saving}
              whileTap={localReducedMotion ? undefined : { scale: 0.96 }}
              onClick={() => void saveWeek()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Sealing...' : 'Save Week'}</span>
            </motion.button>
          </div>
        </div>
      )}

      {/* REALISTIC OPEN HARDCOVER TWO-PAGE PLANNER BOOK */}
      <div
        className="planner-hardcover relative rounded-[1.75rem] p-2.5 sm:p-4"
        style={{ perspective: '1600px' }}
      >
        {/* Stacked page edges peeking under the spread */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-1.5 h-3 rounded-b-2xl border-b border-[var(--border-soft)] bg-[var(--bg-paper-alt)]"
        />

        {/* Ribbon bookmark hanging from top-right of the open book */}
        {localDecorations && (
          <div className="pointer-events-none absolute top-0 right-10 z-20 hidden sm:block">
            <RibbonBookmark
              label={tab === 'monthly' ? SHORT_MONTH_NAMES[monthNum - 1].toUpperCase() : 'WK'}
              reducedMotion={localReducedMotion}
            />
          </div>
        )}

        <AnimatePresence mode="wait">
          {tab === 'monthly' ? (
            <motion.div
              key={`month-${monthNum}`}
              initial={
                localReducedMotion
                  ? false
                  : {
                      opacity: 0,
                      rotateY: flipDirection * 7,
                      x: flipDirection * 18,
                    }
              }
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={
                localReducedMotion
                  ? undefined
                  : {
                      opacity: 0,
                      rotateY: flipDirection * -6,
                      x: flipDirection * -14,
                    }
              }
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative grid grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] shadow-inner lg:grid-cols-[1fr_44px_1fr]"
            >
              {/* LEFT PAGE */}
              <div className="book-gutter-left dot-grid-paper space-y-5 p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--accent-cherry)] uppercase">
                        Page {monthNum * 2 - 1} · {MONTH_NAMES[monthNum - 1]} 2027
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {monthFilledCount}/12 sections
                      </span>
                    </div>
                    <h2 className="font-editorial mt-2 text-3xl font-semibold text-[var(--text-plum)]">
                      {MONTH_NAMES[monthNum - 1]}
                    </h2>
                    <p className="font-handwritten text-xl text-[var(--accent-rose)]">
                      “{MONTH_WHISPERS[monthNum - 1]}”
                    </p>
                  </div>

                  {/* Live Synced Mini-Calendar of the Month */}
                  <div className="w-full rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)]/90 p-3 shadow-xs sm:w-56">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-[var(--text-muted)] uppercase">
                      <span>{SHORT_MONTH_NAMES[monthNum - 1]} 2027</span>
                      <span>{monthActiveDays.size} logged</span>
                    </div>
                    <div className="grid grid-cols-7 gap-0.5 text-center text-[9px] font-semibold text-[var(--text-muted)]">
                      {WEEKDAYS_SHORT.map((w) => (
                        <span key={w}>{w[0]}</span>
                      ))}
                    </div>
                    <div className="mt-1 grid grid-cols-7 gap-0.5">
                      {monthCells.map((iso, idx) => {
                        if (!iso) return <div key={`m-blank-${idx}`} className="h-5" />;
                        const dayNum = Number(iso.slice(8, 10));
                        const hasActivity = monthActiveDays.has(iso);
                        const isToday = iso === ist.dateIso;
                        return (
                          <Link
                            key={iso}
                            to={`/calendar/${iso}`}
                            title={`Open ${iso}`}
                            className={`relative flex h-5 items-center justify-center rounded-md text-[10px] transition ${
                              isToday
                                ? 'bg-[var(--accent-cherry)] font-bold text-white'
                                : hasActivity
                                ? 'bg-[var(--bg-pink)] font-semibold text-[var(--accent-cherry)]'
                                : 'text-[var(--text-plum)] hover:bg-[var(--bg-pink)]/60'
                            }`}
                          >
                            {dayNum}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {LEFT_MONTH_FIELDS.map((field) => (
                    <PlannerNotebookSection
                      key={field.key}
                      label={field.label}
                      paper={field.paper}
                      tape={field.tape}
                      rows={field.rows}
                      value={(monthlyPlan[field.key] as string) ?? ''}
                      placeholder={`Write your ${field.label.toLowerCase()} for ${MONTH_NAMES[monthNum - 1]}...`}
                      onChange={(val) =>
                        setMonthlyPlan((prev) => ({ ...prev, [field.key]: val }))
                      }
                    />
                  ))}
                </div>
              </div>

              {/* METALLIC ROSE-GOLD SPIRAL SPINE */}
              <div className="hidden border-x border-[var(--border-hairline)] bg-[var(--bg-paper-alt)] lg:flex lg:justify-center">
                <SpiralRingRow count={11} orientation="vertical" />
              </div>

              {/* RIGHT PAGE */}
              <div className="book-gutter-right space-y-4 border-t border-[var(--border-soft)] bg-[var(--bg-paper)] p-5 sm:p-7 lg:border-t-0">
                <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
                  <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    Page {monthNum * 2} · Execution & Reflection
                  </span>
                  <BookOpen className="h-4 w-4 text-[var(--accent-rose)]" />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {RIGHT_MONTH_FIELDS.map((field) => (
                    <div
                      key={field.key}
                      className={field.key === 'reflection' ? 'sm:col-span-2' : ''}
                    >
                      <PlannerNotebookSection
                        label={field.label}
                        paper={field.paper}
                        tape={field.tape}
                        rows={field.rows}
                        value={(monthlyPlan[field.key] as string) ?? ''}
                        placeholder={`Write your ${field.label.toLowerCase()}...`}
                        onChange={(val) =>
                          setMonthlyPlan((prev) => ({ ...prev, [field.key]: val }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`week-${weekStart}`}
              initial={
                localReducedMotion
                  ? false
                  : {
                      opacity: 0,
                      rotateY: flipDirection * 7,
                      x: flipDirection * 18,
                    }
              }
              animate={{ opacity: 1, rotateY: 0, x: 0 }}
              exit={
                localReducedMotion
                  ? undefined
                  : {
                      opacity: 0,
                      rotateY: flipDirection * -6,
                      x: flipDirection * -14,
                    }
              }
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative grid grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] shadow-inner lg:grid-cols-[1fr_44px_1fr]"
            >
              {/* LEFT PAGE: 7-Day Week Strip + Top Priorities */}
              <div className="book-gutter-left dot-grid-paper space-y-5 p-5 sm:p-7">
                <div className="border-b border-[var(--border-soft)] pb-3">
                  <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--accent-cherry)] uppercase">
                    Weekly Spread · Synced with 2027 Calendar
                  </span>
                  <h2 className="font-editorial mt-2 text-2xl font-semibold text-[var(--text-plum)]">
                    Week Starting {weekStart}
                  </h2>
                </div>

                {/* Live 7-Day Strip from Supabase daily_logs */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
                  {weekDates.map((iso) => {
                    const parsed = parseIsoDate(iso);
                    const in2027 = iso.startsWith('2027-');
                    const dayLog = weekLogsByDate[iso];
                    const weekdayIdx = parsed
                      ? new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay()
                      : 0;
                    const isToday = iso === ist.dateIso;

                    const tileBody = (
                      <div
                        className={`flex h-full flex-col justify-between rounded-xl border p-2 text-left transition ${
                          isToday
                            ? 'border-[var(--accent-cherry)] bg-[var(--bg-pink)]/80'
                            : 'border-[var(--border-soft)] bg-[var(--bg-surface)]/90 hover:border-[var(--accent-rose)]'
                        } ${!in2027 ? 'opacity-50' : ''}`}
                      >
                        <div>
                          <p className="text-[9px] font-semibold text-[var(--accent-rose)] uppercase">
                            {WEEKDAYS_SHORT[weekdayIdx]}
                          </p>
                          <p className="font-editorial text-sm font-semibold text-[var(--text-plum)]">
                            {parsed ? parsed.day : iso.slice(8)}
                          </p>
                        </div>
                        <div className="mt-2 space-y-0.5 text-[9px] text-[var(--text-muted)]">
                          {dayLog?.mood && (
                            <p className="truncate font-semibold text-[var(--accent-cherry)]">
                              {dayLog.mood}
                            </p>
                          )}
                          {(dayLog?.water_ml ?? 0) > 0 && (
                            <p className="flex items-center gap-0.5">
                              <Droplets className="h-2.5 w-2.5 text-sky-500" />
                              <span>{dayLog?.water_ml}ml</span>
                            </p>
                          )}
                          {dayLog?.one_win?.trim() && (
                            <p className="truncate text-[var(--text-plum)]" title={dayLog.one_win}>
                              ♡ {dayLog.one_win}
                            </p>
                          )}
                          {!dayLog?.mood && !(dayLog?.water_ml) && !dayLog?.one_win?.trim() && (
                            <p className="italic opacity-70">Blank</p>
                          )}
                        </div>
                      </div>
                    );

                    return in2027 ? (
                      <Link key={iso} to={`/calendar/${iso}`} className="block">
                        {tileBody}
                      </Link>
                    ) : (
                      <div key={iso}>{tileBody}</div>
                    );
                  })}
                </div>

                <div className="space-y-4">
                  {LEFT_WEEK_FIELDS.map((field) => (
                    <PlannerNotebookSection
                      key={field.key}
                      label={field.label}
                      paper={field.paper}
                      tape={field.tape}
                      rows={4}
                      value={(weeklyPlan[field.key] as string) ?? ''}
                      placeholder={`Plan your ${field.label.toLowerCase()}...`}
                      onChange={(val) =>
                        setWeeklyPlan((prev) => ({ ...prev, [field.key]: val }))
                      }
                    />
                  ))}
                </div>
              </div>

              {/* METALLIC ROSE-GOLD SPIRAL SPINE */}
              <div className="hidden border-x border-[var(--border-hairline)] bg-[var(--bg-paper-alt)] lg:flex lg:justify-center">
                <SpiralRingRow count={10} orientation="vertical" />
              </div>

              {/* RIGHT PAGE */}
              <div className="book-gutter-right space-y-4 border-t border-[var(--border-soft)] bg-[var(--bg-paper)] p-5 sm:p-7 lg:border-t-0">
                <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
                  <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    Growth, Wins & Gentle Adjustments
                  </span>
                  <Sparkles className="h-4 w-4 text-[var(--accent-cherry)]" />
                </div>

                <div className="space-y-4">
                  {RIGHT_WEEK_FIELDS.map((field) => (
                    <PlannerNotebookSection
                      key={field.key}
                      label={field.label}
                      paper={field.paper}
                      tape={field.tape}
                      rows={4}
                      value={(weeklyPlan[field.key] as string) ?? ''}
                      placeholder={`Write your ${field.label.toLowerCase()}...`}
                      onChange={(val) =>
                        setWeeklyPlan((prev) => ({ ...prev, [field.key]: val }))
                      }
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PlannerNotebookSection({
  label,
  value,
  placeholder,
  paper,
  tape,
  rows = 3,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  paper: 'lined' | 'dot' | 'plain';
  tape?: 'blush' | 'gingham' | 'lilac' | 'gold';
  rows?: number;
  onChange: (val: string) => void;
}) {
  const paperClass =
    paper === 'lined'
      ? 'ruled-paper'
      : paper === 'dot'
      ? 'dot-grid-paper'
      : 'bg-[var(--bg-surface)]/80';

  return (
    <div
      className={`sticky-note-fold relative rounded-2xl border border-[var(--border-soft)] p-4 shadow-xs transition focus-within:border-[var(--accent-cherry)]/60 ${paperClass} ${
        tape ? 'pt-5' : ''
      }`}
    >
      {tape && <WashiTape tone={tape} rotate={-1.5} />}
      <label className="block">
        <span className="font-editorial text-sm font-semibold text-[var(--text-plum)]">
          {label}
        </span>
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="mt-1.5 w-full resize-y bg-transparent text-xs leading-[28px] text-[var(--text-plum)] placeholder:text-[var(--text-muted)]/70 outline-none"
        />
      </label>
    </div>
  );
}
