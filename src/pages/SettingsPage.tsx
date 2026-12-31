import React, { useEffect, useState } from 'react';
import { Download, LogOut, Moon, Save, ShieldCheck, Sparkles, Sun, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { EditorialCard } from '../components/ui/EditorialPrimitives';
import type { Profile, UserSettings } from '../types/database';

const BACKUP_TABLES = [
  'profiles',
  'user_settings',
  'daily_logs',
  'journal_entries',
  'reminders',
  'dsa_problems',
  'placement_roadmap',
  'academic_records',
  'career_applications',
  'projects',
  'nss_activities',
  'leadership_records',
  'hackathons',
  'achievements',
  'research_entries',
  'life_unlocked',
  'memories',
  'monthly_plans',
  'weekly_plans',
  'personal_dev_ratings',
  'ideologies',
  'birthday_items',
  'yearbook_notes',
] as const;

export function SettingsPage() {
  const { user, isLocalMode, session, profile, settings, updateProfile, updateSettings, signOut, refreshUserData } = useApp();

  const [profileForm, setProfileForm] = useState<Partial<Profile>>({});
  const [settingsForm, setSettingsForm] = useState<Partial<UserSettings>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) setProfileForm(profile);
  }, [profile]);

  useEffect(() => {
    if (settings) setSettingsForm(settings);
  }, [settings]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    const { error } = await updateProfile({
      full_name: profileForm.full_name,
      display_name: profileForm.display_name,
      degree: profileForm.degree,
      college: profileForm.college,
      batch_span: profileForm.batch_span,
      year_of_study: profileForm.year_of_study,
      cgpa: profileForm.cgpa !== undefined && profileForm.cgpa !== null ? Number(profileForm.cgpa) : null,
      goal: profileForm.goal,
      github_username: profileForm.github_username,
      birthday_date: profileForm.birthday_date,
      turning_age_2027: Number(profileForm.turning_age_2027 ?? 20),
    });
    setSaving(false);
    setStatusMsg(error ? `Error: ${error}` : 'Profile saved gently.');
  }

  async function handleSavePreferences(patch: Partial<UserSettings>) {
    setSettingsForm((prev) => ({ ...prev, ...patch }));
    const { error } = await updateSettings(patch);
    if (error) setStatusMsg(`Error: ${error}`);
  }

  async function handleExportBackup() {
    if (!supabase || !user) return;
    setStatusMsg('Preparing JSON backup...');
    const payload: Record<string, unknown[]> = {};
    for (const table of BACKUP_TABLES) {
      const { data } = await supabase.from(table).select('*').eq('user_id', user.id);
      payload[table] = data ?? [];
    }
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), timezone: 'Asia/Kolkata', data: payload }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
  }

  async function handleRestoreBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !supabase || !user) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: Record<string, Record<string, unknown>[]> };
      if (!parsed.data) {
        setStatusMsg('Invalid backup file format.');
        return;
      }
      for (const table of BACKUP_TABLES) {
        const rows = parsed.data[table];
        if (!Array.isArray(rows) || rows.length === 0) continue;
        const sanitized = rows.map((row) => ({ ...row, user_id: user.id }));
        await supabase.from(table).upsert(sanitized);
      }
      await refreshUserData();
      setStatusMsg('Backup restored into your Supabase workspace.');
    } catch {
      setStatusMsg('Could not parse backup JSON file.');
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[var(--text-plum)]">
            Settings & Profile
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Personalize your 2027 space, preferences, targets, and private data backups.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-plum)] hover:bg-[var(--bg-pink)]"
        >
          <LogOut className="h-4 w-4 text-[var(--accent-cherry)]" />
          <span>Sign Out</span>
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-[var(--bg-pink)] px-4 py-3 text-xs font-medium text-[var(--text-plum)]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EditorialCard>
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
            ME — Editable Profile
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Your academic & career identity shown across Home, Birthday, and Yearbook.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Full Name"
                value={profileForm.full_name ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, full_name: v }))}
              />
              <Field
                label="Greeting Name"
                value={profileForm.display_name ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, display_name: v }))}
              />
              <Field
                label="Degree"
                value={profileForm.degree ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, degree: v }))}
              />
              <Field
                label="Batch"
                value={profileForm.batch_span ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, batch_span: v }))}
              />
            </div>

            <Field
              label="College / University"
              value={profileForm.college ?? ''}
              onChange={(v) => setProfileForm((p) => ({ ...p, college: v }))}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field
                label="Year of Study"
                value={profileForm.year_of_study ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, year_of_study: v }))}
              />
              <Field
                label="CGPA"
                type="number"
                step="0.01"
                value={profileForm.cgpa ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, cgpa: v === '' ? null : Number(v) }))}
              />
              <Field
                label="GitHub Handle"
                value={profileForm.github_username ?? ''}
                onChange={(v) => setProfileForm((p) => ({ ...p, github_username: v }))}
              />
            </div>

            <Field
              label="Career Goal"
              value={profileForm.goal ?? ''}
              onChange={(v) => setProfileForm((p) => ({ ...p, goal: v }))}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Birthday (2027)"
                type="date"
                value={profileForm.birthday_date ?? '2027-10-03'}
                onChange={(v) => setProfileForm((p) => ({ ...p, birthday_date: v }))}
              />
              <Field
                label="Age Turning in 2027"
                type="number"
                value={profileForm.turning_age_2027 ?? 20}
                onChange={(v) => setProfileForm((p) => ({ ...p, turning_age_2027: Number(v) }))}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-cherry)] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        </EditorialCard>

        <div className="space-y-6">
          <EditorialCard>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-plum)]">
              Aesthetic & Routine Preferences
            </h2>
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] p-3.5">
                <div className="flex items-center gap-2.5">
                  {settingsForm.theme === 'soft-dark' ? (
                    <Moon className="h-4 w-4 text-[var(--accent-rose)]" />
                  ) : (
                    <Sun className="h-4 w-4 text-[var(--accent-cherry)]" />
                  )}
                  <div>
                    <p className="text-sm font-medium">Theme</p>
                    <p className="text-xs text-[var(--text-muted)]">Cream editorial or soft cocoa-plum dark</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleSavePreferences({
                      theme: settingsForm.theme === 'soft-dark' ? 'light' : 'soft-dark',
                    })
                  }
                  className="rounded-lg bg-[var(--bg-pink)] px-3 py-1.5 text-xs font-semibold text-[var(--text-plum)]"
                >
                  {settingsForm.theme === 'soft-dark' ? 'Soft Dark' : 'Cream Light'}
                </button>
              </div>

              <ToggleRow
                label="Floating Screen Decorations"
                description="One subtle butterfly, star, or flower per screen"
                checked={settingsForm.decorations_enabled ?? true}
                onChange={(v) => void handleSavePreferences({ decorations_enabled: v })}
              />

              <ToggleRow
                label="Reduced Motion"
                description="Disable floating & transition animations"
                checked={settingsForm.reduced_motion ?? false}
                onChange={(v) => void handleSavePreferences({ reduced_motion: v })}
              />

              <ToggleRow
                label="Gentle Ambient Music"
                description="Soft optional focus pad soundscape"
                checked={settingsForm.music_enabled ?? false}
                onChange={(v) => void handleSavePreferences({ music_enabled: v })}
              />

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Field
                  label="End-of-Day Prompt (IST)"
                  type="time"
                  value={settingsForm.eod_prompt_time ?? '21:30'}
                  onChange={(v) => void handleSavePreferences({ eod_prompt_time: v })}
                />
                <Field
                  label="Daily Water Goal (ml)"
                  type="number"
                  value={settingsForm.daily_water_goal_ml ?? 2500}
                  onChange={(v) =>
                    void handleSavePreferences({ daily_water_goal_ml: Math.max(250, Number(v) || 2500) })
                  }
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Field
                  label="DSA Daily"
                  type="number"
                  value={settingsForm.dsa_daily_target ?? 2}
                  onChange={(v) => void handleSavePreferences({ dsa_daily_target: Number(v) || 0 })}
                />
                <Field
                  label="DSA Weekly"
                  type="number"
                  value={settingsForm.dsa_weekly_target ?? 14}
                  onChange={(v) => void handleSavePreferences({ dsa_weekly_target: Number(v) || 0 })}
                />
                <Field
                  label="DSA Monthly"
                  type="number"
                  value={settingsForm.dsa_monthly_target ?? 50}
                  onChange={(v) => void handleSavePreferences({ dsa_monthly_target: Number(v) || 0 })}
                />
              </div>
            </div>
          </EditorialCard>

          <EditorialCard variant="pink">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-[var(--accent-cherry)]" />
              <div className="flex-1">
                <h3 className="font-editorial text-lg font-semibold text-[var(--text-plum)]">
                  Backup & Restore
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                  {isLocalMode && !session ? (
                    <>
                      Running in <span className="font-medium text-[var(--text-plum)]">On This PC (No Login)</span> mode — all plans, logs, and notes stay saved locally on your computer.
                    </>
                  ) : (
                    <>
                      Signed in as <span className="font-medium text-[var(--text-plum)]">{user?.email}</span>.
                    </>
                  )}{' '}
                  Export all 2027 &amp; History tables as JSON or restore a previous backup.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void handleExportBackup()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-plum)] shadow-sm transition hover:opacity-90"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--accent-cherry)]" />
                    <span>Export JSON Backup</span>
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-plum)] shadow-sm transition hover:opacity-90">
                    <Upload className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
                    <span>Restore JSON</span>
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => void handleRestoreBackup(e)}
                    />
                  </label>
                  {isLocalMode && !session && (
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--accent-cherry)] shadow-sm transition hover:opacity-90"
                    >
                      <span>Switch to Supabase Cloud Login</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </EditorialCard>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            <span>Timezone standard: Asia/Kolkata (IST) · Dates stored as YYYY-MM-DD</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  step,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-[var(--text-muted)]">{label}</span>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-plum)] outline-none focus:border-[var(--accent-cherry)]"
      />
    </label>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] p-3.5">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-[var(--text-muted)]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition ${
          checked ? 'bg-[var(--accent-cherry)]' : 'bg-[var(--bg-blush)]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
