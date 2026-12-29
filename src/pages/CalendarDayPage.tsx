import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Code2,
  Droplets,
  FolderGit2,
  HeartHandshake,
  Images,
  Moon,
  Plus,
  Save,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { parseIsoDate } from '../lib/dateIst';
import { addDaysIso, formatHumanDate, getWeekdayName } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { AnimatedSavePill, EditorialCard, WashiTape } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type {
  AchievementSummary,
  CareerAppSummary,
  DailyLog,
  DsaProblemSummary,
  HackathonSummary,
  JournalEntry,
  MemorySummary,
  NssSummary,
  ProjectSummary,
} from '../types/database';

const MOODS = ['Calm', 'Happy', 'Focused', 'Grateful', 'Tired', 'Overwhelmed', 'Proud', 'Soft'];

const EMPTY_LOG = (userId: string, dayDate: string): Omit<DailyLog, 'id' | 'created_at' | 'updated_at'> => ({
  user_id: userId,
  day_date: dayDate,
  what_i_did: '',
  learned: '',
  mood: '',
  energy: null,
  one_win: '',
  tomorrow_top3: ['', '', ''],
  water_ml: 0,
  am_skincare: { cleanse: false, moisturise: false, sunscreen: false, custom: [] },
  pm_skincare: { cleanse: false, moisturise: false, custom: [] },
  skincare_products: '',
  skin_condition: '',
  acne_notes: '',
  texture_notes: '',
  skincare_notes: '',
  sleep_hours: null,
  exercise_minutes: null,
  screen_time_minutes: null,
  study_minutes: 0,
  habits: [],
  photo_paths: [],
});

