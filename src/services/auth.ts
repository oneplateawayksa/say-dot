import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';

import { SUPABASE_CONFIG_HINT } from '@/config/env';
import { completeAuthFromUrl } from '@/lib/auth-callback';
import { authCallbackUrl } from '@/lib/deep-links';
import { AppError, fromSupabaseError } from '@/lib/errors';
import {
  appleFullName,
  isNativeAppleSignInAvailable,
  mapAppleSignInError,
} from '@/lib/apple-auth';
import {
  configureGoogleSignIn,
  isNativeGoogleSignInAvailable,
  mapGoogleSignInError,
  requireGoogleWebClientId,
} from '@/lib/google-auth';
import { removePushTokenFromSupabase } from '@/lib/push';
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
  /** Email + password sign-in (no magic link). */
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  /**
   * Create an account with email + password and sign in immediately.
   * Requires “Confirm email” to be disabled in Supabase Auth settings
   * (or the project must return a session on sign-up).
   */
  signUpWithPassword: (
    email: string,
    password: string,
    opts?: { displayName?: string }
  ) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  getSession: () => Promise<Session | null>;
  getUser: () => Promise<User | null>;
  deleteAccount: () => Promise<void>;
};

function requireConfigured() {
  if (!isSupabaseConfigured) {
    throw new AppError(
      SUPABASE_CONFIG_HINT,
      'supabase_not_configured'
    );
  }
}

function mapProvider(provider: AuthProvider): 'google' | 'apple' {
  return provider === 'Apple' ? 'apple' : 'google';
}

function mapAuthProviderError(error: { message?: string; code?: string } | null, fallback: string) {
  const message = error?.message || fallback;
  const code = error?.code || 'supabase_error';

  if (/invalid login credentials|invalid.*email.*password/i.test(message)) {
    return new AppError(
      'Incorrect email or password.',
      'invalid_login_credentials',
      error
    );
  }
  if (/invalid.*credential|invalid.*token|jwt/i.test(message)) {
    return new AppError(
      'Sign-in credentials were rejected. Confirm Apple/Google client IDs are listed in Supabase → Authentication → Providers.',
      'oauth_invalid_credentials',
      error
    );
  }
  if (/user already registered|email.*already.*registered/i.test(message)) {
    return new AppError(
      'An account with this email already exists. Log in instead.',
      'email_already_registered',
      error
    );
  }
  if (/already.*(registered|exists)|identity.*linked|email.*exists/i.test(message)) {
    return new AppError(
      'An account with this email already exists. Sign in with the original provider, or use the same Google account.',
      'auth_identity_conflict',
      error
    );
  }
  if (/session.*expired|refresh.*token|not authenticated/i.test(message)) {
    return new AppError(
      'Your session expired. Please sign in again.',
      'session_expired',
      error
    );
  }
  if (/network|fetch|timeout/i.test(message)) {
    return new AppError(
      'Network error while contacting Supabase. Check your connection and try again.',
      'supabase_network_error',
      error
    );
  }

  return new AppError(message, code, error);
}

async function sessionAfterBrowser(
  result: Awaited<ReturnType<typeof WebBrowser.openAuthSessionAsync>>
): Promise<Session | null> {
  if (result.type === 'success' && result.url) {
    const session = await completeAuthFromUrl(result.url);
    if (session) return session;
  }

  const supabase = getSupabase();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data } = await supabase.auth.getSession();
    if (data.session) return data.session;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return null;
}

async function signInWithOAuth(
  provider: 'google' | 'apple'
): Promise<Session | null> {
  const supabase = getSupabase();
  const redirectTo = authCallbackUrl();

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
    throw mapAuthProviderError(error, `Could not start ${provider} sign-in`);
  }
  if (!data.url) throw new AppError('No OAuth URL returned', 'oauth_missing_url');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  const session = await sessionAfterBrowser(result);
  if (!session) {
    throw new AppError('Sign-in was cancelled', 'oauth_cancelled');
  }
  return session;
}

/**
 * Native Sign in with Apple → identity token → Supabase session.
 * Preferred on iOS (including Expo Go when Apple Sign-In is available).
 */
async function signInWithNativeApple(): Promise<Session | null> {
  if (!(await isNativeAppleSignInAvailable())) {
    throw new AppError(
      'Sign in with Apple is not available on this device.',
      'apple_unavailable'
    );
  }

  try {
    const AppleAuthentication = await import('expo-apple-authentication');
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    if (!credential.identityToken) {
      throw new AppError(
        'Apple did not return an identity token.',
        'apple_missing_id_token'
      );
    }

    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    });
    if (error) throw mapAuthProviderError(error, 'Could not verify Apple sign-in with Supabase');

    const resolvedName = appleFullName(credential.fullName);
    if (resolvedName) {
      await supabase.auth.updateUser({
        data: {
          full_name: resolvedName,
          given_name: credential.fullName?.givenName ?? undefined,
          family_name: credential.fullName?.familyName ?? undefined,
        },
      });
    }

    return data.session;
  } catch (err) {
    throw mapAppleSignInError(err);
  }
}

