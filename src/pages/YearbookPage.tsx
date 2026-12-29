import { useCallback, useEffect, useState } from 'react';
import { Printer, Save, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { EditorialCard } from '../components/ui/EditorialPrimitives';

interface RealYearbookStats {
  dsaSolved: number;
  projects2027: number;
  applications: number;
  interviews: number;
  hackathons: number;
  achievements2027: number;
  skillsReady: number;
  nss2027: number;
  leadership2027: number;
  totalWaterLiters: number;
  skincareDays: number;
  personalDevAvg: string;
  memories2027: number;
  photosCount: number;
  lessonsList: string[];
}

const EMPTY_STATS: RealYearbookStats = {
  dsaSolved: 0,
  projects2027: 0,
  applications: 0,
  interviews: 0,
  hackathons: 0,
  achievements2027: 0,
  skillsReady: 0,
  nss2027: 0,
  leadership2027: 0,
  totalWaterLiters: 0,
  skincareDays: 0,
  personalDevAvg: '—',
  memories2027: 0,
  photosCount: 0,
  lessonsList: [],
};

export function YearbookPage() {
  const { user, profile } = useApp();
  const [stats, setStats] = useState<RealYearbookStats>(EMPTY_STATS);
  const [starterLetter, setStarterLetter] = useState('');
  const [lessonsSummary, setLessonsSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadYearbook = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    const [
      dsaRes,
      projRes,
      careerRes,
      hackRes,
      achRes,
      skillsRes,
      nssRes,
      leadRes,
      logsRes,
      journalsRes,
      devRes,
      memRes,
      unlockedRes,
      notesRes,
    ] = await Promise.all([
      supabase.from('dsa_problems').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Solved'),
      supabase.from('projects').select('lessons, screenshot_paths').eq('user_id', user.id).eq('record_scope', '2027'),
      supabase.from('career_applications').select('status, interview_date').eq('user_id', user.id),
      supabase.from('hackathons').select('lessons').eq('user_id', user.id),
      supabase.from('achievements').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('record_scope', '2027'),
      supabase.from('placement_roadmap').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'Ready'),
      supabase.from('nss_activities').select('lessons, photo_paths').eq('user_id', user.id).eq('record_scope', '2027'),
      supabase.from('leadership_records').select('lessons, photo_paths').eq('user_id', user.id).eq('record_scope', '2027'),
      supabase.from('daily_logs').select('water_ml, am_skincare, pm_skincare, learned, photo_paths').eq('user_id', user.id).gte('day_date', '2027-01-01').lte('day_date', '2027-12-31'),
      supabase.from('journal_entries').select('learning, photo_paths').eq('user_id', user.id).gte('day_date', '2027-01-01').lte('day_date', '2027-12-31'),
      supabase.from('personal_dev_ratings').select('*').eq('user_id', user.id),
      supabase.from('memories').select('photo_paths').eq('user_id', user.id).eq('record_scope', '2027'),
      supabase.from('life_unlocked').select('photo_path').eq('user_id', user.id),
      supabase.from('yearbook_notes').select('*').eq('user_id', user.id).maybeSingle(),
    ]);

    const logs = logsRes.data ?? [];
    const totalWaterMl = logs.reduce((acc, l) => acc + (l.water_ml ?? 0), 0);
    const skincareDays = logs.filter(
      (l) =>
        l.am_skincare?.cleanse ||
        l.am_skincare?.moisturise ||
        l.am_skincare?.sunscreen ||
        l.pm_skincare?.cleanse ||
        l.pm_skincare?.moisturise
    ).length;

    const careerList = careerRes.data ?? [];
    const interviews = careerList.filter(
      (c) => c.status === 'Interview' || Boolean(c.interview_date)
    ).length;

    const devRows = devRes.data ?? [];
    const devDims = [
      'technical', 'english', 'vocabulary', 'speaking', 'confidence', 'networking',
      'fashion', 'styling', 'ui_ux', 'canva', 'figma', 'photography',
      'discipline', 'time_management', 'independence', 'self_respect', 'emotional_growth',
    ];
    const allScores: number[] = [];
    for (const row of devRows) {
      for (const k of devDims) {
        const val = (row as Record<string, unknown>)[k];
        if (typeof val === 'number') allScores.push(val);
      }
    }
    const personalDevAvg = allScores.length
      ? `${(allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1)}/10`
      : '—';

    const photosCount =
      (projRes.data ?? []).reduce((a, p) => a + (p.screenshot_paths?.length ?? 0), 0) +
      (nssRes.data ?? []).reduce((a, n) => a + (n.photo_paths?.length ?? 0), 0) +
      (leadRes.data ?? []).reduce((a, l) => a + (l.photo_paths?.length ?? 0), 0) +
      logs.reduce((a, l) => a + (l.photo_paths?.length ?? 0), 0) +
      (journalsRes.data ?? []).reduce((a, j) => a + (j.photo_paths?.length ?? 0), 0) +
      (memRes.data ?? []).reduce((a, m) => a + (m.photo_paths?.length ?? 0), 0) +
      (unlockedRes.data ?? []).filter((u) => Boolean(u.photo_path)).length;

    const lessonsList = [
      ...(projRes.data ?? []).map((p) => p.lessons).filter(Boolean),
      ...(hackRes.data ?? []).map((h) => h.lessons).filter(Boolean),
      ...(nssRes.data ?? []).map((n) => n.lessons).filter(Boolean),
      ...(leadRes.data ?? []).map((l) => l.lessons).filter(Boolean),
      ...logs.map((l) => l.learned).filter(Boolean),
      ...(journalsRes.data ?? []).map((j) => j.learning).filter(Boolean),
    ].slice(0, 12);

    setStats({
      dsaSolved: dsaRes.count ?? 0,
      projects2027: projRes.data?.length ?? 0,
      applications: careerList.length,
      interviews,
      hackathons: hackRes.data?.length ?? 0,
      achievements2027: achRes.count ?? 0,
      skillsReady: skillsRes.count ?? 0,
      nss2027: nssRes.data?.length ?? 0,
      leadership2027: leadRes.data?.length ?? 0,
      totalWaterLiters: Math.round((totalWaterMl / 1000) * 10) / 10,
      skincareDays,
      personalDevAvg,
      memories2027: memRes.data?.length ?? 0,
      photosCount,
      lessonsList,
    });

    setStarterLetter(notesRes.data?.starter_letter ?? '');
    setLessonsSummary(notesRes.data?.lessons_summary ?? '');
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadYearbook();
  }, [loadYearbook]);

  async function saveNotes() {
    if (!supabase || !user) return;
    setSaving(true);
    const { error } = await supabase.from('yearbook_notes').upsert(
      {
        user_id: user.id,
        starter_letter: starterLetter,
        lessons_summary: lessonsSummary,
      },
      { onConflict: 'user_id' }
    );
    setSaving(false);
    setSavedMsg(error ? error.message : 'Yearbook reflection saved.');
  }

  const statTiles = [
    { label: 'DSA Solved', value: stats.dsaSolved },
    { label: '2027 Projects', value: stats.projects2027 },
    { label: 'Applications', value: stats.applications },
    { label: 'Interviews', value: stats.interviews },
    { label: 'Hackathons', value: stats.hackathons },
    { label: 'Achievements', value: stats.achievements2027 },
    { label: 'Placement Skills Ready', value: stats.skillsReady },
    { label: 'NSS Diaries', value: stats.nss2027 },
    { label: 'Leadership Records', value: stats.leadership2027 },
    { label: 'Water Logged (L)', value: stats.totalWaterLiters },
    { label: 'Skincare Days', value: stats.skincareDays },
    { label: 'Growth Avg', value: stats.personalDevAvg },
    { label: 'Memories Saved', value: stats.memories2027 },
    { label: 'Photos Uploaded', value: stats.photosCount },
    { label: 'Lessons Captured', value: stats.lessonsList.length },
  ];

  return (
    <div className="space-y-6">
      <EditorialCard variant="pink" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-cherry)] uppercase">
            2027 Yearbook · {profile?.full_name || 'Mandalapu Gnana Sreehasa'}
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)] sm:text-4xl">
            LOOK HOW FAR I&apos;VE COME
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            100% computed strictly from your real 2027 records — zero invented numbers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-cherry)] px-4 py-2.5 text-xs font-semibold text-white print:hidden"
        >
          <Printer className="h-4 w-4" />
          <span>Export Yearbook PDF</span>
        </button>
      </EditorialCard>

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Computing your real 2027 totals...</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {statTiles.map((tile) => (
            <EditorialCard key={tile.label} className="p-4 text-center">
              <p className="font-editorial text-2xl font-semibold text-[var(--accent-cherry)]">
                {tile.value}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">{tile.label}</p>
            </EditorialCard>
          ))}
        </div>
      )}

      {savedMsg && (
        <div className="rounded-xl bg-[var(--bg-pink)] px-4 py-2 text-xs font-medium">{savedMsg}</div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl font-semibold">
              TO THE GIRL WHO STARTED 2027...
            </h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveNotes()}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-pink)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-cherry)] print:hidden"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
          </div>
          <textarea
            rows={6}
            value={starterLetter}
            onChange={(e) => setStarterLetter(e.target.value)}
            placeholder="Write to the Sreehasa who opened this planner on 1 January 2027..."
            className="font-handwritten w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 text-xl leading-snug"
          />
        </EditorialCard>

        <EditorialCard className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-cherry)]" />
            <h2 className="font-editorial text-xl font-semibold">Real Lessons from 2027</h2>
          </div>
          {stats.lessonsList.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Lessons from your Calendar, Journal, Projects, Hackathons, NSS &amp; Leadership will gather here automatically.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs text-[var(--text-plum)]">
              {stats.lessonsList.map((lesson, idx) => (
                <li key={idx} className="rounded-lg bg-[var(--bg-canvas)] px-3 py-1.5">
                  • {lesson}
                </li>
              ))}
            </ul>
          )}
          <textarea
            rows={3}
            value={lessonsSummary}
            onChange={(e) => setLessonsSummary(e.target.value)}
            placeholder="Your overall 2027 closing reflection..."
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs"
          />
        </EditorialCard>
      </div>
    </div>
  );
}
