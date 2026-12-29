import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Droplets, Plus } from 'lucide-react';
import { EditorialCard } from '../ui/EditorialPrimitives';

const MOOD_OPTIONS = [
  { label: 'Rough', emoji: '🌧️' },
  { label: 'Low', emoji: '🫧' },
  { label: 'Okay', emoji: '☁️' },
  { label: 'Good', emoji: '🌸' },
  { label: 'Great', emoji: '✨' },
];

export function PouringWaterCard({
  waterMl,
  waterGoal,
  mood,
  onAddWater,
  onSelectMood,
}: {
  waterMl: number;
  waterGoal: number;
  mood: string;
  onAddWater: (ml: number) => Promise<void>;
  onSelectMood: (nextMood: string) => Promise<void>;
}) {
  const [pouring, setPouring] = useState(false);
  const clipId = useId();
  const gradId = useId();

  const ratio = Math.max(0, Math.min(1, waterMl / Math.max(1, waterGoal)));
  const glasses = Math.floor(waterMl / 250);
  const goalGlasses = Math.max(1, Math.round(waterGoal / 250));

  async function handlePour(ml: number) {
    setPouring(true);
    await onAddWater(ml);
    window.setTimeout(() => setPouring(false), 780);
  }

  // Water fill height inside SVG glass (y ranges from 140 empty to 42 full)
  const fillHeight = Math.round(ratio * 98);
  const fillY = 140 - fillHeight;

  return (
    <EditorialCard variant="paper" className="flex flex-col justify-between space-y-5">
      <div>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
              Drink Water
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {glasses} of {goalGlasses} glasses · {waterMl} / {waterGoal} ml
            </p>
          </div>
          <Droplets className="h-5 w-5 text-[var(--accent-cherry)]" />
        </div>

        {/* Animated Glass SVG */}
        <div className="relative my-3 flex flex-col items-center justify-center">
          <svg viewBox="0 0 140 164" className="h-40 w-36" aria-label="Water intake glass">
            <defs>
              <clipPath id={clipId}>
                <path d="M38 36 L102 36 L94 140 Q93 144 88 144 L52 144 Q47 144 46 140 Z" />
              </clipPath>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A9DCF7" />
                <stop offset="55%" stopColor="#72BBE8" />
                <stop offset="100%" stopColor="#4F9FD4" />
              </linearGradient>
            </defs>

            {/* Soft coaster shadow under the glass */}
            <ellipse cx="70" cy="152" rx="34" ry="5" fill="var(--border-soft)" opacity="0.55" />

            {/* Pouring Stream Animation */}
            <AnimatePresence>
              {pouring && (
                <motion.g
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <motion.path
                    d="M70 4 Q73 22 70 44"
                    stroke="#89C4E8"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                    animate={{ pathLength: [0.3, 1, 0.4] }}
                    transition={{ duration: 0.6 }}
                  />
                  <motion.circle
                    cx="62"
                    cy={Math.max(46, fillY)}
                    r="3.2"
                    fill="#BAE1F7"
                    animate={{ y: [-4, -15, -4], opacity: [0.95, 0] }}
                    transition={{ duration: 0.6 }}
                  />
                  <motion.circle
                    cx="78"
                    cy={Math.max(46, fillY)}
                    r="2.6"
                    fill="#BAE1F7"
                    animate={{ y: [-2, -12, -2], opacity: [0.95, 0] }}
                    transition={{ duration: 0.55 }}
                  />
                </motion.g>
              )}
            </AnimatePresence>

            {/* Glass Silhouette */}
            <path
              d="M35 32 L105 32 L96 142 Q95 148 88 148 L52 148 Q45 148 44 142 Z"
              fill="var(--bg-canvas)"
              stroke="var(--border-soft)"
              strokeWidth="2.5"
            />

            {/* Liquid Inside Glass with Live Sloshing Wave & Bubbles */}
            <g clipPath={`url(#${clipId})`}>
              <motion.rect
                x={34}
                width={72}
                y={fillY}
                height={fillHeight + 14}
                initial={{ y: fillY, height: fillHeight + 14 }}
                animate={{ y: fillY, height: fillHeight + 14 }}
                transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                fill={`url(#${gradId})`}
              />

              {waterMl > 0 && (
                <>
                  {/* Animated sloshing wave crest */}
                  <motion.path
                    d={`M 20 ${fillY} Q 45 ${fillY - 5} 70 ${fillY} T 120 ${fillY} L 120 ${fillY + 12} L 20 ${fillY + 12} Z`}
                    fill="#C6E9FC"
                    opacity="0.65"
                    animate={{ x: [-12, 12, -12] }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  />

                  {/* Effervescent rising micro-bubbles */}
                  {[
                    { cx: 56, delay: 0.1, dur: 2.6 },
                    { cx: 74, delay: 0.9, dur: 3.1 },
                    { cx: 65, delay: 1.7, dur: 2.8 },
                  ].map((b, i) => (
                    <motion.circle
                      key={i}
                      cx={b.cx}
                      cy={136}
                      r={1.7}
                      fill="#FFFFFF"
                      initial={{ y: 0, opacity: 0 }}
                      animate={{
                        y: [0, -Math.max(12, 136 - Math.max(46, fillY + 4))],
                        opacity: [0, 0.75, 0],
                      }}
                      transition={{
                        duration: b.dur,
                        delay: b.delay,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                    />
                  ))}
                </>
              )}
            </g>

            {/* Glass rim elliptical highlight */}
            <ellipse
              cx="70"
              cy="32"
              rx="35"
              ry="3.5"
              fill="none"
              stroke="var(--border-soft)"
              strokeWidth="1.5"
              opacity="0.7"
            />

            {/* Subtle glass vertical shine */}
            <path
              d="M45 46 L50 132"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M95 52 L92 124"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.3"
            />
          </svg>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => void handlePour(250)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Pour a glass (+250 ml)</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => void handlePour(500)}
              className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-plum)] hover:bg-[var(--bg-pink)]"
            >
              +500 ml
            </motion.button>
          </div>
        </div>
      </div>

      {/* How do you feel? Mood Picker */}
      <div className="border-t border-[var(--border-soft)] pt-4">
        <p className="mb-2.5 text-center text-xs font-semibold text-[var(--text-muted)]">
          How do you feel today?
        </p>
        <div className="grid grid-cols-5 gap-1.5">
          {MOOD_OPTIONS.map((item) => {
            const active = mood.toLowerCase() === item.label.toLowerCase();
            return (
              <motion.button
                key={item.label}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => void onSelectMood(active ? '' : item.label)}
                className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-medium transition ${
                  active
                    ? 'border-[var(--accent-cherry)] bg-[var(--bg-pink)] text-[var(--accent-cherry)] shadow-xs'
                    : 'border-transparent bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:bg-[var(--bg-pink)]/50'
                }`}
              >
                <span className="text-base">{item.emoji}</span>
                <span>{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </EditorialCard>
  );
}
