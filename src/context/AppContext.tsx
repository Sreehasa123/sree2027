import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { bootstrapUserWorkspace } from '../lib/bootstrap';
import type { Profile, ThemeMode, UserSettings } from '../types/database';

interface AppContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  settings: UserSettings | null;
  localTheme: ThemeMode;
  localReducedMotion: boolean;
  localDecorations: boolean;
  localMusic: boolean;
  setLocalTheme: (theme: ThemeMode) => void;
  updateSettings: (patch: Partial<UserSettings>) => Promise<{ error: string | null }>;
  updateProfile: (patch: Partial<Profile>) => Promise<{ error: string | null }>;
  refreshUserData: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  const [localTheme, setLocalThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('my2027_theme');
    return saved === 'soft-dark' ? 'soft-dark' : 'light';
  });

  const activeTheme = settings?.theme ?? localTheme;
  const activeReducedMotion = settings?.reduced_motion ?? false;
  const activeDecorations = settings?.decorations_enabled ?? true;
  const activeMusic = settings?.music_enabled ?? false;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    localStorage.setItem('my2027_theme', activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-reduced-motion', String(activeReducedMotion));
  }, [activeReducedMotion]);

  const loadUserRecords = useCallback(async (userId: string) => {
    if (!supabase) return;
    await bootstrapUserWorkspace(userId);
    const [{ data: profileData }, { data: settingsData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    ]);
    setProfile((profileData as Profile | null) ?? null);
    setSettings((settingsData as UserSettings | null) ?? null);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      if (data.session?.user) {
        await loadUserRecords(data.session.user.id);
      }
      if (mounted) setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        await loadUserRecords(nextSession.user.id);
      } else {
        setProfile(null);
        setSettings(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadUserRecords]);

  const setLocalTheme = useCallback((theme: ThemeMode) => {
    setLocalThemeState(theme);
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>): Promise<{ error: string | null }> => {
      if (!supabase || !session?.user) {
        if (patch.theme) setLocalThemeState(patch.theme);
        return { error: 'Sign in required to save settings to Supabase.' };
      }
      const { data, error } = await supabase
        .from('user_settings')
        .update(patch)
        .eq('user_id', session.user.id)
        .select('*')
        .single();
      if (error) return { error: error.message };
      setSettings(data as UserSettings);
      return { error: null };
    },
    [session]
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>): Promise<{ error: string | null }> => {
      if (!supabase || !session?.user) {
        return { error: 'Sign in required to save profile.' };
      }
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('user_id', session.user.id)
        .select('*')
        .single();
      if (error) return { error: error.message };
      setProfile(data as Profile);
      return { error: null };
    },
    [session]
  );

  const refreshUserData = useCallback(async () => {
    if (session?.user) {
      await loadUserRecords(session.user.id);
    }
  }, [session, loadUserRecords]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  return (
    <AppContext.Provider
      value={{
        configured: isSupabaseConfigured,
        loading,
        session,
        user: session?.user ?? null,
        profile,
        settings,
        localTheme,
        localReducedMotion: activeReducedMotion,
        localDecorations: activeDecorations,
        localMusic: activeMusic,
        setLocalTheme,
        updateSettings,
        updateProfile,
        refreshUserData,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
