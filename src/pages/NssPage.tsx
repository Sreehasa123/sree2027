import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FilePlus2, HeartHandshake, Plus, Printer, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { uploadPrivateMedia } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type { NssActivityRecord, NssCategory } from '../types/database';

const NSS_CATEGORIES: NssCategory[] = [
  'Village',
  'Health',
  'Technology',
  'Environment',
  'Community',
  'Event Organisation',
  'Leadership',
  'Volunteering',
  'Other',
];

export function NssPage() {
  const { user } = useApp();
  const [activities, setActivities] = useState<NssActivityRecord[]>([]);
  const [scope, setScope] = useState<'2027' | 'history'>('2027');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [reportMode, setReportMode] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<NssActivityRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    activity_date: '',
    village: '',
    category: 'Community' as NssCategory,
    objective: '',
    description: '',
    responsibilities: '',
    participants_count: '',
    team: '',
    outcomes: '',
    outcome_status: '',
    achievements: '',
    experience: '',
    lessons: '',
  });

  const loadNss = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('nss_activities')
      .select('*')
      .eq('user_id', user.id)
      .order('activity_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    setActivities((data as NssActivityRecord[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadNss();
  }, [loadNss]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.name.trim()) return;
    const { data, error } = await supabase
      .from('nss_activities')
      .insert({
        user_id: user.id,
        record_scope: scope,
        name: form.name.trim(),
        activity_date: form.activity_date || null,
        village: form.village.trim(),
        category: form.category,
        objective: form.objective.trim(),
        description: form.description.trim(),
        responsibilities: form.responsibilities.trim(),
        participants_count:
          form.participants_count === '' ? null : Number(form.participants_count),
        team: form.team.trim(),
        outcomes: form.outcomes.trim(),
        outcome_status: form.outcome_status.trim(),
        achievements: form.achievements.trim(),
        experience: form.experience.trim(),
        lessons: form.lessons.trim(),
      })
      .select('*')
      .single();
    if (!error && data) {
      setActivities((prev) => [data as NssActivityRecord, ...prev]);
      setForm({
        name: '',
        activity_date: '',
        village: '',
        category: 'Community',
        objective: '',
        description: '',
        responsibilities: '',
        participants_count: '',
        team: '',
        outcomes: '',
        outcome_status: '',
        achievements: '',
        experience: '',
        lessons: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUpdate(item: NssActivityRecord) {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('nss_activities')
      .update({
        name: item.name.trim(),
        activity_date: item.activity_date || null,
        schedule_note: item.schedule_note,
        village: item.village,
        category: item.category,
        objective: item.objective,
        description: item.description,
        responsibilities: item.responsibilities,
        participants_count: item.participants_count,
        team: item.team,
        outcomes: item.outcomes,
        outcome_status: item.outcome_status,
        achievements: item.achievements,
        experience: item.experience,
        lessons: item.lessons,
        photo_paths: item.photo_paths,
        poster_paths: item.poster_paths,
        report_paths: item.report_paths,
      })
      .eq('id', item.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (!error && data) {
      setActivities((prev) =>
        prev.map((a) => (a.id === item.id ? (data as NssActivityRecord) : a))
      );
      setEditing(null);
    }
  }

  async function handleAttachmentUpload(
    field: 'poster_paths' | 'report_paths',
    file: File
  ) {
    if (!user || !editing) return;
    const res = await uploadPrivateMedia(user.id, `nss/${editing.id}/${field}`, file);
    if (res.path) {
      setEditing({ ...editing, [field]: [...(editing[field] ?? []), res.path] });
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('nss_activities').delete().eq('id', id).eq('user_id', user.id);
    setActivities((prev) => prev.filter((a) => a.id !== id));
    setConfirmDeleteId(null);
  }

  const scoped = useMemo(
    () =>
      activities.filter(
        (a) => a.record_scope === scope && (catFilter === 'All' || a.category === catFilter)
      ),
    [activities, scope, catFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            National Service Scheme
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            MY NSS DIARIES — LEADERSHIP, SERVICE &amp; MEMORIES
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReportMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            <span>{reportMode ? 'Card View' : 'Yearly Report'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>+ ADD NEW NSS ACTIVITY</span>
          </button>
        </div>
      </div>

      {/* Scope & Category Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-[var(--bg-pink)] p-1">
          <button
            type="button"
            onClick={() => setScope('2027')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              scope === '2027' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
            }`}
          >
            2027 Diaries ({activities.filter((a) => a.record_scope === '2027').length})
          </button>
          <button
            type="button"
            onClick={() => setScope('history')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              scope === 'history' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
            }`}
          >
            History ({activities.filter((a) => a.record_scope === 'history').length})
          </button>
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
        >
          <option value="All">All Categories</option>
          {NSS_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {showAdd && (
        <EditorialCard>
          <h2 className="font-editorial mb-4 text-xl font-semibold">
            Add {scope === '2027' ? '2027' : 'History'} NSS Activity
          </h2>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Activity name"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as NssCategory }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {NSS_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={form.activity_date}
              onChange={(e) => setForm((f) => ({ ...f, activity_date: e.target.value }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.village}
              onChange={(e) => setForm((f) => ({ ...f, village: e.target.value }))}
              placeholder="Village / Venue"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={form.participants_count}
              onChange={(e) => setForm((f) => ({ ...f, participants_count: e.target.value }))}
              placeholder="Participants count"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.team}
              onChange={(e) => setForm((f) => ({ ...f, team: e.target.value }))}
              placeholder="Team members"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.objective}
              onChange={(e) => setForm((f) => ({ ...f, objective: e.target.value }))}
              placeholder="Objective"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Description"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.responsibilities}
              onChange={(e) => setForm((f) => ({ ...f, responsibilities: e.target.value }))}
              placeholder="Your responsibilities"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.outcomes}
              onChange={(e) => setForm((f) => ({ ...f, outcomes: e.target.value }))}
              placeholder="Outcomes & impact"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.experience}
              onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))}
              placeholder="Personal experience"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.lessons}
              onChange={(e) => setForm((f) => ({ ...f, lessons: e.target.value }))}
              placeholder="Lessons & achievements"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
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
                Save Activity
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading NSS diaries...</p>
      ) : reportMode ? (
        <EditorialCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-semibold">
              {scope === '2027' ? '2027 NSS Yearly Report' : 'History NSS Summary'}
            </h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white print:hidden"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Export PDF</span>
            </button>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Activities logged: {scoped.length} · Total participants recorded:{' '}
            {scoped.reduce((acc, a) => acc + (a.participants_count ?? 0), 0)}
          </p>
          <div className="space-y-3">
            {scoped.map((a) => (
              <div key={a.id} className="border-b border-[var(--border-soft)] pb-3 text-xs">
                <p className="text-sm font-semibold">
                  {a.name} ({a.category})
                </p>
                <p className="text-[var(--text-muted)]">
                  {a.activity_date || 'Date blank'} {a.village ? `· ${a.village}` : ''}{' '}
                  {a.outcome_status ? `· Status: ${a.outcome_status}` : ''}
                </p>
                {a.outcomes && <p className="mt-1">Outcomes: {a.outcomes}</p>}
              </div>
            ))}
          </div>
        </EditorialCard>
      ) : scoped.length === 0 ? (
        <KindEmptyState
          title="No 2027 NSS Activities Yet"
          description="Click + ADD NEW NSS ACTIVITY whenever you lead, volunteer, or organize a village or campus drive."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>+ ADD NEW NSS ACTIVITY</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scoped.map((act) => (
            <EditorialCard key={act.id} className="space-y-2.5 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                      {act.category}
                    </span>
                    {act.outcome_status && (
                      <span className="rounded-full bg-[var(--bg-lilac)]/65 px-2.5 py-0.5 text-[10px] font-semibold">
                        {act.outcome_status}
                      </span>
                    )}
                  </div>
                  <h3 className="font-editorial mt-1.5 text-lg font-semibold">{act.name}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(act)}
                    className="rounded-lg border border-[var(--border-soft)] px-2.5 py-1 text-xs hover:bg-[var(--bg-pink)]"
                  >
                    Edit & Media
                  </button>
                  {confirmDeleteId === act.id ? (
                    <button
                      type="button"
                      onClick={() => void handleDelete(act.id)}
                      className="rounded-lg bg-red-600 px-2 py-1 text-xs font-semibold text-white"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(act.id)}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                {act.activity_date || 'Date blank'}
                {act.village ? ` · ${act.village}` : ''}
                {act.participants_count ? ` · ${act.participants_count} participants` : ''}
              </p>
              {act.schedule_note && (
                <p className="text-xs italic text-[var(--accent-rose)]">{act.schedule_note}</p>
              )}
              {act.objective && <p className="text-xs">{act.objective}</p>}
              {act.outcomes && <p className="text-xs text-[var(--text-muted)]">Outcomes: {act.outcomes}</p>}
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
              <h2 className="font-editorial text-xl font-semibold">Edit NSS Activity</h2>
              <button type="button" onClick={() => setEditing(null)}>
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
              <input
                type="date"
                value={editing.activity_date ?? ''}
                onChange={(e) => setEditing({ ...editing, activity_date: e.target.value || null })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={editing.village}
                onChange={(e) => setEditing({ ...editing, village: e.target.value })}
                placeholder="Village"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={editing.outcome_status}
                onChange={(e) => setEditing({ ...editing, outcome_status: e.target.value })}
                placeholder="Outcome status (e.g., Completed, confirm outcome)"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                value={editing.participants_count ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    participants_count: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Participants"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
            </div>

            {(
              [
                ['objective', 'Objective'],
                ['description', 'Description'],
                ['responsibilities', 'Responsibilities'],
                ['outcomes', 'Outcomes'],
                ['achievements', 'Achievements'],
                ['experience', 'Experience'],
                ['lessons', 'Lessons'],
              ] as const
            ).map(([k, lbl]) => (
              <textarea
                key={k}
                rows={2}
                value={editing[k]}
                onChange={(e) => setEditing({ ...editing, [k]: e.target.value })}
                placeholder={lbl}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
              />
            ))}

            <div className="flex flex-wrap gap-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-pink)] px-3 py-2 font-semibold text-[var(--accent-cherry)]">
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>Add Poster ({(editing.poster_paths ?? []).length})</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleAttachmentUpload('poster_paths', f);
                  }}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-pink)] px-3 py-2 font-semibold text-[var(--accent-cherry)]">
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>Add Report ({(editing.report_paths ?? []).length})</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleAttachmentUpload('report_paths', f);
                  }}
                />
              </label>
            </div>

            <PrivatePhotoGallery
              paths={editing.photo_paths ?? []}
              folder={`nss/${editing.id}/photos`}
              captionPrefix={editing.name}
              onChange={(paths) => setEditing({ ...editing, photo_paths: paths })}
            />

            <button
              type="button"
              onClick={() => void handleUpdate(editing)}
              className="w-full rounded-xl bg-[var(--accent-cherry)] py-2.5 text-xs font-semibold text-white"
            >
              Save NSS Activity
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
