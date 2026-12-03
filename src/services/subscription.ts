import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { env, SUPABASE_CONFIG_HINT } from '@/config/env';
import {
  beginMembershipReturnWatch,
  getMembershipOutcomeUrl,
  membershipAuthSessionRedirectUrl,
  membershipOutcomeFromUrl,
  membershipReturnUrl,
  noteIncomingUrl,
  stripeHttpsReturnUrl,
  waitForMembershipOutcome,
} from '@/lib/deep-links';
import { AppError, fromSupabaseError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export type SubscriptionService = {
  startTrialOrSubscribe: (
    plan: 'year' | 'month'
  ) => Promise<{ active: boolean; pending?: boolean }>;
  restore: () => Promise<{ active: boolean }>;
  isActive: () => Promise<boolean>;
  openBillingPortal: () => Promise<void>;
};

const log = (...args: unknown[]) => {
  console.log('[subscription]', ...args);
};

let checkoutInFlight = false;

async function invokeCheckout(plan: 'year' | 'month') {
  if (!env.supabaseUrl) {
    throw new AppError(SUPABASE_CONFIG_HINT, 'supabase_not_configured');
  }

  const supabase = getSupabase();
  const appSuccessUrl = membershipReturnUrl('success');
  const appCancelUrl = membershipReturnUrl('cancel');
  const successUrl = stripeHttpsReturnUrl(appSuccessUrl);
  const cancelUrl = stripeHttpsReturnUrl(appCancelUrl);
  const redirectUrl = membershipAuthSessionRedirectUrl();

  log('checkout init', {
    plan,
    appEnv: env.appEnv,
    scheme: env.scheme,
    appSuccessUrl,
    appCancelUrl,
    successUrl,
    cancelUrl,
    redirectUrl,
  });

  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: { plan, successUrl, cancelUrl },
  });

  if (error) throw fromSupabaseError(error, 'Could not start checkout');
  const payload = data as { url?: string; id?: string; error?: string } | null;
  if (payload?.error) {
    throw new AppError(payload.error, 'checkout_failed');
  }
  const url = payload?.url;
  if (!url) throw new AppError('Checkout URL missing', 'checkout_missing_url');

  log('checkout session created', { id: payload?.id, url });

  beginMembershipReturnWatch();

  const linkSub = Linking.addEventListener('url', ({ url: incoming }) => {
    log('callback deep-link while checkout open', incoming);
    noteIncomingUrl(incoming);
    if (membershipOutcomeFromUrl(incoming)) {
      try {
        WebBrowser.dismissAuthSession();
      } catch {
        // Native dismiss is best-effort on Android.
      }
    }
  });

  let result: Awaited<ReturnType<typeof WebBrowser.openAuthSessionAsync>>;
  try {
    result = await WebBrowser.openAuthSessionAsync(url, redirectUrl);
  } finally {
    linkSub.remove();
  }

  log('Stripe browser response', result);

  const returned = result.type === 'success' ? result.url ?? '' : '';
  if (returned) noteIncomingUrl(returned);

  const immediate = membershipOutcomeFromUrl(returned) ?? membershipOutcomeFromUrl(
    getMembershipOutcomeUrl()
  );
  // Android may activate the app before the Linking event is delivered.
  const outcome = immediate ?? (await waitForMembershipOutcome(12_000));
  log('checkout outcome', {
    outcome,
    returned,
    notedUrl: getMembershipOutcomeUrl(),
  });

  if (outcome === 'cancel') {
    throw new AppError('Checkout was cancelled', 'checkout_cancelled');
  }
  if (outcome === 'success') return { sessionId: payload?.id ?? null };

  // Browser dismissed/cancelled without a deep link — payment may still have
  // completed if the HTTPS bridge failed to hop into the app scheme.
  if (result.type !== 'success') {
    if (await membershipActiveForCurrentUser()) {
      log('membership active after non-success browser result; treating as paid');
      return { sessionId: payload?.id ?? null };
    }
    const pending = payload?.id
      ? await latestCheckoutStatus(payload.id)
      : null;
    log('checkout unresolved after browser close', { pending });
    if (pending === 'succeeded') {
      return { sessionId: payload?.id ?? null };
    }
    if (pending === 'pending') {
      throw new AppError(
        'Payment is still processing. Pull to refresh membership in a moment.',
        'checkout_pending'
      );
    }
    if (pending === 'failed') {
      throw new AppError('Payment failed. Please try again.', 'checkout_failed');
    }
    throw new AppError('Checkout was cancelled', 'checkout_cancelled');
  }

  return { sessionId: payload?.id ?? null };
}

async function latestCheckoutStatus(
  sessionId: string
): Promise<string | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('transactions')
    .select('status')
    .eq('stripe_checkout_session_id', sessionId)
    .maybeSingle();
  if (error) {
    log('transaction status lookup failed', error.message);
    return null;
  }
  return (data?.status as string | undefined) ?? null;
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

async function waitForMembershipActivation(
  sessionId: string | null
): Promise<{ active: boolean; pending?: boolean }> {
  for (let i = 0; i < 10; i++) {
    if (await membershipActiveForCurrentUser()) {
      log('membership verified active', { attempt: i + 1, sessionId });
      return { active: true };
    }
    if (sessionId) {
      const status = await latestCheckoutStatus(sessionId);
      log('payment verification poll', { attempt: i + 1, sessionId, status });
      if (status === 'failed' || status === 'canceled') {
        throw new AppError('Payment failed. Please try again.', 'checkout_failed');
      }
    }
    await new Promise((r) => setTimeout(r, 1000));
  }

  if (sessionId) {
    const status = await latestCheckoutStatus(sessionId);
    if (status === 'succeeded' || status === 'pending') {
      log('webhook lag — treating checkout as pending-active', { sessionId, status });
      return { active: true, pending: true };
    }
  }

  log('membership not yet active after polls', { sessionId });
  return { active: true, pending: true };
}

export const stripeSubscription: SubscriptionService = {
  async startTrialOrSubscribe(plan) {
    if (!isSupabaseConfigured) {
      throw new AppError(
        'Supabase is not configured for payments',
        'supabase_not_configured'
      );
    }
    if (checkoutInFlight) {
      throw new AppError(
        'Checkout is already in progress',
        'checkout_in_flight'
      );
    }

    checkoutInFlight = true;
    try {
      const { sessionId } = await invokeCheckout(plan);
      return await waitForMembershipActivation(sessionId);
    } finally {
      checkoutInFlight = false;
    }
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
    const redirectUrl = membershipAuthSessionRedirectUrl();
    log('portal init', { appReturnUrl, returnUrl, redirectUrl });

    const { data, error } = await getSupabase().functions.invoke(
      'create-portal-session',
      { body: { returnUrl } }
    );
    if (error) throw fromSupabaseError(error, 'Could not open billing portal');
    const url = (data as { url?: string } | null)?.url;
    if (!url) throw new AppError('Portal URL missing', 'portal_missing_url');

    beginMembershipReturnWatch();
    const linkSub = Linking.addEventListener('url', ({ url: incoming }) => {
      noteIncomingUrl(incoming);
      if (membershipOutcomeFromUrl(incoming) || incoming.startsWith(redirectUrl)) {
        try {
          WebBrowser.dismissAuthSession();
        } catch {
          // best-effort
        }
      }
    });
    try {
      const result = await WebBrowser.openAuthSessionAsync(url, redirectUrl);
      log('portal browser response', result);
    } finally {
      linkSub.remove();
    }
  },
};

export const subscriptionService = stripeSubscription;
