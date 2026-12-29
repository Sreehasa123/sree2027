import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Microscope, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import type { ResearchEntry } from '../types/database';

export function ResearchPage() {
  const { user } = useApp();
  const [entries, setEntries] = useState<ResearchEntry[]>([]);
  const [scope, setScope] = useState<'2027' | 'history'>('2027');
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    title: '',
    conference_or_journal: '',
    venue: '',
    event_date: '',
    schedule_note: '',
    status: '',
    abstract_notes: '',
    link: '',
  });

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('research_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('event_date', { ascending: false, nullsFirst: false });
    setEntries((data as ResearchEntry[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.title.trim()) return;
    const { data } = await supabase
      .from('research_entries')
      .insert({
        user_id: user.id,
        record_scope: scope,
        title: form.title.trim(),
        conference_or_journal: form.conference_or_journal.trim(),
        venue: form.venue.trim(),
        event_date: form.event_date || null,
        schedule_note: form.schedule_note.trim(),
        status: form.status.trim(),
        abstract_notes: form.abstract_notes.trim(),
        link: form.link.trim(),
      })
      .select('*')
      .single();
    if (data) {
      setEntries((prev) => [data as ResearchEntry, ...prev]);
      setForm({
        title: '',
        conference_or_journal: '',
        venue: '',
        event_date: '',
        schedule_note: '',
        status: '',
        abstract_notes: '',
        link: '',
      });
      setShowAdd(false);
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('research_entries').delete().eq('id', id).eq('user_id', user.id);
    setEntries((prev) => prev.filter((x) => x.id !== id));
  }

  const scoped = useMemo(() => entries.filter((e) => e.record_scope === scope), [entries, scope]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Papers, Prompt Engineering &amp; Conferences
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Research Journal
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
              2027 Journal ({entries.filter((e) => e.record_scope === '2027').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('history')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                scope === 'history' ? 'bg-[var(--bg-surface)] shadow-xs' : 'text-[var(--text-muted)]'
              }`}
            >
              History ({entries.filter((e) => e.record_scope === 'history').length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Research Entry</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <EditorialCard>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Paper / research title"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              type="text"
              value={form.conference_or_journal}
              onChange={(e) => setForm((f) => ({ ...f, conference_or_journal: e.target.value }))}
              placeholder="Conference or Journal"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              placeholder="Venue / University"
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
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              placeholder="Status (Draft, Submitted, Presented, Published)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={form.link}
              onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
              placeholder="Paper / DOI link"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:col-span-2"
            />
            <textarea
              rows={3}
              value={form.abstract_notes}
              onChange={(e) => setForm((f) => ({ ...f, abstract_notes: e.target.value }))}
              placeholder="Abstract, methodology notes, literature insights..."
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />
            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Research Entry
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading research journal...</p>
      ) : scoped.length === 0 ? (
        <KindEmptyState
          title="No 2027 Research Entries Yet"
          description="Keep your paper ideas, experiments, conference submissions, and reading notes organized here."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Microscope className="h-3.5 w-3.5" />
              <span>Add Research Entry</span>
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {scoped.map((r) => (
            <EditorialCard key={r.id} className="space-y-2 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  {r.status && (
                    <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                      {r.status}
                    </span>
                  )}
                  <h3 className="font-editorial mt-1 text-xl font-semibold">{r.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(r.id)}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {[r.conference_or_journal, r.venue, r.schedule_note || r.event_date]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {r.abstract_notes && <p className="text-xs leading-relaxed">{r.abstract_notes}</p>}
              {r.link && (
                <a
                  href={r.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-cherry)] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open Link
                </a>
              )}
            </EditorialCard>
          ))}
        </div>
      )}
    </div>
  );
}
