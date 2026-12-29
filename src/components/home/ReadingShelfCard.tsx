import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { BookOpen, Check, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import { getIstSnapshot } from '../../lib/dateIst';
import type { ReadingBook } from '../../types/database';
import { EditorialCard } from '../ui/EditorialPrimitives';

const SPINE_COLORS = [
  '#B3163B',
  '#B76E79',
  '#6E578C',
  '#4A7C6F',
  '#C4845B',
  '#556F8C',
];

export function ReadingShelfCard() {
  const { user } = useApp();
  const todayIst = getIstSnapshot().dateIso;

  const [books, setBooks] = useState<ReadingBook[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<ReadingBook | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pageFlipFlash, setPageFlipFlash] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newTotalPages, setNewTotalPages] = useState(250);
  const [newColor, setNewColor] = useState(SPINE_COLORS[0]);

  const loadBooks = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('reading_books')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      if (error.message.includes('reading_books') || error.code === '42P01') {
        setTableMissing(true);
      }
      return;
    }
    setTableMissing(false);
    setBooks((data as ReadingBook[] | null) ?? []);
  }, [user]);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  async function handleAddBook(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !newTitle.trim()) return;
    const { data, error } = await supabase
      .from('reading_books')
      .insert({
        user_id: user.id,
        title: newTitle.trim(),
        author: newAuthor.trim(),
        total_pages: Math.max(1, Number(newTotalPages) || 200),
        current_page: 0,
        spine_color: newColor,
        status: 'Reading',
        started_date: todayIst,
      })
      .select('*')
      .single();

    if (!error && data) {
      setBooks((prev) => [data as ReadingBook, ...prev]);
      setNewTitle('');
      setNewAuthor('');
      setNewTotalPages(250);
      setAddOpen(false);
    }
  }

  async function updateBook(bookId: string, patch: Partial<ReadingBook>) {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('reading_books')
      .update(patch)
      .eq('id', bookId)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (!error && data) {
      const updated = data as ReadingBook;
      setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setActiveBook(updated);
    }
  }

  async function handleIncrementPages(delta: number) {
    if (!activeBook) return;
    setPageFlipFlash(true);
    window.setTimeout(() => setPageFlipFlash(false), 320);

    const nextPage = Math.min(activeBook.total_pages, activeBook.current_page + delta);
    const finished = nextPage >= activeBook.total_pages;
    await updateBook(activeBook.id, {
      current_page: nextPage,
      status: finished ? 'Finished' : 'Reading',
      finished_date: finished ? todayIst : null,
    });
    if (finished && activeBook.status !== 'Finished') {
      void confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
    }
  }

  async function handleDeleteBook(bookId: string) {
    if (!supabase || !user) return;
    await supabase.from('reading_books').delete().eq('id', bookId).eq('user_id', user.id);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    setActiveBook(null);
    setConfirmDelete(false);
  }

  const finishedCount = books.filter((b) => b.status === 'Finished').length;

  return (
    <>
      <EditorialCard variant="paper" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
              Library & Reading Shelf
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {finishedCount} finished · {books.length} on shelf
            </p>
          </div>
          {!tableMissing && (
            <button
              type="button"
              onClick={() => setAddOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-cherry)] shadow-xs transition hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Book</span>
            </button>
          )}
        </div>

        {tableMissing ? (
          <div className="rounded-xl bg-[var(--bg-pink)]/65 p-4 text-xs text-[var(--text-plum)]">
            Run <code className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5">supabase/migrations/0002_reading_shelf.sql</code> in your Supabase SQL Editor to enable the interactive Reading Shelf.
          </div>
        ) : (
          <>
            {addOpen && (
              <form
                onSubmit={handleAddBook}
                className="grid grid-cols-1 gap-3 rounded-2xl bg-[var(--bg-canvas)] p-4 sm:grid-cols-4"
              >
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Book title"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="Author (optional)"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  value={newTotalPages}
                  onChange={(e) => setNewTotalPages(Number(e.target.value) || 200)}
                  placeholder="Total pages"
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                />
                <div className="flex items-center justify-between sm:col-span-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)]">Spine color:</span>
                    {SPINE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewColor(c)}
                        style={{ backgroundColor: c }}
                        className={`h-5 w-5 rounded-full transition ${
                          newColor === c ? 'ring-2 ring-[var(--text-plum)] ring-offset-2' : ''
                        }`}
                        aria-label={`Select spine color ${c}`}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--accent-cherry)] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Place on Shelf
                  </button>
                </div>
              </form>
            )}

            {/* Realistic Wooden Bookshelf */}
            <div
              className="relative overflow-hidden rounded-2xl border border-[#8E6553]/45 p-4 pb-0 shadow-inner"
              style={{
                background:
                  'radial-gradient(circle at 50% 10%, rgba(255, 224, 198, 0.14), transparent 65%), repeating-linear-gradient(90deg, rgba(0,0,0,0.03) 0px, rgba(0,0,0,0.03) 3px, transparent 3px, transparent 11px), linear-gradient(180deg, #6E4B3C 0%, #52362B 100%)',
              }}
            >
              {books.length === 0 ? (
                <div className="flex h-36 flex-col items-center justify-center text-center text-[#F9ECF2]/85">
                  <BookOpen className="h-6 w-6 opacity-80" />
                  <p className="mt-2 text-xs">
                    Your shelf is waiting — add a book you&apos;re reading to open its pages.
                  </p>
                </div>
              ) : (
                <div className="flex min-h-[156px] flex-wrap items-end gap-2.5 px-2">
                  {books.map((book) => {
                    const pct = Math.round((book.current_page / Math.max(1, book.total_pages)) * 100);
                    return (
                      <motion.button
                        key={book.id}
                        type="button"
                        whileHover={{ y: -10, rotate: -1 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setConfirmDelete(false);
                          setActiveBook(book);
                        }}
                        style={{
                          backgroundColor: book.spine_color,
                          backgroundImage:
                            'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, transparent 25%, rgba(0,0,0,0.18) 100%)',
                        }}
                        className="relative flex h-38 w-12 flex-col items-center justify-between rounded-t-md border-x border-t border-white/20 px-1 py-2.5 text-white shadow-[3px_0_10px_rgba(0,0,0,0.28)]"
                        title={`${book.title} (${pct}%)`}
                      >
                        {/* Gold foil spine bands */}
                        <div className="flex w-full flex-col items-center gap-1">
                          <span className="h-0.5 w-8 rounded-full bg-amber-200/80" />
                          <span className="h-px w-6 rounded-full bg-amber-200/45" />
                        </div>
                        <span
                          className="line-clamp-3 text-center text-[10px] font-semibold leading-tight tracking-tight"
                          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                        >
                          {book.title}
                        </span>
                        <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[9px]">
                          {book.status === 'Finished' ? '✓' : `${pct}%`}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              )}
              <div
                className="-mx-4 mt-1 h-3.5 rounded-b-xl shadow-md"
                style={{
                  background: 'linear-gradient(180deg, #A37660 0%, #7C5543 100%)',
                }}
              />
            </div>
          </>
        )}
      </EditorialCard>

      {/* Open Two-Page Book Spread Modal */}
      <AnimatePresence>
        {activeBook && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, rotateX: 8 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
              className="relative grid w-full max-w-2xl grid-cols-1 overflow-hidden rounded-3xl border-4 border-[#B76E79]/45 bg-[#FCF7EE] text-[#3A2432] shadow-2xl md:grid-cols-2"
            >
              <button
                type="button"
                onClick={() => setActiveBook(null)}
                aria-label="Close book"
                className="absolute top-3 right-3 z-20 rounded-full bg-white/85 p-1.5 text-[#3A2432] shadow-xs hover:bg-[#FBE4EA]"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Left Page: Ruled Reflection Page */}
              <div className="book-gutter-left ruled-paper flex flex-col justify-between border-b border-[#E5D6C5] p-6 md:border-r md:border-b-0">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FBE4EA] px-2.5 py-0.5 text-[10px] font-semibold text-[#B3163B]">
                    <BookOpen className="h-3 w-3" />
                    <span>{Math.round((activeBook.current_page / Math.max(1, activeBook.total_pages)) * 100)}% read</span>
                  </span>
                  <h3 className="font-editorial mt-3 text-xl font-semibold">
                    What stayed with you?
                  </h3>
                  <p className="mt-1 text-xs text-[#765668]">
                    A line, a thought, or a takeaway you want to remember.
                  </p>
                  <textarea
                    rows={6}
                    value={activeBook.reflection_note}
                    onChange={(e) =>
                      setActiveBook({ ...activeBook, reflection_note: e.target.value })
                    }
                    placeholder="Write gently on this page..."
                    className="font-handwritten mt-3 w-full rounded-xl border border-[#E5D6C5] bg-white/80 p-3 text-lg leading-snug text-[#3A2432] outline-none focus:border-[#B3163B]"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      void updateBook(activeBook.id, {
                        reflection_note: activeBook.reflection_note,
                      })
                    }
                    className="rounded-xl bg-[#FBE4EA] px-3.5 py-1.5 text-xs font-semibold text-[#B3163B]"
                  >
                    Save Note
                  </button>

                  {confirmDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDeleteBook(activeBook.id)}
                        className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-lg bg-white px-2.5 py-1 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1 text-xs text-[#765668] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Page: Pages & Progress with Page-Turn Pulse */}
              <motion.div
                animate={pageFlipFlash ? { rotateY: [0, -10, 0] } : undefined}
                transition={{ duration: 0.3 }}
                className="book-gutter-right flex flex-col justify-between bg-[#FAF2E6] p-6 text-center"
              >
                <div>
                  <h4 className="font-editorial text-xl font-semibold">{activeBook.title}</h4>
                  {activeBook.author && (
                    <p className="mt-0.5 text-xs text-[#765668]">by {activeBook.author}</p>
                  )}

                  <div className="my-6">
                    <p className="font-editorial text-4xl font-semibold text-[#B3163B]">
                      {activeBook.current_page}
                    </p>
                    <p className="text-xs text-[#765668]">
                      of {activeBook.total_pages} pages
                    </p>
                    <div className="mx-auto mt-3 h-2 w-48 overflow-hidden rounded-full bg-[#E5D6C5]">
                      <motion.div
                        className="h-full bg-[#B3163B]"
                        animate={{
                          width: `${Math.min(
                            100,
                            (activeBook.current_page / Math.max(1, activeBook.total_pages)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-center gap-2">
                    {[5, 10, 25].map((n) => (
                      <motion.button
                        key={n}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => void handleIncrementPages(n)}
                        className="rounded-xl border border-[#D4B8A8] bg-white px-3.5 py-2 text-xs font-semibold text-[#3A2432] shadow-xs hover:bg-[#FBE4EA]"
                      >
                        +{n}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void updateBook(activeBook.id, {
                      current_page: activeBook.total_pages,
                      status: 'Finished',
                      finished_date: todayIst,
                    })
                  }
                  className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#B3163B] py-2.5 text-xs font-semibold text-white transition hover:opacity-95"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {activeBook.status === 'Finished' ? 'Finished ✓' : 'Mark as Finished'}
                  </span>
                </button>
              </motion.div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
