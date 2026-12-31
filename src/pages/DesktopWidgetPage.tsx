import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Cake,
  CalendarDays,
  Check,
  CheckCircle2,
  Code2,
  Droplets,
  Edit3,
  ExternalLink,
  ListPlus,
  Pin,
  Send,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { diffDaysIso, getIstSnapshot } from '../lib/dateIst';
import { supabase } from '../lib/supabase';
import { WashiTape } from '../components/ui/EditorialPrimitives';
import type { DailyLog, Reminder } from '../types/database';

export function DesktopWidgetPage() {
  const {
    user,
    profile,
    settings,
    session,
    isLocalMode,
    loading,
    enterLocalDeviceMode,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [log, setLog] = useState<DailyLog | null>(null);
  const [dsaToday, setDsaToday] = useState(0);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [activePanel, setActivePanel] = useState<'none' | 'note' | 'plan' | 'priority'>('none');
  const [dayText, setDayText] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planDate, setPlanDate] = useState('');
  const [priorityText, setPriorityText] = useState('');
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Automatically enter on-device sanctuary mode when opened as a PC widget without a cloud login
  useEffect(() => {
    if (!loading && !session && !isLocalMode) {
      void enterLocalDeviceMode();
    }
  }, [loading, session, isLocalMode, enterLocalDeviceMode]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const birthdayMmDd = profile?.birthday_date?.slice(5, 10) || '10-03';
  const ist = useMemo(() => getIstSnapshot(now, birthdayMmDd), [now, birthdayMmDd]);
  const todayIso = ist.dateIso;

  useEffect(() => {
    setPlanDate((prev) => prev || todayIso);
  }, [todayIso]);

  const syncWidget = useCallback(async () => {
    if (!user) return;
    const [logRes, dsaRes, remRes] = await Promise.all([
      supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('day_date', todayIso)
        .maybeSingle(),
      supabase
        .from('dsa_problems')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'Solved')
        .eq('solved_date', todayIso),
      supabase
        .from('reminders')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_completed', false)
        .order('due_date', { ascending: true })
        .limit(5),
    ]);
    const loadedLog = (logRes.data as DailyLog | null) ?? null;
    setLog(loadedLog);
    setPriorityText(loadedLog?.tomorrow_top3?.[0] || loadedLog?.one_win || '');
    setDsaToday(dsaRes.count ?? 0);
    setReminders((remRes.data as Reminder[] | null) ?? []);
  }, [user, todayIso]);

  useEffect(() => {
    void syncWidget();
    const id = window.setInterval(() => void syncWidget(), 20_000);
    return () => window.clearInterval(id);
  }, [syncWidget]);

  async function upsertLogPatch(patch: Partial<DailyLog>, feedback: string) {
    if (!user) return;
    const { data } = await supabase
      .from('daily_logs')
      .upsert(
        { user_id: user.id, day_date: todayIso, ...patch },
        { onConflict: 'user_id,day_date' }
      )
      .select('*')
      .single();
    if (data) setLog(data as DailyLog);
    setStatusNote(feedback);
  }

  async function quickAddWater() {
    await upsertLogPatch({ water_ml: (log?.water_ml ?? 0) + 250 }, '+250 ml logged ♡');
  }

  async function quickAddStudy() {
    await upsertLogPatch(
      { study_minutes: (log?.study_minutes ?? 0) + 15 },
      '+15 min study logged ♡'
    );
  }

  async function handleSavePriority(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const trimmed = priorityText.trim();
    const existingTop3 = Array.isArray(log?.tomorrow_top3) ? [...log.tomorrow_top3] : [];
    existingTop3[0] = trimmed;
    await upsertLogPatch(
      { one_win: trimmed, tomorrow_top3: existingTop3.filter(Boolean) },
      'Today’s priority updated'
    );
    setActivePanel('none');
  }

  async function handleWriteMyDay(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !dayText.trim()) return;
    await supabase.from('journal_entries').insert({
      user_id: user.id,
      day_date: todayIso,
      entry_kind: 'note',
      content: dayText.trim(),
    });
    setDayText('');
    setActivePanel('none');
    setStatusNote('Saved to today’s journal');
  }

  async function handleAddPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !planTitle.trim()) return;
    const targetDate = planDate || todayIso;
    const { data, error } = await supabase
      .from('reminders')
      .insert({
        user_id: user.id,
        title: planTitle.trim(),
        due_date: targetDate,
        source_module: 'widget',
        is_completed: false,
      })
      .select('*')
      .single();
    if (!error && data) {
      setReminders((prev) =>
        [...prev, data as Reminder]
          .sort((a, b) => a.due_date.localeCompare(b.due_date))
          .slice(0, 5)
      );
      setPlanTitle('');
      setActivePanel('none');
      setStatusNote(`Plan added for ${targetDate}`);
    }
  }

  async function handleCompleteReminder(remId: string) {
    if (!user) return;
    await supabase
      .from('reminders')
      .update({ is_completed: true, completed_at: new Date().toISOString() })
      .eq('id', remId)
      .eq('user_id', user.id);
    setReminders((prev) => prev.filter((r) => r.id !== remId));
    setStatusNote('Plan marked done ♡');
  }

  async function togglePinOnTop() {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    try {
      const tauriWindow = (
        window as unknown as {
          __TAURI__?: {
            window?: {
              getCurrentWindow?: () => { setAlwaysOnTop: (v: boolean) => Promise<void> };
            };
          };
        }
      ).__TAURI__?.window?.getCurrentWindow?.();
      if (tauriWindow) {
        await tauriWindow.setAlwaysOnTop(next);
      }
    } catch {
      // Browser app window fallback
    }
  }

  const waterGoal = settings?.daily_water_goal_ml ?? 2500;
  const waterMl = log?.water_ml ?? 0;
  const studyMin = log?.study_minutes ?? 0;
  const amDone =
    (log?.am_skincare?.cleanse ? 1 : 0) +
    (log?.am_skincare?.moisturise ? 1 : 0) +
    (log?.am_skincare?.sunscreen ? 1 : 0);
  const pmDone = (log?.pm_skincare?.cleanse ? 1 : 0) + (log?.pm_skincare?.moisturise ? 1 : 0);
  const daysUntil2027 = diffDaysIso(todayIso, '2027-01-01');
  const topPriority = log?.tomorrow_top3?.[0] || log?.one_win || 'Tap edit to set today’s priority';
  const plannerQuery = isLocalMode && !session ? '?local=1' : '';

  const openPlannerUrl = (path: string) => `${path}${plannerQuery}`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent p-3 sm:p-4">
      <div className="relative w-full max-w-[460px] rounded-[1.75rem] border border-[#B76E79]/40 bg-[#FBE4EA]/94 p-5 pt-6 text-[#3A2432] shadow-2xl backdrop-blur-xl">
        <WashiTape tone="gingham" rotate={-1.5} />

        {/* Drag Handle Header */}
        <div
          data-tauri-drag-region
          className="flex cursor-grab items-start justify-between gap-3 border-b border-[#B76E79]/20 pb-3"
        >
          <div>
            <p className="text-[11px] font-semibold tracking-widest text-[#B3163B] uppercase">
              {ist.weekday} · {ist.formattedDate}
            </p>
            <p className="font-editorial text-3xl font-semibold leading-tight">{ist.timeDisplay}</p>
            <p className="text-xs text-[#765668]">
              {ist.dayOf2027 !== null
                ? `Day ${ist.dayOf2027}/365 · ${ist.daysLeftIn2027} days left`
                : `${daysUntil2027} days until 2027`}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#765668]">
                {session ? 'Cloud Synced' : 'On This PC'}
              </span>
              <button
                type="button"
                onClick={() => void togglePinOnTop()}
                title="Toggle always on top"
                className={`rounded-full p-1.5 transition ${
                  alwaysOnTop ? 'bg-[#B3163B] text-white' : 'bg-white/75 text-[#765668]'
                }`}
              >
                <Pin className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold">
              <Cake className="h-3.5 w-3.5 text-[#B3163B]" />
              {ist.isBirthdayToday ? 'Happy Birthday! 🎀' : `${ist.birthdayCountdownDays}d to Oct 3`}
            </span>
          </div>
        </div>

        <div className="mt-3.5 space-y-3">
          {/* 4 Live Glance Tiles */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-2xl bg-white/85 p-2.5 shadow-xs">
              <Code2 className="mx-auto h-4 w-4 text-[#B3163B]" />
              <p className="mt-1 text-sm font-semibold">
                {dsaToday}/{settings?.dsa_daily_target ?? 2}
              </p>
              <p className="text-[10px] text-[#765668]">DSA</p>
            </div>
            <div className="rounded-2xl bg-white/85 p-2.5 shadow-xs">
              <Droplets className="mx-auto h-4 w-4 text-[#5CA9DC]" />
              <p className="mt-1 text-sm font-semibold">{waterMl}</p>
              <p className="text-[10px] text-[#765668]">/ {waterGoal} ml</p>
            </div>
            <div className="rounded-2xl bg-white/85 p-2.5 shadow-xs">
              <Sun className="mx-auto h-4 w-4 text-[#B76E79]" />
              <p className="mt-1 text-sm font-semibold">{amDone + pmDone}/5</p>
              <p className="text-[10px] text-[#765668]">Skincare</p>
            </div>
            <div className="rounded-2xl bg-white/85 p-2.5 shadow-xs">
              <Timer className="mx-auto h-4 w-4 text-[#6E578C]" />
              <p className="mt-1 text-sm font-semibold">{studyMin}m</p>
              <p className="text-[10px] text-[#765668]">Study</p>
            </div>
          </div>

          {/* Priority / Focus Card */}
          <div className="rounded-2xl bg-white/85 px-3.5 py-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-wider text-[#B76E79] uppercase">
                Today&apos;s Focus / Win
              </p>
              <button
                type="button"
                onClick={() => setActivePanel((p) => (p === 'priority' ? 'none' : 'priority'))}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B3163B] hover:underline"
              >
                <Edit3 className="h-3 w-3" />
                <span>Edit</span>
              </button>
            </div>
            <p className="mt-0.5 truncate text-sm font-medium text-[#3A2432]">{topPriority}</p>
          </div>

          {activePanel === 'priority' && (
            <form onSubmit={handleSavePriority} className="flex gap-2 rounded-2xl bg-white/95 p-2.5 shadow-xs">
              <input
                type="text"
                value={priorityText}
                onChange={(e) => setPriorityText(e.target.value)}
                placeholder="Write today's main focus or win..."
                className="flex-1 rounded-xl border border-[#B76E79]/30 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#B3163B]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#B3163B] px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" /> Save
              </button>
            </form>
          )}

          {/* Works & Plans Queue */}
          <div className="space-y-1.5 rounded-2xl bg-white/85 px-3.5 py-3 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[#B3163B] uppercase">
                <Bell className="h-3.5 w-3.5" /> Works &amp; Plans ({reminders.length})
              </p>
              <button
                type="button"
                onClick={() => setActivePanel((p) => (p === 'plan' ? 'none' : 'plan'))}
                className="text-[11px] font-semibold text-[#B3163B] hover:underline"
              >
                + Add Plan
              </button>
            </div>

            {reminders.length === 0 ? (
              <p className="py-1.5 text-xs text-[#765668]">
                No upcoming works or plans yet — tap <strong>+ Add Plan</strong> to add one.
              </p>
            ) : (
              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {reminders.map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => void handleCompleteReminder(rem.id)}
                    title="Click to mark done"
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition hover:bg-[#FBE4EA]/75"
                  >
                    <span className="truncate font-medium text-[#3A2432]">{rem.title}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[#765668]">
                      <span>{rem.due_date.slice(5)}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#B76E79]" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {activePanel === 'plan' && (
            <form onSubmit={handleAddPlan} className="space-y-2 rounded-2xl bg-white/95 p-3 shadow-xs">
              <input
                type="text"
                required
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="Add work, task, or plan..."
                className="w-full rounded-xl border border-[#B76E79]/30 bg-white px-3 py-2 text-xs outline-none focus:border-[#B3163B]"
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                  className="flex-1 rounded-xl border border-[#B76E79]/30 bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#B3163B] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Save Plan
                </button>
              </div>
            </form>
          )}

          {activePanel === 'note' && (
            <form onSubmit={handleWriteMyDay} className="space-y-2 rounded-2xl bg-white/95 p-3 shadow-xs">
              <textarea
                rows={3}
                value={dayText}
                onChange={(e) => setDayText(e.target.value)}
                placeholder="Write a quick note for today..."
                className="w-full rounded-xl border border-[#B76E79]/30 bg-white p-2.5 text-xs outline-none focus:border-[#B3163B]"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#B3163B] py-2 text-xs font-semibold text-white"
              >
                <Send className="h-3.5 w-3.5" /> Save Note
              </button>
            </form>
          )}

          {statusNote && (
            <p className="text-center text-xs font-semibold text-[#B3163B]">{statusNote}</p>
          )}

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => void quickAddWater()}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-xs font-semibold text-[#B3163B] shadow-xs transition hover:bg-white"
            >
              <Droplets className="h-3.5 w-3.5" /> +250ml
            </button>
            <button
              type="button"
              onClick={() => void quickAddStudy()}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-xs font-semibold text-[#6E578C] shadow-xs transition hover:bg-white"
            >
              <Timer className="h-3.5 w-3.5" /> +15m
            </button>
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'plan' ? 'none' : 'plan'))}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-xs font-semibold text-[#3A2432] shadow-xs transition hover:bg-white"
            >
              <ListPlus className="h-3.5 w-3.5" /> Plan
            </button>
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === 'note' ? 'none' : 'note'))}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-xs font-semibold text-[#3A2432] shadow-xs transition hover:bg-white"
            >
              <BookOpen className="h-3.5 w-3.5" /> Note
            </button>
          </div>

          {/* Direct Links into Full Planner (No Login Wall) */}
          <div className="space-y-2 pt-1">
            <a
              href={openPlannerUrl('/')}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B3163B] py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <span>OPEN MY PLANNER</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <a
                href={openPlannerUrl('/planner')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/80 py-1.5 text-[11px] font-semibold text-[#3A2432] hover:bg-white"
              >
                <BookOpen className="h-3 w-3 text-[#B3163B]" /> Planner
              </a>
              <a
                href={openPlannerUrl('/calendar')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/80 py-1.5 text-[11px] font-semibold text-[#3A2432] hover:bg-white"
              >
                <CalendarDays className="h-3 w-3 text-[#B3163B]" /> Calendar
              </a>
              <a
                href={openPlannerUrl('/journal')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/80 py-1.5 text-[11px] font-semibold text-[#3A2432] hover:bg-white"
              >
                <Sparkles className="h-3 w-3 text-[#B3163B]" /> Journal
              </a>
            </div>
          </div>

          <p className="font-handwritten flex items-center justify-center gap-1 text-center text-base text-[#B3163B]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Little progress every day ♡</span>
          </p>
        </div>
      </div>
    </div>
  );
}
