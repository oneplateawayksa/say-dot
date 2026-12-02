import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { AppError, fromSupabaseError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured, supabaseUrl } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export type SubscriptionService = {
  startTrialOrSubscribe: (plan: 'year' | 'month') => Promise<{ active: true }>;
  restore: () => Promise<{ active: boolean }>;
  isActive: () => Promise<boolean>;
  openBillingPortal: () => Promise<void>;
};

/**
 * App deep links for Stripe return.
 * Do NOT force `scheme: 'saydot'` — in Expo Go that breaks redirects.
 * createURL picks `exp://…/--/…` in Expo Go and `saydot://…` in a
 * development / production build.
 */
function membershipReturnUrl(path: 'success' | 'cancel' | '') {
  const suffix = path ? `membership/${path}` : 'membership';
  return Linking.createURL(suffix);
}

/** HTTPS page Stripe can redirect to, which then opens the app deep link. */
function stripeHttpsReturnUrl(appDeepLink: string) {
  const base = supabaseUrl.replace(/\/$/, '');
  return `${base}/functions/v1/stripe-return?to=${encodeURIComponent(appDeepLink)}`;
}

async function invokeCheckout(plan: 'year' | 'month') {
  const supabase = getSupabase();
  const appSuccessUrl = membershipReturnUrl('success');
  const appCancelUrl = membershipReturnUrl('cancel');
  // Stripe gets https; openAuthSessionAsync waits for the app scheme prefix.
  const successUrl = stripeHttpsReturnUrl(appSuccessUrl);
  const cancelUrl = stripeHttpsReturnUrl(appCancelUrl);
  const redirectUrl = membershipReturnUrl('');

  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: { plan, successUrl, cancelUrl },
  });

  if (error) throw fromSupabaseError(error, 'Could not start checkout');
  const url = (data as { url?: string } | null)?.url;
  if (!url) throw new AppError('Checkout URL missing', 'checkout_missing_url');

  const result = await WebBrowser.openAuthSessionAsync(url, redirectUrl);
  if (result.type !== 'success') {
    throw new AppError('Checkout was cancelled', 'checkout_cancelled');
  }

  const returned = result.url ?? '';
  if (
    returned.includes('membership/cancel') ||
    returned.includes('membership%2Fcancel')
  ) {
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
    if (!isSupabaseConfigured) {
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
    await WebBrowser.openAuthSessionAsync(url, appReturnUrl);
  },
};

export const subscriptionService = stripeSubscription;
