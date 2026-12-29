import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, ExternalLink, FileCheck2, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getSignedMediaUrl, uploadPrivateMedia } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import type { AchievementCategory, AchievementRecord } from '../types/database';

const CATEGORIES: Array<{ id: AchievementCategory; label: string }> = [
  { id: 'talk', label: 'Talks' },
  { id: 'publication', label: 'Publications' },
  { id: 'competition', label: 'Competitions' },
  { id: 'award', label: 'Awards' },
  { id: 'certification', label: 'Certifications' },
  { id: 'milestone', label: 'Milestones' },
  { id: 'college_event', label: 'College Events' },
];

export function AchievementsPage() {
  const { user } = useApp();
  const [items, setItems] = useState<AchievementRecord[]>([]);
  const [certUrls, setCertUrls] = useState<Record<string, string>>({});
  const [scope, setScope] = useState<'2027' | 'history'>('2027');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    category: 'milestone' as AchievementCategory,
    title: '',
    venue_or_issuer: '',
    achieved_date: '',
    details: '',
    link: '',
  });

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('achievements')
      .select('*')
      .eq('user_id', user.id)
      .order('achieved_date', { ascending: false, nullsFirst: false });
    const list = (data as AchievementRecord[] | null) ?? [];
    setItems(list);
    setLoading(false);

    const urls: Record<string, string> = {};
    for (const a of list) {
      if (a.certificate_path) {
        const signed = await getSignedMediaUrl(a.certificate_path);
        if (signed) urls[a.id] = signed;
      }
    }
    setCertUrls(urls);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.title.trim()) return;
    const { data } = await supabase
      .from('achievements')
      .insert({
        user_id: user.id,
        record_scope: scope,
        category: form.category,
        title: form.title.trim(),
        venue_or_issuer: form.venue_or_issuer.trim(),
        achieved_date: form.achieved_date || null,
        details: form.details.trim(),
        link: form.link.trim(),
      })
      .select('*')
      .single();
    if (data) {
      setItems((prev) => [data as AchievementRecord, ...prev]);
      setForm({
        category: 'milestone',
        title: '',
        venue_or_issuer: '',
        achieved_date: '',
        details: '',
        link: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUploadCert(item: AchievementRecord, file: File) {
    if (!supabase || !user) return;
    const res = await uploadPrivateMedia(user.id, `achievements/${item.id}`, file);
    if (res.path) {
      await supabase
        .from('achievements')
        .update({ certificate_path: res.path })
        .eq('id', item.id)
        .eq('user_id', user.id);
      const signed = await getSignedMediaUrl(res.path);
      if (signed) setCertUrls((prev) => ({ ...prev, [item.id]: signed }));
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('achievements').delete().eq('id', id).eq('user_id', user.id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  const visible = useMemo(
    () =>
      items.filter(
        (i) => i.record_scope === scope && (catFilter === 'All' || i.category === catFilter)
      ),
    [items, scope, catFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Talks, Certificates, Awards &amp; College Events
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Achievement Wall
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
              2027 ({items.filter((i) => i.record_scope === '2027').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('history')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                scope === 'history' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
              }`}
            >
              History ({items.filter((i) => i.record_scope === 'history').length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Achievement</span>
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
        {CATEGORIES.map((c) => (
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
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as AchievementCategory }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {CATEGORIES.map((c) => (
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
              placeholder="Title"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.venue_or_issuer}
              onChange={(e) => setForm((f) => ({ ...f, venue_or_issuer: e.target.value }))}
              placeholder="Issuer / Venue / Event"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="date"
              value={form.achieved_date}
              onChange={(e) => setForm((f) => ({ ...f, achieved_date: e.target.value }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={form.link}
              onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
              placeholder="Credential / Link"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <textarea
              rows={2}
              value={form.details}
              onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
              placeholder="Details / takeaway"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />
            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Achievement
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading achievement wall...</p>
      ) : visible.length === 0 ? (
        <KindEmptyState
          title="Achievement Wall Ready"
          description="Pin your talks, publications, competitions, awards, certifications, milestones, and college events here."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Add Achievement</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((a) => (
            <EditorialCard key={a.id} className="space-y-2 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--accent-cherry)]">
                    {CATEGORIES.find((c) => c.id === a.category)?.label ?? a.category}
                  </span>
                  <h3 className="font-editorial mt-1.5 text-lg font-semibold">{a.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(a.id)}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {a.venue_or_issuer} {a.achieved_date ? `· ${a.achieved_date}` : ''}
              </p>
              {a.details && <p className="text-xs">{a.details}</p>}
              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-soft)] pt-2 text-xs">
                {a.link && (
                  <a href={a.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--accent-cherry)] hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" /> Link
                  </a>
                )}
                {certUrls[a.id] && (
                  <a href={certUrls[a.id]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--accent-rose)] hover:underline">
                    <FileCheck2 className="h-3.5 w-3.5" /> Certificate
                  </a>
                )}
                <label className="cursor-pointer rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-cherry)]">
                  <span>{certUrls[a.id] ? 'Replace Certificate' : 'Upload Certificate'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadCert(a, f);
                    }}
                  />
                </label>
              </div>
            </EditorialCard>
          ))}
        </div>
      )}
    </div>
  );
}
