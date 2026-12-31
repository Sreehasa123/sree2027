import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  isLocalDeviceModePreferred,
  isSupabaseConfigured,
  LOCAL_USER_ID,
  rawSupabase,
  setActiveLocalBackend,
  setLocalDeviceModePreference,
  supabase,
} from '../lib/supabase';
import { bootstrapUserWorkspace } from '../lib/bootstrap';
import type { Profile, ThemeMode, UserSettings } from '../types/database';

interface AppContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  isLocalMode: boolean;
  profile: Profile | null;
  settings: UserSettings | null;
  localTheme: ThemeMode;
  localReducedMotion: boolean;
  localDecorations: boolean;
  localMusic: boolean;
  setLocalTheme: (theme: ThemeMode) => void;
  enterLocalDeviceMode: () => Promise<void>;
  exitLocalDeviceMode: () => void;
  updateSettings: (patch: Partial<UserSettings>) => Promise<{ error: string | null }>;
  updateProfile: (patch: Partial<Profile>) => Promise<{ error: string | null }>;
  refreshUserData: () => Promise<void>;
  signOut: () => Promise<void>;
}

const LOCAL_USER = {
  id: LOCAL_USER_ID,
  email: 'sreehasa@my2027.local',
  app_metadata: {},
  user_metadata: {},
  aud: 'authenticated',
  created_at: '2027-01-01T00:00:00.000Z',
} as User;

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);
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
    await bootstrapUserWorkspace(userId);
    const [{ data: profileData }, { data: settingsData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    ]);
    setProfile((profileData as Profile | null) ?? null);
    setSettings((settingsData as UserSettings | null) ?? null);
  }, []);

  const activateLocalMode = useCallback(async () => {
    setLocalDeviceModePreference(true);
    setActiveLocalBackend(true);
    setIsLocalMode(true);
    await loadUserRecords(LOCAL_USER_ID);
  }, [loadUserRecords]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const preferLocal = isLocalDeviceModePreferred();
      if (!rawSupabase) {
        if (preferLocal) {
          await activateLocalMode();
        }
        if (mounted) setLoading(false);
        return;
      }

      const { data } = await rawSupabase.auth.getSession();
      if (!mounted) return;

      if (data.session?.user) {
        setActiveLocalBackend(false);
        setIsLocalMode(false);
        setSession(data.session);
        await loadUserRecords(data.session.user.id);
      } else if (preferLocal) {
        await activateLocalMode();
      } else {
        setActiveLocalBackend(false);
        setIsLocalMode(false);
        setSession(null);
      }

      if (mounted) setLoading(false);
    }

    void init();

    if (!rawSupabase) {
      return () => {
        mounted = false;
      };
    }

    const { data: subscription } = rawSupabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (nextSession?.user) {
        setActiveLocalBackend(false);
        setIsLocalMode(false);
        setSession(nextSession);
        await loadUserRecords(nextSession.user.id);
      } else {
        setSession(null);
        if (isLocalDeviceModePreferred()) {
          await activateLocalMode();
        } else {
          setActiveLocalBackend(false);
          setIsLocalMode(false);
          setProfile(null);
          setSettings(null);
        }
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadUserRecords, activateLocalMode]);

  const enterLocalDeviceMode = useCallback(async () => {
    setLoading(true);
    await activateLocalMode();
    setLoading(false);
  }, [activateLocalMode]);

  const exitLocalDeviceMode = useCallback(() => {
    setLocalDeviceModePreference(false);
    setActiveLocalBackend(false);
    setIsLocalMode(false);
    setProfile(null);
    setSettings(null);
  }, []);

  const setLocalTheme = useCallback((theme: ThemeMode) => {
    setLocalThemeState(theme);
  }, []);

  const activeUser = session?.user ?? (isLocalMode ? LOCAL_USER : null);

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>): Promise<{ error: string | null }> => {
      if (!activeUser) {
        if (patch.theme) setLocalThemeState(patch.theme);
        return { error: 'Sign in or open local mode to save settings.' };
      }
      const { data, error } = await supabase
        .from('user_settings')
        .update(patch)
        .eq('user_id', activeUser.id)
        .select('*')
        .single();
      if (error) return { error: error.message };
      setSettings(data as UserSettings);
      return { error: null };
    },
    [activeUser]
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>): Promise<{ error: string | null }> => {
      if (!activeUser) {
        return { error: 'Sign in or open local mode to save profile.' };
      }
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('user_id', activeUser.id)
        .select('*')
        .single();
      if (error) return { error: error.message };
      setProfile(data as Profile);
      return { error: null };
    },
    [activeUser]
  );

  const refreshUserData = useCallback(async () => {
    if (activeUser) {
      await loadUserRecords(activeUser.id);
    }
  }, [activeUser, loadUserRecords]);

  const signOut = useCallback(async () => {
    if (isLocalMode && !session) {
      exitLocalDeviceMode();
      return;
    }
    if (rawSupabase) {
      await rawSupabase.auth.signOut();
    }
  }, [isLocalMode, session, exitLocalDeviceMode]);

  return (
    <AppContext.Provider
      value={{
        configured: isSupabaseConfigured,
        loading,
        session,
        user: activeUser,
        isLocalMode,
        profile,
        settings,
        localTheme,
        localReducedMotion: activeReducedMotion,
        localDecorations: activeDecorations,
        localMusic: activeMusic,
        setLocalTheme,
        enterLocalDeviceMode,
        exitLocalDeviceMode,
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
