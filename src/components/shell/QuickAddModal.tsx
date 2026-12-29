import React, { useEffect, useState } from 'react';
import { Bell, BookOpen, Droplets, X } from 'lucide-react';
import { getIstSnapshot } from '../../lib/dateIst';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

type QuickTab = 'note' | 'water' | 'reminder';

export function QuickAddModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useApp();
  const todayIst = getIstSnapshot().dateIso;

  const [tab, setTab] = useState<QuickTab>('note');
  const [noteText, setNoteText] = useState('');
  const [waterMl, setWaterMl] = useState(250);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDate, setReminderDate] = useState(todayIst);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user) {
      setFeedback('Please configure Supabase and sign in first.');
      return;
    }

    setSaving(true);
    setFeedback(null);

    if (tab === 'note') {
      if (!noteText.trim()) {
        setFeedback('Write a little note first.');
        setSaving(false);
        return;
      }
      const { error } = await supabase.from('journal_entries').insert({
        user_id: user.id,
        day_date: todayIst,
        entry_kind: 'note',
        content: noteText.trim(),
      });
      if (error) {
        setFeedback(error.message);
      } else {
        setNoteText('');
        setFeedback(`Saved to ${todayIst}.`);
      }
    } else if (tab === 'water') {
      const { data: existing } = await supabase
        .from('daily_logs')
        .select('id, water_ml')
        .eq('user_id', user.id)
        .eq('day_date', todayIst)
        .maybeSingle();

      const nextWater = (existing?.water_ml ?? 0) + Number(waterMl);
      const { error } = await supabase.from('daily_logs').upsert(
        {
          user_id: user.id,
          day_date: todayIst,
          water_ml: nextWater,
        },
        { onConflict: 'user_id,day_date' }
      );
      if (error) {
        setFeedback(error.message);
      } else {
        setFeedback(`Added ${waterMl} ml (Today: ${nextWater} ml).`);
      }
    } else {
      if (!reminderTitle.trim()) {
        setFeedback('Enter a reminder title.');
        setSaving(false);
        return;
      }
      const { error } = await supabase.from('reminders').insert({
        user_id: user.id,
        title: reminderTitle.trim(),
        due_date: reminderDate,
        source_module: 'quick_add',
      });
      if (error) {
        setFeedback(error.message);
      } else {
        setReminderTitle('');
        setFeedback(`Reminder set for ${reminderDate}.`);
      }
    }

    setSaving(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick add"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-xs"
    >
      <div className="editorial-card w-full max-w-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
              Quick Add
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Today (IST): {todayIst}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-pink)]"
            aria-label="Close quick add"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex gap-2 rounded-xl bg-[var(--bg-pink)] p-1">
          {[
            { id: 'note', label: 'Quick Note', icon: BookOpen },
            { id: 'water', label: 'Water', icon: Droplets },
            { id: 'reminder', label: 'Reminder', icon: Bell },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id as QuickTab);
                  setFeedback(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-plum)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {tab === 'note' && (
            <textarea
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Capture a quick thought, win, or reflection for today..."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
            />
          )}

          {tab === 'water' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                {[150, 250, 500].map((ml) => (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => setWaterMl(ml)}
                    className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition ${
                      waterMl === ml
                        ? 'border-[var(--accent-cherry)] bg-[var(--bg-pink)] text-[var(--accent-cherry)]'
                        : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--text-plum)]'
                    }`}
                  >
                    +{ml} ml
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={50}
                step={50}
                value={waterMl}
                onChange={(e) => setWaterMl(Number(e.target.value) || 250)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
              />
            </div>
          )}

          {tab === 'reminder' && (
            <div className="space-y-3">
              <input
                type="text"
                value={reminderTitle}
                onChange={(e) => setReminderTitle(e.target.value)}
                placeholder="e.g., Follow up on AI internship application"
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
              />
              <input
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
              />
            </div>
          )}

          {feedback && (
            <p className="rounded-xl bg-[var(--bg-pink)] px-3 py-2 text-xs text-[var(--text-plum)]">
              {feedback}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[var(--accent-cherry)] py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save to My 2027'}
          </button>
        </form>
      </div>
    </div>
  );
}
