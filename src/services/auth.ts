import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { Session, User } from '@supabase/supabase-js';

import { AppError, fromSupabaseError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export type AuthProvider = 'Apple' | 'Google' | 'Email';

export type AuthResult = {
  ok: true;
  provider: AuthProvider;
  session: Session | null;
  user: User | null;
};

export type AuthService = {
  signIn: (
    provider: AuthProvider,
    opts?: { email?: string; displayName?: string }
  ) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  getSession: () => Promise<Session | null>;
  getUser: () => Promise<User | null>;
  deleteAccount: () => Promise<void>;
};

function requireConfigured() {
  if (!isSupabaseConfigured) {
    throw new AppError(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.',
      'supabase_not_configured'
    );
  }
}

function mapProvider(provider: AuthProvider): 'google' | 'apple' {
  return provider === 'Apple' ? 'apple' : 'google';
}

function tokensFromUrl(url: string): {
  access_token?: string;
  refresh_token?: string;
  error?: string;
} {
  const parsed = Linking.parse(url);
  const query = parsed.queryParams ?? {};
  const hash = url.includes('#') ? url.split('#')[1] : '';
  const hashParams = new URLSearchParams(hash);

  const access_token =
    (query.access_token as string | undefined) ||
    hashParams.get('access_token') ||
    undefined;
  const refresh_token =
    (query.refresh_token as string | undefined) ||
    hashParams.get('refresh_token') ||
    undefined;
  const error =
    (query.error_description as string | undefined) ||
    (query.error as string | undefined) ||
    hashParams.get('error_description') ||
    hashParams.get('error') ||
    undefined;

  return { access_token, refresh_token, error };
}

async function createSessionFromUrl(url: string): Promise<Session | null> {
  const { access_token, refresh_token, error } = tokensFromUrl(url);
  if (error) throw new AppError(String(error), 'oauth_error');
  if (!access_token || !refresh_token) return null;

  const supabase = getSupabase();
  const { data, error: sessionError } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (sessionError) {
    throw fromSupabaseError(sessionError, 'Could not create session');
  }
  return data.session;
}

async function signInWithOAuth(
  provider: 'google' | 'apple'
): Promise<Session | null> {
  const supabase = getSupabase();
  const redirectTo = Linking.createURL('auth/callback');

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams:
        provider === 'google'
          ? { access_type: 'offline', prompt: 'consent' }
          : undefined,
    },
  });
  if (error) {
    throw fromSupabaseError(error, `Could not start ${provider} sign-in`);
  }
  if (!data.url) throw new AppError('No OAuth URL returned', 'oauth_missing_url');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') {
    throw new AppError('Sign-in was cancelled', 'oauth_cancelled');
  }
  return createSessionFromUrl(result.url);
}

async function signInWithEmail(email: string): Promise<Session | null> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    throw new AppError('Enter a valid email address', 'invalid_email');
  }

  const supabase = getSupabase();
  const redirectTo = Linking.createURL('auth/callback');
  const { error } = await supabase.auth.signInWithOtp({
    email: trimmed,
    options: { emailRedirectTo: redirectTo },
  });
  if (error) throw fromSupabaseError(error, 'Could not send magic link');
  return null;
}

export const supabaseAuth: AuthService = {
  async signIn(provider, opts) {
    requireConfigured();
    const supabase = getSupabase();

    if (provider === 'Email') {
      await signInWithEmail(opts?.email ?? '');
      return { ok: true, provider, session: null, user: null };
    }

    const session = await signInWithOAuth(mapProvider(provider));
    const user = session?.user ?? (await supabase.auth.getUser()).data.user;

    if (user) {
      await supabase
        .from('profiles')
        .update({
          ...(opts?.displayName?.trim()
            ? { display_name: opts.displayName.trim() }
            : {}),
          signin_provider: provider,
        })
        .eq('id', user.id);
    }

    return { ok: true, provider, session, user };
  },

  async signOut() {
    requireConfigured();
    const { error } = await getSupabase().auth.signOut();
    if (error) throw fromSupabaseError(error, 'Could not sign out');
  },

  async getSession() {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await getSupabase().auth.getSession();
    if (error) throw fromSupabaseError(error, 'Could not read session');
    return data.session;
  },

  async getUser() {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await getSupabase().auth.getUser();
    if (error) throw fromSupabaseError(error, 'Could not read user');
    return data.user;
  },

  async deleteAccount() {
    requireConfigured();
    const supabase = getSupabase();
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) throw new AppError('Not signed in', 'not_authenticated');

    const { error: takesErr } = await supabase
      .from('takes')
      .delete()
      .eq('user_id', user.id);
    if (takesErr) throw fromSupabaseError(takesErr, 'Could not delete takes');

    const { error: promptsErr } = await supabase
      .from('own_prompts')
      .delete()
      .eq('user_id', user.id);
    if (promptsErr) {
      throw fromSupabaseError(promptsErr, 'Could not delete prompts');
    }

    const { error: reportsErr } = await supabase
      .from('reports')
      .delete()
      .eq('user_id', user.id);
    if (reportsErr) {
      throw fromSupabaseError(reportsErr, 'Could not delete reports');
    }

    const { error: goalsErr } = await supabase
      .from('user_goals')
      .delete()
      .eq('user_id', user.id);
    if (goalsErr) throw fromSupabaseError(goalsErr, 'Could not delete goals');

    await supabase.auth.signOut();
  },
};

export const authService = supabaseAuth;
