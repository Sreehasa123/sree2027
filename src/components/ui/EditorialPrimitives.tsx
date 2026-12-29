import React, { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Flower2, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';

export function EditorialCard({
  children,
  className = '',
  variant = 'surface',
  paperStyle = 'plain',
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'surface' | 'pink' | 'paper';
  paperStyle?: 'plain' | 'dot' | 'lined';
}) {
  const variantClass =
    variant === 'pink'
      ? 'pink-editorial-card'
      : variant === 'paper'
      ? 'paper-sheet'
      : 'editorial-card';
  const paperClass =
    paperStyle === 'dot'
      ? 'dot-grid-paper'
      : paperStyle === 'lined'
      ? 'ruled-paper'
      : '';

  return (
    <div
      className={`${variantClass} ${paperClass} p-6 transition-all duration-200 ${className}`}
    >
      {children}
    </div>
  );
}

export function WashiTape({
  tone = 'blush',
  rotate = -2,
  className = '',
}: {
  tone?: 'blush' | 'gingham' | 'lilac' | 'gold';
  rotate?: number;
  className?: string;
}) {
  const toneClass =
    tone === 'gingham'
      ? 'washi-tape-gingham'
      : tone === 'lilac'
      ? 'washi-tape-lilac'
      : tone === 'gold'
      ? 'washi-tape-gold'
      : '';

  return (
    <div
      aria-hidden="true"
      style={{ transform: `translateX(-50%) rotate(${rotate}deg)` }}
      className={`washi-tape ${toneClass} ${className}`}
    />
  );
}

export function PolaroidCard({
  children,
  caption,
  tilt = 'left',
  tapeTone = 'gingham',
  className = '',
}: {
  children: React.ReactNode;
  caption?: string;
  tilt?: 'left' | 'right' | 'none';
  tapeTone?: 'blush' | 'gingham' | 'lilac' | 'gold';
  className?: string;
}) {
  const tiltClass =
    tilt === 'left' ? '-rotate-1' : tilt === 'right' ? 'rotate-1' : '';
  return (
    <div className={`polaroid-frame ${tiltClass} ${className}`}>
      <WashiTape tone={tapeTone} rotate={tilt === 'left' ? 2 : -2} />
      <div className="relative overflow-hidden rounded-lg">
        {children}
        {/* Subtle glossy photo sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25 opacity-60"
        />
      </div>
      {caption && (
        <p className="font-handwritten mt-3 text-center text-xl leading-tight text-[var(--text-plum)]">
          {caption}
        </p>
      )}
    </div>
  );
}

/**
 * Realistic metallic rose-gold twin-wire spiral rings for open planner spreads.
 */
export function SpiralRingRow({
  count = 9,
  orientation = 'vertical',
  className = '',
}: {
  count?: number;
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}) {
  const rings = Array.from({ length: count });

  if (orientation === 'horizontal') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none flex items-center justify-around px-6 ${className}`}
      >
        {rings.map((_, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <div className="h-2.5 w-2.5 rounded-full bg-[var(--text-plum)]/20 shadow-inner" />
            <div
              className="-mt-1.5 h-5 w-2 rounded-full border border-[#A45C68]/50 shadow-sm"
              style={{
                background:
                  'linear-gradient(90deg, #B76E79 0%, #F7D8CE 45%, #A45C68 100%)',
              }}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex flex-col items-center justify-around py-6 ${className}`}
    >
      {rings.map((_, idx) => (
        <div key={idx} className="relative flex items-center">
          <div className="h-3 w-3 rounded-full bg-[var(--text-plum)]/22 shadow-inner" />
          <div
            className="-mx-1.5 z-10 h-2.5 w-8 rounded-full border border-[#A45C68]/55 shadow-sm"
            style={{
              background:
                'linear-gradient(180deg, #F7D8CE 0%, #C99672 45%, #9B5260 100%)',
            }}
          />
          <div className="h-3 w-3 rounded-full bg-[var(--text-plum)]/22 shadow-inner" />
        </div>
      ))}
    </div>
  );
}

/**
 * Embossed wax seal stamp badge — great for "Saved in 2027" feedback or cover embellishments.
 */
export function WaxSealStamp({
  label = '2027',
  size = 'md',
  animated = true,
  className = '',
}: {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9 text-[9px]'
      : size === 'lg'
      ? 'h-16 w-16 text-xs'
      : 'h-12 w-12 text-[10px]';

  return (
    <motion.div
      initial={animated ? { scale: 1.35, opacity: 0, rotate: -14 } : false}
      animate={{ scale: 1, opacity: 1, rotate: -6 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full shadow-md ${dims} ${className}`}
      style={{
        background:
          'radial-gradient(circle at 32% 30%, #DF3B63 0%, #B3163B 62%, #820D29 100%)',
        boxShadow:
          '0 4px 12px rgba(179, 22, 59, 0.35), inset 0 2px 4px rgba(255, 220, 228, 0.35), inset 0 -3px 6px rgba(65, 6, 20, 0.4)',
      }}
    >
      <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full border border-white/35 bg-black/5">
        <span className="font-editorial font-semibold tracking-wider text-[#FFF5F7] uppercase">
          {label}
        </span>
      </div>
    </motion.div>
  );
}

/**
 * Gently swaying satin ribbon bookmark peeking out of the planner spine/header.
 */
export function RibbonBookmark({
  label,
  reducedMotion = false,
  className = '',
}: {
  label?: string;
  reducedMotion?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      aria-hidden="true"
      animate={reducedMotion ? undefined : { rotate: [-1.8, 1.8, -1.8] }}
      transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: 'top center' }}
      className={`pointer-events-none relative flex flex-col items-center ${className}`}
    >
      <div
        className="flex min-h-[38px] w-6 items-center justify-center shadow-md"
        style={{
          background:
            'linear-gradient(90deg, #981031 0%, #B3163B 45%, #D43459 75%, #981031 100%)',
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
        }}
      >
        {label && (
          <span className="text-[9px] font-bold tracking-tighter text-white/90">
            {label}
          </span>
        )}
      </div>
    </motion.div>
  );
}

export function AnimatedSavePill({
  message,
  onClear,
}: {
  message: string | null;
  onClear?: () => void;
}) {
  if (!message) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6 }}
      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-cherry)]/25 bg-[var(--bg-pink)] px-4 py-2.5 text-xs font-medium text-[var(--text-plum)] shadow-xs"
    >
      <div className="flex items-center gap-2.5">
        <WaxSealStamp label="♡" size="sm" />
        <div className="flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-[var(--accent-cherry)]" />
          <span>{message}</span>
        </div>
      </div>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="text-[11px] font-semibold text-[var(--accent-cherry)] hover:underline"
        >
          Dismiss
        </button>
      )}
    </motion.div>
  );
}

export function ProgressRing({
  percentage,
  size = 96,
  strokeWidth = 8,
  label,
  sublabel,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-label={`Progress ${Math.round(clamped)}%`}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-cherry)" />
            <stop offset="100%" stopColor="var(--accent-rose)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="var(--bg-pink)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.65s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-editorial text-lg font-semibold text-[var(--text-plum)]">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Renders at most one gentle floating motif per screen (butterflies, stars, or flowers)
 * and automatically hides when decorations are turned off or reduced motion is active.
 */
export function FloatingMotif({
  motif = 'flower',
  enabled = true,
  reducedMotion = false,
}: {
  motif?: 'butterfly' | 'star' | 'flower';
  enabled?: boolean;
  reducedMotion?: boolean;
}) {
  if (!enabled) return null;

  const Icon = motif === 'star' ? Star : motif === 'butterfly' ? Sparkles : Flower2;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed right-6 bottom-6 z-10 text-[var(--accent-rose)] opacity-45"
      animate={
        reducedMotion
          ? undefined
          : {
              y: [0, -8, 0],
              rotate: [-4, 4, -4],
            }
      }
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <Icon className="h-7 w-7" strokeWidth={1.5} />
    </motion.div>
  );
}

export function KindEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <EditorialCard variant="paper" paperStyle="dot" className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-pink)] text-[var(--accent-cherry)] shadow-xs">
        <Flower2 className="h-6 w-6" strokeWidth={1.6} />
      </div>
      <h3 className="font-editorial text-xl font-medium text-[var(--text-plum)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </EditorialCard>
  );
}

/**
 * Gentle Web Audio soft ambient chord pad (no external audio network dependency).
 */
export function AmbientMusicToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!enabled) {
      if (gainRef.current && ctxRef.current) {
        gainRef.current.gain.setTargetAtTime(0, ctxRef.current.currentTime, 0.25);
      }
      setPlaying(false);
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctxRef.current) {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);

        // Warm soft major-7th ambient pad (Fmaj7: F4, A4, C5, E5)
        const freqs = [349.23, 440.0, 523.25, 659.25];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = f;
          oscGain.gain.value = 0.012 / (idx + 1);
          osc.connect(oscGain);
          oscGain.connect(master);
          osc.start();
        });

        ctxRef.current = ctx;
        gainRef.current = master;
      }

      if (ctxRef.current.state === 'suspended') {
        void ctxRef.current.resume();
      }
      if (gainRef.current) {
        gainRef.current.gain.setTargetAtTime(0.4, ctxRef.current.currentTime, 0.4);
      }
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }, [enabled]);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onToggle}
      title={playing ? 'Mute gentle ambient music' : 'Play gentle ambient music'}
      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-plum)] transition hover:bg-[var(--bg-pink)]"
    >
      {playing ? <Volume2 className="h-3.5 w-3.5 text-[var(--accent-cherry)]" /> : <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
      <span>{playing ? 'Music On' : 'Music'}</span>
    </button>
  );
}
