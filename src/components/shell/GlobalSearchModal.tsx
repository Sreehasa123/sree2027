import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { NAV_ITEMS } from '../../lib/navigation';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';

interface SearchResult {
  id: string;
  label: string;
  subtitle: string;
  path: string;
}

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [dbResults, setDbResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setDbResults([]);
      return;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !user || !supabase || trimmed.length < 2) {
      setDbResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      if (!supabase) return;
      setSearching(true);
      const pattern = `%${trimmed}%`;
      const [journals, dsa, projects, apps, nss] = await Promise.all([
        supabase
          .from('journal_entries')
          .select('id, day_date, title, content')
          .eq('user_id', user.id)
          .or(`title.ilike.${pattern},content.ilike.${pattern}`)
          .limit(5),
        supabase
          .from('dsa_problems')
          .select('id, name, topic, status')
          .eq('user_id', user.id)
          .ilike('name', pattern)
          .limit(5),
        supabase
          .from('projects')
          .select('id, title, record_scope, status')
          .eq('user_id', user.id)
          .ilike('title', pattern)
          .limit(5),
        supabase
          .from('career_applications')
          .select('id, company, role, status')
          .eq('user_id', user.id)
          .or(`company.ilike.${pattern},role.ilike.${pattern}`)
          .limit(5),
        supabase
          .from('nss_activities')
          .select('id, name, village, record_scope')
          .eq('user_id', user.id)
          .ilike('name', pattern)
          .limit(5),
      ]);

      const next: SearchResult[] = [
        ...(journals.data ?? []).map((j) => ({
          id: `journal-${j.id}`,
          label: j.title || `Journal entry (${j.day_date})`,
          subtitle: `Journal · ${j.day_date}`,
          path: '/journal',
        })),
        ...(dsa.data ?? []).map((d) => ({
          id: `dsa-${d.id}`,
          label: d.name,
          subtitle: `DSA · ${d.topic} · ${d.status}`,
          path: '/dsa',
        })),
        ...(projects.data ?? []).map((p) => ({
          id: `proj-${p.id}`,
          label: p.title,
          subtitle: `Project (${p.record_scope}) · ${p.status}`,
          path: '/projects',
        })),
        ...(apps.data ?? []).map((a) => ({
          id: `app-${a.id}`,
          label: `${a.company} — ${a.role}`,
          subtitle: `Career · ${a.status}`,
          path: '/career',
        })),
        ...(nss.data ?? []).map((n) => ({
          id: `nss-${n.id}`,
          label: n.name,
          subtitle: `NSS (${n.record_scope})${n.village ? ` · ${n.village}` : ''}`,
          path: '/nss',
        })),
      ];
      setDbResults(next);
      setSearching(false);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [open, query, user]);

  if (!open) return null;

  const trimmed = query.trim().toLowerCase();
  const pageMatches = NAV_ITEMS.filter(
    (item) =>
      !trimmed ||
      item.label.toLowerCase().includes(trimmed) ||
      item.group.toLowerCase().includes(trimmed)
  );

  function goTo(path: string) {
    navigate(path);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-16 backdrop-blur-xs"
    >
      <div className="editorial-card w-full max-w-xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-[var(--border-soft)] px-4 py-3.5">
          <Search className="h-4 w-4 text-[var(--accent-rose)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, journal notes, DSA problems, projects, NSS..."
            className="flex-1 bg-transparent text-sm text-[var(--text-plum)] outline-none placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-pink)]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="soft-scrollbar max-h-[60vh] space-y-4 overflow-y-auto p-4">
          {dbResults.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Your Saved Records
              </p>
              <div className="space-y-1">
                {dbResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => goTo(res.path)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-[var(--bg-pink)]"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--text-plum)]">{res.label}</p>
                      <p className="text-xs text-[var(--text-muted)]">{res.subtitle}</p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {searching && (
            <p className="text-xs text-[var(--text-muted)]">Searching your records...</p>
          )}

          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Sections
            </p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {pageMatches.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(item.path)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-plum)] transition hover:bg-[var(--bg-pink)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--accent-rose)]" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
