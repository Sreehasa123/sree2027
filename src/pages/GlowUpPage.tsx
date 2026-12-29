import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Droplets, Moon, Plus, Save, Smartphone, Sparkles, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { addDaysIso, MONTH_NAMES } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard } from '../components/ui/EditorialPrimitives';
import { PouringWaterCard } from '../components/home/PouringWaterCard';
import type { DailyLog } from '../types/database';

function emptyDailyLog(userId: string, dayDate: string): Omit<DailyLog, 'id' | 'created_at' | 'updated_at'> {
  return {
    user_id: userId,
    day_date: dayDate,
    what_i_did: '',
    learned: '',
    mood: '',
    energy: null,
    one_win: '',
    tomorrow_top3: [],
    water_ml: 0,
    am_skincare: { cleanse: false, moisturise: false, sunscreen: false, custom: [] },
    pm_skincare: { cleanse: false, moisturise: false, custom: [] },
    skincare_products: '',
    skin_condition: '',
    acne_notes: '',
    texture_notes: '',
    skincare_notes: '',
    sleep_hours: null,
    exercise_minutes: null,
    screen_time_minutes: null,
    study_minutes: 0,
    habits: [],
    photo_paths: [],
  };
}

export function GlowUpPage() {
  const { user, settings } = useApp();
  const ist = useMemo(() => getIstSnapshot(), []);
  const [selectedDate, setSelectedDate] = useState(ist.dateIso);
  const [log, setLog] = useState(() => emptyDailyLog(user?.id ?? '', ist.dateIso));
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([]);
  const [customWater, setCustomWater] = useState(200);
  const [newAmStep, setNewAmStep] = useState('');
  const [newPmStep, setNewPmStep] = useState('');
  const [monthlyReflection, setMonthlyReflection] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedMonthNum = Number(selectedDate.slice(5, 7)) || 1;
  const waterGoal = settings?.daily_water_goal_ml ?? 2500;

  const loadGlowUp = useCallback(async () => {
    if (!supabase || !user) return;
    const thirtyDaysAgo = addDaysIso(selectedDate, -29);
    const [dayRes, rangeRes, monthPlanRes] = await Promise.all([
      supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .eq('day_date', selectedDate)
        .maybeSingle(),
      supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('day_date', thirtyDaysAgo)
        .lte('day_date', selectedDate)
        .order('day_date', { ascending: true }),
      supabase
        .from('monthly_plans')
        .select('self_care')
        .eq('user_id', user.id)
        .eq('month_number', selectedMonthNum)
        .maybeSingle(),
    ]);

    const base = emptyDailyLog(user.id, selectedDate);
    setLog(dayRes.data ? { ...base, ...(dayRes.data as DailyLog) } : base);
    setRecentLogs((rangeRes.data as DailyLog[] | null) ?? []);
    setMonthlyReflection(monthPlanRes.data?.self_care ?? '');
  }, [user, selectedDate, selectedMonthNum]);

  useEffect(() => {
    void loadGlowUp();
  }, [loadGlowUp]);

  async function savePatch(patch: Partial<DailyLog>, msg = 'Glow-Up log saved') {
    if (!supabase || !user) return;
    setSaving(true);
    const merged = { ...log, ...patch };
    setLog(merged);
    const { data, error } = await supabase
      .from('daily_logs')
      .upsert(
        {
          user_id: user.id,
          day_date: selectedDate,
          water_ml: merged.water_ml,
          mood: merged.mood,
          energy: merged.energy,
          am_skincare: merged.am_skincare,
          pm_skincare: merged.pm_skincare,
          skincare_products: merged.skincare_products,
          skin_condition: merged.skin_condition,
          acne_notes: merged.acne_notes,
          texture_notes: merged.texture_notes,
          skincare_notes: merged.skincare_notes,
          sleep_hours: merged.sleep_hours,
          exercise_minutes: merged.exercise_minutes,
          screen_time_minutes: merged.screen_time_minutes,
        },
        { onConflict: 'user_id,day_date' }
      )
      .select('*')
      .single();

    setSaving(false);
    if (error) {
      setFeedback(error.message);
    } else if (data) {
      const saved = data as DailyLog;
      setLog((prev) => ({ ...prev, ...saved }));
      setRecentLogs((prev) => {
        const exists = prev.some((r) => r.day_date === saved.day_date);
        return exists
          ? prev.map((r) => (r.day_date === saved.day_date ? saved : r))
          : [...prev, saved];
      });
      setFeedback(msg);
    }
  }

  async function handleSaveMonthlyReflection() {
    if (!supabase || !user) return;
    await supabase
      .from('monthly_plans')
      .upsert(
        {
          user_id: user.id,
          month_number: selectedMonthNum,
          self_care: monthlyReflection,
        },
        { onConflict: 'user_id,month_number' }
      );
    setFeedback(`${MONTH_NAMES[selectedMonthNum - 1]} self-care reflection saved.`);
  }

  const last7Dates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(selectedDate, i - 6)),
    [selectedDate]
  );
  const last30Dates = useMemo(
    () => Array.from({ length: 30 }, (_, i) => addDaysIso(selectedDate, i - 29)),
    [selectedDate]
  );

  const waterByDate = useMemo(() => {
    const map: Record<string, number> = {};
    recentLogs.forEach((l) => {
      map[l.day_date] = l.water_ml ?? 0;
    });
    map[selectedDate] = log.water_ml;
    return map;
  }, [recentLogs, selectedDate, log.water_ml]);

  function addCustomStep(period: 'am' | 'pm', e: React.FormEvent) {
    e.preventDefault();
    const label = (period === 'am' ? newAmStep : newPmStep).trim();
    if (!label) return;
    if (period === 'am') {
      setNewAmStep('');
      void savePatch({
        am_skincare: {
          ...log.am_skincare,
          custom: [...(log.am_skincare.custom ?? []), { name: label, done: false }],
        },
      });
    } else {
      setNewPmStep('');
      void savePatch({
        pm_skincare: {
          ...log.pm_skincare,
          custom: [...(log.pm_skincare.custom ?? []), { name: label, done: false }],
        },
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Hydration, Skincare & Soft Wellness
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Glow-Up Sanctuary
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Personal routine & self-care log only — no medical advice or claims.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => void savePatch({})}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Day'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[var(--bg-pink)] px-4 py-2.5 text-xs font-medium text-[var(--text-plum)]">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Pouring Water Glass + Custom Water */}
        <div className="space-y-4">
          <PouringWaterCard
            waterMl={log.water_ml}
            waterGoal={waterGoal}
            mood={log.mood}
            onAddWater={async (ml) => savePatch({ water_ml: log.water_ml + ml })}
            onSelectMood={async (m) => savePatch({ mood: m })}
          />
          <EditorialCard className="p-4">
            <p className="mb-2 text-xs font-semibold text-[var(--text-plum)]">Custom Water Add (ml)</p>
            <div className="flex gap-2">
              <input
                type="number"
                min={50}
                step={50}
                value={customWater}
                onChange={(e) => setCustomWater(Number(e.target.value) || 200)}
                className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => void savePatch({ water_ml: log.water_ml + customWater })}
                className="rounded-xl bg-[var(--accent-cherry)] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
          </EditorialCard>
        </div>

        {/* AM / PM Skincare & Skin Notes */}
        <EditorialCard className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* AM */}
            <div className="rounded-2xl bg-[var(--bg-canvas)] p-4">
              <div className="mb-2 flex items-center gap-2">
                <Sun className="h-4 w-4 text-[var(--accent-cherry)]" />
                <h2 className="font-editorial text-lg font-semibold">AM Skincare</h2>
              </div>
              <div className="space-y-2 text-xs">
                {(['cleanse', 'moisturise', 'sunscreen'] as const).map((step) => (
                  <label key={step} className="flex items-center gap-2 capitalize">
                    <input
                      type="checkbox"
                      checked={log.am_skincare[step]}
                      onChange={(e) =>
                        void savePatch({
                          am_skincare: { ...log.am_skincare, [step]: e.target.checked },
                        })
                      }
                    />
                    <span>{step}</span>
                  </label>
                ))}
                {(log.am_skincare.custom ?? []).map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex items-center justify-between">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={(e) => {
                          const next = [...(log.am_skincare.custom ?? [])];
                          next[idx] = { ...item, done: e.target.checked };
                          void savePatch({ am_skincare: { ...log.am_skincare, custom: next } });
                        }}
                      />
                      <span>{item.name}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (log.am_skincare.custom ?? []).filter((_, i) => i !== idx);
                        void savePatch({ am_skincare: { ...log.am_skincare, custom: next } });
                      }}
                      className="text-[var(--text-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => addCustomStep('am', e)} className="mt-3 flex gap-1.5">
                <input
                  type="text"
                  value={newAmStep}
                  onChange={(e) => setNewAmStep(e.target.value)}
                  placeholder="Custom AM step..."
                  className="flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-cherry)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            {/* PM */}
            <div className="rounded-2xl bg-[var(--bg-canvas)] p-4">
              <div className="mb-2 flex items-center gap-2">
                <Moon className="h-4 w-4 text-[var(--accent-rose)]" />
                <h2 className="font-editorial text-lg font-semibold">PM Skincare</h2>
              </div>
              <div className="space-y-2 text-xs">
                {(['cleanse', 'moisturise'] as const).map((step) => (
                  <label key={step} className="flex items-center gap-2 capitalize">
                    <input
                      type="checkbox"
                      checked={log.pm_skincare[step]}
                      onChange={(e) =>
                        void savePatch({
                          pm_skincare: { ...log.pm_skincare, [step]: e.target.checked },
                        })
                      }
                    />
                    <span>{step}</span>
                  </label>
                ))}
                {(log.pm_skincare.custom ?? []).map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex items-center justify-between">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={(e) => {
                          const next = [...(log.pm_skincare.custom ?? [])];
                          next[idx] = { ...item, done: e.target.checked };
                          void savePatch({ pm_skincare: { ...log.pm_skincare, custom: next } });
                        }}
                      />
                      <span>{item.name}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (log.pm_skincare.custom ?? []).filter((_, i) => i !== idx);
                        void savePatch({ pm_skincare: { ...log.pm_skincare, custom: next } });
                      }}
                      className="text-[var(--text-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => addCustomStep('pm', e)} className="mt-3 flex gap-1.5">
                <input
                  type="text"
                  value={newPmStep}
                  onChange={(e) => setNewPmStep(e.target.value)}
                  placeholder="Custom PM step..."
                  className="flex-1 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--bg-pink)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-cherry)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InputBox
              label="Products Used"
              value={log.skincare_products}
              onChange={(v) => setLog((p) => ({ ...p, skincare_products: v }))}
              placeholder="Cleanser, serum, moisturizer, SPF..."
            />
            <InputBox
              label="Skin Condition"
              value={log.skin_condition}
              onChange={(v) => setLog((p) => ({ ...p, skin_condition: v }))}
              placeholder="Calm, hydrated, dry, sensitive..."
            />
            <InputBox
              label="Acne Notes"
              value={log.acne_notes}
              onChange={(v) => setLog((p) => ({ ...p, acne_notes: v }))}
              placeholder="Optional observation..."
            />
            <InputBox
              label="Texture Notes"
              value={log.texture_notes}
              onChange={(v) => setLog((p) => ({ ...p, texture_notes: v }))}
              placeholder="Optional observation..."
            />
          </div>

          <InputBox
            label="Skincare Notes"
            value={log.skincare_notes}
            onChange={(v) => setLog((p) => ({ ...p, skincare_notes: v }))}
            placeholder="Anything you noticed about your routine today..."
          />

          {/* Sleep, Exercise, Screen Time, Energy */}
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-soft)] pt-4 sm:grid-cols-4">
            <NumberBox
              icon={Moon}
              label="Sleep (hrs)"
              value={log.sleep_hours ?? ''}
              step="0.5"
              onChange={(v) => setLog((p) => ({ ...p, sleep_hours: v === '' ? null : Number(v) }))}
            />
            <NumberBox
              icon={Activity}
              label="Exercise (min)"
              value={log.exercise_minutes ?? ''}
              onChange={(v) =>
                setLog((p) => ({ ...p, exercise_minutes: v === '' ? null : Number(v) }))
              }
            />
            <NumberBox
              icon={Smartphone}
              label="Screen Time (min)"
              value={log.screen_time_minutes ?? ''}
              onChange={(v) =>
                setLog((p) => ({ ...p, screen_time_minutes: v === '' ? null : Number(v) }))
              }
            />
            <NumberBox
              icon={Sparkles}
              label="Energy (1–10)"
              value={log.energy ?? ''}
              onChange={(v) => setLog((p) => ({ ...p, energy: v === '' ? null : Number(v) }))}
            />
          </div>
        </EditorialCard>
      </div>

      {/* Weekly & Monthly Water Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold">Weekly Hydration (7 Days)</h2>
            <Droplets className="h-4 w-4 text-[var(--accent-cherry)]" />
          </div>
          <div className="flex h-36 items-end gap-2 pt-4">
            {last7Dates.map((iso) => {
              const ml = waterByDate[iso] ?? 0;
              const pct = Math.min(100, Math.round((ml / waterGoal) * 100));
              return (
                <div key={iso} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-24 w-full items-end rounded-lg bg-[var(--bg-pink)]/50 p-1">
                    <div
                      className="w-full rounded-md bg-[#7EC4EE] transition-all"
                      style={{ height: `${pct}%` }}
                      title={`${iso}: ${ml} ml`}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{iso.slice(8)}</span>
                </div>
              );
            })}
          </div>
        </EditorialCard>

        <EditorialCard className="space-y-3 p-5">
          <h2 className="font-editorial text-lg font-semibold">Monthly Hydration (30 Days)</h2>
          <div className="flex h-36 items-end gap-1 pt-4">
            {last30Dates.map((iso) => {
              const ml = waterByDate[iso] ?? 0;
              const pct = Math.min(100, Math.round((ml / waterGoal) * 100));
              return (
                <div
                  key={iso}
                  className="flex h-24 flex-1 items-end rounded-xs bg-[var(--bg-pink)]/45"
                  title={`${iso}: ${ml} ml`}
                >
                  <div
                    className="w-full rounded-xs bg-[var(--accent-cherry)]/80"
                    style={{ height: `${pct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Computed strictly from your daily logged water intake ({waterGoal} ml goal line).
          </p>
        </EditorialCard>
      </div>

      {/* Monthly Self-Care Reflection */}
      <EditorialCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl font-semibold">
            {MONTH_NAMES[selectedMonthNum - 1]} Glow-Up Reflection
          </h2>
          <button
            type="button"
            onClick={() => void handleSaveMonthlyReflection()}
            className="rounded-xl bg-[var(--bg-pink)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-cherry)]"
          >
            Save Reflection
          </button>
        </div>
        <textarea
          rows={3}
          value={monthlyReflection}
          onChange={(e) => setMonthlyReflection(e.target.value)}
          placeholder="How did your energy, skincare habits, sleep, and mood feel this month?"
          className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-cherry)]"
        />
      </EditorialCard>
    </div>
  );
}

function InputBox({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-cherry)]"
      />
    </label>
  );
}

function NumberBox({
  icon: Icon,
  label,
  value,
  step = '1',
  onChange,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  step?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="rounded-xl bg-[var(--bg-canvas)] p-3">
      <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
        <Icon className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
        <span>{label}</span>
      </span>
      <input
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
      />
    </label>
  );
}
