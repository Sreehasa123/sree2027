import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  BarChart3,
  CalendarDays,
  Check,
  Edit3,
  Moon,
  Plus,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { MONTH_NAMES } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState, WashiTape } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type { JournalEntry, JournalEntryKind } from '../types/database';

const MOODS = ['Calm', 'Happy', 'Focused', 'Grateful', 'Tired', 'Overwhelmed', 'Proud', 'Soft'];

const DIARY_PROMPTS: Array<{ key: keyof JournalEntry; label: string; placeholder: string }> = [
  { key: 'happy_moment', label: 'Happy moment', placeholder: 'What made you smile today?' },
  { key: 'accomplishment', label: 'Accomplishment', placeholder: 'Something you finished or pushed forward...' },
  { key: 'learning', label: 'Learning', placeholder: 'Something new you understood today...' },
  { key: 'dsa_note', label: 'DSA', placeholder: 'Problems, patterns, or insights...' },
  { key: 'project_note', label: 'Project', placeholder: 'Progress, bugs solved, or ideas...' },
  { key: 'self_care_note', label: 'Self-care', placeholder: 'Water, skincare, rest, movement...' },
  { key: 'career_note', label: 'Career', placeholder: 'Applications, prep, resume, outreach...' },
  { key: 'gratitude', label: 'Gratitude', placeholder: 'One person or moment you appreciate...' },
  { key: 'improvement', label: 'Improvement', placeholder: 'One gentle tweak for tomorrow...' },
];

type JournalTab = 'write' | 'archive' | 'monthly';

interface DraftState {
  id: string | null;
  day_date: string;
  entry_kind: JournalEntryKind;
  title: string;
  content: string;
  mood: string;
  one_win: string;
  tomorrow_top3: [string, string, string];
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
}

function emptyDraft(dayDate: string, kind: JournalEntryKind = 'eod'): DraftState {
  return {
    id: null,
    day_date: dayDate,
    entry_kind: kind,
    title: '',
    content: '',
    mood: '',
    one_win: '',
    tomorrow_top3: ['', '', ''],
    happy_moment: '',
    accomplishment: '',
    learning: '',
    dsa_note: '',
    project_note: '',
    self_care_note: '',
    career_note: '',
    gratitude: '',
    improvement: '',
    tags: [],
    photo_paths: [],
  };
}

