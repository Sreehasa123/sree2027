import React, { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  BookOpen,
  Code2,
  Droplets,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import type { HabitEntry } from '../../types/database';
import { EditorialCard } from '../ui/EditorialPrimitives';

const PASTEL_CARD_COLORS = [
  'bg-[#FBE4EA]/75 dark:bg-[#3A2532]',
  'bg-[#E9E4FA]/70 dark:bg-[#2F2843]',
  'bg-[#FDEEE2]/80 dark:bg-[#3B2B28]',
  'bg-[#E4F3EC]/70 dark:bg-[#23362F]',
  'bg-[#F6E2EE]/75 dark:bg-[#382436]',
];

interface HabitTilesGridProps {
  habits: HabitEntry[];
  habitTemplates: string[];
  waterMl: number;
  waterGoal: number;
  amSkincareDone: boolean;
  pmSkincareDone: boolean;
  dsaTodayCount: number;
  studyMinutes: number;
  sleepLogged: boolean;
  onToggleCustomHabit: (name: string) => Promise<void>;
  onAddHabitTemplate: (name: string) => Promise<void>;
  onRemoveHabitTemplate: (name: string) => Promise<void>;
  onQuickWater: () => Promise<void>;
  onToggleSkincare: (period: 'am' | 'pm') => Promise<void>;
}

function AnimatedCheckSticker() {
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-cherry)] text-white shadow-xs">
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none">
        <motion.path
          d="M3.5 8.5L6.5 11.5L12.5 4.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        />
      </svg>
    </span>
  );
}

export function HabitTilesGrid({
  habits,
  habitTemplates,
  waterMl,
  waterGoal,
  amSkincareDone,
  pmSkincareDone,
  dsaTodayCount,
  studyMinutes,
  sleepLogged,
  onToggleCustomHabit,
  onAddHabitTemplate,
  onRemoveHabitTemplate,
  onQuickWater,
  onToggleSkincare,
}: HabitTilesGridProps) {
  const [adding, setAdding] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');

  const customTiles = habitTemplates.map((name) => {
    const found = habits.find((h) => h.name === name);
    return { name, done: found?.done ?? false };
  });

  const coreTiles = [
    {
      id: 'water',
      name: 'Drink water',
      status: `${Math.round(waterMl / 250)} / ${Math.max(1, Math.round(waterGoal / 250))} glasses`,
      done: waterMl >= waterGoal,
      icon: Droplets,
      onClick: onQuickWater,
    },
    {
      id: 'am-skin',
      name: 'Skincare AM',
      status: amSkincareDone ? 'Done' : 'Not yet',
      done: amSkincareDone,
      icon: Sun,
      onClick: () => onToggleSkincare('am'),
    },
    {
      id: 'pm-skin',
      name: 'Skincare PM',
      status: pmSkincareDone ? 'Done' : 'Not yet',
      done: pmSkincareDone,
      icon: Moon,
      onClick: () => onToggleSkincare('pm'),
    },
    {
      id: 'dsa',
      name: 'DSA Practice',
      status: dsaTodayCount > 0 ? `${dsaTodayCount} solved` : 'Not yet',
      done: dsaTodayCount > 0,
      icon: Code2,
      onClick: undefined,
    },
    {
      id: 'study',
      name: 'Study / Prep',
      status: studyMinutes > 0 ? `${studyMinutes} min` : 'Not yet',
      done: studyMinutes > 0,
      icon: BookOpen,
      onClick: undefined,
    },
    {
      id: 'sleep',
      name: 'Sleep Log',
      status: sleepLogged ? 'Logged' : 'Not yet',
      done: sleepLogged,
      icon: Moon,
      onClick: undefined,
    },
  ];

  const totalDone =
    coreTiles.filter((t) => t.done).length + customTiles.filter((t) => t.done).length;
  const totalCount = coreTiles.length + customTiles.length;

  async function handleCustomToggle(name: string, currentlyDone: boolean) {
    await onToggleCustomHabit(name);
    if (!currentlyDone && totalDone + 1 === totalCount) {
      void confetti({ particleCount: 55, spread: 65, origin: { y: 0.7 } });
    }
  }

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newHabitName.trim();
    if (!cleaned) return;
    await onAddHabitTemplate(cleaned);
    setNewHabitName('');
    setAdding(false);
  }

  return (
    <EditorialCard variant="paper" paperStyle="dot" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
            Daily Habits
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {totalDone} of {totalCount} done today · tap to toggle gently
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-cherry)] shadow-xs transition hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Plant a Habit</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAddSubmit} className="flex flex-wrap gap-2 rounded-2xl bg-[var(--bg-canvas)] p-3">
          <input
            type="text"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            placeholder="e.g., Read 10 pages, Stretch 15 min, Walk outside..."
            className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent-cherry)]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[var(--accent-cherry)] px-4 py-1.5 text-xs font-semibold text-white"
          >
            Add Habit
          </button>
        </form>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {coreTiles.map((tile) => {
          const Icon = tile.icon;
          const Interactive = tile.onClick ? motion.button : motion.div;
          return (
            <Interactive
              key={tile.id}
              type={tile.onClick ? 'button' : undefined}
              onClick={tile.onClick}
              whileTap={tile.onClick ? { scale: 0.96 } : undefined}
              whileHover={{ y: -3, rotate: tile.onClick ? -0.6 : 0 }}
              className={`sticky-note-fold relative flex min-h-[118px] flex-col justify-between rounded-2xl border p-3.5 text-left shadow-xs transition ${
                tile.done
                  ? 'border-[var(--accent-cherry)]/45 bg-[var(--bg-pink)]'
                  : 'border-[var(--border-soft)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-canvas)] text-[var(--accent-cherry)] shadow-xs">
                  <Icon className="h-4 w-4" />
                </div>
                {tile.done && <AnimatedCheckSticker />}
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--text-plum)]">{tile.name}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{tile.status}</p>
              </div>
            </Interactive>
          );
        })}

        {customTiles.map((tile, idx) => (
          <motion.div
            key={tile.name}
            whileHover={{ y: -3, rotate: 0.6 }}
            className={`sticky-note-fold group relative flex min-h-[118px] flex-col justify-between rounded-2xl border p-3.5 shadow-xs transition ${
              tile.done
                ? 'border-[var(--accent-cherry)]/45 bg-[var(--bg-pink)]'
                : `border-[var(--border-soft)] ${PASTEL_CARD_COLORS[idx % PASTEL_CARD_COLORS.length].split(' ')[0]}`
            }`}
          >
            <button
              type="button"
              onClick={() => void onRemoveHabitTemplate(tile.name)}
              aria-label={`Remove habit ${tile.name}`}
              className="absolute top-2 right-2 hidden rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600 group-hover:block"
            >
              <Trash2 className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={() => void handleCustomToggle(tile.name, tile.done)}
              className="flex h-full flex-col justify-between text-left"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--accent-rose)] shadow-xs">
                  <Sparkles className="h-4 w-4" />
                </div>
                {tile.done && <AnimatedCheckSticker />}
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--text-plum)]">{tile.name}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {tile.done ? 'Done ✓' : 'Not yet'}
                </p>
              </div>
            </button>
          </motion.div>
        ))}
      </div>
    </EditorialCard>
  );
}
