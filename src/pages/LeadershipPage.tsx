import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type { LeadershipRecord } from '../types/database';

export function LeadershipPage() {
  const { user } = useApp();
  const [records, setRecords] = useState<LeadershipRecord[]>([]);
  const [scope, setScope] = useState<'2027' | 'history'>('2027');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<LeadershipRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    role_title: '',
    event_name: '',
    event_date: '',
    responsibilities: '',
    participants: '',
    collaborations: '',
    challenges: '',
    lessons: '',
    achievements: '',
  });

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('leadership_records')
      .select('*')
      .eq('user_id', user.id)
      .order('event_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    setRecords((data as LeadershipRecord[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.role_title.trim()) return;
    const { data } = await supabase
      .from('leadership_records')
      .insert({
        user_id: user.id,
        record_scope: scope,
        role_title: form.role_title.trim(),
        event_name: form.event_name.trim(),
        event_date: form.event_date || null,
        responsibilities: form.responsibilities.trim(),
        participants: form.participants.trim(),
        collaborations: form.collaborations.trim(),
        challenges: form.challenges.trim(),
        lessons: form.lessons.trim(),
        achievements: form.achievements.trim(),
      })
      .select('*')
      .single();
    if (data) {
      setRecords((prev) => [data as LeadershipRecord, ...prev]);
      setForm({
        role_title: '',
        event_name: '',
        event_date: '',
        responsibilities: '',
        participants: '',
        collaborations: '',
        challenges: '',
        lessons: '',
        achievements: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUpdate(rec: LeadershipRecord) {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('leadership_records')
      .update({
        role_title: rec.role_title.trim(),
        event_name: rec.event_name,
        event_date: rec.event_date || null,
        responsibilities: rec.responsibilities,
        participants: rec.participants,
        collaborations: rec.collaborations,
        challenges: rec.challenges,
        lessons: rec.lessons,
        achievements: rec.achievements,
        photo_paths: rec.photo_paths,
      })
      .eq('id', rec.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (data) {
      setRecords((prev) => prev.map((r) => (r.id === rec.id ? (data as LeadershipRecord) : r)));
      setEditing(null);
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('leadership_records').delete().eq('id', id).eq('user_id', user.id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  const scoped = useMemo(() => records.filter((r) => r.record_scope === scope), [records, scope]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Organizing, Clubs & Campus Teams
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Leadership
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
              2027 ({records.filter((r) => r.record_scope === '2027').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('history')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                scope === 'history' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
              }`}
            >
              History ({records.filter((r) => r.record_scope === 'history').length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Leadership Role / Event</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <EditorialCard>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              value={form.role_title}
              onChange={(e) => setForm((f) => ({ ...f, role_title: e.target.value }))}
              placeholder="Role title (e.g., ACSE Chief Organizer)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.event_name}
              onChange={(e) => setForm((f) => ({ ...f, event_name: e.target.value }))}
              placeholder="Event name (optional)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={form.event_date}
              onChange={(e) => setForm((f) => ({ ...f, event_date: e.target.value }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.participants}
              onChange={(e) => setForm((f) => ({ ...f, participants: e.target.value }))}
              placeholder="Participants / reach"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={form.responsibilities}
              onChange={(e) => setForm((f) => ({ ...f, responsibilities: e.target.value }))}
              placeholder="Responsibilities"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.collaborations}
              onChange={(e) => setForm((f) => ({ ...f, collaborations: e.target.value }))}
              placeholder="Collaborations"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.challenges}
              onChange={(e) => setForm((f) => ({ ...f, challenges: e.target.value }))}
              placeholder="Challenges"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.lessons}
              onChange={(e) => setForm((f) => ({ ...f, lessons: e.target.value }))}
              placeholder="Lessons & achievements"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Record
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading leadership records...</p>
      ) : scoped.length === 0 ? (
        <KindEmptyState
          title="No 2027 Leadership Records Yet"
          description="Log every event you lead, organize, or coordinate across clubs, departments, and NSS."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Add Leadership Record</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scoped.map((rec) => (
            <EditorialCard key={rec.id} className="space-y-2 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-editorial text-lg font-semibold">{rec.role_title}</h3>
                  {rec.event_name && <p className="text-xs font-medium text-[var(--accent-cherry)]">{rec.event_name}</p>}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(rec)}
                    className="rounded-lg border border-[var(--border-soft)] px-2.5 py-1 text-xs"
                  >
                    Edit & Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(rec.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {rec.event_date && <p className="text-[11px] text-[var(--text-muted)]">{rec.event_date}</p>}
              {rec.responsibilities && <p className="text-xs">{rec.responsibilities}</p>}
              {rec.achievements && <p className="text-xs text-[var(--text-muted)]">Achievements: {rec.achievements}</p>}
            </EditorialCard>
          ))}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-xs">
          <div className="editorial-card soft-scrollbar max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold">Edit Leadership Record</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={editing.role_title}
              onChange={(e) => setEditing({ ...editing, role_title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={editing.event_name}
              onChange={(e) => setEditing({ ...editing, event_name: e.target.value })}
              placeholder="Event name"
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={editing.event_date ?? ''}
              onChange={(e) => setEditing({ ...editing, event_date: e.target.value || null })}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            {(
              [
                ['responsibilities', 'Responsibilities'],
                ['participants', 'Participants'],
                ['collaborations', 'Collaborations'],
                ['challenges', 'Challenges'],
                ['lessons', 'Lessons'],
                ['achievements', 'Achievements'],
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
            <PrivatePhotoGallery
              paths={editing.photo_paths ?? []}
              folder={`leadership/${editing.id}`}
              captionPrefix={editing.role_title}
              onChange={(paths) => setEditing({ ...editing, photo_paths: paths })}
            />
            <button
              type="button"
              onClick={() => void handleUpdate(editing)}
              className="w-full rounded-xl bg-[var(--accent-cherry)] py-2.5 text-xs font-semibold text-white"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
