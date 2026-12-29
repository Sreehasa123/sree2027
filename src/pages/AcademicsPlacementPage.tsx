import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, GraduationCap, Plus, Target, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState, ProgressRing } from '../components/ui/EditorialPrimitives';
import type {
  AcademicRecord,
  AcademicRecordType,
  PlacementRoadmapItem,
  PlacementRoadmapStatus,
} from '../types/database';

const PLACEMENT_CATEGORIES = [
  'Aptitude',
  'DBMS',
  'OS',
  'CN',
  'OOP',
  'SQL',
  'Python',
  'ML',
  'Deep Learning',
  'Agentic AI',
  'Resume',
  'LinkedIn',
  'GitHub',
  'Communication',
  'Mock Interviews',
  'Company Prep',
] as const;

const ROADMAP_STATUSES: PlacementRoadmapStatus[] = [
  'Not Started',
  'In Progress',
  'Reviewing',
  'Ready',
];

const ACADEMIC_TYPES: Array<{ id: AcademicRecordType; label: string }> = [
  { id: 'cgpa', label: 'CGPA / Semester' },
  { id: 'backlog', label: 'Backlogs' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'exam', label: 'Exams' },
  { id: 'company_eligibility', label: 'Company Eligibility & Rounds' },
];

export function AcademicsPlacementPage() {
  const { user, profile } = useApp();
  const todayIso = useMemo(() => getIstSnapshot().dateIso, []);

  const [roadmap, setRoadmap] = useState<PlacementRoadmapItem[]>([]);
  const [academics, setAcademics] = useState<AcademicRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'roadmap' | 'academics'>('roadmap');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [newItem, setNewItem] = useState({
    category: 'ML',
    title: '',
    status: 'Not Started' as PlacementRoadmapStatus,
    target_date: '',
    resource_link: '',
    notes: '',
  });

  const [newAcad, setNewAcad] = useState({
    record_type: 'exam' as AcademicRecordType,
    title: '',
    subject_or_company: '',
    record_date: '',
    metric_value: '',
    rounds_notes: '',
    status: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const [rRes, aRes] = await Promise.all([
      supabase
        .from('placement_roadmap')
        .select('*')
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('academic_records')
        .select('*')
        .eq('user_id', user.id)
        .order('record_date', { ascending: true }),
    ]);
    setRoadmap((rRes.data as PlacementRoadmapItem[] | null) ?? []);
    setAcademics((aRes.data as AcademicRecord[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddRoadmap(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newItem.title.trim()) return;
    const { data, error } = await supabase
      .from('placement_roadmap')
      .insert({
        user_id: user.id,
        category: newItem.category,
        title: newItem.title.trim(),
        status: newItem.status,
        target_date: newItem.target_date || null,
        completed_date: newItem.status === 'Ready' ? todayIso : null,
        resource_link: newItem.resource_link.trim(),
        notes: newItem.notes.trim(),
      })
      .select('*')
      .single();
    if (!error && data) {
      setRoadmap((prev) => [data as PlacementRoadmapItem, ...prev]);
      setNewItem({
        category: newItem.category,
        title: '',
        status: 'Not Started',
        target_date: '',
        resource_link: '',
        notes: '',
      });
    }
  }

  async function handleRoadmapStatus(item: PlacementRoadmapItem, status: PlacementRoadmapStatus) {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('placement_roadmap')
      .update({
        status,
        completed_date: status === 'Ready' ? todayIso : null,
      })
      .eq('id', item.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (data) {
      setRoadmap((prev) =>
        prev.map((r) => (r.id === item.id ? (data as PlacementRoadmapItem) : r))
      );
    }
  }

  async function handleDeleteRoadmap(id: string) {
    if (!supabase || !user) return;
    await supabase.from('placement_roadmap').delete().eq('id', id).eq('user_id', user.id);
    setRoadmap((prev) => prev.filter((r) => r.id !== id));
    setConfirmDeleteId(null);
  }

  async function handleAddAcademic(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newAcad.title.trim()) return;
    const { data, error } = await supabase
      .from('academic_records')
      .insert({
        user_id: user.id,
        record_type: newAcad.record_type,
        title: newAcad.title.trim(),
        subject_or_company: newAcad.subject_or_company.trim(),
        record_date: newAcad.record_date || null,
        metric_value: newAcad.metric_value.trim(),
        rounds_notes: newAcad.rounds_notes.trim(),
        status: newAcad.status.trim(),
        notes: newAcad.notes.trim(),
      })
      .select('*')
      .single();
    if (!error && data) {
      setAcademics((prev) => [...prev, data as AcademicRecord]);
      setNewAcad({
        record_type: newAcad.record_type,
        title: '',
        subject_or_company: '',
        record_date: '',
        metric_value: '',
        rounds_notes: '',
        status: '',
        notes: '',
      });
    }
  }

  async function handleDeleteAcademic(id: string) {
    if (!supabase || !user) return;
    await supabase.from('academic_records').delete().eq('id', id).eq('user_id', user.id);
    setAcademics((prev) => prev.filter((a) => a.id !== id));
    setConfirmDeleteId(null);
  }

  const readyCount = roadmap.filter((r) => r.status === 'Ready').length;
  const readinessPct = roadmap.length ? Math.round((readyCount / roadmap.length) * 100) : 0;

  const filteredRoadmap =
    selectedCategory === 'All'
      ? roadmap
      : roadmap.filter((r) => r.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            {profile?.degree || 'B.Tech CSE (AI & ML)'} · CGPA {profile?.cgpa ?? '—'}
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Academics & Placement Roadmap
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Goal: {profile?.goal || 'AI/ML Engineer, preparing for placements'}
          </p>
        </div>

        <div className="flex rounded-xl bg-[var(--bg-pink)] p-1">
          <button
            type="button"
            onClick={() => setTab('roadmap')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              tab === 'roadmap' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>2027 Placement Roadmap</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('academics')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              tab === 'academics' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Academics & Eligibility</span>
          </button>
        </div>
      </div>

      {tab === 'roadmap' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <EditorialCard variant="pink" className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">Roadmap Readiness</p>
                <p className="font-editorial mt-1 text-2xl font-semibold">
                  {readyCount} / {roadmap.length} Ready
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">Strictly from your logged items</p>
              </div>
              <ProgressRing percentage={readinessPct} size={74} strokeWidth={7} />
            </EditorialCard>

            <EditorialCard className="p-5 md:col-span-2">
              <h2 className="font-editorial mb-3 text-lg font-semibold">Add Roadmap Milestone</h2>
              <form onSubmit={handleAddRoadmap} className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <select
                  value={newItem.category}
                  onChange={(e) => setNewItem((n) => ({ ...n, category: e.target.value }))}
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                >
                  {PLACEMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  value={newItem.title}
                  onChange={(e) => setNewItem((n) => ({ ...n, title: e.target.value }))}
                  placeholder="Topic or action (e.g., DBMS Normalization & Indexing)"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="date"
                  value={newItem.target_date}
                  onChange={(e) => setNewItem((n) => ({ ...n, target_date: e.target.value }))}
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                />
                <input
                  type="url"
                  value={newItem.resource_link}
                  onChange={(e) => setNewItem((n) => ({ ...n, resource_link: e.target.value }))}
                  placeholder="Resource link (optional)"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Item</span>
                </button>
              </form>
            </EditorialCard>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                selectedCategory === 'All'
                  ? 'bg-[var(--accent-cherry)] text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              All ({roadmap.length})
            </button>
            {PLACEMENT_CATEGORIES.map((cat) => {
              const count = roadmap.filter((r) => r.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    selectedCategory === cat
                      ? 'bg-[var(--accent-cherry)] text-white'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
                  }`}
                >
                  {cat} {count > 0 ? `(${count})` : ''}
                </button>
              );
            })}
          </div>

          {loading ? (
            <p className="text-xs text-[var(--text-muted)]">Loading roadmap...</p>
          ) : filteredRoadmap.length === 0 ? (
            <KindEmptyState
              title="Blank Roadmap Ready for Your Plan"
              description="Add your real 2027 goals across Aptitude, CS Core, AI/ML, Agentic AI, Resume, and Mock Interviews."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredRoadmap.map((item) => (
                <EditorialCard
                  key={item.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                        {item.category}
                      </span>
                      {item.target_date && (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Target: {item.target_date}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-plum)]">{item.title}</h3>
                      {item.resource_link && (
                        <a
                          href={item.resource_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--accent-rose)] hover:text-[var(--accent-cherry)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    {item.notes && <p className="text-xs text-[var(--text-muted)]">{item.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        void handleRoadmapStatus(item, e.target.value as PlacementRoadmapStatus)
                      }
                      className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium"
                    >
                      {ROADMAP_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    {confirmDeleteId === item.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRoadmap(item.id)}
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-red-600"
                        aria-label="Delete roadmap item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </EditorialCard>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'academics' && (
        <div className="space-y-6">
          <EditorialCard>
            <h2 className="font-editorial mb-3 text-lg font-semibold">
              Add Academic / Company Eligibility Record
            </h2>
            <form onSubmit={handleAddAcademic} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={newAcad.record_type}
                onChange={(e) =>
                  setNewAcad((a) => ({ ...a, record_type: e.target.value as AcademicRecordType }))
                }
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                {ACADEMIC_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <input
                required
                type="text"
                value={newAcad.title}
                onChange={(e) => setNewAcad((a) => ({ ...a, title: e.target.value }))}
                placeholder="Title (e.g., Sem 6 SGPA, Mid-2 AI Exam, Google Eligibility)"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="text"
                value={newAcad.subject_or_company}
                onChange={(e) => setNewAcad((a) => ({ ...a, subject_or_company: e.target.value }))}
                placeholder="Subject or Company"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newAcad.metric_value}
                onChange={(e) => setNewAcad((a) => ({ ...a, metric_value: e.target.value }))}
                placeholder="Value (e.g., 8.45, 92%, 0 backlogs, CGPA >= 7.5)"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={newAcad.record_date}
                onChange={(e) => setNewAcad((a) => ({ ...a, record_date: e.target.value }))}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newAcad.rounds_notes}
                onChange={(e) => setNewAcad((a) => ({ ...a, rounds_notes: e.target.value }))}
                placeholder="Interview rounds / syllabus / notes"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
              />
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Record
              </button>
            </form>
          </EditorialCard>

          {academics.length === 0 ? (
            <KindEmptyState
              title="No Academic Records Logged Yet"
              description="Track your semester CGPA, attendance, backlogs, exam schedule, and company eligibility criteria here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {academics.map((rec) => (
                <EditorialCard key={rec.id} className="space-y-2 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-[var(--bg-lilac)]/55 px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                        {ACADEMIC_TYPES.find((t) => t.id === rec.record_type)?.label ?? rec.record_type}
                      </span>
                      <h3 className="font-editorial mt-1.5 text-lg font-semibold">{rec.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAcademic(rec.id)}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                      aria-label="Delete academic record"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {rec.subject_or_company}
                    {rec.metric_value ? ` · ${rec.metric_value}` : ''}
                    {rec.record_date ? ` · ${rec.record_date}` : ''}
                  </p>
                  {rec.rounds_notes && <p className="text-xs text-[var(--text-plum)]">{rec.rounds_notes}</p>}
                </EditorialCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
