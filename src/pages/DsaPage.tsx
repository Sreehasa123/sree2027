import React, { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Code2,
  ExternalLink,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { addDaysIso, getAll2027Dates } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState, ProgressRing } from '../components/ui/EditorialPrimitives';
import { DSA_TOPICS, type DsaProblem, type DsaStatus, type DsaTopic } from '../types/database';

const STATUSES: DsaStatus[] = ['Not Started', 'Attempted', 'Solved', 'Needs Revision'];
const DIFFICULTIES: Array<'Easy' | 'Medium' | 'Hard'> = ['Easy', 'Medium', 'Hard'];

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function normalizeTopic(raw: string): DsaTopic {
  const found = DSA_TOPICS.find((t) => t.toLowerCase() === raw.trim().toLowerCase());
  if (found) return found;
  const fuzzy = DSA_TOPICS.find((t) => raw.toLowerCase().includes(t.toLowerCase()));
  return fuzzy ?? 'Basics';
}

function normalizeStatus(raw: string): DsaStatus {
  const found = STATUSES.find((s) => s.toLowerCase() === raw.trim().toLowerCase());
  return found ?? 'Not Started';
}

function normalizeDifficulty(raw: string): 'Easy' | 'Medium' | 'Hard' {
  const found = DIFFICULTIES.find((d) => d.toLowerCase() === raw.trim().toLowerCase());
  return found ?? 'Medium';
}

