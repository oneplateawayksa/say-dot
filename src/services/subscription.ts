import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { AppError, fromSupabaseError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type SubscriptionService = {
  startTrialOrSubscribe: (plan: 'year' | 'month') => Promise<{ active: true }>;
  restore: () => Promise<{ active: boolean }>;
  isActive: () => Promise<boolean>;
  openBillingPortal: () => Promise<void>;
};

async function invokeCheckout(plan: 'year' | 'month') {
  const supabase = getSupabase();
  const successUrl = Linking.createURL('membership/success');
  const cancelUrl = Linking.createURL('membership/cancel');

  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: { plan, successUrl, cancelUrl },
  });

  if (error) throw fromSupabaseError(error, 'Could not start checkout');
  const url = (data as { url?: string } | null)?.url;
  if (!url) throw new AppError('Checkout URL missing', 'checkout_missing_url');

  const result = await WebBrowser.openAuthSessionAsync(url, successUrl);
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
    if (!isSupabaseConfigured) {
      throw new AppError('Supabase is not configured', 'supabase_not_configured');
    }
    const returnUrl = Linking.createURL('membership');
    const { data, error } = await getSupabase().functions.invoke(
      'create-portal-session',
      { body: { returnUrl } }
    );
    if (error) throw fromSupabaseError(error, 'Could not open billing portal');
    const url = (data as { url?: string } | null)?.url;
    if (!url) throw new AppError('Portal URL missing', 'portal_missing_url');
    await WebBrowser.openBrowserAsync(url);
  },
};

export const subscriptionService = stripeSubscription;
