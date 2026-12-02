import 'react-native-url-polyfill/auto';

import * as Linking from 'expo-linking';
import type { Session } from '@supabase/supabase-js';

import { AppError } from '@/lib/errors';
import { tryGetSupabase } from '@/lib/supabase';

const inflight = new Map<string, Promise<Session | null>>();

function readParam(value: unknown): string | undefined {
  if (typeof value === 'string' && value) return value;
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === 'string' && item);
    return typeof first === 'string' ? first : undefined;
  }
  return undefined;
}

function readParams(url: string): URLSearchParams {
  const params = new URLSearchParams();
  const parsed = Linking.parse(url);
  for (const [key, value] of Object.entries(parsed.queryParams ?? {})) {
    const resolved = readParam(value);
    if (resolved) params.set(key, resolved);
  }

  const queryIndex = url.indexOf('?');
  if (queryIndex >= 0) {
    const query = url.slice(queryIndex + 1).split('#')[0] ?? '';
    new URLSearchParams(query).forEach((value, key) => {
      if (!params.has(key)) params.set(key, value);
    });
  }

  const hashIndex = url.indexOf('#');
  if (hashIndex >= 0) {
    new URLSearchParams(url.slice(hashIndex + 1)).forEach((value, key) => {
      if (!params.has(key)) params.set(key, value);
    });
  }

  return params;
}

async function exchange(url: string): Promise<Session | null> {
  const supabase = tryGetSupabase();
  if (!supabase) return null;

  const params = readParams(url);
  const oauthError = params.get('error_description') || params.get('error');
  if (oauthError) throw new AppError(oauthError, 'oauth_error');

  const code = params.get('code');
  if (code) {
    const flowId = params.get('sb_flow_id') || undefined;
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined
    );
    if (error) throw new AppError(error.message, error.code || 'oauth_error');
    return data.session;
  }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) return null;

  const { data, error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw new AppError(error.message, error.code || 'oauth_error');
  return data.session;
}

/**
 * Completes an OAuth or magic-link redirect.
 * Safe to call from the auth session, a warm link, and a cold start — the
 * auth code is exchanged once.
 */
export function completeAuthFromUrl(url: string | null | undefined): Promise<Session | null> {
  if (!url) return Promise.resolve(null);
  const existing = inflight.get(url);
  if (existing) return existing;

  const pending = exchange(url).catch((error) => {
    inflight.delete(url);
    throw error;
  });
  inflight.set(url, pending);
  return pending;
}
