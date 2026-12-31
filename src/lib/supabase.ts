import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { localDbClient } from './localDb';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const LOCAL_MODE_KEY = 'my2027_local_mode';
export const LOCAL_USER_ID = 'local-device';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-public-anon-key')
);

export const rawSupabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

let activeLocalBackend = false;

export function setActiveLocalBackend(enabled: boolean): void {
  activeLocalBackend = enabled;
}

export function isLocalDeviceModePreferred(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('local') === '1') {
      localStorage.setItem(LOCAL_MODE_KEY, 'true');
      return true;
    }
    if (params.get('cloud') === '1') {
      localStorage.removeItem(LOCAL_MODE_KEY);
      return false;
    }
    return localStorage.getItem(LOCAL_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setLocalDeviceModePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      localStorage.setItem(LOCAL_MODE_KEY, 'true');
    } else {
      localStorage.removeItem(LOCAL_MODE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Active database/storage facade:
 * - Uses real Supabase cloud PostgreSQL & Storage when signed into a Supabase account.
 * - Uses persistent local-device storage (localDbClient) when running in zero-login PC mode.
 */
export const supabase = {
  get auth() {
    return rawSupabase?.auth;
  },
  from(table: string) {
    if (activeLocalBackend || !rawSupabase) {
      return localDbClient.from(table);
    }
    return rawSupabase.from(table);
  },
  get storage() {
    if (activeLocalBackend || !rawSupabase) {
      return localDbClient.storage;
    }
    return rawSupabase.storage;
  },
} as unknown as SupabaseClient;
