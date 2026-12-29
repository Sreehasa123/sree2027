import { useState } from 'react';
import { Flower2, Moon, Sparkles, Sun } from 'lucide-react';
import {
  EditorialCard,
  KindEmptyState,
  PolaroidCard,
  ProgressRing,
  RibbonBookmark,
  SpiralRingRow,
  WashiTape,
  WaxSealStamp,
} from '../components/ui/EditorialPrimitives';
import { LivingSkyHero } from '../components/home/LivingSkyHero';
import { PouringWaterCard } from '../components/home/PouringWaterCard';
import { GrowthTreeCard } from '../components/home/GrowthTreeCard';
import { BreatheCard } from '../components/home/BreatheCard';
import { getIstSnapshot } from '../lib/dateIst';
import { addDaysIso } from '../lib/calendar2027';
import { useApp } from '../context/AppContext';

const SWATCHES = [
  { name: 'Cream Canvas', hex: '#FFF9F5', text: '#3A2432' },
  { name: 'Powder Pink', hex: '#FBE4EA', text: '#3A2432' },
  { name: 'Blush', hex: '#F4B8C8', text: '#3A2432' },
  { name: 'Lilac', hex: '#D9CCF1', text: '#3A2432' },
  { name: 'Cherry', hex: '#B3163B', text: '#FFFFFF' },
  { name: 'Rose Gold', hex: '#B76E79', text: '#FFFFFF' },
  { name: 'Plum Text', hex: '#3A2432', text: '#FFF9F5' },
];

