import { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Cake, CheckCircle2, Circle, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getIstSnapshot } from '../lib/dateIst';
import { supabase } from '../lib/supabase';
import { EditorialCard } from '../components/ui/EditorialPrimitives';
import { PrivatePhotoGallery } from '../components/ui/PrivatePhotoGallery';
import type { AchievementRecord, BirthdayItem } from '../types/database';

export function BirthdayPage() {
  const { user, profile } = useApp();
  const ist = useMemo(() => getIstSnapshot(new Date(), profile?.birthday_date?.slice(5, 10) || '10-03'), [profile?.birthday_date]);
  const [items, setItems] = useState<BirthdayItem[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [bucketInput, setBucketInput] = useState('');
  const [before20Input, setBefore20Input] = useState('');
  const [journalText, setJournalText] = useState('');
  const [letterText, setLetterText] = useState('');
  const [photoPaths, setPhotoPaths] = useState<string[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    const [bRes, aRes] = await Promise.all([
      supabase
        .from('birthday_items')
        .select('*')
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('achievements')
        .select('*')
        .eq('user_id', user.id)
        .eq('record_scope', '2027')
        .order('achieved_date', { ascending: false }),
    ]);

    const list = (bRes.data as BirthdayItem[] | null) ?? [];
    setItems(list);
    setAchievements((aRes.data as AchievementRecord[] | null) ?? []);

    const j = list.find((i) => i.section === 'birthday_journal');
    const l = list.find((i) => i.section === 'letter_future_self');
    setJournalText(j?.content ?? '');
    setLetterText(l?.content ?? '');
    setPhotoPaths(j?.photo_paths ?? []);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function addListItem(section: 'bucket_list' | 'before_20', title: string) {
    if (!supabase || !user || !title.trim()) return;
    const { data } = await supabase
      .from('birthday_items')
      .insert({
        user_id: user.id,
        section,
        title: title.trim(),
        is_completed: false,
      })
      .select('*')
      .single();
    if (data) setItems((prev) => [...prev, data as BirthdayItem]);
  }

  async function toggleItem(item: BirthdayItem) {
    if (!supabase || !user) return;
    const nextDone = !item.is_completed;
    const { data } = await supabase
      .from('birthday_items')
      .update({
        is_completed: nextDone,
        completed_date: nextDone ? ist.dateIso : null,
      })
      .eq('id', item.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (data) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? (data as BirthdayItem) : x)));
      if (nextDone) void confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
    }
  }

  async function saveSingletonSection(
    section: 'birthday_journal' | 'letter_future_self',
    content: string,
    photos?: string[]
  ) {
    if (!supabase || !user) return;
    const existing = items.find((i) => i.section === section);
    if (existing) {
      const { data } = await supabase
        .from('birthday_items')
        .update({ content, ...(photos !== undefined ? { photo_paths: photos } : {}) })
        .eq('id', existing.id)
        .eq('user_id', user.id)
        .select('*')
        .single();
      if (data) setItems((prev) => prev.map((x) => (x.id === existing.id ? (data as BirthdayItem) : x)));
    } else {
      const { data } = await supabase
        .from('birthday_items')
        .insert({
          user_id: user.id,
          section,
          title: section === 'birthday_journal' ? '3 October Birthday Journal' : 'Letter to Future Self',
          content,
          photo_paths: photos ?? [],
        })
        .select('*')
        .single();
      if (data) setItems((prev) => [...prev, data as BirthdayItem]);
    }
    setSavedMsg('Saved gently.');
  }

  async function deleteItem(id: string) {
    if (!supabase || !user) return;
    await supabase.from('birthday_items').delete().eq('id', id).eq('user_id', user.id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  const bucketList = items.filter((i) => i.section === 'bucket_list');
  const before20List = items.filter((i) => i.section === 'before_20');

  return (
    <div className="space-y-6">
      <EditorialCard variant="pink" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-cherry)] uppercase">
            3 October 2027 · Turning {profile?.turning_age_2027 ?? 20}
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Birthday &amp; Bucket List
          </h1>
          <p className="font-handwritten mt-1 text-2xl text-[var(--text-plum)]">
            {ist.isBirthdayToday
              ? 'Happy 20th Birthday, Sreehasa! 🎂🎀'
              : `${ist.birthdayCountdownDays} days until 3 October`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } })}
          className="inline-flex items-center gap-2 self-start rounded-full bg-[var(--accent-cherry)] px-5 py-2.5 text-xs font-semibold text-white shadow-sm sm:self-center"
        >
          <Cake className="h-4 w-4" />
          <span>Celebrate with Confetti</span>
        </button>
      </EditorialCard>

      {savedMsg && (
        <div className="rounded-xl bg-[var(--bg-pink)] px-4 py-2 text-xs font-medium">{savedMsg}</div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 2027 Bucket List */}
        <EditorialCard className="space-y-4">
          <h2 className="font-editorial text-xl font-semibold">Birthday Bucket List</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void addListItem('bucket_list', bucketInput);
              setBucketInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={bucketInput}
              onChange={(e) => setBucketInput(e.target.value)}
              placeholder="Add bucket list wish..."
              className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-[var(--accent-cherry)] px-3.5 py-2 text-xs font-semibold text-white">
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <div className="space-y-2">
            {bucketList.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-2 text-xs">
                <button type="button" onClick={() => void toggleItem(item)} className="flex items-center gap-2 text-left">
                  {item.is_completed ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-cherry)]" />
                  ) : (
                    <Circle className="h-4 w-4 text-[var(--accent-rose)]" />
                  )}
                  <span className={item.is_completed ? 'line-through text-[var(--text-muted)]' : ''}>{item.title}</span>
                </button>
                <button type="button" onClick={() => void deleteItem(item.id)} className="text-[var(--text-muted)] hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </EditorialCard>

        {/* Experiences Before 20 */}
        <EditorialCard className="space-y-4">
          <h2 className="font-editorial text-xl font-semibold">Experiences Before 20</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void addListItem('before_20', before20Input);
              setBefore20Input('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={before20Input}
              onChange={(e) => setBefore20Input(e.target.value)}
              placeholder="Add an experience before turning 20..."
              className="flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-[var(--accent-cherry)] px-3.5 py-2 text-xs font-semibold text-white">
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <div className="space-y-2">
            {before20List.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] px-3 py-2 text-xs">
                <button type="button" onClick={() => void toggleItem(item)} className="flex items-center gap-2 text-left">
                  {item.is_completed ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-cherry)]" />
                  ) : (
                    <Circle className="h-4 w-4 text-[var(--accent-rose)]" />
                  )}
                  <span className={item.is_completed ? 'line-through text-[var(--text-muted)]' : ''}>{item.title}</span>
                </button>
                <button type="button" onClick={() => void deleteItem(item.id)} className="text-[var(--text-muted)] hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </EditorialCard>
      </div>

      {/* Birthday Journal & Letter to Future Self */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl font-semibold">3 October Journal</h2>
            <button
              type="button"
              onClick={() => void saveSingletonSection('birthday_journal', journalText, photoPaths)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-pink)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-cherry)]"
            >
              <Save className="h-3.5 w-3.5" /> Save
            </button>
          </div>
          <textarea
            rows={5}
            value={journalText}
            onChange={(e) => setJournalText(e.target.value)}
            placeholder="How does turning 20 feel? Write your birthday memories..."
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed"
          />
        </EditorialCard>

        <EditorialCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl font-semibold">Letter to Future Self</h2>
            <button
              type="button"
              onClick={() => void saveSingletonSection('letter_future_self', letterText)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-pink)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-cherry)]"
            >
              <Save className="h-3.5 w-3.5" /> Save
            </button>
          </div>
          <textarea
            rows={5}
            value={letterText}
            onChange={(e) => setLetterText(e.target.value)}
            placeholder="Dear 21-year-old Sreehasa..."
            className="font-handwritten w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-xl leading-snug"
          />
        </EditorialCard>
      </div>

      {/* Birthday Photos & 2027 Achievements Recap */}
      <EditorialCard className="space-y-4">
        <h2 className="font-editorial text-xl font-semibold">Birthday Polaroids</h2>
        <PrivatePhotoGallery
          paths={photoPaths}
          folder="birthday/2027"
          captionPrefix="Turning 20"
          onChange={(paths) => {
            setPhotoPaths(paths);
            void saveSingletonSection('birthday_journal', journalText, paths);
          }}
        />
      </EditorialCard>

      <EditorialCard className="space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-cherry)]" />
          <h2 className="font-editorial text-lg font-semibold">
            2027 Achievements Reaching Your 20th ({achievements.length})
          </h2>
        </div>
        {achievements.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Real achievements logged in 2027 will appear here automatically.</p>
        ) : (
          <ul className="space-y-1 text-xs">
            {achievements.map((a) => (
              <li key={a.id}>
                • {a.title} {a.achieved_date ? `(${a.achieved_date})` : ''}
              </li>
            ))}
          </ul>
        )}
      </EditorialCard>
    </div>
  );
}
