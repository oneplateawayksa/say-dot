import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

import { env } from '@/config/env';

export const AUTH_CALLBACK_PATH = 'auth/callback';
export const MEMBERSHIP_PATH = 'membership';
export const MEMBERSHIP_SUCCESS_PATH = 'membership/success';
export const MEMBERSHIP_CANCEL_PATH = 'membership/cancel';

type MembershipOutcome = 'success' | 'cancel';

let membershipOutcome: MembershipOutcome | null = null;
let membershipOutcomeUrl: string | null = null;
const membershipWaiters = new Set<(outcome: MembershipOutcome) => void>();

const log = (...args: unknown[]) => {
  if (__DEV__) console.log('[deep-links]', ...args);
};

/** Expo Go cannot register the app scheme. Development and store builds can. */
export function isExpoGo(): boolean {
  return (
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient &&
    Constants.appOwnership === 'expo'
  );
}

/**
 * Deep link for this binary.
 * Expo Go keeps `exp://` so the dev server can reopen it.
 * Development builds and production builds use an explicit `scheme://path`
 * form (not Linking.createURL) so Android auth-session prefix matching and the
 * Stripe HTTPS bridge see a stable URL.
 */
export function createAppUrl(path: string): string {
  const normalized = path.replace(/^\/+/, '');
  if (Platform.OS === 'web' || isExpoGo()) {
    return Linking.createURL(normalized);
  }
  return `${env.scheme}://${normalized}`;
}

export function authCallbackUrl(): string {
  return createAppUrl(AUTH_CALLBACK_PATH);
}

export function membershipReturnUrl(path: 'success' | 'cancel' | ''): string {
  if (path === 'success') return createAppUrl(MEMBERSHIP_SUCCESS_PATH);
  if (path === 'cancel') return createAppUrl(MEMBERSHIP_CANCEL_PATH);
  return createAppUrl(MEMBERSHIP_PATH);
}

/**
 * Prefix passed to WebBrowser.openAuthSessionAsync.
 * Android's polyfill resolves when `event.url.startsWith(redirectUrl)`, so the
 * scheme root must match both `scheme://membership/success` and Expo Go URLs.
 */
export function membershipAuthSessionRedirectUrl(): string {
  if (Platform.OS === 'web' || isExpoGo()) {
    return Linking.createURL('');
  }
  return `${env.scheme}://`;
}

export function stripeHttpsReturnUrl(appDeepLink: string): string {
  const base = env.supabaseUrl.replace(/\/$/, '');
  return `${base}/functions/v1/stripe-return?to=${encodeURIComponent(appDeepLink)}`;
}

export function membershipOutcomeFromUrl(
  url: string | null | undefined
): MembershipOutcome | null {
  if (!url) return null;
  const value = decodeURIComponentSafe(url);
  // Normalize scheme:///path → scheme://path for matching.
  const compact = value.replace(/:\/{3,}/, '://');
  if (
    compact.includes('membership/cancel') ||
    compact.includes('membership%2Fcancel') ||
    /membership\/cancel(?:\?|#|$)/i.test(compact)
  ) {
    return 'cancel';
  }
  if (
    compact.includes('membership/success') ||
    compact.includes('membership%2Fsuccess') ||
    /membership\/success(?:\?|#|$)/i.test(compact)
  ) {
    return 'success';
  }
  return null;
}

export function noteIncomingUrl(url: string | null | undefined) {
  if (!url) return;
  log('incoming url', url);
  const outcome = membershipOutcomeFromUrl(url);
  if (!outcome) return;
  // First outcome wins — prevents duplicate navigation / processing.
  if (membershipOutcome) {
    log('ignoring duplicate membership outcome', {
      existing: membershipOutcome,
      ignored: outcome,
      url,
    });
    return;
  }
  membershipOutcome = outcome;
  membershipOutcomeUrl = url;
  log('membership outcome noted', { outcome, url });
  membershipWaiters.forEach((resolve) => resolve(outcome));
  membershipWaiters.clear();
}

export function beginMembershipReturnWatch() {
  membershipOutcome = null;
  membershipOutcomeUrl = null;
  log('begin membership return watch', {
    scheme: env.scheme,
    appEnv: env.appEnv,
  });
}

export function getMembershipOutcomeUrl(): string | null {
  return membershipOutcomeUrl;
}

export function waitForMembershipOutcome(
  timeoutMs: number
): Promise<MembershipOutcome | null> {
  if (membershipOutcome) return Promise.resolve(membershipOutcome);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      membershipWaiters.delete(onOutcome);
      log('membership outcome wait timed out', {
        timeoutMs,
        outcome: membershipOutcome,
      });
      resolve(membershipOutcome);
    }, timeoutMs);
    const onOutcome = (outcome: MembershipOutcome) => {
      clearTimeout(timer);
      resolve(outcome);
    };
    membershipWaiters.add(onOutcome);
  });
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
