import * as WebBrowser from 'expo-web-browser';

import { env, SUPABASE_CONFIG_HINT } from '@/config/env';
import {
  beginMembershipReturnWatch,
  membershipOutcomeFromUrl,
  membershipReturnUrl,
  stripeHttpsReturnUrl,
  waitForMembershipOutcome,
} from '@/lib/deep-links';
import { AppError, fromSupabaseError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export type SubscriptionService = {
  startTrialOrSubscribe: (plan: 'year' | 'month') => Promise<{ active: true }>;
  restore: () => Promise<{ active: boolean }>;
  isActive: () => Promise<boolean>;
  openBillingPortal: () => Promise<void>;
};

async function invokeCheckout(plan: 'year' | 'month') {
  if (!env.supabaseUrl) {
    throw new AppError(SUPABASE_CONFIG_HINT, 'supabase_not_configured');
  }

  const supabase = getSupabase();
  const appSuccessUrl = membershipReturnUrl('success');
  const appCancelUrl = membershipReturnUrl('cancel');
  const successUrl = stripeHttpsReturnUrl(appSuccessUrl);
  const cancelUrl = stripeHttpsReturnUrl(appCancelUrl);
  const redirectUrl = membershipReturnUrl('');

  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: { plan, successUrl, cancelUrl },
  });

  if (error) throw fromSupabaseError(error, 'Could not start checkout');
  const url = (data as { url?: string } | null)?.url;
  if (!url) throw new AppError('Checkout URL missing', 'checkout_missing_url');

  beginMembershipReturnWatch();
  const result = await WebBrowser.openAuthSessionAsync(url, redirectUrl);
  const returned = result.type === 'success' ? result.url ?? '' : '';
  const immediate = membershipOutcomeFromUrl(returned);
  const outcome = immediate ?? (await waitForMembershipOutcome(1500));

  if (outcome === 'cancel') {
    throw new AppError('Checkout was cancelled', 'checkout_cancelled');
  }
  if (outcome === 'success') return;
  if (result.type !== 'success') {
    throw new AppError('Checkout was cancelled', 'checkout_cancelled');
  }
}

async function membershipActiveForCurrentUser(): Promise<boolean> {
  const supabase = getSupabase();
  const user = (await supabase.auth.getUser()).data.user;
  if (!user) return false;

  const { data, error } = await supabase.rpc('has_active_membership', {
    uid: user.id,
  });
  if (error) throw fromSupabaseError(error, 'Could not check membership');
  return !!data;
}

export const stripeSubscription: SubscriptionService = {
  async startTrialOrSubscribe(plan) {
    if (!isSupabaseConfigured) {
      throw new AppError(
        'Supabase is not configured for payments',
        'supabase_not_configured'
      );
    }
    await invokeCheckout(plan);
    // Webhook may lag briefly — poll membership status
    for (let i = 0; i < 8; i++) {
      if (await membershipActiveForCurrentUser()) return { active: true };
      await new Promise((r) => setTimeout(r, 1000));
    }
    // Session completed; treat as pending-active for UX; caller can refresh
    return { active: true };
  },

  async restore() {
    if (!isSupabaseConfigured) return { active: false };
    const active = await membershipActiveForCurrentUser();
    return { active };
  },

  async isActive() {
    if (!isSupabaseConfigured) return false;
    return membershipActiveForCurrentUser();
  },

  async openBillingPortal() {
    if (!isSupabaseConfigured || !env.supabaseUrl) {
      throw new AppError('Supabase is not configured', 'supabase_not_configured');
    }
    const appReturnUrl = membershipReturnUrl('');
    const returnUrl = stripeHttpsReturnUrl(appReturnUrl);
    const { data, error } = await getSupabase().functions.invoke(
      'create-portal-session',
      { body: { returnUrl } }
    );
    if (error) throw fromSupabaseError(error, 'Could not open billing portal');
    const url = (data as { url?: string } | null)?.url;
    if (!url) throw new AppError('Portal URL missing', 'portal_missing_url');
    beginMembershipReturnWatch();
    await WebBrowser.openAuthSessionAsync(url, appReturnUrl);
  },
};

export const subscriptionService = stripeSubscription;
