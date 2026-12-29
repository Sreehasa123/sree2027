import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, Briefcase, CheckCircle2, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { supabase } from '../lib/supabase';
import { EditorialCard, KindEmptyState } from '../components/ui/EditorialPrimitives';
import type { CareerApplication, CareerStatus, Reminder } from '../types/database';

const CAREER_STATUSES: CareerStatus[] = [
  'Interested',
  'Preparing',
  'Applied',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
  'No Response',
];

export function CareerPage() {
  const { user } = useApp();
  const todayIso = useMemo(() => getIstSnapshot().dateIso, []);

  const [apps, setApps] = useState<CareerApplication[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<CareerApplication | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const [form, setForm] = useState({
    company: '',
    role: '',
    link: '',
    applied_date: '',
    deadline_date: '',
    follow_up_date: '',
    assessment_date: '',
    interview_date: '',
    status: 'Interested' as CareerStatus,
    result: '',
    notes: '',
  });

  const loadCareer = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const [appRes, remRes] = await Promise.all([
      supabase
        .from('career_applications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('reminders')
        .select('*')
        .eq('user_id', user.id)
        .eq('source_module', 'career')
        .eq('is_completed', false)
        .order('due_date', { ascending: true }),
    ]);
    setApps((appRes.data as CareerApplication[] | null) ?? []);
    setReminders((remRes.data as Reminder[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadCareer();
  }, [loadCareer]);

  async function syncFollowUpReminder(app: CareerApplication) {
    if (!supabase || !user || !app.follow_up_date) return;
    const title = `You applied for ${app.role} at ${app.company}${
      app.applied_date ? ` on ${app.applied_date}` : ''
    } — follow up today`;
    const { data: existing } = await supabase
      .from('reminders')
      .select('id')
      .eq('user_id', user.id)
      .eq('source_module', 'career')
      .eq('source_id', app.id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('reminders')
        .update({ title, due_date: app.follow_up_date, is_completed: false })
        .eq('id', existing.id);
    } else {
      await supabase.from('reminders').insert({
        user_id: user.id,
        title,
        due_date: app.follow_up_date,
        source_module: 'career',
        source_id: app.id,
        browser_notify: notifPermission === 'granted',
      });
    }
  }

  async function handleAddApp(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !form.company.trim() || !form.role.trim()) return;
    const { data, error } = await supabase
      .from('career_applications')
      .insert({
        user_id: user.id,
        company: form.company.trim(),
        role: form.role.trim(),
        link: form.link.trim(),
        applied_date: form.applied_date || null,
        deadline_date: form.deadline_date || null,
        follow_up_date: form.follow_up_date || null,
        assessment_date: form.assessment_date || null,
        interview_date: form.interview_date || null,
        status: form.status,
        result: form.result.trim(),
        notes: form.notes.trim(),
      })
      .select('*')
      .single();

    if (!error && data) {
      const created = data as CareerApplication;
      await syncFollowUpReminder(created);
      await loadCareer();
      setForm({
        company: '',
        role: '',
        link: '',
        applied_date: '',
        deadline_date: '',
        follow_up_date: '',
        assessment_date: '',
        interview_date: '',
        status: 'Interested',
        result: '',
        notes: '',
      });
      setShowAdd(false);
    }
  }

  async function handleUpdateApp(app: CareerApplication) {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('career_applications')
      .update({
        company: app.company.trim(),
        role: app.role.trim(),
        link: app.link.trim(),
        applied_date: app.applied_date || null,
        deadline_date: app.deadline_date || null,
        follow_up_date: app.follow_up_date || null,
        assessment_date: app.assessment_date || null,
        interview_date: app.interview_date || null,
        status: app.status,
        result: app.result.trim(),
        notes: app.notes.trim(),
      })
      .eq('id', app.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (!error && data) {
      await syncFollowUpReminder(data as CareerApplication);
      await loadCareer();
      setEditing(null);
    }
  }

  async function handleCompleteReminder(rem: Reminder) {
    if (!supabase || !user) return;
    await supabase
      .from('reminders')
      .update({ is_completed: true, completed_at: new Date().toISOString() })
      .eq('id', rem.id)
      .eq('user_id', user.id);
    setReminders((prev) => prev.filter((r) => r.id !== rem.id));
  }

  async function handleDeleteApp(id: string) {
    if (!supabase || !user) return;
    await supabase.from('career_applications').delete().eq('id', id).eq('user_id', user.id);
    await supabase
      .from('reminders')
      .delete()
      .eq('user_id', user.id)
      .eq('source_module', 'career')
      .eq('source_id', id);
    setApps((prev) => prev.filter((a) => a.id !== id));
    setReminders((prev) => prev.filter((r) => r.source_id !== id));
    setConfirmDeleteId(null);
  }

  async function requestBrowserNotifications() {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      const dueToday = reminders.filter((r) => r.due_date <= todayIso);
      if (dueToday.length > 0) {
        new Notification('MY 2027 Career Reminder', { body: dueToday[0].title });
      }
    }
  }

  const dueOrUpcoming = reminders.filter((r) => r.due_date <= todayIso || r.due_date >= todayIso);
  const filtered =
    filterStatus === 'All' ? apps : apps.filter((a) => a.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Internships & Placements
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Career Applications
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notifPermission !== 'unsupported' && notifPermission !== 'granted' && (
            <button
              type="button"
              onClick={() => void requestBrowserNotifications()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-plum)] hover:bg-[var(--bg-pink)]"
            >
              <BellRing className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
              <span>Enable Browser Reminders</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {/* Follow-Up & Date Reminders */}
      {dueOrUpcoming.length > 0 && (
        <EditorialCard variant="pink" className="space-y-2.5 p-5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--accent-cherry)]" />
            <h2 className="font-editorial text-lg font-semibold">Date-Based Follow-Up Reminders</h2>
          </div>
          {dueOrUpcoming.map((rem) => (
            <div
              key={rem.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
            >
              <div>
                <p className="font-semibold text-[var(--text-plum)]">{rem.title}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Follow-up date: {rem.due_date} {rem.due_date <= todayIso ? '· Due!' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCompleteReminder(rem)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-pink)] px-3 py-1 text-xs font-semibold text-[var(--accent-cherry)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Complete</span>
              </button>
            </div>
          ))}
        </EditorialCard>
      )}

      {showAdd && (
        <EditorialCard>
          <h2 className="font-editorial mb-4 text-xl font-semibold">New Career Opportunity</h2>
          <form onSubmit={handleAddApp} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              type="text"
              value={form.company}
              onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              placeholder="Company"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              required
              type="text"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              placeholder="Role (e.g., AI/ML Intern)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={form.link}
              onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
              placeholder="Application link"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as CareerStatus }))}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            >
              {CAREER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <DateField label="Applied Date" value={form.applied_date} onChange={(v) => setForm((f) => ({ ...f, applied_date: v }))} />
            <DateField label="Deadline" value={form.deadline_date} onChange={(v) => setForm((f) => ({ ...f, deadline_date: v }))} />
            <DateField label="Follow-Up Date" value={form.follow_up_date} onChange={(v) => setForm((f) => ({ ...f, follow_up_date: v }))} />
            <DateField label="Assessment Date" value={form.assessment_date} onChange={(v) => setForm((f) => ({ ...f, assessment_date: v }))} />
            <DateField label="Interview Date" value={form.interview_date} onChange={(v) => setForm((f) => ({ ...f, interview_date: v }))} />

            <input
              type="text"
              value={form.result}
              onChange={(e) => setForm((f) => ({ ...f, result: e.target.value }))}
              placeholder="Result / outcome"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Notes, referral contact, prep checklist..."
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-xs sm:col-span-2"
            />

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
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
                Save Application
              </button>
            </div>
          </form>
        </EditorialCard>
      )}

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {['All', ...CAREER_STATUSES].map((s) => {
          const count = s === 'All' ? apps.length : apps.filter((a) => a.status === s).length;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setFilterStatus(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filterStatus === s
                  ? 'bg-[var(--accent-cherry)] text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
              }`}
            >
              {s} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading applications...</p>
      ) : filtered.length === 0 ? (
        <KindEmptyState
          title="No Career Applications Logged Yet"
          description="Track roles, deadlines, follow-up dates, assessments, and interviews in one calm pipeline."
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Add First Application</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((app) => (
            <EditorialCard key={app.id} className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-[var(--bg-pink)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-cherry)]">
                    {app.status}
                  </span>
                  <div className="mt-1.5 flex items-center gap-2">
                    <h3 className="font-editorial text-xl font-semibold">
                      {app.company} — {app.role}
                    </h3>
                    {app.link && (
                      <a
                        href={app.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--accent-rose)] hover:text-[var(--accent-cherry)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(app)}
                    className="rounded-lg border border-[var(--border-soft)] px-2.5 py-1 text-xs"
                  >
                    Edit
                  </button>
                  {confirmDeleteId === app.id ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteApp(app.id)}
                      className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(app.id)}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600"
                      aria-label="Delete application"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[var(--text-muted)]">
                {app.applied_date && <span>Applied: {app.applied_date}</span>}
                {app.deadline_date && <span>Deadline: {app.deadline_date}</span>}
                {app.follow_up_date && <span>Follow-up: {app.follow_up_date}</span>}
                {app.assessment_date && <span>Assessment: {app.assessment_date}</span>}
                {app.interview_date && <span>Interview: {app.interview_date}</span>}
                {app.result && <span>Result: {app.result}</span>}
              </div>

              {app.notes && <p className="text-xs text-[var(--text-plum)]">{app.notes}</p>}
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
          <div className="editorial-card soft-scrollbar max-h-[88vh] w-full max-w-lg space-y-3 overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-semibold">Edit Application</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={editing.company}
                onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as CareerStatus })}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                {CAREER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={editing.result}
                onChange={(e) => setEditing({ ...editing, result: e.target.value })}
                placeholder="Result"
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              />
              <DateField label="Applied" value={editing.applied_date ?? ''} onChange={(v) => setEditing({ ...editing, applied_date: v || null })} />
              <DateField label="Deadline" value={editing.deadline_date ?? ''} onChange={(v) => setEditing({ ...editing, deadline_date: v || null })} />
              <DateField label="Follow-Up" value={editing.follow_up_date ?? ''} onChange={(v) => setEditing({ ...editing, follow_up_date: v || null })} />
              <DateField label="Assessment" value={editing.assessment_date ?? ''} onChange={(v) => setEditing({ ...editing, assessment_date: v || null })} />
              <DateField label="Interview" value={editing.interview_date ?? ''} onChange={(v) => setEditing({ ...editing, interview_date: v || null })} />
            </div>
            <textarea
              rows={3}
              value={editing.notes}
              onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleUpdateApp(editing)}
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

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-[11px] text-[var(--text-muted)]">
      {label}
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-plum)]"
      />
    </label>
  );
}