/**
 * Native Google account picker → ID token → Supabase session.
 * Preferred on Android (and iOS when a native build is available).
 */
async function signInWithNativeGoogle(): Promise<Session | null> {
  if (!isNativeGoogleSignInAvailable()) {
    throw new AppError(
      'Native Google Sign-In requires a development build (not Expo Go).',
      'google_requires_dev_build'
    );
  }

  requireGoogleWebClientId();
  await configureGoogleSignIn();

  try {
    const {
      GoogleSignin,
      isSuccessResponse,
    } = await import('@react-native-google-signin/google-signin');

    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      throw new AppError('Sign-in was cancelled', 'oauth_cancelled');
    }

    const idToken = response.data.idToken;
    if (!idToken) {
      throw new AppError(
        'Google did not return an ID token. The Web client ID for this environment must be the Web application OAuth client ID.',
        'google_missing_id_token'
      );
    }

    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });
    if (error) throw mapAuthProviderError(error, 'Could not verify Google sign-in with Supabase');
    return data.session;
  } catch (err) {
    throw mapGoogleSignInError(err);
  }
}

async function signInWithEmail(email: string): Promise<Session | null> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    throw new AppError('Enter a valid email address', 'invalid_email');
  }

  const supabase = getSupabase();
  const redirectTo = authCallbackUrl();
  const { error } = await supabase.auth.signInWithOtp({
    email: trimmed,
    options: { emailRedirectTo: redirectTo },
  });
  if (error) throw mapAuthProviderError(error, 'Could not send magic link');
  return null;
}

function normalizeEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) {
    throw new AppError('Enter a valid email address', 'invalid_email');
  }
  return trimmed;
}

function requirePassword(password: string): string {
  if (!password || password.length < 6) {
    throw new AppError(
      'Password must be at least 6 characters',
      'invalid_password'
    );
  }
  return password;
}

async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<Session> {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizeEmail(email),
    password: requirePassword(password),
  });
  if (error) throw mapAuthProviderError(error, 'Could not sign in');
  if (!data.session) {
    throw new AppError('Sign-in did not return a session', 'auth_no_session');
  }
  return data.session;
}

async function readFunctionsError(
  error: unknown,
  data: unknown
): Promise<{ message: string | null; status: number | null }> {
  const context = (error as { context?: Response } | null)?.context ?? null;
  const status = context?.status ?? null;

  if (
    data &&
    typeof data === 'object' &&
    'error' in data &&
    typeof (data as { error: unknown }).error === 'string'
  ) {
    return { message: (data as { error: string }).error, status };
  }

  if (context && typeof context.json === 'function') {
    try {
      const body = (await context.json()) as { error?: string; msg?: string } | null;
      if (body?.error) return { message: body.error, status };
      if (body?.msg) return { message: body.msg, status };
    } catch {
      // Ignore non-JSON error bodies.
    }
  }

  if (error instanceof Error && error.message) {
    return { message: error.message, status };
  }
  return { message: null, status };
}

function isMissingEdgeFunctionError(
  message: string | null,
  status: number | null
): boolean {
  if (status === 404) return true;
  if (!message) return false;
  return /not found|404|function.*not.*(exist|found)|failed to fetch|network/i.test(
    message
  );
}

/**
 * Preferred path: signup-email Edge Function creates a confirmed user
 * (email_confirm: true) and returns tokens — no verification email.
 */
async function signUpViaEdgeFunction(
  email: string,
  password: string,
  displayName?: string
): Promise<Session | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.functions.invoke('signup-email', {
    body: {
      email,
      password,
      displayName: displayName?.trim() || undefined,
    },
  });

  const payload = data as {
    access_token?: string;
    refresh_token?: string;
    error?: string;
  } | null;

  const { message, status } = await readFunctionsError(error, data);
  if (payload?.error || (error && message)) {
    if (isMissingEdgeFunctionError(message, status)) return null;
    throw new AppError(
      payload?.error || message || 'Could not create account',
      'signup_failed'
    );
  }

  if (!payload?.access_token || !payload?.refresh_token) {
    return null;
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.setSession({
      access_token: payload.access_token,
      refresh_token: payload.refresh_token,
    });

  if (sessionError) {
    throw mapAuthProviderError(sessionError, 'Could not start session');
  }
  if (!sessionData.session) {
    throw new AppError('Signup did not return a session', 'auth_no_session');
  }

  return sessionData.session;
}

/**
 * Fallback when the Edge Function is not deployed: client signUp.
 * Works immediately only if Supabase “Confirm email” is disabled
 * (mailer_autoconfirm / no confirmation required).
 */
async function signUpViaClient(
  email: string,
  password: string,
  displayName?: string
): Promise<Session> {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: displayName?.trim()
        ? { full_name: displayName.trim(), name: displayName.trim() }
        : undefined,
    },
  });
  if (error) throw mapAuthProviderError(error, 'Could not create account');
  if (data.session) return data.session;

  const { data: signedIn, error: signInError } =
    await supabase.auth.signInWithPassword({ email, password });
  if (signInError || !signedIn.session) {
    throw new AppError(
      'Account created, but email confirmation is still required. Deploy the signup-email function, or turn off Confirm email in Supabase Auth.',
      'email_confirmation_required',
      signInError
    );
  }
  return signedIn.session;
}

