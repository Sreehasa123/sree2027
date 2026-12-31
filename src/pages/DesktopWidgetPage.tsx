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
  NotebookPen,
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
  const [editingPriority, setEditingPriority] = useState(false);
  const [composeTab, setComposeTab] = useState<'plan' | 'note'>('plan');
  const [dayText, setDayText] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planDate, setPlanDate] = useState('');
  const [priorityText, setPriorityText] = useState('');
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [statusNote, setStatusNote] = useState<string | null>(null);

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
        .limit(6),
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

  async function quickToggleSkincare() {
    const am = log?.am_skincare ?? { cleanse: false, moisturise: false, sunscreen: false, custom: [] };
    const amComplete = am.cleanse && am.moisturise && am.sunscreen;
    if (!amComplete) {
      await upsertLogPatch(
        { am_skincare: { ...am, cleanse: true, moisturise: true, sunscreen: true } },
        'AM Skincare done ♡'
      );
      return;
    }
    const pm = log?.pm_skincare ?? { cleanse: false, moisturise: false, custom: [] };
    const pmComplete = pm.cleanse && pm.moisturise;
    await upsertLogPatch(
      { pm_skincare: { ...pm, cleanse: !pmComplete, moisturise: !pmComplete } },
      !pmComplete ? 'PM Skincare done ♡' : 'PM Skincare updated'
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
    setEditingPriority(false);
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
          .slice(0, 6)
      );
      setPlanTitle('');
      setStatusNote(`Plan saved for ${targetDate}`);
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
  const topPriority = log?.tomorrow_top3?.[0] || log?.one_win || 'Tap edit to set focus';
  const plannerQuery = isLocalMode && !session ? '?local=1' : '';
  const openPlannerUrl = (path: string) => `${path}${plannerQuery}`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent p-2.5 sm:p-3">
      {/* 4x4 Square Desktop Widget Container */}
      <div className="relative w-full max-w-[540px] rounded-[1.75rem] border border-[#B76E79]/40 bg-[#FBE4EA]/94 p-4 pt-5 text-[#3A2432] shadow-2xl backdrop-blur-xl">
        <WashiTape tone="gingham" rotate={-1.2} />

        {/* 4x4 Widget Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {/* ROW 1, COLS 1-2: Live Clock & 2027 Countdown */}
          <div
            data-tauri-drag-region
            className="col-span-2 flex cursor-grab flex-col justify-between rounded-2xl bg-white/85 p-3 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold tracking-widest text-[#B3163B] uppercase">
                {ist.weekday.slice(0, 3)} · {ist.formattedDate}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE4EA] px-2 py-0.5 text-[10px] font-semibold text-[#B3163B]">
                <Cake className="h-2.5 w-2.5" />
                {ist.isBirthdayToday ? 'Bday!' : `${ist.birthdayCountdownDays}d`}
              </span>
            </div>
            <p className="font-editorial mt-0.5 text-2xl font-semibold leading-tight text-[#3A2432]">
              {ist.timeDisplay}
            </p>
            <p className="text-[11px] text-[#765668]">
              {ist.dayOf2027 !== null
                ? `Day ${ist.dayOf2027}/365 · ${ist.daysLeftIn2027} left`
                : `${daysUntil2027} day${daysUntil2027 === 1 ? '' : 's'} until 2027`}
            </p>
          </div>

          {/* ROW 1, COLS 3-4: Today's Focus + Pin + Mode */}
          <div className="col-span-2 flex flex-col justify-between rounded-2xl bg-white/85 p-3 shadow-xs">
            <div className="flex items-center justify-between gap-1.5">
              <span className="rounded-full bg-[#FBE4EA] px-2 py-0.5 text-[10px] font-semibold text-[#B3163B]">
                {session ? 'Cloud Synced' : 'Saved on PC'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditingPriority((v) => !v)}
                  className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF9F5] px-2 py-0.5 text-[10px] font-semibold text-[#B3163B] hover:bg-[#FBE4EA]"
                >
                  <Edit3 className="h-2.5 w-2.5" /> Focus
                </button>
                <button
                  type="button"
                  onClick={() => void togglePinOnTop()}
                  title="Toggle always on top"
                  className={`rounded-full p-1 transition ${
                    alwaysOnTop ? 'bg-[#B3163B] text-white' : 'bg-[#FFF9F5] text-[#765668]'
                  }`}
                >
                  <Pin className="h-3 w-3" />
                </button>
              </div>
            </div>

            {editingPriority ? (
              <form onSubmit={handleSavePriority} className="mt-1.5 flex gap-1">
                <input
                  type="text"
                  value={priorityText}
                  onChange={(e) => setPriorityText(e.target.value)}
                  placeholder="Today's top focus..."
                  className="min-w-0 flex-1 rounded-lg border border-[#B76E79]/35 bg-white px-2 py-1 text-xs outline-none focus:border-[#B3163B]"
                />
                <button
                  type="submit"
                  aria-label="Save focus"
                  className="rounded-lg bg-[#B3163B] px-2 py-1 text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <div className="mt-1">
                <p className="text-[10px] font-semibold tracking-wider text-[#B76E79] uppercase">
                  Today&apos;s Focus
                </p>
                <p className="line-clamp-2 text-xs font-semibold leading-snug text-[#3A2432]">
                  {topPriority}
                </p>
              </div>
            )}
          </div>

          {/* ROW 2: 4 Square 1x1 Tracker Tiles */}
          <a
            href={openPlannerUrl('/dsa')}
            target="_blank"
            rel="noreferrer"
            className="flex aspect-square flex-col items-center justify-center rounded-2xl bg-white/88 p-2 text-center shadow-xs transition hover:-translate-y-0.5 hover:bg-white"
          >
            <Code2 className="h-4 w-4 text-[#B3163B]" />
            <p className="font-editorial mt-1 text-lg font-semibold leading-none">
              {dsaToday}/{settings?.dsa_daily_target ?? 2}
            </p>
            <p className="mt-1 text-[10px] font-medium text-[#765668]">DSA</p>
          </a>

          <button
            type="button"
            onClick={() => void quickAddWater()}
            title="Tap to add +250 ml"
            className="flex aspect-square flex-col items-center justify-center rounded-2xl bg-white/88 p-2 text-center shadow-xs transition hover:-translate-y-0.5 hover:bg-white active:scale-95"
          >
            <Droplets className="h-4 w-4 text-[#5CA9DC]" />
            <p className="font-editorial mt-1 text-lg font-semibold leading-none">{waterMl}</p>
            <p className="mt-1 text-[10px] font-semibold text-[#B3163B]">+250 ml</p>
          </button>

          <button
            type="button"
            onClick={() => void quickToggleSkincare()}
            title="Tap to log AM/PM skincare"
            className="flex aspect-square flex-col items-center justify-center rounded-2xl bg-white/88 p-2 text-center shadow-xs transition hover:-translate-y-0.5 hover:bg-white active:scale-95"
          >
            <Sun className="h-4 w-4 text-[#B76E79]" />
            <p className="font-editorial mt-1 text-lg font-semibold leading-none">
              {amDone + pmDone}/5
            </p>
            <p className="mt-1 text-[10px] font-medium text-[#765668]">Skincare</p>
          </button>

          <button
            type="button"
            onClick={() => void quickAddStudy()}
            title="Tap to add +15 min study"
            className="flex aspect-square flex-col items-center justify-center rounded-2xl bg-white/88 p-2 text-center shadow-xs transition hover:-translate-y-0.5 hover:bg-white active:scale-95"
          >
            <Timer className="h-4 w-4 text-[#6E578C]" />
            <p className="font-editorial mt-1 text-lg font-semibold leading-none">{studyMin}m</p>
            <p className="mt-1 text-[10px] font-semibold text-[#6E578C]">+15m Study</p>
          </button>

          {/* ROW 3, COLS 1-2: Works & Plans List */}
          <div className="col-span-2 flex h-[154px] flex-col justify-between rounded-2xl bg-white/88 p-3 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[#B3163B] uppercase">
                <Bell className="h-3 w-3" /> Works &amp; Plans ({reminders.length})
              </p>
              {statusNote && (
                <span className="truncate text-[10px] font-semibold text-[#B3163B]">
                  {statusNote}
                </span>
              )}
            </div>

            {reminders.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-center text-[11px] text-[#765668]">
                No pending plans — add one on the right ♡
              </div>
            ) : (
              <div className="soft-scrollbar mt-1.5 flex-1 space-y-1 overflow-y-auto pr-0.5">
                {reminders.map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => void handleCompleteReminder(rem.id)}
                    title="Click to mark done"
                    className="flex w-full items-center justify-between gap-1.5 rounded-lg bg-[#FFF9F5]/90 px-2 py-1 text-left text-[11px] transition hover:bg-[#FBE4EA]"
                  >
                    <span className="truncate font-medium text-[#3A2432]">{rem.title}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-[#765668]">
                      <span>{rem.due_date.slice(5)}</span>
                      <CheckCircle2 className="h-3 w-3 text-[#B76E79]" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ROW 3, COLS 3-4: Quick Add Plan or Journal Note */}
          <div className="col-span-2 flex h-[154px] flex-col justify-between rounded-2xl bg-white/88 p-3 shadow-xs">
            <div className="flex rounded-xl bg-[#FBE4EA] p-0.5">
              <button
                type="button"
                onClick={() => setComposeTab('plan')}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold transition ${
                  composeTab === 'plan' ? 'bg-white text-[#B3163B] shadow-xs' : 'text-[#765668]'
                }`}
              >
                <ListPlus className="h-3 w-3" /> Add Plan
              </button>
              <button
                type="button"
                onClick={() => setComposeTab('note')}
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-semibold transition ${
                  composeTab === 'note' ? 'bg-white text-[#B3163B] shadow-xs' : 'text-[#765668]'
                }`}
              >
                <NotebookPen className="h-3 w-3" /> Quick Note
              </button>
            </div>

            {composeTab === 'plan' ? (
              <form onSubmit={handleAddPlan} className="mt-2 flex flex-1 flex-col justify-between gap-1.5">
                <input
                  type="text"
                  required
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="Add work, task, or plan..."
                  className="w-full rounded-xl border border-[#B76E79]/30 bg-[#FFF9F5] px-2.5 py-1.5 text-xs outline-none focus:border-[#B3163B]"
                />
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    value={planDate}
                    onChange={(e) => setPlanDate(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-[#B76E79]/30 bg-[#FFF9F5] px-2 py-1 text-[11px] outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#B3163B] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-95"
                  >
                    <Send className="h-3 w-3" /> Save
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleWriteMyDay} className="mt-2 flex flex-1 flex-col justify-between gap-1.5">
                <textarea
                  rows={2}
                  value={dayText}
                  onChange={(e) => setDayText(e.target.value)}
                  placeholder="Write a quick note for today..."
                  className="w-full flex-1 resize-none rounded-xl border border-[#B76E79]/30 bg-[#FFF9F5] p-2 text-xs outline-none focus:border-[#B3163B]"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#B3163B] py-1.5 text-[11px] font-semibold text-white hover:opacity-95"
                >
                  <Send className="h-3 w-3" /> Save Note
                </button>
              </form>
            )}
          </div>

          {/* ROW 4: 4 Quick Launch Tiles */}
          <a
            href={openPlannerUrl('/')}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-[#B3163B] px-2 py-2.5 text-center text-white shadow-sm transition hover:opacity-95"
          >
            <ExternalLink className="h-4 w-4" />
            <span className="text-[11px] font-semibold leading-tight">Open Planner</span>
          </a>

          <a
            href={openPlannerUrl('/planner')}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white/88 px-2 py-2.5 text-center text-[#3A2432] shadow-xs transition hover:bg-white"
          >
            <BookOpen className="h-4 w-4 text-[#B3163B]" />
            <span className="text-[11px] font-semibold leading-tight">2-Page Book</span>
          </a>

          <a
            href={openPlannerUrl('/calendar')}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white/88 px-2 py-2.5 text-center text-[#3A2432] shadow-xs transition hover:bg-white"
          >
            <CalendarDays className="h-4 w-4 text-[#B3163B]" />
            <span className="text-[11px] font-semibold leading-tight">Calendar</span>
          </a>

          <a
            href={openPlannerUrl('/journal')}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white/88 px-2 py-2.5 text-center text-[#3A2432] shadow-xs transition hover:bg-white"
          >
            <Sparkles className="h-4 w-4 text-[#B3163B]" />
            <span className="text-[11px] font-semibold leading-tight">Journal</span>
          </a>
        </div>

        <p className="font-handwritten mt-2.5 flex items-center justify-center gap-1 text-center text-sm text-[#B3163B]">
          <Sparkles className="h-3 w-3" />
          <span>Water goal {waterMl}/{waterGoal} ml · Little progress every day ♡</span>
        </p>
      </div>
    </div>
  );
}
