import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, ExternalLink, FolderGit2, GitBranch, LayoutGrid, List, Plus, Printer, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MONTH_NAMES } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type { ProjectRecord, ProjectStatus } from '../types/database';

const PROJECT_STATUSES: ProjectStatus[] = [
  'Idea',
  'Planning',
  'In Development',
  'Testing',
  'Completed',
  'Deployed',
];

export function ProjectsPage() {
  const { user } = useApp();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [scope, setScope] = useState<'2027' | 'history'>('2027');
  const [view, setView] = useState<'gallery' | 'timeline' | 'analytics' | 'report'>('gallery');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ProjectRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    problem: '',
    techInput: '',
    start_date: '',
    end_date: '',
    github_url: '',
    live_url: '',
    status: 'Idea' as ProjectStatus,
    challenges: '',
    lessons: '',
    improvements: '',
  });

  const loadProjects = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    setProjects((data as ProjectRecord[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.title.trim()) return;
    const tech = form.techInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: user.id,
        record_scope: scope,
        title: form.title.trim(),
        description: form.description.trim(),
        problem: form.problem.trim(),
        tech_stack: tech,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        github_url: form.github_url.trim(),
        live_url: form.live_url.trim(),
        status: form.status,
        challenges: form.challenges.trim(),
        lessons: form.lessons.trim(),
        improvements: form.improvements.trim(),
      })
      .select('*')
      .single();
    if (!error && data) {
      setProjects((prev) => [data as ProjectRecord, ...prev]);
      setForm({
        title: '',
        description: '',
        problem: '',
        techInput: '',
        start_date: '',
        end_date: '',
        github_url: '',
        live_url: '',
        status: 'Idea',
        challenges: '',
        lessons: '',
        improvements: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUpdate(proj: ProjectRecord) {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('projects')
      .update({
        title: proj.title.trim(),
        description: proj.description,
        problem: proj.problem,
        tech_stack: proj.tech_stack,
        start_date: proj.start_date || null,
        end_date: proj.end_date || null,
        github_url: proj.github_url,
        live_url: proj.live_url,
        status: proj.status,
        challenges: proj.challenges,
        lessons: proj.lessons,
        improvements: proj.improvements,
        screenshot_paths: proj.screenshot_paths,
      })
      .eq('id', proj.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (!error && data) {
      setProjects((prev) => prev.map((p) => (p.id === proj.id ? (data as ProjectRecord) : p)));
      setEditing(null);
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('projects').delete().eq('id', id).eq('user_id', user.id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setConfirmDeleteId(null);
    if (editing?.id === id) setEditing(null);
  }

  const scopedProjects = useMemo(
    () => projects.filter((p) => p.record_scope === scope),
    [projects, scope]
  );

  const techCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedProjects.forEach((p) =>
      (p.tech_stack ?? []).forEach((t) => {
        counts[t] = (counts[t] ?? 0) + 1;
      })
    );
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [scopedProjects]);

  const monthlyCounts = useMemo(() => {
    return MONTH_NAMES.map((m, idx) => {
      const mStr = `2027-${String(idx + 1).padStart(2, '0')}`;
      const count = scopedProjects.filter(
        (p) => (p.start_date && p.start_date.startsWith(mStr)) || (p.end_date && p.end_date.startsWith(mStr))
      ).length;
      return { month: m.slice(0, 3), count };
    });
  }, [scopedProjects]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Builds, AI Systems & Engineering
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Projects Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-[var(--bg-pink)] p-1">
            <button
              type="button"
              onClick={() => setScope('2027')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                scope === '2027' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
              }`}
            >
              2027 Projects ({projects.filter((p) => p.record_scope === '2027').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('history')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                scope === 'history' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
              }`}
            >
              History ({projects.filter((p) => p.record_scope === 'history').length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      {/* View Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'gallery', label: 'Gallery', icon: LayoutGrid },
          { id: 'timeline', label: 'Timeline', icon: List },
          { id: 'analytics', label: 'Progress & Tech Chart', icon: BarChart3 },
          { id: 'report', label: 'Yearly Report', icon: Printer },
        ].map((v) => {
          const Icon = v.icon;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id as typeof view)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === v.id
                  ? 'bg-[var(--accent-cherry)] text-white'
                  : 'border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--text-plum)] hover:bg-[var(--bg-pink)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{v.label}</span>
            </button>
          );
        })}
      </div>

      {showAdd && (
        <EditorialCard>
          <h2 className="font-editorial mb-4 text-xl font-semibold">
            Add {scope === '2027' ? '2027' : 'History'} Project
          </h2>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Project title"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={form.techInput}
              onChange={(e) => setForm((f) => ({ ...f, techInput: e.target.value }))}
              placeholder="Tech stack (comma-separated: Python, PyTorch, React...)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <textarea
              rows={2}
              value={form.problem}
              onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))}
              placeholder="Problem statement"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Description"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <label className="text-[11px] text-[var(--text-muted)]">
              Start Date
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
              />
            </label>
            <label className="text-[11px] text-[var(--text-muted)]">
              End Date
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
              />
            </label>
            <input
              type="url"
              value={form.github_url}
              onChange={(e) => setForm((f) => ({ ...f, github_url: e.target.value }))}
              placeholder="GitHub link"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={form.live_url}
              onChange={(e) => setForm((f) => ({ ...f, live_url: e.target.value }))}
              placeholder="Live demo link"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={form.challenges}
              onChange={(e) => setForm((f) => ({ ...f, challenges: e.target.value }))}
              placeholder="Challenges faced"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.lessons}
              onChange={(e) => setForm((f) => ({ ...f, lessons: e.target.value }))}
              placeholder="Lessons & future improvements"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-xl border border-[var(--border-soft)] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Project
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading projects...</p>
      ) : view === 'analytics' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <EditorialCard className="space-y-4">
            <h2 className="font-editorial text-xl font-semibold">Monthly Progress (2027)</h2>
            <div className="flex h-40 items-end gap-2 pt-4">
              {monthlyCounts.map((m) => (
                <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] font-semibold">{m.count || ''}</span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-[var(--bg-pink)]/50 p-1">
                    <div
                      className="w-full rounded-md bg-[var(--accent-cherry)]"
                      style={{ height: `${Math.min(100, m.count * 25)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{m.month}</span>
                </div>
              ))}
            </div>
          </EditorialCard>

          <EditorialCard className="space-y-4">
            <h2 className="font-editorial text-xl font-semibold">Tech Stack Distribution</h2>
            {techCounts.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Add tech tags to your projects to see the chart.</p>
            ) : (
              <div className="space-y-2.5">
                {techCounts.map(([tech, count]) => (
                  <div key={tech} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{tech}</span>
                      <span className="text-[var(--text-muted)]">{count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-pink)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-cherry)]"
                        style={{
                          width: `${Math.min(100, (count / Math.max(1, techCounts[0][1])) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </EditorialCard>
        </div>
      ) : view === 'report' ? (
        <EditorialCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-semibold">
              {scope === '2027' ? '2027 Projects Yearly Report' : 'History Projects Summary'}
            </h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white print:hidden"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Total projects: {scopedProjects.length} · Deployed/Completed:{' '}
            {scopedProjects.filter((p) => p.status === 'Completed' || p.status === 'Deployed').length}
          </p>
          <div className="space-y-3">
            {scopedProjects.map((p) => (
              <div key={p.id} className="border-b border-[var(--border-soft)] pb-3">
                <p className="font-semibold text-sm">
                  {p.title} <span className="text-xs text-[var(--accent-cherry)]">({p.status})</span>
                </p>
                {p.description && <p className="mt-1 text-xs text-[var(--text-muted)]">{p.description}</p>}
                {p.lessons && <p className="mt-1 text-xs">Lessons: {p.lessons}</p>}
              </div>
            ))}
          </div>
        </EditorialCard>
      ) : scopedProjects.length === 0 ? (
        <KindEmptyState
          title={`No ${scope === '2027' ? '2027' : 'History'} Projects Yet`}
          description="Document every AI/ML build, web app, problem statement, tech stack, screenshot, and lesson learned."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <FolderGit2 className="h-3.5 w-3.5" />
              <span>Add Project</span>
            </button>
          }
        />
      ) : (
        <div className={view === 'gallery' ? 'grid grid-cols-1 gap-4 md:grid-cols-2' : 'space-y-3'}>
          {scopedProjects.map((p) => (
            <EditorialCard key={p.id} className="flex flex-col justify-between space-y-3 p-5">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                      {p.status}
                    </span>
                    <h3 className="font-editorial mt-1.5 text-xl font-semibold">{p.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(p)}
                      className="rounded-lg border border-[var(--border-soft)] px-2.5 py-1 text-xs hover:bg-[var(--bg-pink)]"
                    >
                      Edit & Photos
                    </button>
                    {confirmDeleteId === p.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(p.id)}
                        className="rounded-lg bg-red-600 px-2 py-1 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                        aria-label="Delete project"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {(p.start_date || p.end_date) && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {p.start_date || '—'} → {p.end_date || 'Ongoing'}
                  </p>
                )}

                {p.description && <p className="text-xs text-[var(--text-plum)]">{p.description}</p>}
                {p.problem && (
                  <p className="text-xs text-[var(--text-muted)]">Problem: {p.problem}</p>
                )}

                {(p.tech_stack ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {p.tech_stack.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-[var(--bg-lilac)]/55 px-2.5 py-0.5 text-[10px] font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 border-t border-[var(--border-soft)] pt-2.5 text-xs">
                {p.github_url && (
                  <a
                    href={p.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent-cherry)] hover:underline"
                  >
                    <GitBranch className="h-3.5 w-3.5" /> GitHub
                  </a>
                )}
                {p.live_url && (
                  <a
                    href={p.live_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--accent-rose)] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                  </a>
                )}
                {(p.screenshot_paths ?? []).length > 0 && (
                  <span className="text-[var(--text-muted)]">
                    {p.screenshot_paths.length} screenshot(s)
                  </span>
                )}
              </div>
            </EditorialCard>
          ))}
        </div>
      )}

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-xs"
        >
          <div className="editorial-card soft-scrollbar max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold">Edit Project</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as ProjectStatus })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={(editing.tech_stack ?? []).join(', ')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    tech_stack: e.target.value
                      .split(',')
                      .map((x) => x.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Tech stack (comma-separated)"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="date"
                value={editing.start_date ?? ''}
                onChange={(e) => setEditing({ ...editing, start_date: e.target.value || null })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={editing.end_date ?? ''}
                onChange={(e) => setEditing({ ...editing, end_date: e.target.value || null })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="url"
                value={editing.github_url}
                onChange={(e) => setEditing({ ...editing, github_url: e.target.value })}
                placeholder="GitHub URL"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="url"
                value={editing.live_url}
                onChange={(e) => setEditing({ ...editing, live_url: e.target.value })}
                placeholder="Live URL"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
            </div>

            <textarea
              rows={2}
              value={editing.problem}
              onChange={(e) => setEditing({ ...editing, problem: e.target.value })}
              placeholder="Problem solved"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <textarea
              rows={2}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Description"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <textarea
              rows={2}
              value={editing.challenges}
              onChange={(e) => setEditing({ ...editing, challenges: e.target.value })}
              placeholder="Challenges"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <textarea
              rows={2}
              value={editing.lessons}
              onChange={(e) => setEditing({ ...editing, lessons: e.target.value })}
              placeholder="Lessons"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <textarea
              rows={2}
              value={editing.improvements}
              onChange={(e) => setEditing({ ...editing, improvements: e.target.value })}
              placeholder="Future improvements"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />

            <PrivatePhotoGallery
              paths={editing.screenshot_paths ?? []}
              folder={`projects/${editing.id}`}
              captionPrefix={editing.title}
              onChange={(paths) => setEditing({ ...editing, screenshot_paths: paths })}
            />

            <button
              type="button"
              onClick={() => void handleUpdate(editing)}
              className="w-full rounded-xl bg-[var(--accent-cherry)] py-2.5 text-xs font-semibold text-white"
            >
              Save Project
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