async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<Session> {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = requirePassword(password);

  const viaEdge = await signUpViaEdgeFunction(
    normalizedEmail,
    normalizedPassword,
    displayName
  );
  if (viaEdge) return viaEdge;

  return signUpViaClient(normalizedEmail, normalizedPassword, displayName);
}

async function updateProfileAfterSignIn(
  provider: AuthProvider,
  displayName?: string
) {
  const supabase = getSupabase();
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) return user;

  await supabase
    .from('profiles')
    .update({
      ...(displayName?.trim() ? { display_name: displayName.trim() } : {}),
      signin_provider: provider,
    })
    .eq('id', user.id);

  return user;
}

async function clearNativeGoogleSession() {
  if (!isNativeGoogleSignInAvailable()) return;
  try {
    const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
    if (GoogleSignin.hasPreviousSignIn()) {
      await GoogleSignin.signOut();
    }
  } catch {
    // Ignore native cleanup failures; Supabase sign-out is authoritative.
  }
}

export const supabaseAuth: AuthService = {
  async signIn(provider, opts) {
    requireConfigured();

    if (provider === 'Email') {
      await signInWithEmail(opts?.email ?? '');
      return { ok: true, provider, session: null, user: null };
    }

    let session: Session | null = null;

    if (provider === 'Apple' && (await isNativeAppleSignInAvailable())) {
      session = await signInWithNativeApple();
    } else if (provider === 'Google' && isNativeGoogleSignInAvailable()) {
      session = await signInWithNativeGoogle();
    } else {
      session = await signInWithOAuth(mapProvider(provider));
    }

    const user = await updateProfileAfterSignIn(provider, opts?.displayName);

    return {
      ok: true,
      provider,
      session,
      user: session?.user ?? user ?? null,
    };
  },

  async signInWithPassword(email, password) {
    requireConfigured();
    const session = await signInWithEmailPassword(email, password);
    const user = await updateProfileAfterSignIn('Email');
    return {
      ok: true,
      provider: 'Email',
      session,
      user: session.user ?? user ?? null,
    };
  },

  async signUpWithPassword(email, password, opts) {
    requireConfigured();
    const session = await signUpWithEmailPassword(
      email,
      password,
      opts?.displayName
    );
    const user = await updateProfileAfterSignIn('Email', opts?.displayName);
    return {
      ok: true,
      provider: 'Email',
      session,
      user: session.user ?? user ?? null,
    };
  },

  async signOut() {
    requireConfigured();
    await clearNativeGoogleSession();
    try {
      await removePushTokenFromSupabase();
    } catch {
      // Best-effort; continue sign-out even if push cleanup fails.
    }
    const { error } = await getSupabase().auth.signOut();
    if (error) throw fromSupabaseError(error, 'Could not sign out');
  },

  async getSession() {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await getSupabase().auth.getSession();
    if (error) {
      if (/session|refresh|expired/i.test(error.message || '')) {
        throw new AppError(
          'Your session expired. Please sign in again.',
          'session_expired',
          error
        );
      }
      throw fromSupabaseError(error, 'Could not read session');
    }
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

    try {
      await removePushTokenFromSupabase();
    } catch {
      // Best-effort; account deletion continues even if push cleanup fails.
    }

    // Prefer DB RPC (works without a deployed Edge Function). Fall back to
    // delete-account if the migration has not been applied yet.
    const { error: rpcError } = await supabase.rpc('delete_own_account');
    if (rpcError) {
      const missingRpc =
        rpcError.code === 'PGRST202' ||
        /could not find the function|schema cache|does not exist/i.test(
          rpcError.message || ''
        );

      if (!missingRpc) {
        throw fromSupabaseError(rpcError, 'Could not delete account');
      }

      const { data, error } = await supabase.functions.invoke('delete-account', {
        body: {},
      });
      const payload = data as { ok?: boolean; error?: string; message?: string } | null;
      const { message, status } = await readFunctionsError(error, data);
      if (payload?.error || payload?.message || error) {
        const detail =
          payload?.error ||
          payload?.message ||
          message ||
          'Could not delete account';
        if (isMissingEdgeFunctionError(detail, status)) {
          throw new AppError(
            'Account deletion is temporarily unavailable. Please try again later.',
            'delete_account_unavailable',
            error
          );
        }
        throw new AppError(
          /non-2xx|Edge Function returned/i.test(detail)
            ? 'Could not delete account. Please try again.'
            : detail,
          'delete_account_failed',
          error
        );
      }
    }

    await clearNativeGoogleSession();
    // User row is already gone; local sign-out clears the device session.
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Ignore — auth user may already be deleted server-side.
    }
  },
};

export const authService = supabaseAuth;
