import React, { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Circle, ImagePlus, Plus, Trash2, Unlock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { getSignedMediaUrl, uploadPrivateMedia } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { EditorialCard, ProgressRing } from '../components/ui/EditorialPrimitives';
import type { LifeUnlockedItem } from '../types/database';

export function LifeUnlockedPage() {
  const { user } = useApp();
  const todayIso = useMemo(() => getIstSnapshot().dateIso, []);
  const [items, setItems] = useState<LifeUnlockedItem[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'pending'>('all');

  const loadItems = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('life_unlocked')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    const list = (data as LifeUnlockedItem[] | null) ?? [];
    setItems(list);
    setLoading(false);

    const urls: Record<string, string> = {};
    for (const item of list) {
      if (item.photo_path) {
        const signed = await getSignedMediaUrl(item.photo_path);
        if (signed) urls[item.id] = signed;
      }
    }
    setPhotoUrls(urls);
  }, [user]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  async function toggleUnlock(item: LifeUnlockedItem) {
    if (!supabase || !user) return;
    const nextUnlocked = !item.is_unlocked;
    const { data } = await supabase
      .from('life_unlocked')
      .update({
        is_unlocked: nextUnlocked,
        unlocked_date: nextUnlocked ? item.unlocked_date || todayIso : null,
      })
      .eq('id', item.id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (data) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? (data as LifeUnlockedItem) : x)));
      if (nextUnlocked) {
        void confetti({ particleCount: 75, spread: 75, origin: { y: 0.65 } });
      }
    }
  }

  async function updateItem(id: string, patch: Partial<LifeUnlockedItem>) {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('life_unlocked')
      .update(patch)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (data) {
      setItems((prev) => prev.map((x) => (x.id === id ? (data as LifeUnlockedItem) : x)));
    }
  }

  async function handlePhotoUpload(item: LifeUnlockedItem, file: File) {
    if (!user) return;
    const res = await uploadPrivateMedia(user.id, `life-unlocked/${item.id}`, file);
    if (res.path) {
      await updateItem(item.id, { photo_path: res.path });
      const signed = await getSignedMediaUrl(res.path);
      if (signed) setPhotoUrls((prev) => ({ ...prev, [item.id]: signed }));
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newTitle.trim()) return;
    const { data } = await supabase
      .from('life_unlocked')
      .insert({
        user_id: user.id,
        title: newTitle.trim(),
        is_unlocked: false,
        sort_order: items.length + 1,
      })
      .select('*')
      .single();
    if (data) {
      setItems((prev) => [...prev, data as LifeUnlockedItem]);
      setNewTitle('');
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('life_unlocked').delete().eq('id', id).eq('user_id', user.id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  const unlockedCount = items.filter((i) => i.is_unlocked).length;
  const pct = items.length ? Math.round((unlockedCount / items.length) * 100) : 0;

  const visible = items.filter((i) => {
    if (filter === 'unlocked') return i.is_unlocked;
    if (filter === 'pending') return !i.is_unlocked;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Firsts, Milestones & Independence
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Life Unlocked
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Every box starts unticked — celebrate real milestones with dates and photos as they happen.
          </p>
        </div>

        <EditorialCard variant="pink" className="flex items-center gap-4 px-5 py-3">
          <ProgressRing percentage={pct} size={64} strokeWidth={6} />
          <div className="text-xs">
            <p className="font-semibold text-[var(--text-plum)]">
              {unlockedCount} of {items.length} Unlocked
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">Editable checklist</p>
          </div>
        </EditorialCard>
      </div>

      <EditorialCard className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex gap-1.5">
          {[
            { id: 'all', label: `All (${items.length})` },
            { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
            { id: 'pending', label: `Waiting (${items.length - unlockedCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as 'all' | 'unlocked' | 'pending')}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filter === f.id
                  ? 'bg-[var(--accent-cherry)] text-white'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddMilestone} className="flex flex-1 gap-2 sm:max-w-sm">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add another milestone..."
            className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-cherry)] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>
      </EditorialCard>

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading milestones...</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <EditorialCard
              key={item.id}
              variant={item.is_unlocked ? 'pink' : 'surface'}
              className="flex flex-col justify-between space-y-3 p-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleUnlock(item)}
                    className="flex flex-1 items-start gap-2.5 text-left"
                  >
                    {item.is_unlocked ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cherry)]" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-rose)]" />
                    )}
                    <span
                      className={`text-sm font-semibold ${
                        item.is_unlocked ? 'text-[var(--accent-cherry)]' : 'text-[var(--text-plum)]'
                      }`}
                    >
                      {item.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {photoUrls[item.id] && (
                  <img
                    src={photoUrls[item.id]}
                    alt={item.title}
                    className="h-36 w-full rounded-xl object-cover"
                  />
                )}

                <input
                  type="text"
                  defaultValue={item.notes}
                  onBlur={(e) => {
                    if (e.target.value !== item.notes) {
                      void updateItem(item.id, { notes: e.target.value });
                    }
                  }}
                  placeholder="Add a memory or note..."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-2.5">
                <input
                  type="date"
                  value={item.unlocked_date ?? ''}
                  onChange={(e) =>
                    void updateItem(item.id, {
                      unlocked_date: e.target.value || null,
                      is_unlocked: Boolean(e.target.value) || item.is_unlocked,
                    })
                  }
                  className="rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px]"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-plum)] hover:bg-[var(--bg-pink)]">
                  <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-cherry)]" />
                  <span>{photoUrls[item.id] ? 'Change Photo' : 'Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handlePhotoUpload(item, f);
                    }}
                  />
                </label>
              </div>
            </EditorialCard>
          ))}
        </div>
      )}

      {items.length === 0 && !loading && (
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Unlock className="h-4 w-4" />
          <span>Add your own milestones above.</span>
        </div>
      )}
    </div>
  );
}
