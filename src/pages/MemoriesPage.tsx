import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Images, Plus, Smile, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type { MemoryCategory, MemoryRecord } from '../types/database';

const MEMORY_CATEGORIES: Array<{ id: MemoryCategory; label: string }> = [
  { id: 'smile', label: 'Things That Made Me Smile' },
  { id: 'friends', label: 'Friends' },
  { id: 'family', label: 'Family' },
  { id: 'college', label: 'College' },
  { id: 'dance', label: 'Dance' },
  { id: 'travel', label: 'Travel' },
  { id: 'special_days', label: 'Special Days' },
];

export function MemoriesPage() {
  const { user } = useApp();
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [scope, setScope] = useState<'2027' | 'history'>('2027');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<MemoryRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    category: 'smile' as MemoryCategory,
    title: '',
    memory_date: '',
    outfit: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('memories')
      .select('*')
      .eq('user_id', user.id)
      .order('memory_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    setMemories((data as MemoryRecord[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.title.trim()) return;
    const { data } = await supabase
      .from('memories')
      .insert({
        user_id: user.id,
        record_scope: scope,
        category: form.category,
        title: form.title.trim(),
        memory_date: form.memory_date || null,
        outfit: form.outfit.trim(),
        notes: form.notes.trim(),
      })
      .select('*')
      .single();
    if (data) {
      setMemories((prev) => [data as MemoryRecord, ...prev]);
      setForm({ category: 'smile', title: '', memory_date: '', outfit: '', notes: '' });
      setShowAdd(false);
    }
  }

  async function handleUpdate(mem: MemoryRecord) {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('memories')
      .update({
        category: mem.category,
        title: mem.title.trim(),
        memory_date: mem.memory_date || null,
        outfit: mem.outfit,
        notes: mem.notes,
        photo_paths: mem.photo_paths,
      })
      .eq('id', mem.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (data) {
      setMemories((prev) => prev.map((m) => (m.id === mem.id ? (data as MemoryRecord) : m)));
      setEditing(null);
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('memories').delete().eq('id', id).eq('user_id', user.id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }

  const visible = useMemo(
    () =>
      memories.filter(
        (m) => m.record_scope === scope && (catFilter === 'All' || m.category === catFilter)
      ),
    [memories, scope, catFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Polaroids, Outfits, Dance &amp; Little Joys
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Memories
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
              2027 ({memories.filter((m) => m.record_scope === '2027').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('history')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                scope === 'history' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
              }`}
            >
              History ({memories.filter((m) => m.record_scope === 'history').length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save Memory</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCatFilter('All')}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            catFilter === 'All'
              ? 'bg-[var(--accent-cherry)] text-white'
              : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
          }`}
        >
          All
        </button>
        {MEMORY_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCatFilter(c.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              catFilter === c.id
                ? 'bg-[var(--accent-cherry)] text-white'
                : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {showAdd && (
        <EditorialCard>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as MemoryCategory }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {MEMORY_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Memory title"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={form.memory_date}
              onChange={(e) => setForm((f) => ({ ...f, memory_date: e.target.value }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.outfit}
              onChange={(e) => setForm((f) => ({ ...f, outfit: e.target.value }))}
              placeholder="Outfit / aesthetic note (optional)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Story, feeling, or quote from that day..."
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />
            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Memory
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading memories...</p>
      ) : visible.length === 0 ? (
        <KindEmptyState
          title="A Soft Polaroid Box Waiting for 2027"
          description="Save moments with friends, family, college fests, dance performances, outfits, and things that made you smile."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Images className="h-3.5 w-3.5" />
              <span>Add Memory</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((m) => (
            <EditorialCard key={m.id} className="space-y-2 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                    <Smile className="h-3 w-3" />
                    <span>{MEMORY_CATEGORIES.find((c) => c.id === m.category)?.label ?? m.category}</span>
                  </span>
                  <h3 className="font-editorial mt-1.5 text-lg font-semibold">{m.title}</h3>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(m)}
                    className="rounded-lg border border-[var(--border-soft)] px-2.5 py-1 text-xs"
                  >
                    Photos & Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(m.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {m.memory_date && <p className="text-[11px] text-[var(--text-muted)]">{m.memory_date}</p>}
              {m.outfit && <p className="text-xs text-[var(--accent-rose)]">Outfit: {m.outfit}</p>}
              {m.notes && <p className="font-handwritten text-xl text-[var(--text-plum)]">{m.notes}</p>}
            </EditorialCard>
          ))}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-xs">
          <div className="editorial-card soft-scrollbar max-h-[90vh] w-full max-w-2xl space-y-3 overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold">Edit Memory & Polaroids</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={editing.memory_date ?? ''}
                onChange={(e) => setEditing({ ...editing, memory_date: e.target.value || null })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={editing.outfit}
                onChange={(e) => setEditing({ ...editing, outfit: e.target.value })}
                placeholder="Outfit"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
            </div>
            <textarea
              rows={3}
              value={editing.notes}
              onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <PrivatePhotoGallery
              paths={editing.photo_paths ?? []}
              folder={`memories/${editing.id}`}
              captionPrefix={editing.title}
              onChange={(paths) => setEditing({ ...editing, photo_paths: paths })}
            />
            <button
              type="button"
              onClick={() => void handleUpdate(editing)}
              className="w-full rounded-xl bg-[var(--accent-cherry)] py-2.5 text-xs font-semibold text-white"
            >
              Save Memory
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
