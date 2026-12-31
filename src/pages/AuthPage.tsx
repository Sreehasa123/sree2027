import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, Moon, Sparkles, Sun } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import {
  FloatingMotif,
  RibbonBookmark,
  WaxSealStamp,
} from '../components/ui/EditorialPrimitives';

export function AuthPage() {
  const { configured, localTheme, setLocalTheme, enterLocalDeviceMode } = useApp();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase.auth) return;
    setSubmitting(true);
    setMessage(null);

    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      }
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setMessage({ type: 'error', text: error.message });
      } else if (data.user && !data.session) {
        setMessage({
          type: 'info',
          text: 'Account created! Please check your email inbox to confirm your address before signing in.',
        });
      }
    }
    setSubmitting(false);
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <FloatingMotif motif="flower" enabled={true} reducedMotion={false} />

      <div className="absolute top-6 right-6 flex items-center gap-2">
        <Link
          to="/style-preview"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-plum)] shadow-sm transition hover:bg-[var(--bg-pink)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-cherry)]" />
          <span>Style Preview</span>
        </Link>
        <button
          type="button"
          onClick={() => setLocalTheme(localTheme === 'light' ? 'soft-dark' : 'light')}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-plum)] shadow-sm transition hover:bg-[var(--bg-pink)]"
        >
          {localTheme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          <span>{localTheme === 'light' ? 'Soft Dark' : 'Cream Light'}</span>
        </button>
      </div>

      {/* Closed Hardcover 2027 Planner Journal */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        {/* Layered cream paper stack peeking out on right & bottom */}
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-2 translate-y-2 rounded-r-3xl rounded-l-xl border border-[var(--border-soft)] bg-[var(--bg-paper-alt)] shadow-md"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-1 translate-y-1 rounded-r-3xl rounded-l-xl border border-[var(--border-soft)] bg-[var(--bg-paper)]"
        />

        <div className="planner-hardcover linen-cover relative overflow-hidden rounded-r-3xl rounded-l-xl p-6 sm:p-8">
          {/* Spine crease along left edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/10 via-white/15 to-transparent"
          />
          {/* Stitched editorial border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-2xl border border-dashed border-[var(--accent-rose)]/40"
          />

          {/* Hanging satin ribbon bookmark */}
          <div className="absolute top-0 right-10">
            <RibbonBookmark label="2027" />
          </div>

          <div className="relative z-10 space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--bg-surface)]/80 px-4 py-1.5 text-xs font-medium text-[var(--accent-cherry)] shadow-xs backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Private Life & Placement Sanctuary</span>
              </div>
              <h1 className="font-editorial rose-gold-foil text-4xl font-semibold tracking-tight">
                MY 2027
              </h1>
              <p className="mt-1 text-xs font-semibold tracking-widest text-[var(--accent-rose)] uppercase">
                The Year of Becoming
              </p>
              <p className="font-handwritten mt-2.5 text-2xl text-[var(--text-plum)]">
                “Romanticize your routine. Build your dreams. Become her.”
              </p>
            </div>

            <div className="paper-sheet relative p-5 sm:p-6">
              <div className="absolute -top-4 -right-3">
                <WaxSealStamp label="♡" size="sm" />
              </div>

              {!configured ? (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[var(--bg-pink)] p-4 text-sm text-[var(--text-plum)]">
                    <p className="font-semibold">Supabase Setup Required</p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                      To keep your private journals, photos, and placement records synced securely with Row Level Security:
                    </p>
                  </div>
                  <ol className="list-inside list-decimal space-y-2 text-xs leading-relaxed text-[var(--text-muted)]">
                    <li>Run <code className="rounded bg-[var(--bg-pink)] px-1.5 py-0.5 text-[var(--text-plum)]">supabase/migrations/0001_initial_schema.sql</code> in your Supabase SQL Editor.</li>
                    <li>Copy <code className="rounded bg-[var(--bg-pink)] px-1.5 py-0.5 text-[var(--text-plum)]">.env.example</code> to <code className="rounded bg-[var(--bg-pink)] px-1.5 py-0.5 text-[var(--text-plum)]">.env.local</code>.</li>
                    <li>Add <code className="rounded bg-[var(--bg-pink)] px-1.5 py-0.5 text-[var(--text-plum)]">VITE_SUPABASE_URL</code> and <code className="rounded bg-[var(--bg-pink)] px-1.5 py-0.5 text-[var(--text-plum)]">VITE_SUPABASE_ANON_KEY</code> (never secret/service keys).</li>
                    <li>Restart the dev server and sign in here.</li>
                  </ol>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex rounded-xl bg-[var(--bg-pink)] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setMessage(null);
                      }}
                      className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                        mode === 'signin'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-plum)] shadow-sm'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setMessage(null);
                      }}
                      className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                        mode === 'signup'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-plum)] shadow-sm'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--accent-rose)]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] py-2.5 pr-4 pl-10 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--accent-rose)]" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] py-2.5 pr-4 pl-10 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
                      />
                    </div>
                  </div>

                  {message && (
                    <div
                      className={`rounded-xl px-3.5 py-2.5 text-xs ${
                        message.type === 'error'
                          ? 'border border-red-200 bg-red-50 text-red-700'
                          : 'bg-[var(--bg-pink)] text-[var(--text-plum)]'
                      }`}
                    >
                      {message.text}
                    </div>
                  )}

                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileTap={{ scale: 0.98 }}
                    className="w-full rounded-xl bg-[var(--accent-cherry)] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  >
                    {submitting
                      ? 'Opening your planner...'
                      : mode === 'signin'
                      ? 'Open My 2027 Planner'
                      : 'Create Private Space'}
                  </motion.button>

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-[var(--border-soft)]" />
                    <span className="mx-2 text-[10px] font-medium text-[var(--text-muted)] uppercase">
                      or
                    </span>
                    <div className="flex-grow border-t border-[var(--border-soft)]" />
                  </div>

                  <button
                    type="button"
                    onClick={() => void enterLocalDeviceMode()}
                    className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-pink)]/75 py-2.5 text-xs font-semibold text-[var(--text-plum)] transition hover:bg-[var(--bg-pink)]"
                  >
                    Open Directly on This PC (No Login)
                  </button>
                </form>
              )}
            </div>

            <p className="text-center text-[11px] text-[var(--text-muted)]">
              Protected by Supabase Auth & Row Level Security · Timezone: Asia/Kolkata (IST)
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
