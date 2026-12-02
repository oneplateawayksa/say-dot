import * as Linking from 'expo-linking';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';

import {
  DEV_AUTH_BYPASS,
  DEV_HARDCODED_SESSION,
  DEV_HARDCODED_USER,
} from '@/lib/dev-auth-bypass';
import { isSupabaseConfigured, tryGetSupabase } from '@/lib/supabase';
import { authService } from '@/services/auth';
import { pullRemoteStateIntoStore } from '@/services/sync';
import { useAppStore } from '@/store/app-store';

type AuthContextValue = {
  ready: boolean;
  configured: boolean;
  session: Session | null;
  user: User | null;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  ready: false,
  configured: false,
  session: null,
  user: null,
  refresh: async () => {},
});

async function createSessionFromUrl(url: string) {
  const supabase = tryGetSupabase();
  if (!supabase) return;

  const parsed = Linking.parse(url);
  const access_token =
    (parsed.queryParams?.access_token as string | undefined) ??
    undefined;
  const refresh_token =
    (parsed.queryParams?.refresh_token as string | undefined) ??
    undefined;

  // Hash fragment style (some OAuth redirects)
  const hash = url.includes('#') ? url.split('#')[1] : '';
  const hashParams = new URLSearchParams(hash);
  const access = access_token || hashParams.get('access_token') || undefined;
  const refresh = refresh_token || hashParams.get('refresh_token') || undefined;

  if (!access || !refresh) return;
  await supabase.auth.setSession({ access_token: access, refresh_token: refresh });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(
    () => DEV_AUTH_BYPASS || !isSupabaseConfigured
  );
  const [session, setSession] = useState<Session | null>(() =>
    DEV_AUTH_BYPASS ? DEV_HARDCODED_SESSION : null
  );
  const [user, setUser] = useState<User | null>(() =>
    DEV_AUTH_BYPASS ? DEV_HARDCODED_USER : null
  );
  const setHydrated = useAppStore((s) => s.setHydrated);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const setMember = useAppStore((s) => s.setMember);
  const setName = useAppStore((s) => s.setName);
  const setEditingSchedule = useAppStore((s) => s.setEditingSchedule);

  const hydrateFromSession = useCallback(async (next: Session | null) => {
    if (DEV_AUTH_BYPASS) {
      setSession(DEV_HARDCODED_SESSION);
      setUser(DEV_HARDCODED_USER);
      return;
    }
    setSession(next);
    setUser(next?.user ?? null);
    if (next?.user) {
      try {
        await pullRemoteStateIntoStore();
      } catch (err) {
        console.warn('[auth] remote pull failed', err);
      }
    }
  }, []);

  const refresh = useCallback(async () => {
    if (DEV_AUTH_BYPASS) {
      setSession(DEV_HARDCODED_SESSION);
      setUser(DEV_HARDCODED_USER);
      setReady(true);
      return;
    }
    if (!isSupabaseConfigured) return;
    const next = await authService.getSession();
    await hydrateFromSession(next);
    setReady(true);
  }, [hydrateFromSession]);

  useEffect(() => {
    if (DEV_AUTH_BYPASS) {
      setSession(DEV_HARDCODED_SESSION);
      setUser(DEV_HARDCODED_USER);
      setOnboarded(true);
      setMember(true);
      setEditingSchedule(false);
      setName(
        (DEV_HARDCODED_USER.user_metadata?.full_name as string) ||
          (DEV_HARDCODED_USER.user_metadata?.name as string) ||
          DEV_HARDCODED_USER.email ||
          'Hasan Murtaza'
      );
      setReady(true);
      setHydrated(true);
      return;
    }

    const supabase = tryGetSupabase();
    if (!supabase) return;

    let mounted = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      await hydrateFromSession(data.session);
      if (!mounted) return;
      setReady(true);
      setHydrated(true);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      void hydrateFromSession(next);
    });

    const linkSub = Linking.addEventListener('url', ({ url }) => {
      void createSessionFromUrl(url);
    });

    void Linking.getInitialURL().then((url) => {
      if (url) void createSessionFromUrl(url);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
      linkSub.remove();
    };
  }, [
    hydrateFromSession,
    setEditingSchedule,
    setHydrated,
    setMember,
    setName,
    setOnboarded,
  ]);

  const value = useMemo(
    () => ({
      ready,
      // Treat bypass as "configured + signed in" so index skips onboarding auth gate
      configured: DEV_AUTH_BYPASS || isSupabaseConfigured,
      session,
      user,
      refresh,
    }),
    [ready, session, user, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
