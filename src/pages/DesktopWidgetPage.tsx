import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Cake,
  CheckCircle2,
  Code2,
  Droplets,
  ExternalLink,
  ListPlus,
  Pin,
  Send,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { diffDaysIso, getIstSnapshot } from '../lib/dateIst';
import { supabase } from '../lib/supabase';
import { WashiTape } from '../components/ui/EditorialPrimitives';
import type { DailyLog, Reminder } from '../types/database';

export function DesktopWidgetPage() {
  const { user, profile, settings, session } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [log, setLog] = useState<DailyLog | null>(null);
  const [dsaToday, setDsaToday] = useState(0);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [activePanel, setActivePanel] = useState<'none' | 'note' | 'plan'>('none');
  const [dayText, setDayText] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planDate, setPlanDate] = useState('');
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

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
    if (!supabase || !user) return;
    const [logRes, dsaRes, remRes] = await Promise.all([
      supabase.from('daily_logs').select('*').eq('user_id', user.id).eq('day_date', todayIso).maybeSingle(),
      supabase.from('dsa_problems').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Solved').eq('solved_date', todayIso),
      supabase.from('reminders').select('*').eq('user_id', user.id).eq('is_completed', false).order('due_date', { ascending: true }).limit(3),
    ]);
    setLog((logRes.data as DailyLog | null) ?? null);
    setDsaToday(dsaRes.count ?? 0);
    setReminders((remRes.data as Reminder[] | null) ?? []);
  }, [user, todayIso]);

  useEffect(() => {
    void syncWidget();
    const id = window.setInterval(() => void syncWidget(), 30_000);
    return () => window.clearInterval(id);
  }, [syncWidget]);

  async function quickAddWater() {
    if (!supabase || !user) return;
    const nextWater = (log?.water_ml ?? 0) + 250;
    const { data } = await supabase
      .from('daily_logs')
      .upsert({ user_id: user.id, day_date: todayIso, water_ml: nextWater }, { onConflict: 'user_id,day_date' })
      .select('*')
      .single();
    if (data) setLog(data as DailyLog);
    setStatusNote('+250 ml logged');
  }

  async function handleWriteMyDay(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !dayText.trim()) return;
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
    if (!supabase || !user || !planTitle.trim()) return;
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
          .slice(0, 3)
      );
      setPlanTitle('');
      setActivePanel('none');
      setStatusNote(`Plan added for ${targetDate}`);
    }
  }

  async function handleCompleteReminder(remId: string) {
    if (!supabase || !user) return;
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
      const tauriWindow = (window as unknown as { __TAURI__?: { window?: { getCurrentWindow?: () => { setAlwaysOnTop: (v: boolean) => Promise<void> } } } }).__TAURI__?.window?.getCurrentWindow?.();
      if (tauriWindow) {
        await tauriWindow.setAlwaysOnTop(next);
      }
    } catch {
      // Browser fallback ignores native window call
    }
  }

  const waterGoal = settings?.daily_water_goal_ml ?? 2500;
  const waterMl = log?.water_ml ?? 0;
  const amDone =
    (log?.am_skincare?.cleanse ? 1 : 0) +
    (log?.am_skincare?.moisturise ? 1 : 0) +
    (log?.am_skincare?.sunscreen ? 1 : 0);
  const pmDone = (log?.pm_skincare?.cleanse ? 1 : 0) + (log?.pm_skincare?.moisturise ? 1 : 0);
  const daysUntil2027 = diffDaysIso(todayIso, '2027-01-01');
  const topPriority = log?.tomorrow_top3?.[0] || log?.one_win || 'No priority set yet';

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent p-3">
      <div
        className="relative w-full max-w-[360px] rounded-3xl border border-[#B76E79]/40 bg-[#FBE4EA]/92 p-4 pt-5 text-[#3A2432] shadow-2xl backdrop-blur-xl"
      >
        <WashiTape tone="gingham" rotate={-1.5} />

        {/* Drag Handle Header */}
        <div
          data-tauri-drag-region
          className="flex cursor-grab items-start justify-between gap-2 border-b border-[#B76E79]/20 pb-2.5"
        >
          <div>
            <p className="text-[10px] font-semibold tracking-widest text-[#B3163B] uppercase">
              {ist.weekday} · {ist.formattedDate}
            </p>
            <p className="font-editorial text-2xl font-semibold leading-tight">{ist.timeDisplay}</p>
            <p className="text-[11px] text-[#765668]">
              {ist.dayOf2027 !== null
                ? `Day ${ist.dayOf2027}/365 · ${ist.daysLeftIn2027} days left`
                : `${daysUntil2027} days until 2027`}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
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
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold">
              <Cake className="h-3 w-3 text-[#B3163B]" />
              {ist.birthdayCountdownDays}d
            </span>
          </div>
        </div>

        {!session ? (
          <div className="my-4 space-y-2.5 rounded-2xl bg-white/80 p-3.5 text-center text-xs">
            <p className="font-semibold">Sign in once to sync your widget with Supabase</p>
            <p className="text-[11px] text-[#765668]">
              Your session stays saved for everyday quick adds & plans.
            </p>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-[#B3163B] px-3.5 py-2 font-semibold text-white"
            >
              OPEN MY PLANNER <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-white/80 p-2">
                <Code2 className="mx-auto h-3.5 w-3.5 text-[#B3163B]" />
                <p className="mt-0.5 text-xs font-semibold">
                  {dsaToday}/{settings?.dsa_daily_target ?? 2}
                </p>
                <p className="text-[10px] text-[#765668]">DSA</p>
              </div>
              <div className="rounded-2xl bg-white/80 p-2">
                <Droplets className="mx-auto h-3.5 w-3.5 text-[#5CA9DC]" />
                <p className="mt-0.5 text-xs font-semibold">{waterMl} ml</p>
                <p className="text-[10px] text-[#765668]">of {waterGoal}</p>
              </div>
              <div className="rounded-2xl bg-white/80 p-2">
                <Sun className="mx-auto h-3.5 w-3.5 text-[#B76E79]" />
                <p className="mt-0.5 text-xs font-semibold">{amDone + pmDone}/5</p>
                <p className="text-[10px] text-[#765668]">Skincare</p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/80 px-3 py-2 text-xs">
              <p className="text-[10px] font-semibold tracking-wider text-[#B76E79] uppercase">
                Priority / Win
              </p>
              <p className="truncate font-medium">{topPriority}</p>
            </div>

            {reminders.length > 0 && (
              <div className="space-y-1.5 rounded-2xl bg-white/80 px-3 py-2 text-xs">
                <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[#B3163B] uppercase">
                  <Bell className="h-3 w-3" /> Upcoming Plans
                </p>
                {reminders.map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => void handleCompleteReminder(rem.id)}
                    title="Click to mark done"
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-1 py-0.5 text-left hover:bg-[#FBE4EA]/70"
                  >
                    <span className="truncate font-medium">{rem.title}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-[#765668]">
                      <span>{rem.due_date.slice(5)}</span>
                      <CheckCircle2 className="h-3 w-3 text-[#B76E79]" />
                    </span>
                  </button>
                ))}
              </div>
            )}

            <p className="font-handwritten flex items-center justify-center gap-1 text-center text-base text-[#B3163B]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Little progress every day ♡</span>
            </p>

            {statusNote && (
              <p className="text-center text-[11px] font-semibold text-[#B3163B]">{statusNote}</p>
            )}

            {activePanel === 'plan' && (
              <form onSubmit={handleAddPlan} className="space-y-1.5 rounded-2xl bg-white/90 p-2.5">
                <input
                  type="text"
                  required
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Add work, task, or plan..."
                  className="w-full rounded-xl border border-[#B76E79]/30 bg-white px-2.5 py-1.5 text-xs outline-none"
                />
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    value={planDate}
                    onChange={(e) => setPlanDate(e.target.value)}
                    className="flex-1 rounded-xl border border-[#B76E79]/30 bg-white px-2 py-1 text-[11px] outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#B3163B] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Send className="h-3 w-3" /> Save Plan
                  </button>
                </div>
              </form>
            )}

            {activePanel === 'note' && (
              <form onSubmit={handleWriteMyDay} className="space-y-1.5 rounded-2xl bg-white/90 p-2.5">
                <textarea
                  rows={2}
                  value={dayText}
                  onChange={(e) => setDayText(e.target.value)}
                  placeholder="Write a quick note for today..."
                  className="w-full rounded-xl border border-[#B76E79]/30 bg-white p-2 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#B3163B] py-1.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3 w-3" /> Save Note
                </button>
              </form>
            )}

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => void quickAddWater()}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-[11px] font-semibold text-[#B3163B] shadow-xs hover:bg-white"
              >
                <Droplets className="h-3 w-3" /> +250ml
              </button>
              <button
                type="button"
                onClick={() => setActivePanel((p) => (p === 'plan' ? 'none' : 'plan'))}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-[11px] font-semibold text-[#3A2432] shadow-xs hover:bg-white"
              >
                <ListPlus className="h-3 w-3" /> Add Plan
              </button>
              <button
                type="button"
                onClick={() => setActivePanel((p) => (p === 'note' ? 'none' : 'note'))}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/90 py-2 text-[11px] font-semibold text-[#3A2432] shadow-xs hover:bg-white"
              >
                <BookOpen className="h-3 w-3" /> Note
              </button>
            </div>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B3163B] py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <span>OPEN MY PLANNER</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
