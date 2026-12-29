import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cake, RefreshCw, Sparkles } from 'lucide-react';
import { ProgressRing } from '../ui/EditorialPrimitives';
import type { IstClockSnapshot } from '../../lib/dateIst';

interface LivingSkyHeroProps {
  displayName: string;
  ist: IstClockSnapshot;
  daysUntil2027: number;
  dailyProgressPct: number;
  motivation: string;
  onCycleMotivation: () => void;
  reducedMotion?: boolean;
  decorationsEnabled?: boolean;
}

function getTimePhase(time24: string): {
  label: string;
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  hillBack: string;
  hillFront: string;
  isNight: boolean;
} {
  const hour = Number(time24.slice(0, 2));
  if (hour >= 5 && hour < 12) {
    return {
      label: 'Good morning',
      skyTop: '#FDE8D7',
      skyBottom: '#FBE4EA',
      sunColor: '#F9C59B',
      hillBack: '#E9D6DF',
      hillFront: '#DFC5D2',
      isNight: false,
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      label: 'Good afternoon',
      skyTop: '#E9EFFA',
      skyBottom: '#FFF9F5',
      sunColor: '#FCE3A6',
      hillBack: '#E7D8E8',
      hillFront: '#DFC8DA',
      isNight: false,
    };
  }
  if (hour >= 17 && hour < 20) {
    return {
      label: 'Good evening',
      skyTop: '#F4B8C8',
      skyBottom: '#FDE7DC',
      sunColor: '#F59CA9',
      hillBack: '#D8BDD2',
      hillFront: '#C8A5BF',
      isNight: false,
    };
  }
  return {
    label: 'Good evening',
    skyTop: '#2E2130',
    skyBottom: '#4A3148',
    sunColor: '#FBE4EA',
    hillBack: '#3A2438',
    hillFront: '#2B1B29',
    isNight: true,
  };
}

const NIGHT_STARS = [
  { left: '12%', top: '16%', size: 3, delay: 0.2 },
  { left: '28%', top: '11%', size: 2.5, delay: 1.1 },
  { left: '44%', top: '22%', size: 3.5, delay: 0.7 },
  { left: '61%', top: '14%', size: 2.5, delay: 1.7 },
  { left: '77%', top: '20%', size: 3, delay: 0.4 },
  { left: '89%', top: '12%', size: 2.5, delay: 1.4 },
];

const SAKURA_PETALS = [
  { left: '16%', delay: 0, duration: 9 },
  { left: '38%', delay: 2.3, duration: 11 },
  { left: '64%', delay: 1.2, duration: 10 },
  { left: '82%', delay: 3.8, duration: 12 },
];