export function StylePreviewPage() {
  const { settings, localTheme, setLocalTheme, updateSettings, localReducedMotion, localDecorations } = useApp();
  const activeTheme = settings?.theme ?? localTheme;
  const [previewWater, setPreviewWater] = useState(0);
  const [previewMood, setPreviewMood] = useState('');
  const ist = getIstSnapshot();
  const previewDateWindow = Array.from({ length: 28 }, (_, idx) => addDaysIso(ist.dateIso, idx - 27));

  function toggleTheme() {
    const next = activeTheme === 'light' ? 'soft-dark' : 'light';
    setLocalTheme(next);
    if (settings) void updateSettings({ theme: next });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Design System · Tactile Editorial Edition
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Minimal Soft-Girl Gen-Z Editorial
          </h1>
          <p className="font-handwritten mt-1 text-2xl text-[var(--text-muted)]">
            “Romanticize your routine. Build your dreams. Become her.”
          </p>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-plum)] shadow-xs transition hover:bg-[var(--bg-pink)]"
        >
          {activeTheme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          <span>Switch to {activeTheme === 'light' ? 'Soft Dark' : 'Cream Light'}</span>
        </button>
      </div>

      {/* Palette Swatches */}
      <EditorialCard>
        <h2 className="font-editorial text-xl font-semibold">Color Tokens</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {SWATCHES.map((swatch) => (
            <div
              key={swatch.name}
              className="rounded-2xl border border-[var(--border-soft)] p-3"
              style={{ backgroundColor: swatch.hex, color: swatch.text }}
            >
              <p className="text-xs font-semibold">{swatch.name}</p>
              <p className="mt-1 font-mono text-[11px] opacity-85">{swatch.hex}</p>
            </div>
          ))}
        </div>
      </EditorialCard>

      {/* Typography & Components */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <EditorialCard variant="paper" paperStyle="dot" className="space-y-4 lg:col-span-2">
          <h2 className="font-editorial text-xl font-semibold">Typography Scale & Dot-Grid Paper</h2>
          <div className="space-y-3 border-t border-[var(--border-soft)] pt-4">
            <div>
              <span className="text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
                Fraunces · Editorial Heading
              </span>
              <p className="font-editorial text-3xl font-semibold">HELLO, SREEHASA! 🎀</p>
            </div>
            <div>
              <span className="text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
                DM Sans · Clean Body & Trackers
              </span>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                Little progress every day. A completely different me by December. Built with 8px spacing, generous white space, and soft plum shadows.
              </p>
            </div>
            <div>
              <span className="text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
                Caveat · Handwritten Notes
              </span>
              <p className="font-handwritten text-2xl text-[var(--accent-cherry)]">
                One problem today is better than zero ♡
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 border-t border-[var(--border-soft)] pt-4">
            <ProgressRing percentage={0} label="0%" sublabel="Real Data" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[var(--bg-pink)] px-3 py-1 text-xs font-medium text-[var(--accent-cherry)]">
                  Powder Pink Pill
                </span>
                <span className="rounded-full bg-[var(--bg-lilac)]/60 px-3 py-1 text-xs font-medium text-[var(--text-plum)]">
                  Lilac Tag
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Progress rings & stats stay at 0 until real user entries are logged.
              </p>
            </div>
          </div>
        </EditorialCard>

        <PolaroidCard caption="Washi-tape polaroid frame" tilt="right" tapeTone="gingham">
          <div className="flex h-44 flex-col items-center justify-center bg-[var(--bg-pink)] px-4 text-center">
            <Flower2 className="h-8 w-8 text-[var(--accent-cherry)]" strokeWidth={1.5} />
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Private photos uploaded by you will appear in tilted polaroids with washi-tape accents.
            </p>
          </div>
        </PolaroidCard>
      </div>

      {/* Physical Stationery Craftsmanship */}
      <EditorialCard variant="paper" paperStyle="lined" className="relative space-y-5 pt-8">
        <WashiTape tone="lilac" rotate={-1} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
              Realistic Tactile Stationery
            </p>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
              Hardcover Binding, Wax Seals, Ribbon Bookmarks & Washi Tapes
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <WaxSealStamp label="2027" size="md" />
            <RibbonBookmark label="DEC" reducedMotion={localReducedMotion} />
          </div>
        </div>

        <div className="planner-hardcover rounded-2xl p-3">
          <div className="overflow-hidden rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)]">
            <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-paper-alt)] py-1">
              <SpiralRingRow count={10} orientation="horizontal" />
            </div>
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
              <div className="dot-grid-paper sticky-note-fold relative rounded-xl border border-[var(--border-soft)] p-4 pt-6">
                <WashiTape tone="gingham" rotate={-2} />
                <p className="font-editorial text-sm font-semibold">Dot-Grid Stationery</p>
                <p className="font-handwritten mt-1 text-lg text-[var(--text-muted)]">
                  Tactile planner spreads with metallic rose-gold coils.
                </p>
              </div>
              <div className="ruled-paper sticky-note-fold relative rounded-xl border border-[var(--border-soft)] p-4 pt-6">
                <WashiTape tone="gold" rotate={1.5} />
                <p className="font-editorial text-sm font-semibold">Ruled Diary Paper</p>
                <p className="font-handwritten mt-1 text-lg text-[var(--text-muted)]">
                  Soft cream pages that turn smoothly in 3D.
                </p>
              </div>
            </div>
          </div>
        </div>
      </EditorialCard>

      <KindEmptyState
        title="Kind Empty States, Never Guilt-Tripping"
        description="Whenever a tracker has no entries yet, it greets you softly with a gentle invitation to begin at your own pace."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pink)] px-4 py-1.5 text-xs font-medium text-[var(--accent-cherry)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Zero fake data · Real records only</span>
          </span>
        }
      />

      {/* Interactive Storybook Components Preview */}
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Animated Storybook Widgets
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-semibold text-[var(--text-plum)]">
            Living Sky Hero, Pouring Glass, Blossom Tree & Breathe
          </h2>
        </div>

        <LivingSkyHero
          displayName="SREEHASA"
          ist={ist}
          daysUntil2027={4}
          dailyProgressPct={Math.round((Math.min(2500, previewWater) / 2500) * 100)}
          motivation="Romanticize your routine. Build your dreams. Become her."
          onCycleMotivation={() => {}}
          reducedMotion={localReducedMotion}
          decorationsEnabled={localDecorations}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <PouringWaterCard
            waterMl={previewWater}
            waterGoal={2500}
            mood={previewMood}
            onAddWater={async (ml) => setPreviewWater((w) => w + ml)}
            onSelectMood={async (m) => setPreviewMood(m)}
          />
          <GrowthTreeCard
            activeDaysCount={0}
            dsaSolvedTotal={0}
            journalsTotal={0}
            recentActiveDates={new Set()}
            dateWindow={previewDateWindow}
          />
          <BreatheCard />
        </div>
      </div>
    </div>
  );
}
