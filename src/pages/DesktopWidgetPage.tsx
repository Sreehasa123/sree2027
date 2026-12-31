import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  GripHorizontal,
  ListChecks,
  Pin,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { supabase } from '../lib/supabase';
import type { Reminder } from '../types/database';

type WebView2Host = {
  postMessage?: (msg: unknown) => void;
};

function getWebViewHost(): WebView2Host | undefined {
  return (window as unknown as { chrome?: { webview?: WebView2Host } }).chrome?.webview;
}

export function DesktopWidgetPage() {
  const {
    user,
    profile,
    session,
    isLocalMode,
    loading,
    enterLocalDeviceMode,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [plans, setPlans] = useState<Reminder[]>([]);
  const [planInput, setPlanInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const isFramelessHost = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('frameless') === '1' || Boolean(getWebViewHost());
  }, []);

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

  const loadTodayPlans = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('reminders')
      .select('*')
      .eq('user_id', user.id)
      .eq('due_date', todayIso)
      .eq('is_completed', false)
      .order('created_at', { ascending: true });
    setPlans((data as Reminder[] | null) ?? []);
  }, [user, todayIso]);

  useEffect(() => {
    void loadTodayPlans();
    const id = window.setInterval(() => void loadTodayPlans(), 20_000);
    return () => window.clearInterval(id);
  }, [loadTodayPlans]);

  async function handleAddTodayPlan(e: React.FormEvent) {
    e.preventDefault();
    const title = planInput.trim();
    if (!user || !title) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('reminders')
      .insert({
        user_id: user.id,
        title,
        due_date: todayIso,
        source_module: 'widget',
        is_completed: false,
      })
      .select('*')
      .single();
    setSaving(false);

    if (!error && data) {
      setPlans((prev) => [...prev, data as Reminder]);
      setPlanInput('');
      setStatusNote('Added ♡');
    }
  }

  async function handleCompletePlan(planId: string) {
    if (!user) return;
    await supabase
      .from('reminders')
      .update({ is_completed: true, completed_at: new Date().toISOString() })
      .eq('id', planId)
      .eq('user_id', user.id);
    setPlans((prev) => prev.filter((p) => p.id !== planId));
    setStatusNote('Done ♡');
  }

  function startDrag(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest('button, input, a, form')) return;
    const host = getWebViewHost();
    if (host?.postMessage) {
      host.postMessage('drag');
    }
  }

  async function togglePinOnTop() {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    const host = getWebViewHost();
    if (host?.postMessage) {
      host.postMessage(next ? 'pin:true' : 'pin:false');
    }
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
      // ignore outside Tauri
    }
  }

  const displayName = (profile?.display_name || 'Sreehasa').toUpperCase();
  const plannerUrl = isLocalMode && !session ? '/?local=1' : '/';

  return (
    <div
      className={
        isFramelessHost
          ? 'h-screen w-screen overflow-hidden bg-[#FBE4EA]'
          : 'flex min-h-screen items-center justify-center bg-transparent p-3'
      }
    >
      {/* 4x4 Floating Desktop Widget Box */}
      <div
        className={`relative flex flex-col justify-between bg-gradient-to-br from-[#FBE4EA] via-[#FFF4F6] to-[#EFE6FA] text-[#3A2432] ${
          isFramelessHost
            ? 'h-full w-full p-4'
            : 'aspect-square w-full max-w-[460px] rounded-[1.75rem] border border-[#B76E79]/40 p-4 shadow-2xl'
        }`}
      >
        {/* 4x4 Grid */}
        <div className="grid h-full grid-cols-4 grid-rows-[auto_1fr_1fr_auto] gap-2.5">
          {/* ROW 1, COLS 1-2: MY NAME (Draggable) */}
          <div
            onMouseDown={startDrag}
            data-tauri-drag-region
            title="Drag to move widget"
            className="col-span-2 flex cursor-grab flex-col justify-center rounded-2xl border border-white/75 bg-white/80 px-3.5 py-2.5 shadow-xs backdrop-blur-sm active:cursor-grabbing"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold tracking-widest text-[#B76E79] uppercase">
                My 2027
              </p>
              <GripHorizontal className="h-3.5 w-3.5 text-[#B76E79]/70" />
            </div>
            <h1 className="font-editorial truncate text-xl font-semibold text-[#3A2432]">
              {displayName} 🎀
            </h1>
          </div>

          {/* ROW 1, COLS 3-4: TIME (Draggable) */}
          <div
            onMouseDown={startDrag}
            data-tauri-drag-region
            title="Drag to move widget"
            className="col-span-2 flex cursor-grab flex-col justify-center rounded-2xl border border-white/75 bg-white/80 px-3.5 py-2.5 shadow-xs backdrop-blur-sm active:cursor-grabbing"
          >
            <div className="flex items-center justify-between gap-1">
              <p className="truncate text-[10px] font-semibold tracking-wider text-[#B3163B] uppercase">
                {ist.weekday.slice(0, 3)} · {ist.formattedDate}
              </p>
              <button
                type="button"
                onClick={() => void togglePinOnTop()}
                title={alwaysOnTop ? 'Unpin from top (sit on desktop)' : 'Pin always on top'}
                className={`rounded-full p-1 transition ${
                  alwaysOnTop ? 'bg-[#B3163B] text-white' : 'bg-[#FBE4EA] text-[#765668]'
                }`}
              >
                <Pin className="h-3 w-3" />
              </button>
            </div>
            <p className="font-editorial text-xl font-semibold leading-tight text-[#3A2432]">
              {ist.timeDisplay}
            </p>
          </div>

          {/* ROWS 2-3, COLS 1-4: TODAY'S PLAN */}
          <div className="ruled-paper col-span-4 row-span-2 flex min-h-0 flex-col justify-between rounded-2xl border border-[#B76E79]/25 p-3.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-[#B76E79]/20 pb-2">
              <div className="flex items-center gap-1.5">
                <ListChecks className="h-4 w-4 text-[#B3163B]" />
                <h2 className="font-editorial text-base font-semibold text-[#3A2432]">
                  Today&apos;s Plan
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {statusNote && (
                  <span className="text-[10px] font-semibold text-[#B3163B]">{statusNote}</span>
                )}
                <span className="rounded-full bg-[#FBE4EA] px-2.5 py-0.5 text-[10px] font-semibold text-[#B3163B]">
                  {plans.length} {plans.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>

            {plans.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-3 text-center">
                <Sparkles className="h-5 w-5 text-[#B76E79]" />
                <p className="font-handwritten mt-1 text-xl text-[#765668]">
                  Nothing planned yet for today — add your plan below ♡
                </p>
              </div>
            ) : (
              <div className="soft-scrollbar my-2 flex-1 space-y-1.5 overflow-y-auto pr-1">
                {plans.map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => void handleCompletePlan(plan.id)}
                    title="Click to mark done"
                    className="group flex w-full items-center justify-between gap-2 rounded-xl border border-[#B76E79]/15 bg-white/88 px-3 py-2 text-left text-xs shadow-2xs transition hover:border-[#B3163B]/40 hover:bg-[#FBE4EA]/60"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Circle className="h-3.5 w-3.5 shrink-0 text-[#B76E79] group-hover:hidden" />
                      <CheckCircle2 className="hidden h-3.5 w-3.5 shrink-0 text-[#B3163B] group-hover:block" />
                      <span className="truncate font-medium text-[#3A2432]">{plan.title}</span>
                    </span>
                    <span className="shrink-0 text-[10px] font-medium text-[#765668]">Done</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ROW 4, COLS 1-3: ADD TODAY'S PLAN */}
          <form onSubmit={handleAddTodayPlan} className="col-span-3 flex gap-1.5">
            <input
              type="text"
              value={planInput}
              onChange={(e) => setPlanInput(e.target.value)}
              placeholder="Add today's plan..."
              className="min-w-0 flex-1 rounded-2xl border border-[#B76E79]/30 bg-white/92 px-3.5 py-2 text-xs text-[#3A2432] placeholder:text-[#765668] outline-none focus:border-[#B3163B]"
            />
            <button
              type="submit"
              disabled={saving}
              aria-label="Add plan"
              className="inline-flex shrink-0 items-center gap-1 rounded-2xl bg-[#B3163B] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>

          {/* ROW 4, COL 4: OPEN FULL PLANNER */}
          <a
            href={plannerUrl}
            target="_blank"
            rel="noreferrer"
            title="Open Full Planner"
            className="col-span-1 flex items-center justify-center gap-1 rounded-2xl bg-white/90 px-2 py-2 text-xs font-semibold text-[#B3163B] shadow-xs transition hover:bg-white"
          >
            <span>Open</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