export function CalendarDayPage() {
  const { date } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const { user, settings } = useApp();

  const validDate = date && parseIsoDate(date) ? date : '2027-01-01';
  const [log, setLog] = useState(() => EMPTY_LOG(user?.id ?? '', validDate));
  const [notes, setNotes] = useState<JournalEntry[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [linked, setLinked] = useState<{
    dsa: DsaProblemSummary[];
    projects: ProjectSummary[];
    career: CareerAppSummary[];
    nss: NssSummary[];
    hackathons: HackathonSummary[];
    achievements: AchievementSummary[];
    memories: MemorySummary[];
  }>({
    dsa: [],
    projects: [],
    career: [],
    nss: [],
    hackathons: [],
    achievements: [],
    memories: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadDay = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const [
      logRes,
      notesRes,
      dsaRes,
      projRes,
      careerRes,
      nssRes,
      hackRes,
      achRes,
      memRes,
    ] = await Promise.all([
      supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('day_date', validDate)
        .maybeSingle(),
      supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .eq('day_date', validDate)
        .order('created_at', { ascending: false }),
      supabase
        .from('dsa_problems')
        .select('id, name, topic, difficulty, status, started_date, solved_date, revision_date')
        .eq('user_id', user.id)
        .or(`started_date.eq.${validDate},solved_date.eq.${validDate},revision_date.eq.${validDate}`),
      supabase
        .from('projects')
        .select('id, record_scope, title, status, start_date, end_date')
        .eq('user_id', user.id)
        .eq('record_scope', '2027')
        .or(`start_date.eq.${validDate},end_date.eq.${validDate}`),
      supabase
        .from('career_applications')
        .select('id, company, role, status, applied_date, deadline_date, follow_up_date, assessment_date, interview_date')
        .eq('user_id', user.id)
        .or(
          `applied_date.eq.${validDate},deadline_date.eq.${validDate},follow_up_date.eq.${validDate},assessment_date.eq.${validDate},interview_date.eq.${validDate}`
        ),
      supabase
        .from('nss_activities')
        .select('id, record_scope, name, activity_date, village, category')
        .eq('user_id', user.id)
        .eq('activity_date', validDate),
      supabase
        .from('hackathons')
        .select('id, name, event_date, position')
        .eq('user_id', user.id)
        .eq('event_date', validDate),
      supabase
        .from('achievements')
        .select('id, record_scope, category, title, achieved_date')
        .eq('user_id', user.id)
        .eq('achieved_date', validDate),
      supabase
        .from('memories')
        .select('id, record_scope, category, title, memory_date')
        .eq('user_id', user.id)
        .eq('memory_date', validDate),
    ]);

    const base = EMPTY_LOG(user.id, validDate);
    if (logRes.data) {
      const d = logRes.data as DailyLog;
      const top3 = Array.isArray(d.tomorrow_top3) ? d.tomorrow_top3 : [];
      setLog({
        ...base,
        ...d,
        tomorrow_top3: [top3[0] ?? '', top3[1] ?? '', top3[2] ?? ''],
      });
    } else {
      setLog(base);
    }

    setNotes((notesRes.data as JournalEntry[] | null) ?? []);
    setLinked({
      dsa: (dsaRes.data as DsaProblemSummary[] | null) ?? [],
      projects: (projRes.data as ProjectSummary[] | null) ?? [],
      career: (careerRes.data as CareerAppSummary[] | null) ?? [],
      nss: (nssRes.data as NssSummary[] | null) ?? [],
      hackathons: (hackRes.data as HackathonSummary[] | null) ?? [],
      achievements: (achRes.data as AchievementSummary[] | null) ?? [],
      memories: (memRes.data as MemorySummary[] | null) ?? [],
    });
    setLoading(false);
  }, [user, validDate]);

  useEffect(() => {
    void loadDay();
  }, [loadDay]);

  async function saveDayLog(nextLog = log, statusText = 'Day page saved') {
    if (!supabase || !user) return;
    setSaving(true);
    setSaveMessage(null);
    const { error } = await supabase.from('daily_logs').upsert(
      {
        user_id: user.id,
        day_date: validDate,
        what_i_did: nextLog.what_i_did,
        learned: nextLog.learned,
        mood: nextLog.mood,
        energy: nextLog.energy,
        one_win: nextLog.one_win,
        tomorrow_top3: nextLog.tomorrow_top3.map((x) => x.trim()).filter(Boolean),
        water_ml: nextLog.water_ml,
        am_skincare: nextLog.am_skincare,
        pm_skincare: nextLog.pm_skincare,
        skincare_notes: nextLog.skincare_notes,
        sleep_hours: nextLog.sleep_hours,
        study_minutes: nextLog.study_minutes,
        habits: nextLog.habits,
        photo_paths: nextLog.photo_paths,
      },
      { onConflict: 'user_id,day_date' }
    );
    setSaving(false);
    setSaveMessage(error ? `Error: ${error.message}` : statusText);
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newNoteText.trim()) return;
    const { data, error } = await supabase
      .from('journal_entries')
      .insert({
        user_id: user.id,
        day_date: validDate,
        entry_kind: 'note',
        title: newNoteTitle.trim(),
        content: newNoteText.trim(),
        mood: log.mood,
      })
      .select('*')
      .single();
    if (!error && data) {
      setNotes((prev) => [data as JournalEntry, ...prev]);
      setNewNoteTitle('');
      setNewNoteText('');
    }
  }

  async function handleDeleteNote(id: string) {
    if (!supabase || !user) return;
    await supabase.from('journal_entries').delete().eq('id', id).eq('user_id', user.id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setDeleteConfirmId(null);
  }

  const prevDay = addDaysIso(validDate, -1);
  const nextDay = addDaysIso(validDate, 1);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/calendar"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-rose)] hover:text-[var(--accent-cherry)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to 2027 Calendar</span>
          </Link>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            {getWeekdayName(validDate)}, {formatHumanDate(validDate)}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Date key: {validDate} · Shared across Home, Journal & Trackers
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/calendar/${prevDay}`)}
            disabled={prevDay < '2027-01-01'}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2 text-[var(--text-plum)] disabled:opacity-40"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/calendar/${nextDay}`)}
            disabled={nextDay > '2027-12-31'}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2 text-[var(--text-plum)] disabled:opacity-40"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void saveDayLog()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Day'}</span>
          </button>
        </div>
      </div>

      {saveMessage && (
        <AnimatedSavePill message={saveMessage} onClear={() => setSaveMessage(null)} />
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading {validDate}...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 Columns: Reflection, Notes & Photos */}
          <div className="space-y-6 lg:col-span-2">
            <EditorialCard variant="paper" paperStyle="lined" className="relative space-y-4 pt-8">
              <WashiTape tone="gingham" rotate={-1.5} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial text-xl font-semibold">Daily Reflection</h2>
                <span className="text-xs text-[var(--text-muted)]">Mood & Energy</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLog((prev) => ({ ...prev, mood: prev.mood === m ? '' : m }))}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      log.mood === m
                        ? 'bg-[var(--accent-cherry)] text-white'
                        : 'bg-[var(--bg-pink)]/70 text-[var(--text-plum)] hover:bg-[var(--bg-pink)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    What I did today
                  </span>
                  <textarea
                    rows={4}
                    value={log.what_i_did}
                    onChange={(e) => setLog((prev) => ({ ...prev, what_i_did: e.target.value }))}
                    placeholder="Write gently about your day..."
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-cherry)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    What I learned
                  </span>
                  <textarea
                    rows={4}
                    value={log.learned}
                    onChange={(e) => setLog((prev) => ({ ...prev, learned: e.target.value }))}
                    placeholder="Concepts, life lessons, or insights..."
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-cherry)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    One Win Today
                  </span>
                  <input
                    type="text"
                    value={log.one_win}
                    onChange={(e) => setLog((prev) => ({ ...prev, one_win: e.target.value }))}
                    placeholder="Even the smallest win counts"
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-cherry)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    Energy (1–10)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={log.energy ?? ''}
                    onChange={(e) =>
                      setLog((prev) => ({
                        ...prev,
                        energy: e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    placeholder="1–10"
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-cherry)]"
                  />
                </label>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Tomorrow&apos;s Top 3 Priorities
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={log.tomorrow_top3[idx] ?? ''}
                      onChange={(e) =>
                        setLog((prev) => {
                          const next = [...prev.tomorrow_top3];
                          next[idx] = e.target.value;
                          return { ...prev, tomorrow_top3: next };
                        })
                      }
                      placeholder={`Priority ${idx + 1}`}
                      className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-cherry)]"
                    />
                  ))}
                </div>
              </div>
            </EditorialCard>

            {/* Journal Multiple Notes for this Day */}
            <EditorialCard className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-editorial text-xl font-semibold">Journal Notes ({notes.length})</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Add as many notes as you want for {validDate}.
                  </p>
                </div>
                <Link
                  to={`/journal?date=${validDate}`}
                  className="text-xs font-semibold text-[var(--accent-cherry)] hover:underline"
                >
                  Open Full EOD Diary →
                </Link>
              </div>

              <form onSubmit={handleAddNote} className="space-y-2.5 rounded-2xl bg-[var(--bg-canvas)] p-4">
                <input
                  type="text"
                  value={newNoteTitle}
                  onChange={(e) => setNewNoteTitle(e.target.value)}
                  placeholder="Optional title..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent-cherry)]"
                />
                <textarea
                  rows={3}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="Add a note for this day..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-3 text-sm outline-none focus:border-[var(--accent-cherry)]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Note to {validDate}</span>
                </button>
              </form>

              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-[var(--bg-pink)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--accent-cherry)]">
                          {n.entry_kind}
                        </span>
                        {n.title && (
                          <h3 className="mt-1 text-sm font-semibold text-[var(--text-plum)]">{n.title}</h3>
                        )}
                      </div>
                      {deleteConfirmId === n.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteNote(n.id)}
                            className="rounded-lg bg-red-600 px-2 py-1 text-[10px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="rounded-lg bg-[var(--bg-pink)] px-2 py-1 text-[10px] font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(n.id)}
                          className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {n.content && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text-plum)]">
                        {n.content}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </EditorialCard>

            {/* Day Photos */}
            <EditorialCard>
              <h2 className="font-editorial mb-3 text-xl font-semibold">Photos of the Day</h2>
              <PrivatePhotoGallery
                paths={log.photo_paths}
                folder={`calendar/${validDate}`}
                captionPrefix={validDate}
                onChange={(nextPaths) => {
                  const next = { ...log, photo_paths: nextPaths };
                  setLog(next);
                  void saveDayLog(next, 'Photos updated');
                }}
              />
            </EditorialCard>
          </div>

          {/* Right Column: Shared Trackers & Linked Records */}
          <div className="space-y-6">
            <EditorialCard className="space-y-4">
              <h2 className="font-editorial text-xl font-semibold">Routine & Wellness</h2>

              <div className="rounded-xl bg-[var(--bg-canvas)] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Droplets className="h-4 w-4 text-[var(--accent-cherry)]" />
                    Water Intake
                  </span>
                  <span className="text-xs font-semibold">
                    {log.water_ml} / {settings?.daily_water_goal_ml ?? 2500} ml
                  </span>
                </div>
                <div className="mt-2.5 flex gap-2">
                  {[250, 500].map((ml) => (
                    <button
                      key={ml}
                      type="button"
                      onClick={() => setLog((p) => ({ ...p, water_ml: p.water_ml + ml }))}
                      className="rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-cherry)]"
                    >
                      +{ml} ml
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={log.water_ml}
                    onChange={(e) => setLog((p) => ({ ...p, water_ml: Number(e.target.value) || 0 }))}
                    className="w-24 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="rounded-xl bg-[var(--bg-canvas)] p-3">
                  <span className="flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
                    <Moon className="h-3.5 w-3.5" /> Sleep (hrs)
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={24}
                    value={log.sleep_hours ?? ''}
                    onChange={(e) =>
                      setLog((p) => ({
                        ...p,
                        sleep_hours: e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    placeholder="e.g. 7.5"
                    className="mt-1.5 w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                  />
                </label>

                <label className="rounded-xl bg-[var(--bg-canvas)] p-3">
                  <span className="flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
                    <BookOpen className="h-3.5 w-3.5" /> Study (min)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={15}
                    value={log.study_minutes}
                    onChange={(e) =>
                      setLog((p) => ({ ...p, study_minutes: Number(e.target.value) || 0 }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>

              <div className="space-y-2 rounded-xl bg-[var(--bg-canvas)] p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <Sun className="h-4 w-4 text-[var(--accent-rose)]" />
                  Skincare Check
                </p>
                <div className="space-y-1.5 text-xs">
                  <p className="font-medium text-[var(--text-muted)]">AM</p>
                  <div className="flex flex-wrap gap-2">
                    {(['cleanse', 'moisturise', 'sunscreen'] as const).map((step) => (
                      <label key={`am-${step}`} className="inline-flex items-center gap-1.5 capitalize">
                        <input
                          type="checkbox"
                          checked={log.am_skincare[step]}
                          onChange={(e) =>
                            setLog((p) => ({
                              ...p,
                              am_skincare: { ...p.am_skincare, [step]: e.target.checked },
                            }))
                          }
                        />
                        <span>{step}</span>
                      </label>
                    ))}
                  </div>
                  <p className="pt-1 font-medium text-[var(--text-muted)]">PM</p>
                  <div className="flex flex-wrap gap-2">
                    {(['cleanse', 'moisturise'] as const).map((step) => (
                      <label key={`pm-${step}`} className="inline-flex items-center gap-1.5 capitalize">
                        <input
                          type="checkbox"
                          checked={log.pm_skincare[step]}
                          onChange={(e) =>
                            setLog((p) => ({
                              ...p,
                              pm_skincare: { ...p.pm_skincare, [step]: e.target.checked },
                            }))
                          }
                        />
                        <span>{step}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </EditorialCard>

            {/* Linked Module Records for this exact YYYY-MM-DD */}
            <EditorialCard className="space-y-3">
              <h2 className="font-editorial text-xl font-semibold">Linked Activity on {validDate}</h2>
              <LinkedGroup
                icon={Code2}
                title="DSA"
                items={linked.dsa.map((d) => `${d.name} (${d.status})`)}
                to="/dsa"
              />
              <LinkedGroup
                icon={FolderGit2}
                title="Projects"
                items={linked.projects.map((p) => `${p.title} (${p.status})`)}
                to="/projects"
              />
              <LinkedGroup
                icon={Briefcase}
                title="Applications"
                items={linked.career.map((c) => `${c.company} — ${c.role} (${c.status})`)}
                to="/career"
              />
              <LinkedGroup
                icon={HeartHandshake}
                title="NSS"
                items={linked.nss.map((n) => n.name)}
                to="/nss"
              />
              <LinkedGroup
                icon={Trophy}
                title="Hackathons"
                items={linked.hackathons.map((h) => h.name)}
                to="/hackathons"
              />
              <LinkedGroup
                icon={Sparkles}
                title="Achievements"
                items={linked.achievements.map((a) => a.title)}
                to="/achievements"
              />
              <LinkedGroup
                icon={Images}
                title="Memories"
                items={linked.memories.map((m) => m.title)}
                to="/memories"
              />
            </EditorialCard>
          </div>
        </div>
      )}
    </div>
  );
}

function LinkedGroup({
  icon: Icon,
  title,
  items,
  to,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  items: string[];
  to: string;
}) {
  return (
    <div className="rounded-xl bg-[var(--bg-canvas)] px-3 py-2.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-plum)]">
          <Icon className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
          <span>{title}</span>
        </span>
        <Link to={to} className="text-[11px] font-medium text-[var(--accent-cherry)] hover:underline">
          Open →
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">No entries on this date</p>
      ) : (
        <ul className="mt-1 space-y-0.5 text-xs text-[var(--text-plum)]">
          {items.map((item, idx) => (
            <li key={`${item}-${idx}`}>• {item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
