import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileCheck2, Plus, Trash2, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getSignedMediaUrl, uploadPrivateMedia } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import type { HackathonRecord } from '../types/database';

export function HackathonsPage() {
  const { user } = useApp();
  const [items, setItems] = useState<HackathonRecord[]>([]);
  const [certUrls, setCertUrls] = useState<Record<string, string>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    event_date: '',
    team: '',
    problem: '',
    submission_url: '',
    techInput: '',
    position: '',
    prize: '',
    experience: '',
    lessons: '',
  });

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('hackathons')
      .select('*')
      .eq('user_id', user.id)
      .order('event_date', { ascending: false, nullsFirst: false });
    const list = (data as HackathonRecord[] | null) ?? [];
    setItems(list);
    setLoading(false);

    const urls: Record<string, string> = {};
    for (const h of list) {
      if (h.certificate_path) {
        const signed = await getSignedMediaUrl(h.certificate_path);
        if (signed) urls[h.id] = signed;
      }
    }
    setCertUrls(urls);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.name.trim()) return;
    const { data } = await supabase
      .from('hackathons')
      .insert({
        user_id: user.id,
        name: form.name.trim(),
        event_date: form.event_date || null,
        team: form.team.trim(),
        problem: form.problem.trim(),
        submission_url: form.submission_url.trim(),
        tech_stack: form.techInput.split(',').map((s) => s.trim()).filter(Boolean),
        position: form.position.trim(),
        prize: form.prize.trim(),
        experience: form.experience.trim(),
        lessons: form.lessons.trim(),
      })
      .select('*')
      .single();
    if (data) {
      setItems((prev) => [data as HackathonRecord, ...prev]);
      setForm({
        name: '',
        event_date: '',
        team: '',
        problem: '',
        submission_url: '',
        techInput: '',
        position: '',
        prize: '',
        experience: '',
        lessons: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUploadCert(item: HackathonRecord, file: File) {
    if (!supabase || !user) return;
    const res = await uploadPrivateMedia(user.id, `hackathons/${item.id}`, file);
    if (res.path) {
      await supabase
        .from('hackathons')
        .update({ certificate_path: res.path })
        .eq('id', item.id)
        .eq('user_id', user.id);
      const signed = await getSignedMediaUrl(res.path);
      if (signed) setCertUrls((prev) => ({ ...prev, [item.id]: signed }));
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('hackathons').delete().eq('id', id).eq('user_id', user.id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            24-Hour Sprints, Prototypes & Teamwork
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Hackathons
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Hackathon</span>
        </button>
      </div>

      {showAdd && (
        <EditorialCard>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Hackathon name"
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
              value={form.team}
              onChange={(e) => setForm((f) => ({ ...f, team: e.target.value }))}
              placeholder="Team members"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={form.submission_url}
              onChange={(e) => setForm((f) => ({ ...f, submission_url: e.target.value }))}
              placeholder="Submission URL (Devpost / GitHub)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={form.techInput}
              onChange={(e) => setForm((f) => ({ ...f, techInput: e.target.value }))}
              placeholder="Tech stack (comma-separated)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={form.position}
                onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
                placeholder="Position / Rank"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={form.prize}
                onChange={(e) => setForm((f) => ({ ...f, prize: e.target.value }))}
                placeholder="Prize (if any)"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={form.problem}
              onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))}
              placeholder="Problem statement"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />
            <textarea
              rows={2}
              value={form.experience}
              onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))}
              placeholder="Experience"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <textarea
              rows={2}
              value={form.lessons}
              onChange={(e) => setForm((f) => ({ ...f, lessons: e.target.value }))}
              placeholder="Lessons learned"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs"
            />
            <div className="flex justify-end sm:col-span-2">
              <button
                type="submit"
                className="rounded-xl bg-[var(--accent-cherry)] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Hackathon
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading hackathons...</p>
      ) : items.length === 0 ? (
        <KindEmptyState
          title="No Hackathons Logged Yet"
          description="Record your 2027 hackathons — team, problem statement, submission link, rank, certificate, and lessons."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>Add First Hackathon</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((h) => (
            <EditorialCard key={h.id} className="space-y-2.5 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  {h.position && (
                    <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                      {h.position} {h.prize ? `· ${h.prize}` : ''}
                    </span>
                  )}
                  <h3 className="font-editorial mt-1 text-xl font-semibold">{h.name}</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {h.event_date || 'Date blank'} {h.team ? `· Team: ${h.team}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(h.id)}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {h.problem && <p className="text-xs">{h.problem}</p>}
              {(h.tech_stack ?? []).length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {h.tech_stack.map((t) => (
                    <span key={t} className="rounded-full bg-[var(--bg-lilac)]/55 px-2.5 py-0.5 text-[10px]">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {h.lessons && <p className="text-xs text-[var(--text-muted)]">Lessons: {h.lessons}</p>}
              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-soft)] pt-2 text-xs">
                {h.submission_url && (
                  <a href={h.submission_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--accent-cherry)] hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" /> Submission
                  </a>
                )}
                {certUrls[h.id] && (
                  <a href={certUrls[h.id]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--accent-rose)] hover:underline">
                    <FileCheck2 className="h-3.5 w-3.5" /> View Certificate
                  </a>
                )}
                <label className="cursor-pointer rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-cherry)]">
                  <span>{certUrls[h.id] ? 'Replace Certificate' : 'Upload Certificate'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadCert(h, f);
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
