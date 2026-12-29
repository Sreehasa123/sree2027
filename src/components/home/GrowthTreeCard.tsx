import { motion } from 'framer-motion';
import { Flower2 } from 'lucide-react';
import { EditorialCard } from '../ui/EditorialPrimitives';

const BLOSSOM_POSITIONS = [
  { cx: 100, cy: 52, r: 9, color: '#F4B8C8' },
  { cx: 78, cy: 62, r: 8, color: '#FBE4EA' },
  { cx: 122, cy: 64, r: 8, color: '#D9CCF1' },
  { cx: 64, cy: 80, r: 9, color: '#F4B8C8' },
  { cx: 136, cy: 82, r: 9, color: '#FBE4EA' },
  { cx: 94, cy: 76, r: 10, color: '#B3163B' },
  { cx: 112, cy: 86, r: 8, color: '#F4B8C8' },
  { cx: 52, cy: 96, r: 7, color: '#D9CCF1' },
  { cx: 148, cy: 98, r: 7, color: '#F4B8C8' },
  { cx: 76, cy: 96, r: 8, color: '#FBE4EA' },
  { cx: 126, cy: 102, r: 8, color: '#B3163B' },
  { cx: 100, cy: 98, r: 7, color: '#D9CCF1' },
];

export function GrowthTreeCard({
  activeDaysCount,
  dsaSolvedTotal,
  journalsTotal,
  recentActiveDates,
  dateWindow,
}: {
  activeDaysCount: number;
  dsaSolvedTotal: number;
  journalsTotal: number;
  recentActiveDates: Set<string>;
  dateWindow: string[];
}) {
  // Real points computed strictly from real records (0 when empty)
  const realPoints = activeDaysCount * 10 + dsaSolvedTotal * 5 + journalsTotal * 8;
  const level = Math.floor(realPoints / 50) + 1;
  const unlockedBlossoms = Math.min(
    BLOSSOM_POSITIONS.length,
    Math.floor(realPoints / 15)
  );

  return (
    <EditorialCard variant="paper" className="flex flex-col justify-between space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
            2027 Blossom Tree
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Level {level} · {realPoints} real growth pts
          </p>
        </div>
        <Flower2 className="h-5 w-5 text-[var(--accent-cherry)]" />
      </div>

      {/* Animated SVG Cherry Blossom Tree */}
      <div className="flex justify-center">
        <svg viewBox="0 0 200 165" className="h-40 w-48" aria-label="2027 growth tree">
          {/* Soft ground mound */}
          <ellipse cx="100" cy="152" rx="68" ry="10" fill="var(--bg-pink)" />

          {/* Gently swaying canopy */}
          <motion.g
            style={{ transformOrigin: '100px 150px' }}
            animate={{ rotate: [-1.2, 1.2, -1.2] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          >
            {/* Trunk & Branches */}
            <path
              d="M100 150 Q98 118 100 94 M100 112 Q80 96 64 84 M100 108 Q120 94 136 84 M100 96 Q88 76 80 64 M100 94 Q112 76 122 66"
              stroke="#8B635C"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />

            {/* Soft base foliage */}
            <ellipse
              cx="100"
              cy="82"
              rx="52"
              ry="34"
              fill={unlockedBlossoms > 0 ? '#E8F0E6' : 'var(--bg-canvas)'}
              opacity="0.72"
            />

            {/* Blossoms unlocked strictly by real user activity */}
            {BLOSSOM_POSITIONS.map((b, idx) => {
              const visible = idx < unlockedBlossoms;
              if (!visible) return null;
              return (
                <motion.g key={idx}>
                  <motion.circle
                    cx={b.cx}
                    cy={b.cy}
                    r={b.r}
                    fill={b.color}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: [1, 1.06, 1], opacity: 0.94 }}
                    transition={{
                      scale: { duration: 4 + (idx % 3), repeat: Infinity, ease: 'easeInOut' },
                      opacity: { delay: idx * 0.04, duration: 0.35 },
                    }}
                  />
                  <circle cx={b.cx} cy={b.cy} r={2} fill="#FFF9F5" opacity="0.8" />
                </motion.g>
              );
            })}

            {unlockedBlossoms === 0 && (
              <motion.circle
                cx="100"
                cy="64"
                r="4"
                fill="#F4B8C8"
                animate={{ scale: [1, 1.25, 1], opacity: [0.55, 0.95, 0.55] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </motion.g>

          {/* Drifting petal when at least 1 blossom has bloomed */}
          {unlockedBlossoms > 0 && (
            <motion.ellipse
              cx="88"
              cy="82"
              rx="3"
              ry="2"
              fill="#F4B8C8"
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{
                y: [0, 64],
                x: [0, 20, 6],
                opacity: [0, 0.9, 0],
              }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </svg>
      </div>

      {unlockedBlossoms === 0 && (
        <p className="text-center text-[11px] text-[var(--text-muted)]">
          Log a win, water, or DSA to bloom
        </p>
      )}

      {/* Consistency Mini-Grid (Real Logged Days) */}
      <div className="border-t border-[var(--border-soft)] pt-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Consistency · Recent {dateWindow.length} days</span>
          <span>{activeDaysCount} active</span>
        </div>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}
        >
          {dateWindow.map((iso) => {
            const active = recentActiveDates.has(iso);
            return (
              <div
                key={iso}
                title={iso}
                className={`h-2.5 w-2.5 rounded-[3px] transition ${
                  active ? 'bg-[var(--accent-cherry)] shadow-xs' : 'bg-[var(--bg-pink)]/65'
                }`}
              />
            );
          })}
        </div>
      </div>
    </EditorialCard>
  );
}