export function LivingSkyHero({
  displayName,
  ist,
  daysUntil2027,
  dailyProgressPct,
  motivation,
  onCycleMotivation,
  reducedMotion = false,
  decorationsEnabled = true,
}: LivingSkyHeroProps) {
  const phase = getTimePhase(ist.time24);
  const textClass = phase.isNight ? 'text-[#F9ECF2]' : 'text-[#3A2432]';
  const subTextClass = phase.isNight ? 'text-[#E3CCD8]' : 'text-[#6A4A5B]';

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-[var(--border-soft)] shadow-[var(--shadow-book)]"
      style={{
        background: `linear-gradient(180deg, ${phase.skyTop} 0%, ${phase.skyBottom} 100%)`,
      }}
    >
      {/* Living Animated Landscape Backdrop */}
      {decorationsEnabled && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Night Twinkling Stars */}
          {phase.isNight &&
            NIGHT_STARS.map((star, idx) => (
              <motion.span
                key={idx}
                style={{
                  left: star.left,
                  top: star.top,
                  width: star.size,
                  height: star.size,
                }}
                className="absolute rounded-full bg-[#FFF5F7]"
                animate={
                  reducedMotion
                    ? undefined
                    : { opacity: [0.25, 0.95, 0.25], scale: [0.9, 1.35, 0.9] }
                }
                transition={{
                  duration: 3.2,
                  delay: star.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}

          {/* Sun / Moon with soft atmospheric halo */}
          <motion.div
            className="absolute top-6 right-14 h-16 w-16 rounded-full opacity-90"
            style={{
              backgroundColor: phase.sunColor,
              boxShadow: `0 0 48px 14px ${phase.sunColor}66`,
            }}
            animate={reducedMotion ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          />
          {phase.isNight && (
            <div
              className="absolute top-5 right-12 h-14 w-14 rounded-full"
              style={{ backgroundColor: phase.skyTop, opacity: 0.9 }}
            />
          )}

          {/* Drifting Cloud 1 */}
          <motion.svg
            viewBox="0 0 120 44"
            className="absolute top-5 left-[18%] h-10 w-28 opacity-75"
            animate={reducedMotion ? undefined : { x: [0, 28, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M20 34h72a12 12 0 0 0 2-23.8A17 17 0 0 0 62 7a14 14 0 0 0-26 5.5A11 11 0 0 0 20 34Z"
              fill={phase.isNight ? '#5C445D' : '#FFFFFF'}
            />
          </motion.svg>

          {/* Drifting Cloud 2 */}
          <motion.svg
            viewBox="0 0 100 36"
            className="absolute top-12 right-[32%] h-8 w-24 opacity-65"
            animate={reducedMotion ? undefined : { x: [0, -24, 0] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M18 28h58a10 10 0 0 0 2-19.8A14 14 0 0 0 51 6a12 12 0 0 0-22 4.5A9 9 0 0 0 18 28Z"
              fill={phase.isNight ? '#5C445D' : '#FFFFFF'}
            />
          </motion.svg>

          {/* Floating Hot Air Balloon */}
          <motion.svg
            viewBox="0 0 44 60"
            className="absolute top-8 right-[24%] h-14 w-10 opacity-90"
            animate={
              reducedMotion
                ? undefined
                : { y: [0, -10, 0], x: [0, 7, 0], rotate: [-1.5, 1.5, -1.5] }
            }
            transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="22" cy="20" rx="14" ry="17" fill="#F4B8C8" />
            <path d="M22 3c5 0 8 7.5 8 17s-3 17-8 17" fill="#D9CCF1" opacity="0.85" />
            <path d="M16 36l2 8m10-8l-2 8" stroke="#B76E79" strokeWidth="1.2" />
            <rect x="17" y="44" width="10" height="7" rx="2" fill="#B76E79" />
          </motion.svg>

          {/* Gently drifting sakura petals */}
          {!reducedMotion &&
            SAKURA_PETALS.map((petal, idx) => (
              <motion.span
                key={idx}
                style={{ left: petal.left, top: '-8px' }}
                className="absolute h-2.5 w-3.5 rounded-full bg-[#F4B8C8]/75"
                animate={{
                  y: [0, 210],
                  x: [0, 18, -10, 16],
                  rotate: [0, 180, 320],
                  opacity: [0, 0.85, 0.85, 0],
                }}
                transition={{
                  duration: petal.duration,
                  delay: petal.delay,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            ))}

          {/* Rolling Hills & Shimmering Pond */}
          <svg
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            className="absolute right-0 bottom-0 left-0 h-24 w-full opacity-90"
          >
            <path
              d="M0,120 Q260,55 560,115 T1200,95 L1200,180 L0,180 Z"
              fill={phase.hillBack}
            />
            <path
              d="M0,140 Q320,90 700,138 T1200,122 L1200,180 L0,180 Z"
              fill={phase.hillFront}
            />
            {/* Calm reflective pond */}
            <ellipse
              cx="880"
              cy="158"
              rx="145"
              ry="16"
              fill={phase.isNight ? '#5C4B75' : '#D9CCF1'}
              opacity="0.7"
            />
            {/* Water shimmer ripples */}
            <motion.line
              x1="815"
              y1="156"
              x2="925"
              y2="156"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinecap="round"
              animate={reducedMotion ? undefined : { opacity: [0.15, 0.65, 0.15], x: [-6, 6, -6] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.line
              x1="845"
              y1="163"
              x2="905"
              y2="163"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinecap="round"
              animate={reducedMotion ? undefined : { opacity: [0.55, 0.15, 0.55], x: [5, -5, 5] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>

          {/* Swaying Flowers */}
          {[
            { left: '7%', color: '#B3163B', delay: 0 },
            { left: '11%', color: '#F4B8C8', delay: 0.6 },
            { left: '46%', color: '#D9CCF1', delay: 1.1 },
            { left: '84%', color: '#B3163B', delay: 0.3 },
          ].map((fl, i) => (
            <motion.svg
              key={i}
              viewBox="0 0 24 36"
              style={{ left: fl.left }}
              className="absolute bottom-2 h-8 w-5 origin-bottom opacity-85"
              animate={reducedMotion ? undefined : { rotate: [-4, 4, -4] }}
              transition={{ duration: 4, delay: fl.delay, repeat: Infinity, ease: 'easeInOut' }}
            >
              <path d="M12 36V14" stroke="#7BA089" strokeWidth="2" strokeLinecap="round" />
              <circle cx="12" cy="10" r="5" fill={fl.color} />
              <circle cx="12" cy="10" r="2" fill="#FFF9F5" />
            </motion.svg>
          ))}
        </div>
      )}

      {/* Foreground Hero Content */}
      <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 md:flex-row md:items-center">
        <div className="space-y-2.5">
          <p className={`text-xs font-semibold tracking-widest uppercase ${subTextClass}`}>
            {phase.label} · {ist.weekday}, {ist.formattedDate} · {ist.timeDisplay} IST
          </p>
          <h1 className={`font-editorial text-3xl font-semibold tracking-tight sm:text-4xl ${textClass}`}>
            HELLO, {displayName}! 🎀
          </h1>
          <p className={`text-sm font-medium ${textClass}`}>
            Little progress every day. A completely different me by December.
          </p>

          <div className="pt-1">
            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { scale: 1.02 }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              onClick={onCycleMotivation}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)]/90 px-4 py-1.5 text-left text-xs text-[var(--text-plum)] shadow-xs backdrop-blur-xs transition hover:bg-[var(--bg-surface)]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cherry)]" />
              <span className="font-handwritten text-lg leading-none">“{motivation}”</span>
              <RefreshCw className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
            </motion.button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4 self-start rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)]/85 p-4 shadow-sm backdrop-blur-md md:self-center">
          <ProgressRing
            percentage={dailyProgressPct}
            size={96}
            strokeWidth={8}
            sublabel="Today"
          />
          <div className="space-y-2 text-xs">
            <div className="rounded-xl bg-[var(--bg-pink)]/80 px-3 py-1.5">
              <p className="text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
                2027 Progress
              </p>
              {ist.dayOf2027 !== null ? (
                <p className="font-semibold text-[var(--text-plum)]">
                  Day {ist.dayOf2027} of 365 · {ist.daysLeftIn2027} left
                </p>
              ) : (
                <p className="font-semibold text-[var(--text-plum)]">
                  {daysUntil2027 > 0
                    ? `${daysUntil2027} day${daysUntil2027 === 1 ? '' : 's'} until 2027`
                    : '2027 Archive'}
                </p>
              )}
            </div>

            <Link
              to="/birthday"
              className="flex items-center gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-1.5 transition hover:bg-[var(--bg-pink)]"
            >
              <Cake className="h-4 w-4 text-[var(--accent-cherry)]" />
              <div>
                <p className="text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
                  Birthday · 3 Oct
                </p>
                <p className="font-semibold text-[var(--text-plum)]">
                  {ist.isBirthdayToday
                    ? 'Happy Birthday! 🎀'
                    : `${ist.birthdayCountdownDays} days to go`}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