export function JournalPage() {
  const { user, settings, updateSettings } = useApp();
  const [searchParams] = useSearchParams();
  const ist = useMemo(() => getIstSnapshot(), []);
  const initialDate = searchParams.get('date') || (ist.dateIso.startsWith('2027-') ? ist.dateIso : ist.dateIso);

  const [tab, setTab] = useState<JournalTab>('write');
  const [draft, setDraft] = useState<DraftState>(() => emptyDraft(initialDate, 'eod'));
  const [showLongDiary, setShowLongDiary] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveMsg, setSaveMsg] = useState<string>('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | JournalEntryKind>('all');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const dirtyRef = useRef(false);

  const loadEntries = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('day_date', { ascending: false })
      .order('created_at', { ascending: false });
    setEntries((data as JournalEntry[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  function updateDraft(patch: Partial<DraftState>) {
    dirtyRef.current = true;
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  const persistDraft = useCallback(
    async (isAutoSave: boolean) => {
      if (!supabase || !user) return;
      const hasBody =
        draft.content.trim() ||
        draft.one_win.trim() ||
        draft.title.trim() ||
        draft.happy_moment.trim() ||
        draft.accomplishment.trim() ||
        draft.learning.trim() ||
        draft.gratitude.trim();

      if (!hasBody && !draft.id) return;

      setSaveState('saving');
      const payload = {
        user_id: user.id,
        day_date: draft.day_date,
        entry_kind: showLongDiary ? 'long_diary' : draft.entry_kind,
        title: draft.title.trim(),
        content: draft.content.trim(),
        mood: draft.mood,
        one_win: draft.one_win.trim(),
        tomorrow_top3: draft.tomorrow_top3.map((t) => t.trim()).filter(Boolean),
        happy_moment: draft.happy_moment.trim(),
        accomplishment: draft.accomplishment.trim(),
        learning: draft.learning.trim(),
        dsa_note: draft.dsa_note.trim(),
        project_note: draft.project_note.trim(),
        self_care_note: draft.self_care_note.trim(),
        career_note: draft.career_note.trim(),
        gratitude: draft.gratitude.trim(),
        improvement: draft.improvement.trim(),
        tags: draft.tags,
        photo_paths: draft.photo_paths,
      };

      const res = draft.id
        ? await supabase
            .from('journal_entries')
            .update(payload)
            .eq('id', draft.id)
            .eq('user_id', user.id)
            .select('*')
            .single()
        : await supabase.from('journal_entries').insert(payload).select('*').single();

      if (res.error) {
        setSaveState('error');
        setSaveMsg(res.error.message);
        return;
      }

      const saved = res.data as JournalEntry;
      dirtyRef.current = false;
      setDraft((prev) => ({ ...prev, id: saved.id }));
      setEntries((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        return exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
      });

      // Sync mood / one_win / tomorrow_top3 into daily_logs so Home & Calendar stay in sync
      if (draft.entry_kind === 'eod' || draft.one_win.trim() || draft.mood) {
        await supabase.from('daily_logs').upsert(
          {
            user_id: user.id,
            day_date: draft.day_date,
            mood: draft.mood || undefined,
            one_win: draft.one_win.trim() || undefined,
            tomorrow_top3: draft.tomorrow_top3.map((t) => t.trim()).filter(Boolean),
          },
          { onConflict: 'user_id,day_date' }
        );
      }

      setSaveState('saved');
      setSaveMsg(isAutoSave ? 'Auto-saved' : 'Saved to your journal');
    },
    [draft, showLongDiary, user]
  );

  // Debounced auto-save (1.8s after typing stops)
  useEffect(() => {
    if (!dirtyRef.current) return;
    const timer = window.setTimeout(() => {
      void persistDraft(true);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [draft, persistDraft]);

  function handleAddTag(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = tagInput.trim().replace(/^#/, '');
    if (!cleaned || draft.tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    updateDraft({ tags: [...draft.tags, cleaned] });
    setTagInput('');
  }

  function handleEditEntry(entry: JournalEntry) {
    const top3 = Array.isArray(entry.tomorrow_top3) ? entry.tomorrow_top3 : [];
    setDraft({
      id: entry.id,
      day_date: entry.day_date,
      entry_kind: entry.entry_kind,
      title: entry.title ?? '',
      content: entry.content ?? '',
      mood: entry.mood ?? '',
      one_win: entry.one_win ?? '',
      tomorrow_top3: [top3[0] ?? '', top3[1] ?? '', top3[2] ?? ''],
      happy_moment: entry.happy_moment ?? '',
      accomplishment: entry.accomplishment ?? '',
      learning: entry.learning ?? '',
      dsa_note: entry.dsa_note ?? '',
      project_note: entry.project_note ?? '',
      self_care_note: entry.self_care_note ?? '',
      career_note: entry.career_note ?? '',
      gratitude: entry.gratitude ?? '',
      improvement: entry.improvement ?? '',
      tags: entry.tags ?? [],
      photo_paths: entry.photo_paths ?? [],
    });
    setShowLongDiary(
      entry.entry_kind === 'long_diary' ||
        Boolean(entry.happy_moment || entry.gratitude || entry.dsa_note)
    );
    dirtyRef.current = false;
    setSaveState('idle');
    setTab('write');
  }

  async function handleDeleteEntry(id: string) {
    if (!supabase || !user) return;
    await supabase.from('journal_entries').delete().eq('id', id).eq('user_id', user.id);
    setEntries((prev) => prev.filter((item) => item.id !== id));
    if (draft.id === id) {
      setDraft(emptyDraft(initialDate, 'eod'));
    }
    setDeleteConfirmId(null);
  }

  const allTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => (e.tags ?? []).forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (filterKind !== 'all' && e.entry_kind !== filterKind) return false;
      if (filterTag !== 'all' && !(e.tags ?? []).includes(filterTag)) return false;
      if (filterMonth !== 'all' && !e.day_date.startsWith(`2027-${filterMonth}`)) return false;
      if (dateFrom && e.day_date < dateFrom) return false;
      if (dateTo && e.day_date > dateTo) return false;
      if (q) {
        const hay = [
          e.title,
          e.content,
          e.one_win,
          e.happy_moment,
          e.accomplishment,
          e.learning,
          e.dsa_note,
          e.project_note,
          e.self_care_note,
          e.career_note,
          e.gratitude,
          e.improvement,
          ...(e.tags ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, filterKind, filterTag, filterMonth, dateFrom, dateTo, searchQuery]);

  const monthlySummaries = useMemo(() => {
    return MONTH_NAMES.map((name, idx) => {
      const mStr = String(idx + 1).padStart(2, '0');
      const monthEntries = entries.filter((e) => e.day_date.startsWith(`2027-${mStr}`));
      const moodCounts: Record<string, number> = {};
      monthEntries.forEach((e) => {
        if (e.mood) moodCounts[e.mood] = (moodCounts[e.mood] ?? 0) + 1;
      });
      const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
      const wins = monthEntries.map((e) => e.one_win).filter(Boolean);
      return { month: name, monthCode: mStr, count: monthEntries.length, topMood, wins };
    });
  }, [entries]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            End-of-Day Prompt · {settings?.eod_prompt_time ?? '21:30'} IST
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Journal & End-of-Day
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
            <Moon className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            <span className="text-[var(--text-muted)]">Prompt time:</span>
            <input
              type="time"
              value={settings?.eod_prompt_time ?? '21:30'}
              onChange={(e) => void updateSettings({ eod_prompt_time: e.target.value })}
              className="bg-transparent font-semibold text-[var(--text-plum)] outline-none"
            />
          </label>

          <div className="flex rounded-xl bg-[var(--bg-pink)] p-1">
            {[
              { id: 'write', label: 'Write', icon: Edit3 },
              { id: 'archive', label: 'Archive', icon: Archive },
              { id: 'monthly', label: 'Monthly Summary', icon: BarChart3 },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as JournalTab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    tab === t.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-plum)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* WRITE / END-OF-DAY TAB */}
      {tab === 'write' && (
        <EditorialCard variant="paper" paperStyle="lined" className="relative space-y-5 pt-8">
          <WashiTape tone="blush" rotate={-1.5} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[var(--text-plum)]">
                What did you do today?
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Auto-saves gently as you write, or save manually anytime.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={draft.day_date}
                onChange={(e) => updateDraft({ day_date: e.target.value })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium"
              />
              <button
                type="button"
                onClick={() => {
                  setDraft(emptyDraft(initialDate, 'eod'));
                  setShowLongDiary(false);
                  dirtyRef.current = false;
                  setSaveState('idle');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-pink)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Entry</span>
              </button>
              <button
                type="button"
                onClick={() => void persistDraft(false)}
                disabled={saveState === 'saving'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-95"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saveState === 'saving' ? 'Saving...' : 'Save Now'}</span>
              </button>
            </div>
          </div>

          {saveState !== 'idle' && (
            <div className="flex items-center gap-1.5 text-xs text-[var(--accent-cherry)]">
              <Check className="h-3.5 w-3.5" />
              <span>{saveMsg}</span>
            </div>
          )}

          {/* Mood */}
          <div>
            <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">Mood</p>
            <div className="flex flex-wrap gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateDraft({ mood: draft.mood === m ? '' : m })}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    draft.mood === m
                      ? 'bg-[var(--accent-cherry)] text-white'
                      : 'bg-[var(--bg-pink)]/70 text-[var(--text-plum)] hover:bg-[var(--bg-pink)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Entry Title (optional)
              </span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                placeholder="Give today a soft headline..."
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-cherry)]"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                One Win Today
              </span>
              <input
                type="text"
                value={draft.one_win}
                onChange={(e) => updateDraft({ one_win: e.target.value })}
                placeholder="Something you're proud of today"
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-cherry)]"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
              What did you do today?
            </span>
            <textarea
              rows={4}
              value={draft.content}
              onChange={(e) => updateDraft({ content: e.target.value })}
              placeholder="Pour out your day without pressure..."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed outline-none focus:border-[var(--accent-cherry)]"
            />
          </label>

          {/* Tomorrow's Top 3 */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
              Tomorrow&apos;s Top 3 Priorities
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <input
                  key={idx}
                  type="text"
                  value={draft.tomorrow_top3[idx]}
                  onChange={(e) => {
                    const next: [string, string, string] = [...draft.tomorrow_top3] as [
                      string,
                      string,
                      string,
                    ];
                    next[idx] = e.target.value;
                    updateDraft({ tomorrow_top3: next });
                  }}
                  placeholder={`Top ${idx + 1}`}
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-cherry)]"
                />
              ))}
            </div>
          </div>

          {/* Optional Long Diary (9 Prompts) */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-4">
            <button
              type="button"
              onClick={() => setShowLongDiary((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-plum)]">
                <Sparkles className="h-4 w-4 text-[var(--accent-cherry)]" />
                <span>Optional Long Diary (9 Guided Prompts)</span>
              </span>
              <span className="text-xs font-semibold text-[var(--accent-cherry)]">
                {showLongDiary ? 'Hide' : 'Open Prompts'}
              </span>
            </button>

            {showLongDiary && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DIARY_PROMPTS.map((p) => (
                  <label key={p.key} className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                      {p.label}
                    </span>
                    <textarea
                      rows={2}
                      value={(draft[p.key as keyof DraftState] as string) ?? ''}
                      onChange={(e) =>
                        updateDraft({ [p.key]: e.target.value } as Partial<DraftState>)
                      }
                      placeholder={p.placeholder}
                      className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2.5 text-xs outline-none focus:border-[var(--accent-cherry)]"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--text-muted)]">Tags</p>
            <div className="flex flex-wrap items-center gap-2">
              {draft.tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-pink)] px-3 py-1 text-xs font-medium text-[var(--accent-cherry)]"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() => updateDraft({ tags: draft.tags.filter((x) => x !== t) })}
                    aria-label={`Remove tag ${t}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <form onSubmit={handleAddTag} className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Add tag..."
                  className="w-28 rounded-full border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1 text-xs outline-none focus:border-[var(--accent-cherry)]"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[var(--bg-pink)] px-2.5 py-1 text-xs font-semibold text-[var(--text-plum)]"
                >
                  +
                </button>
              </form>
            </div>
          </div>

          {/* Private Photos */}
          <PrivatePhotoGallery
            paths={draft.photo_paths}
            folder={`journal/${draft.day_date}`}
            captionPrefix={draft.day_date}
            onChange={(paths) => updateDraft({ photo_paths: paths })}
          />
        </EditorialCard>
      )}

      {/* ARCHIVE & SEARCH TAB */}
      {tab === 'archive' && (
        <div className="space-y-4">
          <EditorialCard className="space-y-3 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--accent-rose)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search entries, wins, gratitude, tags..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] py-2 pr-3 pl-9 text-xs outline-none focus:border-[var(--accent-cherry)]"
                />
              </div>

              <select
                value={filterKind}
                onChange={(e) => setFilterKind(e.target.value as 'all' | JournalEntryKind)}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                <option value="all">All Types</option>
                <option value="eod">End of Day</option>
                <option value="long_diary">Long Diary</option>
                <option value="note">Quick Notes</option>
              </select>

              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                <option value="all">All Months (2027)</option>
                {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={String(i + 1).padStart(2, '0')}>
                    {m} 2027
                  </option>
                ))}
              </select>

              <select
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                <option value="all">All Tags</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    #{t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
              <span>Date range:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs"
              />
              <span>to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs"
              />
              {(searchQuery || filterKind !== 'all' || filterTag !== 'all' || filterMonth !== 'all' || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterKind('all');
                    setFilterTag('all');
                    setFilterMonth('all');
                    setDateFrom('');
                    setDateTo('');
                  }}
                  className="font-semibold text-[var(--accent-cherry)] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          </EditorialCard>

          {loading ? (
            <p className="text-xs text-[var(--text-muted)]">Loading journal archive...</p>
          ) : filteredEntries.length === 0 ? (
            <KindEmptyState
              title="No Journal Entries Match Yet"
              description="Your reflections will appear here chronologically as you write them."
              action={
                <button
                  type="button"
                  onClick={() => setTab('write')}
                  className="rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
                >
                  Write Your First Entry
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredEntries.map((entry) => (
                <EditorialCard key={entry.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/calendar/${entry.day_date}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-cherry)]"
                        >
                          <CalendarDays className="h-3 w-3" />
                          <span>{entry.day_date}</span>
                        </Link>
                        <span className="rounded-full bg-[var(--bg-lilac)]/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                          {entry.entry_kind}
                        </span>
                        {entry.mood && (
                          <span className="rounded-full bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[var(--text-muted)]">
                            Mood: {entry.mood}
                          </span>
                        )}
                      </div>
                      {entry.title && (
                        <h3 className="font-editorial mt-2 text-xl font-semibold">{entry.title}</h3>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditEntry(entry)}
                        className="rounded-lg border border-[var(--border-soft)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-pink)]"
                      >
                        Edit
                      </button>
                      {deleteConfirmId === entry.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDeleteEntry(entry.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-xs"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(entry.id)}
                          aria-label="Delete journal entry"
                          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {entry.content && (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-plum)]">
                      {entry.content}
                    </p>
                  )}

                  {entry.one_win && (
                    <p className="rounded-xl bg-[var(--bg-pink)]/55 px-3 py-2 text-xs font-medium text-[var(--text-plum)]">
                      Win: {entry.one_win}
                    </p>
                  )}

                  {(entry.tags ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[var(--text-muted)]"
                        >
                          <Tag className="h-3 w-3" /> #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </EditorialCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MONTHLY SUMMARIES TAB */}
      {tab === 'monthly' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {monthlySummaries.map((m) => (
            <EditorialCard key={m.month} className="space-y-2 p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-lg font-semibold">{m.month} 2027</h3>
                <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-cherry)]">
                  {m.count} entries
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">Most common mood: {m.topMood}</p>
              {m.wins.length > 0 ? (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-[var(--accent-rose)] uppercase">
                    Highlights
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-[var(--text-plum)]">
                    {m.wins.slice(0, 3).map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">No wins logged in {m.month} yet.</p>
              )}
            </EditorialCard>
          ))}
        </div>
      )}
    </div>
  );
}
