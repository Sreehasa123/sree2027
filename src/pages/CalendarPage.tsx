import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Filter, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot, parseIsoDate } from '../lib/dateIst';
import {
  addDaysIso,
  formatHumanDate,
  getDaysInMonth,
  getMonthGridCells,
  getWeekDatesAround,
  MONTH_NAMES,
  SHORT_MONTH_NAMES,
  WEEKDAYS_SHORT,
} from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard, SpiralRingRow } from '../components/ui/EditorialPrimitives';

type CalendarView = 'year' | 'month' | 'week';
type FilterKind = 'all' | 'journal' | 'glowup' | 'dsa_study' | 'career_projects' | 'story_memories';

interface DayMarkers {
  journal: boolean;
  glowup: boolean;
  dsaStudy: boolean;
  careerProjects: boolean;
  storyMemories: boolean;
  summary: string[];
}

export function CalendarPage() {
  const { user } = useApp();
  const navigate = useNavigate();
  const istToday = useMemo(() => getIstSnapshot().dateIso, []);
  const defaultAnchor = istToday.startsWith('2027-') ? istToday : '2027-01-01';

  const [view, setView] = useState<CalendarView>('month');
  const [activeMonth, setActiveMonth] = useState<number>(() => {
    const parsed = parseIsoDate(defaultAnchor);
    return parsed?.year === 2027 ? parsed.month : 1;
  });
  const [weekAnchor, setWeekAnchor] = useState<string>(defaultAnchor);
  const [filter, setFilter] = useState<FilterKind>('all');
  const [dateSearch, setDateSearch] = useState(defaultAnchor);
  const [markersByDate, setMarkersByDate] = useState<Record<string, DayMarkers>>({});
  const [loading, setLoading] = useState(true);

  const loadMarkers = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    const [logs, journals, dsa, projects, career, nss, hackathons, achievements, memories] =
      await Promise.all([
        supabase
          .from('daily_logs')
          .select('day_date, what_i_did, water_ml, sleep_hours, study_minutes, am_skincare, pm_skincare, one_win')
          .eq('user_id', user.id)
          .gte('day_date', '2027-01-01')
          .lte('day_date', '2027-12-31'),
        supabase
          .from('journal_entries')
          .select('day_date')
          .eq('user_id', user.id)
          .gte('day_date', '2027-01-01')
          .lte('day_date', '2027-12-31'),
        supabase
          .from('dsa_problems')
          .select('started_date, solved_date, revision_date')
          .eq('user_id', user.id),
        supabase
          .from('projects')
          .select('start_date, end_date')
          .eq('user_id', user.id)
          .eq('record_scope', '2027'),
        supabase
          .from('career_applications')
          .select('applied_date, deadline_date, follow_up_date, assessment_date, interview_date')
          .eq('user_id', user.id),
        supabase
          .from('nss_activities')
          .select('activity_date')
          .eq('user_id', user.id)
          .eq('record_scope', '2027'),
        supabase.from('hackathons').select('event_date').eq('user_id', user.id),
        supabase
          .from('achievements')
          .select('achieved_date')
          .eq('user_id', user.id)
          .eq('record_scope', '2027'),
        supabase
          .from('memories')
          .select('memory_date')
          .eq('user_id', user.id)
          .eq('record_scope', '2027'),
      ]);

    const map: Record<string, DayMarkers> = {};
    const ensure = (iso: string): DayMarkers => {
      if (!map[iso]) {
        map[iso] = {
          journal: false,
          glowup: false,
          dsaStudy: false,
          careerProjects: false,
          storyMemories: false,
          summary: [],
        };
      }
      return map[iso];
    };

    for (const row of logs.data ?? []) {
      const m = ensure(row.day_date);
      if (row.what_i_did?.trim() || row.one_win?.trim()) {
        m.journal = true;
        m.summary.push('Daily note');
      }
      const hasSkincare =
        row.am_skincare?.cleanse ||
        row.am_skincare?.moisturise ||
        row.am_skincare?.sunscreen ||
        row.pm_skincare?.cleanse ||
        row.pm_skincare?.moisturise;
      if ((row.water_ml ?? 0) > 0 || row.sleep_hours !== null || hasSkincare) {
        m.glowup = true;
        m.summary.push('Glow-Up');
      }
      if ((row.study_minutes ?? 0) > 0) {
        m.dsaStudy = true;
        m.summary.push(`${row.study_minutes}m study`);
      }
    }

    for (const j of journals.data ?? []) {
      const m = ensure(j.day_date);
      m.journal = true;
      if (!m.summary.includes('Journal')) m.summary.push('Journal');
    }

    for (const d of dsa.data ?? []) {
      for (const dt of [d.started_date, d.solved_date, d.revision_date]) {
        if (dt && dt.startsWith('2027-')) {
          const m = ensure(dt);
          m.dsaStudy = true;
          if (!m.summary.includes('DSA')) m.summary.push('DSA');
        }
      }
    }

    for (const p of projects.data ?? []) {
      for (const dt of [p.start_date, p.end_date]) {
        if (dt && dt.startsWith('2027-')) {
          const m = ensure(dt);
          m.careerProjects = true;
          if (!m.summary.includes('Project')) m.summary.push('Project');
        }
      }
    }

    for (const c of career.data ?? []) {
      for (const dt of [
        c.applied_date,
        c.deadline_date,
        c.follow_up_date,
        c.assessment_date,
        c.interview_date,
      ]) {
        if (dt && dt.startsWith('2027-')) {
          const m = ensure(dt);
          m.careerProjects = true;
          if (!m.summary.includes('Career')) m.summary.push('Career');
        }
      }
    }

    for (const row of [
      ...(nss.data ?? []).map((x) => ({ dt: x.activity_date, label: 'NSS' })),
      ...(hackathons.data ?? []).map((x) => ({ dt: x.event_date, label: 'Hackathon' })),
      ...(achievements.data ?? []).map((x) => ({ dt: x.achieved_date, label: 'Achievement' })),
      ...(memories.data ?? []).map((x) => ({ dt: x.memory_date, label: 'Memory' })),
    ]) {
      if (row.dt && row.dt.startsWith('2027-')) {
        const m = ensure(row.dt);
        m.storyMemories = true;
        if (!m.summary.includes(row.label)) m.summary.push(row.label);
      }
    }

    setMarkersByDate(map);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadMarkers();
  }, [loadMarkers]);

  function matchesFilter(m?: DayMarkers): boolean {
    if (!m) return false;
    if (filter === 'all') {
      return m.journal || m.glowup || m.dsaStudy || m.careerProjects || m.storyMemories;
    }
    if (filter === 'journal') return m.journal;
    if (filter === 'glowup') return m.glowup;
    if (filter === 'dsa_study') return m.dsaStudy;
    if (filter === 'career_projects') return m.careerProjects;
    return m.storyMemories;
  }

  function handlePrev() {
    if (view === 'month') {
      setActiveMonth((m) => (m > 1 ? m - 1 : 12));
    } else if (view === 'week') {
      const prev = addDaysIso(weekAnchor, -7);
      setWeekAnchor(prev < '2027-01-01' ? '2027-01-01' : prev);
    }
  }

  function handleNext() {
    if (view === 'month') {
      setActiveMonth((m) => (m < 12 ? m + 1 : 1));
    } else if (view === 'week') {
      const next = addDaysIso(weekAnchor, 7);
      setWeekAnchor(next > '2027-12-31' ? '2027-12-31' : next);
    }
  }

  function handleToday() {
    const target = istToday.startsWith('2027-') ? istToday : '2027-01-01';
    const parsed = parseIsoDate(target);
    if (parsed) setActiveMonth(parsed.month);
    setWeekAnchor(target);
    setDateSearch(target);
  }

  function handleJumpToDate(e: React.FormEvent) {
    e.preventDefault();
    if (!dateSearch) return;
    navigate(`/calendar/${dateSearch}`);
  }

  const monthCells = useMemo(() => getMonthGridCells(2027, activeMonth), [activeMonth]);
  const weekDates = useMemo(() => getWeekDatesAround(weekAnchor), [weekAnchor]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            365 Days · 1 Jan 2027 (Friday) – 31 Dec 2027
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            2027 Calendar
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Every date opens a complete shared page for your journals, DSA, study, Glow-Up, career & memories.
          </p>
        </div>

        <form onSubmit={handleJumpToDate} className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={dateSearch}
              onChange={(e) => setDateSearch(e.target.value)}
              aria-label="Search date in 2027"
              className="bg-transparent text-xs font-medium text-[var(--text-plum)] outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[var(--accent-cherry)] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-95"
          >
            Open Day
          </button>
        </form>
      </div>

      {/* View Switcher, Navigation & Filters */}
      <EditorialCard className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {view !== 'year' && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2 text-[var(--text-plum)] hover:bg-[var(--bg-pink)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2 text-[var(--text-plum)] hover:bg-[var(--bg-pink)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleToday}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-plum)] hover:bg-[var(--bg-pink)]"
            >
              {istToday.startsWith('2027-') ? 'Today' : '1 Jan 2027'}
            </button>
            <h2 className="font-editorial ml-2 text-lg font-semibold text-[var(--text-plum)]">
              {view === 'year'
                ? 'All 12 Months · 2027'
                : view === 'month'
                ? `${MONTH_NAMES[activeMonth - 1]} 2027 (${getDaysInMonth(2027, activeMonth)} days)`
                : `Week of ${formatHumanDate(weekDates[0])}`}
            </h2>
          </div>

          <div className="flex rounded-xl bg-[var(--bg-pink)] p-1">
            {(['year', 'month', 'week'] as CalendarView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  view === v
                    ? 'bg-[var(--bg-surface)] text-[var(--text-plum)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="mr-1 h-3.5 w-3.5 text-[var(--accent-rose)]" />
            {[
              { id: 'all', label: 'All Markers' },
              { id: 'journal', label: 'Journal' },
              { id: 'glowup', label: 'Glow-Up' },
              { id: 'dsa_study', label: 'DSA & Study' },
              { id: 'career_projects', label: 'Career & Projects' },
              { id: 'story_memories', label: 'NSS & Memories' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id as FilterKind)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  filter === item.id
                    ? 'bg-[var(--accent-cherry)] text-white'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
            <LegendDot color="#B3163B" label="Journal" />
            <LegendDot color="#F4B8C8" label="Glow-Up" />
            <LegendDot color="#D9CCF1" label="DSA/Study" />
            <LegendDot color="#B76E79" label="Career/Story" />
          </div>
        </div>
      </EditorialCard>

      {loading && (
        <p className="text-xs text-[var(--text-muted)]">Syncing 2027 markers...</p>
      )}

      {/* Desk Spiral Calendar Shell */}
      <div className="planner-hardcover rounded-3xl p-2.5 sm:p-4" style={{ perspective: '1400px' }}>
        <div className="overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)]">
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-paper-alt)] py-1.5">
            <SpiralRingRow count={12} orientation="horizontal" />
          </div>

          <div className="p-3 sm:p-5">
            <AnimatePresence mode="wait">
              {/* YEAR VIEW: All 365 days across 12 months */}
              {view === 'year' && (
                <motion.div
                  key="cal-year"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {MONTH_NAMES.map((monthName, idx) => {
                    const mNum = idx + 1;
                    const cells = getMonthGridCells(2027, mNum);
                    return (
                      <EditorialCard key={monthName} variant="paper" paperStyle="dot" className="p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMonth(mNum);
                              setView('month');
                            }}
                            className="font-editorial text-base font-semibold text-[var(--text-plum)] hover:text-[var(--accent-cherry)]"
                          >
                            {monthName}
                          </button>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {getDaysInMonth(2027, mNum)}d
                          </span>
                        </div>

                        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[var(--text-muted)]">
                          {WEEKDAYS_SHORT.map((w) => (
                            <span key={w}>{w[0]}</span>
                          ))}
                        </div>

                        <div className="mt-1 grid grid-cols-7 gap-1">
                          {cells.map((iso, cellIdx) => {
                            if (!iso) return <div key={`empty-${mNum}-${cellIdx}`} className="h-7" />;
                            const dayNum = Number(iso.slice(8, 10));
                            const marker = markersByDate[iso];
                            const highlighted = matchesFilter(marker);
                            const isToday = iso === istToday;
                            const isBirthday = iso === '2027-10-03';
                            return (
                              <Link
                                key={iso}
                                to={`/calendar/${iso}`}
                                title={formatHumanDate(iso)}
                                className={`relative flex h-7 items-center justify-center rounded-lg text-[11px] transition ${
                                  isToday
                                    ? 'bg-[var(--accent-cherry)] font-bold text-white shadow-xs'
                                    : isBirthday
                                    ? 'bg-[var(--bg-lilac)] font-semibold text-[var(--text-plum)]'
                                    : highlighted
                                    ? 'bg-[var(--bg-pink)] font-semibold text-[var(--text-plum)]'
                                    : 'text-[var(--text-plum)] hover:bg-[var(--bg-pink)]/60'
                                }`}
                              >
                                {dayNum}
                                {highlighted && !isToday && (
                                  <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent-cherry)]" />
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      </EditorialCard>
                    );
                  })}
                </motion.div>
              )}

              {/* MONTH VIEW */}
              {view === 'month' && (
                <motion.div
                  key={`cal-month-${activeMonth}`}
                  initial={{ opacity: 0, rotateX: 4, y: 6 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: -4, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="p-1 sm:p-2"
                >
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {SHORT_MONTH_NAMES.map((sm, idx) => (
                      <button
                        key={sm}
                        type="button"
                        onClick={() => setActiveMonth(idx + 1)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          activeMonth === idx + 1
                            ? 'bg-[var(--bg-pink)] font-semibold text-[var(--accent-cherry)] shadow-xs'
                            : 'text-[var(--text-muted)] hover:bg-[var(--bg-canvas)]'
                        }`}
                      >
                        {sm}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2 pb-2 text-center text-xs font-semibold text-[var(--text-muted)]">
                    {WEEKDAYS_SHORT.map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                    {monthCells.map((iso, idx) => {
                      if (!iso) {
                        return (
                          <div
                            key={`blank-${idx}`}
                            className="min-h-[72px] rounded-2xl bg-[var(--bg-canvas)]/45 sm:min-h-[92px]"
                          />
                        );
                      }
                      const dayNum = Number(iso.slice(8, 10));
                      const marker = markersByDate[iso];
                      const isToday = iso === istToday;
                      const isBirthday = iso === '2027-10-03';
                      const showDots = filter === 'all' || matchesFilter(marker);

                      return (
                        <Link
                          key={iso}
                          to={`/calendar/${iso}`}
                          className={`sticky-note-fold group flex min-h-[72px] flex-col justify-between rounded-2xl border p-2 transition hover:-translate-y-0.5 hover:border-[var(--accent-rose)] hover:shadow-sm sm:min-h-[92px] sm:p-2.5 ${
                            isToday
                              ? 'border-[var(--accent-cherry)] bg-[var(--bg-pink)]/80 shadow-xs'
                              : isBirthday
                              ? 'border-[var(--bg-lilac)] bg-[var(--bg-lilac)]/35'
                              : 'border-[var(--border-soft)] bg-[var(--bg-surface)]/85'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-semibold sm:text-sm ${
                                isToday ? 'text-[var(--accent-cherry)]' : 'text-[var(--text-plum)]'
                              }`}
                            >
                              {dayNum}
                            </span>
                            {isBirthday && <span className="text-xs" title="Birthday!">🎂</span>}
                          </div>

                          {marker && showDots && (
                            <div className="space-y-1">
                              <div className="flex flex-wrap gap-1">
                                {marker.journal && (filter === 'all' || filter === 'journal') && (
                                  <span className="h-2 w-2 rounded-full bg-[#B3163B]" title="Journal / Note" />
                                )}
                                {marker.glowup && (filter === 'all' || filter === 'glowup') && (
                                  <span className="h-2 w-2 rounded-full bg-[#F4B8C8]" title="Glow-Up" />
                                )}
                                {marker.dsaStudy && (filter === 'all' || filter === 'dsa_study') && (
                                  <span className="h-2 w-2 rounded-full bg-[#D9CCF1]" title="DSA / Study" />
                                )}
                                {(marker.careerProjects || marker.storyMemories) &&
                                  (filter === 'all' ||
                                    filter === 'career_projects' ||
                                    filter === 'story_memories') && (
                                    <span className="h-2 w-2 rounded-full bg-[#B76E79]" title="Career / Story" />
                                  )}
                              </div>
                              <p className="hidden truncate text-[10px] text-[var(--text-muted)] sm:block">
                                {marker.summary.slice(0, 2).join(' · ')}
                              </p>
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* WEEK VIEW */}
              {view === 'week' && (
                <motion.div
                  key={`cal-week-${weekAnchor}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="grid grid-cols-1 gap-4 md:grid-cols-7"
                >
                  {weekDates.map((iso) => {
                    const in2027 = iso.startsWith('2027-');
                    const parsed = parseIsoDate(iso);
                    const marker = markersByDate[iso];
                    const isToday = iso === istToday;

                    return (
                      <EditorialCard
                        key={iso}
                        variant={isToday ? 'pink' : 'paper'}
                        paperStyle="lined"
                        className={`flex flex-col justify-between p-4 ${!in2027 ? 'opacity-50' : ''}`}
                      >
                        <div>
                          <p className="text-[11px] font-semibold text-[var(--accent-rose)] uppercase">
                            {WEEKDAYS_SHORT[new Date(Date.UTC(parsed!.year, parsed!.month - 1, parsed!.day)).getUTCDay()]}
                          </p>
                          <p className="font-editorial mt-0.5 text-lg font-semibold text-[var(--text-plum)]">
                            {parsed ? `${parsed.day} ${SHORT_MONTH_NAMES[parsed.month - 1]}` : iso}
                          </p>

                          <div className="mt-3 space-y-1">
                            {marker && marker.summary.length > 0 ? (
                              marker.summary.map((item) => (
                                <span
                                  key={item}
                                  className="mr-1 inline-block rounded-full bg-[var(--bg-pink)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-plum)]"
                                >
                                  {item}
                                </span>
                              ))
                            ) : (
                              <p className="text-[11px] text-[var(--text-muted)]">Blank page</p>
                            )}
                          </div>
                        </div>

                        {in2027 ? (
                          <Link
                            to={`/calendar/${iso}`}
                            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-cherry)] hover:underline"
                          >
                            <CalendarIcon className="h-3.5 w-3.5" />
                            <span>Open Day</span>
                          </Link>
                        ) : (
                          <span className="mt-4 text-[11px] text-[var(--text-muted)]">Outside 2027</span>
                        )}
                      </EditorialCard>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      <span>{label}</span>
    </span>
  );
}
