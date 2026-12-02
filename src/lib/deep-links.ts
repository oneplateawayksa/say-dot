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
const membershipWaiters = new Set<(outcome: MembershipOutcome) => void>();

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
 * Development builds and production builds use the environment scheme so the
 * link still opens the app when it is backgrounded or not running.
 */
export function createAppUrl(path: string): string {
  if (Platform.OS === 'web' || isExpoGo()) {
    return Linking.createURL(path);
  }
  return Linking.createURL(path, { scheme: env.scheme });
}

export function authCallbackUrl(): string {
  return createAppUrl(AUTH_CALLBACK_PATH);
}

export function membershipReturnUrl(path: 'success' | 'cancel' | ''): string {
  if (path === 'success') return createAppUrl(MEMBERSHIP_SUCCESS_PATH);
  if (path === 'cancel') return createAppUrl(MEMBERSHIP_CANCEL_PATH);
  return createAppUrl(MEMBERSHIP_PATH);
}

export function stripeHttpsReturnUrl(appDeepLink: string): string {
  const base = env.supabaseUrl.replace(/\/$/, '');
  return `${base}/functions/v1/stripe-return?to=${encodeURIComponent(appDeepLink)}`;
}

export function membershipOutcomeFromUrl(url: string | null | undefined): MembershipOutcome | null {
  if (!url) return null;
  const value = decodeURIComponentSafe(url);
  if (value.includes('membership/cancel') || value.includes('membership%2Fcancel')) {
    return 'cancel';
  }
  if (value.includes('membership/success') || value.includes('membership%2Fsuccess')) {
    return 'success';
  }
  return null;
}

export function noteIncomingUrl(url: string | null | undefined) {
  const outcome = membershipOutcomeFromUrl(url);
  if (!outcome) return;
  membershipOutcome = outcome;
  membershipWaiters.forEach((resolve) => resolve(outcome));
  membershipWaiters.clear();
}

export function beginMembershipReturnWatch() {
  membershipOutcome = null;
}

export function waitForMembershipOutcome(timeoutMs: number): Promise<MembershipOutcome | null> {
  if (membershipOutcome) return Promise.resolve(membershipOutcome);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      membershipWaiters.delete(onOutcome);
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
