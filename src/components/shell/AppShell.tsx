import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Plus, Search, Sparkles, Sun, X } from 'lucide-react';
import { NAV_ITEMS } from '../../lib/navigation';
import { getIstSnapshot } from '../../lib/dateIst';
import { useApp } from '../../context/AppContext';
import {
  AmbientMusicToggle,
  FloatingMotif,
  RibbonBookmark,
  WaxSealStamp,
} from '../ui/EditorialPrimitives';
import { GlobalSearchModal } from './GlobalSearchModal';
import { QuickAddModal } from './QuickAddModal';

const GROUPS = [
  'Daily',
  'Placements & Growth',
  'Story & Records',
  'Reflections & Setup',
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    profile,
    settings,
    isLocalMode,
    localTheme,
    localDecorations,
    localReducedMotion,
    localMusic,
    setLocalTheme,
    updateSettings,
  } = useApp();

  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(localMusic);
  const [now, setNow] = useState(() => new Date());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    setMusicOn(localMusic);
  }, [localMusic]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const birthdayMmDd = profile?.birthday_date?.slice(5, 10) || '10-03';
  const ist = useMemo(() => getIstSnapshot(now, birthdayMmDd), [now, birthdayMmDd]);
  const activeRoute = NAV_ITEMS.find((item) => item.path === location.pathname);
  const activeTheme = settings?.theme ?? localTheme;

  function handleThemeToggle() {
    const next = activeTheme === 'light' ? 'soft-dark' : 'light';
    setLocalTheme(next);
    if (settings) {
      void updateSettings({ theme: next });
    }
  }

  function handleMusicToggle() {
    const next = !musicOn;
    setMusicOn(next);
    if (settings) {
      void updateSettings({ music_enabled: next });
    }
  }

  const sidebarContent = (
    <div className="linen-cover relative flex h-full flex-col">
      {/* Subtle stitched inner bookbinding margin */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-3 right-2.5 left-2.5 rounded-2xl border border-dashed border-[var(--border-soft)]/70"
      />

      <div className="relative border-b border-[var(--border-soft)] px-5 py-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-editorial rose-gold-foil text-2xl font-semibold tracking-tight">
              MY 2027
            </p>
            <p className="font-handwritten text-base text-[var(--accent-rose)]">
              The Year of Becoming
            </p>
          </div>
          <div className="flex items-center gap-2">
            {localDecorations && (
              <WaxSealStamp label="27" size="sm" animated={false} className="hidden lg:inline-flex" />
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-lg p-1.5 text-[var(--text-muted)] lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <nav className="soft-scrollbar relative flex-1 space-y-5 overflow-y-auto px-4 py-4" aria-label="Primary">
        {GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-widest text-[var(--text-muted)] uppercase">
                {group}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) =>
                        `relative flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                          isActive
                            ? 'text-[var(--accent-cherry)] font-semibold'
                            : 'text-[var(--text-plum)] hover:bg-[var(--bg-pink)]/50'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="activeSidebarTab"
                              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                              className="absolute inset-0 rounded-xl border border-[var(--accent-rose)]/25 bg-[var(--bg-pink)] shadow-xs"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-2.5 truncate">
                            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {!item.implemented && (
                            <span className="relative z-10 ml-2 shrink-0 rounded-full bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[9px] text-[var(--text-muted)]">
                              {item.phase}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div>
          <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-widest text-[var(--text-muted)] uppercase">
            Design
          </p>
          <NavLink
            to="/style-preview"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                isActive
                  ? 'bg-[var(--bg-pink)] font-semibold text-[var(--accent-cherry)]'
                  : 'text-[var(--text-plum)] hover:bg-[var(--bg-pink)]/50'
              }`
            }
          >
            <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Style Preview</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-plum)]">
      {/* Desktop Planner Spine Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-soft)] bg-[var(--bg-surface)] shadow-[4px_0_24px_-12px_rgba(58,36,50,0.12)] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[var(--border-soft)] bg-[var(--bg-surface)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--bg-canvas)]/88 backdrop-blur-md">
          <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            {localDecorations && (
              <div className="pointer-events-none absolute top-0 left-6 hidden md:block">
                <RibbonBookmark
                  label={ist.dayOf2027 ? `D${ist.dayOf2027}` : '27'}
                  reducedMotion={localReducedMotion}
                />
              </div>
            )}

            <div className="flex min-w-0 items-center gap-3 md:pl-14">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2 text-[var(--text-plum)] lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  <span className="hidden sm:inline">{ist.weekday}, </span>
                  <span>{ist.formattedDate}</span> ·{' '}
                  <span className="whitespace-nowrap font-semibold text-[var(--text-plum)]">
                    {ist.timeDisplay} IST
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isLocalMode && (
                <NavLink
                  to="/settings"
                  title="Saved locally on this PC — click to manage backup or cloud sync"
                  className="hidden items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-pink)]/70 px-2.5 py-1 text-[10px] font-semibold text-[var(--accent-cherry)] sm:inline-flex"
                >
                  Saved on PC
                </NavLink>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] shadow-xs transition hover:bg-[var(--bg-pink)] hover:text-[var(--text-plum)]"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden rounded bg-[var(--bg-pink)] px-1.5 py-0.5 text-[10px] sm:inline">
                  Ctrl+K
                </kbd>
              </button>

              <motion.button
                type="button"
                whileTap={localReducedMotion ? undefined : { scale: 0.96 }}
                onClick={() => setQuickAddOpen(true)}
                title="Quick Add"
                aria-label="Quick Add"
                className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-cherry)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
              </motion.button>

              <AmbientMusicToggle enabled={musicOn} onToggle={handleMusicToggle} />

              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label="Toggle theme"
                className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2 text-[var(--text-plum)] shadow-xs transition hover:bg-[var(--bg-pink)]"
              >
                {activeTheme === 'light' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {!isOnline && (
            <div className="mb-4 rounded-xl bg-[var(--bg-pink)] px-4 py-2 text-xs font-medium text-[var(--text-plum)]">
              You&apos;re currently offline — cached pages remain viewable; new edits will need an internet connection to sync with Supabase.
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={localReducedMotion ? false : { opacity: 0, y: 8, scale: 0.995 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={localReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <FloatingMotif
        motif={activeRoute?.motif ?? 'flower'}
        enabled={localDecorations}
        reducedMotion={localReducedMotion}
      />

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
