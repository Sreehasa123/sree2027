import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Wind } from 'lucide-react';
import { EditorialCard } from '../ui/EditorialPrimitives';

const PHASES = [
  { label: 'Inhale', seconds: 4, scale: 1.3 },
  { label: 'Hold', seconds: 4, scale: 1.3 },
  { label: 'Exhale', seconds: 6, scale: 0.88 },
] as const;

export function BreatheCard() {
  const [durationMin, setDurationMin] = useState(1);
  const [running, setRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);

  useEffect(() => {
    if (!running) return;
    const totalTimer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return durationMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(totalTimer);
  }, [running, durationMin]);

  useEffect(() => {
    if (!running) return;
    const current = PHASES[phaseIndex];
    const phaseTimer = window.setTimeout(() => {
      setPhaseIndex((idx) => (idx + 1) % PHASES.length);
    }, current.seconds * 1000);
    return () => window.clearTimeout(phaseTimer);
  }, [running, phaseIndex]);

  function toggleSession() {
    if (running) {
      setRunning(false);
    } else {
      setSecondsLeft(durationMin * 60);
      setPhaseIndex(0);
      setRunning(true);
    }
  }

  const currentPhase = PHASES[phaseIndex];
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <EditorialCard variant="paper" className="flex flex-col justify-between space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
            Breathe
          </h2>
          <p className="text-xs text-[var(--text-muted)]">4–4–6 calm reset between study blocks</p>
        </div>
        <Wind className="h-5 w-5 text-[var(--accent-rose)]" />
      </div>

      <div className="flex flex-col items-center justify-center py-2">
        <div className="relative flex h-36 w-36 items-center justify-center">
          {/* Outer concentric aura ripple */}
          <motion.div
            aria-hidden="true"
            animate={
              running
                ? { scale: currentPhase.scale * 1.15, opacity: [0.18, 0.36, 0.18] }
                : { scale: [1, 1.07, 1], opacity: [0.15, 0.25, 0.15] }
            }
            transition={{
              duration: running ? currentPhase.seconds : 4.5,
              repeat: running ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            className="absolute h-28 w-28 rounded-full bg-[var(--bg-blush)]/45 blur-[1px]"
          />

          {/* Soft ring border */}
          <motion.div
            aria-hidden="true"
            animate={
              running
                ? { scale: currentPhase.scale * 1.06 }
                : { scale: 1 }
            }
            transition={{ duration: running ? currentPhase.seconds : 0.4, ease: 'easeInOut' }}
            className="absolute h-26 w-26 rounded-full border border-[var(--accent-rose)]/35"
          />

          {/* Main Breathing Orb */}
          <motion.div
            animate={
              running
                ? { scale: currentPhase.scale }
                : { scale: [0.98, 1.02, 0.98] }
            }
            transition={{
              duration: running ? currentPhase.seconds : 4.5,
              repeat: running ? 0 : Infinity,
              ease: 'easeInOut',
            }}
            className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[var(--bg-blush)] via-[var(--bg-pink)] to-[var(--bg-lilac)] shadow-md"
          >
            <span className="font-editorial text-sm font-semibold text-[var(--text-plum)]">
              {running ? currentPhase.label : 'Pause'}
            </span>
          </motion.div>
        </div>
        {running && (
          <p className="mt-1 text-xs font-medium text-[var(--text-muted)]">
            {mins}:{secs} remaining
          </p>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex justify-center gap-1.5">
          {[1, 2, 3].map((m) => (
            <button
              key={m}
              type="button"
              disabled={running}
              onClick={() => {
                setDurationMin(m);
                setSecondsLeft(m * 60);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                durationMin === m
                  ? 'bg-[var(--bg-pink)] text-[var(--accent-cherry)]'
                  : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={toggleSession}
          className="w-full rounded-xl bg-[var(--accent-cherry)] py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
        >
          {running ? 'End Session' : 'Begin Breathing'}
        </motion.button>
      </div>
    </EditorialCard>
  );
}