export function DsaPage() {
  const { user, settings } = useApp();
  const ist = useMemo(() => getIstSnapshot(), []);
  const todayIso = ist.dateIso;

  const [problems, setProblems] = useState<DsaProblem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<DsaProblem | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [newForm, setNewForm] = useState({
    name: '',
    topic: 'Arrays' as DsaTopic,
    link: '',
    difficulty: 'Medium' as 'Easy' | 'Medium' | 'Hard',
    status: 'Not Started' as DsaStatus,
    started_date: '',
    solved_date: '',
    revision_date: '',
    time_spent_minutes: '',
    notes: '',
    mistakes: '',
    approach: '',
  });

  const loadProblems = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('dsa_problems')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setProblems((data as DsaProblem[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadProblems();
  }, [loadProblems]);

  async function handleAddProblem(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newForm.name.trim()) return;
    const solvedDate =
      newForm.status === 'Solved' && !newForm.solved_date ? todayIso : newForm.solved_date || null;

    const { data, error } = await supabase
      .from('dsa_problems')
      .insert({
        user_id: user.id,
        name: newForm.name.trim(),
        topic: newForm.topic,
        link: newForm.link.trim(),
        difficulty: newForm.difficulty,
        status: newForm.status,
        started_date: newForm.started_date || null,
        solved_date: solvedDate,
        revision_date: newForm.revision_date || null,
        time_spent_minutes:
          newForm.time_spent_minutes === '' ? null : Number(newForm.time_spent_minutes),
        notes: newForm.notes.trim(),
        mistakes: newForm.mistakes.trim(),
        approach: newForm.approach.trim(),
      })
      .select('*')
      .single();

    if (!error && data) {
      setProblems((prev) => [data as DsaProblem, ...prev]);
      if (newForm.status === 'Solved') {
        void confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
      }
      setNewForm({
        name: '',
        topic: 'Arrays',
        link: '',
        difficulty: 'Medium',
        status: 'Not Started',
        started_date: '',
        solved_date: '',
        revision_date: '',
        time_spent_minutes: '',
        notes: '',
        mistakes: '',
        approach: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUpdateProblem(problem: DsaProblem) {
    if (!supabase || !user) return;
    const payload = {
      name: problem.name.trim(),
      topic: problem.topic,
      link: problem.link.trim(),
      difficulty: problem.difficulty,
      status: problem.status,
      started_date: problem.started_date || null,
      solved_date:
        problem.status === 'Solved' && !problem.solved_date ? todayIso : problem.solved_date || null,
      revision_date: problem.revision_date || null,
      time_spent_minutes: problem.time_spent_minutes,
      notes: problem.notes,
      mistakes: problem.mistakes,
      approach: problem.approach,
    };

    const { data, error } = await supabase
      .from('dsa_problems')
      .update(payload)
      .eq('id', problem.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (!error && data) {
      const updated = data as DsaProblem;
      setProblems((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setEditing(null);
    }
  }

  async function handleQuickStatus(problem: DsaProblem, status: DsaStatus) {
    if (!supabase || !user) return;
    const nextSolvedDate = status === 'Solved' ? problem.solved_date || todayIso : problem.solved_date;
    const { data } = await supabase
      .from('dsa_problems')
      .update({ status, solved_date: nextSolvedDate })
      .eq('id', problem.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (data) {
      setProblems((prev) => prev.map((p) => (p.id === problem.id ? (data as DsaProblem) : p)));
      if (status === 'Solved' && problem.status !== 'Solved') {
        void confetti({ particleCount: 40, spread: 55, origin: { y: 0.7 } });
      }
    }
  }

  async function handleDeleteProblem(id: string) {
    if (!supabase || !user) return;
    await supabase.from('dsa_problems').delete().eq('id', id).eq('user_id', user.id);
    setProblems((prev) => prev.filter((p) => p.id !== id));
    setConfirmDeleteId(null);
    if (editing?.id === id) setEditing(null);
  }

  async function handleCsvImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !supabase || !user) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setCsvFeedback('CSV needs a header row and at least one problem row.');
        return;
      }
      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
      const nameIdx = headers.findIndex((h) => h === 'name' || h === 'problem' || h === 'title');
      if (nameIdx === -1) {
        setCsvFeedback('CSV must include a "name" (or "problem" / "title") column.');
        return;
      }
      const topicIdx = headers.findIndex((h) => h === 'topic' || h === 'step');
      const linkIdx = headers.findIndex((h) => h === 'link' || h === 'url');
      const diffIdx = headers.findIndex((h) => h === 'difficulty');
      const statusIdx = headers.findIndex((h) => h === 'status');
      const notesIdx = headers.findIndex((h) => h === 'notes');

      const rows = lines
        .slice(1)
        .map((line) => parseCsvLine(line))
        .filter((cols) => (cols[nameIdx] ?? '').trim().length > 0)
        .map((cols) => ({
          user_id: user.id,
          name: cols[nameIdx].trim(),
          topic: topicIdx >= 0 ? normalizeTopic(cols[topicIdx] ?? '') : 'Basics',
          link: linkIdx >= 0 ? (cols[linkIdx] ?? '').trim() : '',
          difficulty: diffIdx >= 0 ? normalizeDifficulty(cols[diffIdx] ?? '') : 'Medium',
          status: statusIdx >= 0 ? normalizeStatus(cols[statusIdx] ?? '') : 'Not Started',
          notes: notesIdx >= 0 ? (cols[notesIdx] ?? '').trim() : '',
        }));

      if (rows.length === 0) {
        setCsvFeedback('No valid problem rows found in CSV.');
        return;
      }

      const { data, error } = await supabase.from('dsa_problems').insert(rows).select('*');
      if (error) {
        setCsvFeedback(`Import error: ${error.message}`);
      } else {
        setProblems((prev) => [...((data as DsaProblem[] | null) ?? []), ...prev]);
        setCsvFeedback(`Imported ${rows.length} problems from CSV.`);
      }
    } catch {
      setCsvFeedback('Could not read CSV file.');
    } finally {
      e.target.value = '';
    }
  }

  // Real statistics computed strictly from saved records
  const solvedList = useMemo(() => problems.filter((p) => p.status === 'Solved'), [problems]);
  const solvedToday = solvedList.filter((p) => p.solved_date === todayIso).length;
  const weekStart = addDaysIso(todayIso, -6);
  const solvedThisWeek = solvedList.filter(
    (p) => p.solved_date && p.solved_date >= weekStart && p.solved_date <= todayIso
  ).length;
  const monthPrefix = todayIso.slice(0, 7);
  const solvedThisMonth = solvedList.filter(
    (p) => p.solved_date && p.solved_date.startsWith(monthPrefix)
  ).length;

  const solvedDatesSet = useMemo(() => {
    const s = new Set<string>();
    solvedList.forEach((p) => {
      if (p.solved_date) s.add(p.solved_date);
    });
    return s;
  }, [solvedList]);

  const streak = useMemo(() => {
    let cursor = solvedDatesSet.has(todayIso)
      ? todayIso
      : solvedDatesSet.has(addDaysIso(todayIso, -1))
      ? addDaysIso(todayIso, -1)
      : null;
    if (!cursor) return 0;
    let count = 0;
    while (solvedDatesSet.has(cursor)) {
      count++;
      cursor = addDaysIso(cursor, -1);
    }
    return count;
  }, [solvedDatesSet, todayIso]);

  const revisionQueue = useMemo(
    () =>
      problems.filter(
        (p) =>
          p.status === 'Needs Revision' ||
          (p.revision_date && p.revision_date <= todayIso && p.status !== 'Solved')
      ),
    [problems, todayIso]
  );

  const solvedCountsBy2027Date = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of solvedList) {
      if (p.solved_date && p.solved_date.startsWith('2027-')) {
        map[p.solved_date] = (map[p.solved_date] ?? 0) + 1;
      }
    }
    return map;
  }, [solvedList]);

  const all2027Dates = useMemo(() => getAll2027Dates(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return problems.filter((p) => {
      if (selectedTopic !== 'All' && p.topic !== selectedTopic) return false;
      if (selectedStatus !== 'All' && p.status !== selectedStatus) return false;
      if (q && !`${p.name} ${p.topic} ${p.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [problems, selectedTopic, selectedStatus, search]);

  const dailyTarget = settings?.dsa_daily_target ?? 2;
  const weeklyTarget = settings?.dsa_weekly_target ?? 14;
  const monthlyTarget = settings?.dsa_monthly_target ?? 50;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Striver A2Z Tracker
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            DSA Practice
          </h1>
          <p className="font-handwritten mt-1 text-xl text-[var(--accent-cherry)]">
            “One problem today is better than zero.”
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-plum)] hover:bg-[var(--bg-pink)]">
            <Upload className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            <span>Import CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void handleCsvImport(e)}
            />
          </label>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Problem</span>
          </button>
        </div>
      </div>

      {csvFeedback && (
        <div className="rounded-xl bg-[var(--bg-pink)] px-4 py-2.5 text-xs font-medium text-[var(--text-plum)]">
          {csvFeedback}
        </div>
      )}

      {/* Targets, Streak & Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <EditorialCard className="flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Daily Target</p>
            <p className="font-editorial mt-1 text-2xl font-semibold">
              {solvedToday} / {dailyTarget}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">Solved today ({todayIso})</p>
          </div>
          <ProgressRing
            percentage={dailyTarget > 0 ? (solvedToday / dailyTarget) * 100 : 0}
            size={68}
            strokeWidth={7}
          />
        </EditorialCard>

        <EditorialCard className="flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Weekly & Monthly</p>
            <p className="font-editorial mt-1 text-2xl font-semibold">
              {solvedThisWeek} / {weeklyTarget}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Month: {solvedThisMonth} / {monthlyTarget}
            </p>
          </div>
          <ProgressRing
            percentage={weeklyTarget > 0 ? (solvedThisWeek / weeklyTarget) * 100 : 0}
            size={68}
            strokeWidth={7}
          />
        </EditorialCard>

        <EditorialCard variant="pink" className="flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Real Streak</p>
            <p className="font-editorial mt-1 text-2xl font-semibold">
              {streak} day{streak === 1 ? '' : 's'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Total solved: {solvedList.length} / {problems.length}
            </p>
          </div>
          <Flame className="h-8 w-8 text-[var(--accent-cherry)]" />
        </EditorialCard>

        <EditorialCard className="flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Revision Queue</p>
            <p className="font-editorial mt-1 text-2xl font-semibold">{revisionQueue.length}</p>
            <p className="text-[11px] text-[var(--text-muted)]">Marked Needs Revision / due</p>
          </div>
          <RefreshCw className="h-7 w-7 text-[var(--accent-rose)]" />
        </EditorialCard>
      </div>

      {/* Add Problem Form */}
      {showAdd && (
        <EditorialCard>
          <h2 className="font-editorial mb-4 text-xl font-semibold">Add Striver A2Z Problem</h2>
          <form onSubmit={handleAddProblem} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              type="text"
              value={newForm.name}
              onChange={(e) => setNewForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Problem name"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={newForm.topic}
              onChange={(e) => setNewForm((f) => ({ ...f, topic: e.target.value as DsaTopic }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {DSA_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={newForm.difficulty}
              onChange={(e) =>
                setNewForm((f) => ({ ...f, difficulty: e.target.value as 'Easy' | 'Medium' | 'Hard' }))
              }
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <input
              type="url"
              value={newForm.link}
              onChange={(e) => setNewForm((f) => ({ ...f, link: e.target.value }))}
              placeholder="Problem URL"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={newForm.status}
              onChange={(e) => setNewForm((f) => ({ ...f, status: e.target.value as DsaStatus }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={newForm.time_spent_minutes}
              onChange={(e) => setNewForm((f) => ({ ...f, time_spent_minutes: e.target.value }))}
              placeholder="Time spent (min)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />

            <label className="text-[11px] text-[var(--text-muted)]">
              Started Date
              <input
                type="date"
                value={newForm.started_date}
                onChange={(e) => setNewForm((f) => ({ ...f, started_date: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
              />
            </label>
            <label className="text-[11px] text-[var(--text-muted)]">
              Solved Date
              <input
                type="date"
                value={newForm.solved_date}
                onChange={(e) => setNewForm((f) => ({ ...f, solved_date: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
              />
            </label>
            <label className="text-[11px] text-[var(--text-muted)]">
              Revision Date
              <input
                type="date"
                value={newForm.revision_date}
                onChange={(e) => setNewForm((f) => ({ ...f, revision_date: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
              />
            </label>

            <input
              type="text"
              value={newForm.approach}
              onChange={(e) => setNewForm((f) => ({ ...f, approach: e.target.value }))}
              placeholder="Approach / intuition"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={newForm.notes}
              onChange={(e) => setNewForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Notes"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />
            <textarea
              rows={2}
              value={newForm.mistakes}
              onChange={(e) => setNewForm((f) => ({ ...f, mistakes: e.target.value }))}
              placeholder="Mistakes / edge cases to remember"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-[var(--border-soft)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Problem
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {/* 2027 Activity Heatmap (365 real days) */}
      <EditorialCard className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-lg font-semibold">2027 DSA Activity Heatmap</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Every square represents one day of 2027 colored by problems solved.
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {Object.keys(solvedCountsBy2027Date).length} active days in 2027
          </span>
        </div>
        <div className="soft-scrollbar overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ width: 'max-content' }}>
            {all2027Dates.map((iso) => {
              const count = solvedCountsBy2027Date[iso] ?? 0;
              const bg =
                count >= 3
                  ? 'bg-[#B3163B]'
                  : count === 2
                  ? 'bg-[#D66A84]'
                  : count === 1
                  ? 'bg-[#F4B8C8]'
                  : 'bg-[var(--bg-pink)]/65';
              return (
                <div
                  key={iso}
                  title={`${iso}: ${count} solved`}
                  className={`h-3 w-3 rounded-[3px] ${bg}`}
                />
              );
            })}
          </div>
        </div>
      </EditorialCard>

      {/* Topic Pills & Filters */}
      <EditorialCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTopic('All')}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              selectedTopic === 'All'
                ? 'bg-[var(--accent-cherry)] text-white'
                : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
            }`}
          >
            All Topics ({problems.length})
          </button>
          {DSA_TOPICS.map((topic) => {
            const count = problems.filter((p) => p.topic === topic).length;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedTopic === topic
                    ? 'bg-[var(--accent-cherry)] text-white'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
                }`}
              >
                {topic} {count > 0 ? `(${count})` : ''}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-soft)] pt-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--accent-rose)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problem name or notes..."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] py-1.5 pr-3 pl-9 text-xs outline-none focus:border-[var(--accent-cherry)]"
            />
          </div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </EditorialCard>

      {/* Problem List */}
      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading DSA sheet...</p>
      ) : filtered.length === 0 ? (
        <KindEmptyState
          title="No Problems Added Yet"
          description="Add problems manually or import your own Striver A2Z CSV — we never pre-fill fake progress."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Add First Problem</span>
            </button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((p) => (
            <EditorialCard key={p.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                    {p.topic}
                  </span>
                  <span className="rounded-full bg-[var(--bg-lilac)]/55 px-2.5 py-0.5 text-[10px] font-semibold">
                    {p.difficulty}
                  </span>
                  {p.solved_date && (
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Solved {p.solved_date}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-sm font-semibold text-[var(--text-plum)]">{p.name}</h3>
                  {p.link && (
                    <a
                      href={p.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--accent-rose)] hover:text-[var(--accent-cherry)]"
                      aria-label={`Open ${p.name}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                {p.approach && (
                  <p className="truncate text-xs text-[var(--text-muted)]">Approach: {p.approach}</p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <select
                  value={p.status}
                  onChange={(e) => void handleQuickStatus(p, e.target.value as DsaStatus)}
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setEditing(p)}
                  className="rounded-xl border border-[var(--border-soft)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-pink)]"
                >
                  Details
                </button>
                {confirmDeleteId === p.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProblem(p.id)}
                      className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-xs"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(p.id)}
                    aria-label="Delete problem"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </EditorialCard>
          ))}
        </div>
      )}

      {/* Problem Detail Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-xs"
        >
          <div className="editorial-card soft-scrollbar max-h-[88vh] w-full max-w-xl space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold">Edit DSA Problem</h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
              />
              <select
                value={editing.topic}
                onChange={(e) => setEditing({ ...editing, topic: e.target.value as DsaTopic })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                {DSA_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as DsaStatus })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label className="text-[11px] text-[var(--text-muted)]">
                Started
                <input
                  type="date"
                  value={editing.started_date ?? ''}
                  onChange={(e) => setEditing({ ...editing, started_date: e.target.value || null })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
                />
              </label>
              <label className="text-[11px] text-[var(--text-muted)]">
                Solved
                <input
                  type="date"
                  value={editing.solved_date ?? ''}
                  onChange={(e) => setEditing({ ...editing, solved_date: e.target.value || null })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
                />
              </label>
              <label className="text-[11px] text-[var(--text-muted)]">
                Revision Date
                <input
                  type="date"
                  value={editing.revision_date ?? ''}
                  onChange={(e) => setEditing({ ...editing, revision_date: e.target.value || null })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
                />
              </label>
              <label className="text-[11px] text-[var(--text-muted)]">
                Time Spent (min)
                <input
                  type="number"
                  min={0}
                  value={editing.time_spent_minutes ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      time_spent_minutes: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
                />
              </label>
            </div>

            <textarea
              rows={2}
              value={editing.approach}
              onChange={(e) => setEditing({ ...editing, approach: e.target.value })}
              placeholder="Approach"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <textarea
              rows={3}
              value={editing.notes}
              onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              placeholder="Notes"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <textarea
              rows={2}
              value={editing.mistakes}
              onChange={(e) => setEditing({ ...editing, mistakes: e.target.value })}
              placeholder="Mistakes & edge cases"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />

            <button
              type="button"
              onClick={() => void handleUpdateProblem(editing)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] py-2.5 text-xs font-semibold text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
