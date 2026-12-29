import React, { useCallback, useEffect, useState } from 'react';
import { Compass, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { EditorialCard } from '../components/ui/EditorialPrimitives';
import type { IdeologyRecord } from '../types/database';

const BECOMING_SECTIONS = [
  'Beliefs',
  'Non-negotiables',
  'Boundaries',
  'Dreams',
  'Fears',
  'Lessons',
  'Promises',
] as const;

export function IdeologiesPage() {
  const { user } = useApp();
  const [items, setItems] = useState<IdeologyRecord[]>([]);
  const [newPrinciple, setNewPrinciple] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('ideologies')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    setItems((data as IdeologyRecord[] | null) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddPrinciple(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newPrinciple.trim()) return;
    const { data } = await supabase
      .from('ideologies')
      .insert({
        user_id: user.id,
        kind: 'principle',
        section: 'core',
        title: newPrinciple.trim(),
        content: '',
        sort_order: items.length + 1,
      })
      .select('*')
      .single();
    if (data) {
      setItems((prev) => [...prev, data as IdeologyRecord]);
      setNewPrinciple('');
    }
  }

  async function handleUpdate(item: IdeologyRecord, patch: Partial<IdeologyRecord>) {
    if (!supabase || !user) return;
    setSavingId(item.id);
    const { data } = await supabase
      .from('ideologies')
      .update(patch)
      .eq('id', item.id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    setSavingId(null);
    if (data) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? (data as IdeologyRecord) : x)));
    }
  }

  async function saveBecomingSection(section: string, content: string) {
    if (!supabase || !user) return;
    const existing = items.find((i) => i.kind === 'becoming' && i.section === section);
    if (existing) {
      await handleUpdate(existing, { content });
    } else {
      const { data } = await supabase
        .from('ideologies')
        .insert({
          user_id: user.id,
          kind: 'becoming',
          section,
          title: section,
          content,
        })
        .select('*')
        .single();
      if (data) setItems((prev) => [...prev, data as IdeologyRecord]);
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    await supabase.from('ideologies').delete().eq('id', id).eq('user_id', user.id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  const principles = items.filter((i) => i.kind === 'principle');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
            Values &amp; Philosophy
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[var(--text-plum)]">
            Ideologies &amp; The Girl I&apos;m Becoming
          </h1>
        </div>
        <Compass className="h-6 w-6 text-[var(--accent-cherry)]" />
      </div>

      {/* 15 Editable Principles */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-2xl font-semibold">Core Principles</h2>
          <form onSubmit={handleAddPrinciple} className="flex gap-2">
            <input
              type="text"
              value={newPrinciple}
              onChange={(e) => setNewPrinciple(e.target.value)}
              placeholder="Add principle..."
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-cherry)] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {loading ? (
          <p className="text-xs text-[var(--text-muted)]">Loading ideologies...</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {principles.map((p) => (
              <EditorialCard key={p.id} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    defaultValue={p.title}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== p.title) {
                        void handleUpdate(p, { title: e.target.value.trim() });
                      }
                    }}
                    className="font-editorial flex-1 bg-transparent text-base font-semibold text-[var(--accent-cherry)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleDelete(p.id)}
                    className="text-[var(--text-muted)] hover:text-red-600"
                    aria-label={`Delete ${p.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  defaultValue={p.content}
                  onBlur={(e) => {
                    if (e.target.value !== p.content) {
                      void handleUpdate(p, { content: e.target.value });
                    }
                  }}
                  placeholder="What does this mean to me in 2027?"
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2 text-xs outline-none focus:border-[var(--accent-cherry)]"
                />
                {savingId === p.id && <p className="text-[10px] text-[var(--accent-rose)]">Saving...</p>}
              </EditorialCard>
            ))}
          </div>
        )}
      </section>

      {/* The Girl I'm Becoming */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[var(--accent-cherry)]" />
          <h2 className="font-editorial text-2xl font-semibold">The Girl I&apos;m Becoming</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {BECOMING_SECTIONS.map((section) => {
            const record = items.find((i) => i.kind === 'becoming' && i.section === section);
            return (
              <BecomingCard
                key={section}
                section={section}
                initialContent={record?.content ?? ''}
                onSave={(val) => void saveBecomingSection(section, val)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

function BecomingCard({
  section,
  initialContent,
  onSave,
}: {
  section: string;
  initialContent: string;
  onSave: (val: string) => void;
}) {
  const [text, setText] = useState(initialContent);
  useEffect(() => {
    setText(initialContent);
  }, [initialContent]);

  return (
    <EditorialCard variant="pink" className="space-y-2.5 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">{section}</h3>
        <button
          type="button"
          onClick={() => onSave(text)}
          className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-cherry)]"
        >
          <Save className="h-3 w-3" />
          <span>Save</span>
        </button>
      </div>
      <textarea
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={`Write your ${section.toLowerCase()}...`}
        className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed outline-none focus:border-[var(--accent-cherry)]"
      />
    </EditorialCard>
  );
}
