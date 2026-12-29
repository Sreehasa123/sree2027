import { useCallback, useEffect, useState } from 'react';
import { Save, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MONTH_NAMES } from '../lib/calendar2027';
import { supabase } from '../lib/supabase';
import { EditorialCard } from '../components/ui/EditorialPrimitives';
import type { PersonalDevRating } from '../types/database';

const DIMENSIONS: Array<{ key: keyof PersonalDevRating; label: string }> = [
  { key: 'technical', label: 'Technical' },
  { key: 'english', label: 'English' },
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'speaking', label: 'Speaking' },
  { key: 'confidence', label: 'Confidence' },
  { key: 'networking', label: 'Networking' },
  { key: 'fashion', label: 'Fashion' },
  { key: 'styling', label: 'Styling' },
  { key: 'ui_ux', label: 'UI/UX' },
  { key: 'canva', label: 'Canva' },
  { key: 'figma', label: 'Figma' },
  { key: 'photography', label: 'Photography' },
  { key: 'discipline', label: 'Discipline' },
  { key: 'time_management', label: 'Time Management' },
  { key: 'independence', label: 'Independence' },
  { key: 'self_respect', label: 'Self-Respect' },
  { key: 'emotional_growth', label: 'Emotional Growth' },
];

export function PersonalDevPage() {
  const { user } = useApp();
  const [monthNum, setMonthNum] = useState(1);
  const [allMonths, setAllMonths] = useState<PersonalDevRating[]>([]);
  const [current, setCurrent] = useState<Partial<PersonalDevRating>>({ month_number: 1 });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase
      .from('personal_dev_ratings')
      .select('*')
      .eq('user_id', user.id)
      .order('month_number', { ascending: true });
    const list = (data as PersonalDevRating[] | null) ?? [];
    setAllMonths(list);
    const found = list.find((m) => m.month_number === monthNum);
    setCurrent(found ?? { month_number: monthNum, reflection: '' });
  }, [user, monthNum]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const found = allMonths.find((m) => m.month_number === monthNum);
    setCurrent(found ?? { month_number: monthNum, reflection: '' });
  }, [monthNum, allMonths]);

  async function handleSave() {
    if (!supabase || !user) return;
    setSaving(true);
    const payload: Record<string, unknown> = {
      user_id: user.id,
      month_number: monthNum,
      reflection: current.reflection ?? '',
    };
    for (const d of DIMENSIONS) {
      payload[d.key] = current[d.key] ?? null;
    }

    const { data, error } = await supabase
      .from('personal_dev_ratings')
      .upsert(payload, { onConflict: 'user_id,month_number' })
      .select('*')
      .single();

    setSaving(false);
    if (error) {
      setFeedback(error.message);
    } else if (data) {
      const saved = data as PersonalDevRating;
      setAllMonths((prev) => {
        const exists = prev.some((x) => x.month_number === monthNum);
        return exists
          ? prev.map((x) => (x.month_number === monthNum ? saved : x))
          : [...prev, saved];
      });
      setFeedback(`${MONTH_NAMES[monthNum - 1]} self-ratings saved.`);
    }
  }

  const filledScores = DIMENSIONS.map((d) => current[d.key] as number | null).filter(
    (v): v is number => typeof v === 'number'
  );
  const avgScore = filledScores.length
    ? (filledScores.reduce((a, b) => a + b, 0) / filledScores.length).toFixed(1)
    : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            17 Dimensions · Monthly Self-Ratings (1–10)
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Personal Development
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Rate yourself honestly at the end of each month — blanks stay blank until you score them.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : `Save ${MONTH_NAMES[monthNum - 1]}`}</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[var(--bg-pink)] px-4 py-2.5 text-xs font-medium text-[var(--text-plum)]">
          {feedback}
        </div>
      )}

      <EditorialCard className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {MONTH_NAMES.map((m, idx) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonthNum(idx + 1)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                monthNum === idx + 1
                  ? 'bg-[var(--accent-cherry)] text-white'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
              }`}
            >
              {m.slice(0, 3)}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-pink)] px-3.5 py-1 text-xs font-semibold text-[var(--accent-cherry)]">
          <TrendingUp className="h-3.5 w-3.5" />
          <span>Month Avg: {avgScore} / 10</span>
        </div>
      </EditorialCard>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DIMENSIONS.map((dim) => {
          const val = (current[dim.key] as number | null) ?? null;
          return (
            <EditorialCard key={dim.key} className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[var(--text-plum)]">{dim.label}</span>
                <span className="font-editorial text-lg font-semibold text-[var(--accent-cherry)]">
                  {val !== null ? `${val}/10` : '—'}
                </span>
              </div>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }, (_, idx) => idx + 1).map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() =>
                      setCurrent((prev) => ({
                        ...prev,
                        [dim.key]: val === score ? null : score,
                      }))
                    }
                    className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                      val !== null && score <= val
                        ? 'bg-[var(--accent-cherry)] text-white'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]'
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </EditorialCard>
          );
        })}
      </div>

      <EditorialCard className="space-y-2">
        <label className="block">
          <span className="font-editorial text-lg font-semibold">
            {MONTH_NAMES[monthNum - 1]} Growth Reflection
          </span>
          <textarea
            rows={3}
            value={current.reflection ?? ''}
            onChange={(e) => setCurrent((prev) => ({ ...prev, reflection: e.target.value }))}
            placeholder="What shifted in your confidence, skills, style, or mindset this month?"
            className="mt-2 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-cherry)]"
          />
        </label>
      </EditorialCard>
    </div>
  );
}
