import { Link } from 'react-router-dom';
import { CalendarClock, Sparkles } from 'lucide-react';
import { EditorialCard } from '../components/ui/EditorialPrimitives';
import type { NavItem } from '../lib/navigation';

const PHASE_NAMES: Record<NavItem['phase'], string> = {
  P1: 'Phase 1 — Foundation & Setup',
  P2: 'Phase 2 — Home, Calendar & End-of-Day Journal',
  P3: 'Phase 3 — DSA, Placements & Career',
  P4: 'Phase 4 — Glow-Up, Life Unlocked & Planners',
  P5: 'Phase 5 — History, 2027 Records, Memories & Yearbook',
};

export function ModuleRoadmapPage({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <div className="space-y-6">
      <EditorialCard className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-pink)] text-[var(--accent-cherry)]">
            <Icon className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-lilac)]/55 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-plum)]">
              <CalendarClock className="h-3 w-3" />
              <span>Scheduled in {PHASE_NAMES[item.phase]}</span>
            </span>
            <h1 className="font-editorial mt-2 text-2xl font-semibold text-[var(--text-plum)]">
              {item.label}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Database schema & Row Level Security tables for this module are already in place. Interactive UI for <strong className="font-medium text-[var(--text-plum)]">{item.label}</strong> will be built in {item.phase}.
            </p>
          </div>
        </div>
      </EditorialCard>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-cherry)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
        >
          <span>Open Settings & Profile</span>
        </Link>
        <Link
          to="/style-preview"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-plum)] transition hover:bg-[var(--bg-pink)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
          <span>View Style Preview</span>
        </Link>
      </div>
    </div>
  );
}
