import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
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

import { completeAuthFromUrl } from '@/lib/auth-callback';
import { membershipOutcomeFromUrl, noteIncomingUrl } from '@/lib/deep-links';
import { registerAndSyncPushToken } from '@/lib/push';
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
  console.log('[auth] deep link received', url);
  noteIncomingUrl(url);
  if (membershipOutcomeFromUrl(url)) {
    try {
      WebBrowser.dismissAuthSession();
    } catch {
      // Checkout browser may already be closed.
    }
  }
  try {
    await completeAuthFromUrl(url);
  } catch (err) {
    console.warn('[auth] deep link session failed', err);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(() => !isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const setHydrated = useAppStore((s) => s.setHydrated);

  const hydrateFromSession = useCallback(async (next: Session | null) => {
    setSession(next);
    setUser(next?.user ?? null);
    if (next?.user) {
      try {
        await pullRemoteStateIntoStore();
      } catch (err) {
        console.warn('[auth] remote pull failed', err);
      }
      try {
        await registerAndSyncPushToken();
      } catch (err) {
        console.warn('[auth] push registration failed', err);
      }
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const next = await authService.getSession();
    await hydrateFromSession(next);
    setReady(true);
  }, [hydrateFromSession]);

  useEffect(() => {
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
  }, [hydrateFromSession, setHydrated]);

  const value = useMemo(
    () => ({
      ready,
      configured: isSupabaseConfigured,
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
