/**
 * Stripe client helpers for Edge Functions.
 * Prefer Fetch + SubtleCrypto — Node http/polyfills trigger noisy
 * `Deno.core.runMicrotasks` errors on isolate unload.
 */
import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';

export function createStripe(): Stripe {
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
  return new Stripe(key, {
    apiVersion: '2024-11-20.acacia',
    httpClient: Stripe.createFetchHttpClient(),
  });
}

export const stripeCryptoProvider = Stripe.createSubtleCryptoProvider();

/** Billing period across Subscription (legacy) or SubscriptionItem (Basil+). */
export function subscriptionPeriod(sub: Stripe.Subscription): {
  start: number | null;
  end: number | null;
} {
  const legacy = sub as Stripe.Subscription & {
    current_period_start?: number | null;
    current_period_end?: number | null;
  };
  const itemStarts = (sub.items?.data ?? [])
    .map((item) => {
      const row = item as Stripe.SubscriptionItem & {
        current_period_start?: number | null;
      };
      return row.current_period_start;
    })
    .filter((n): n is number => typeof n === 'number');
  const itemEnds = (sub.items?.data ?? [])
    .map((item) => {
      const row = item as Stripe.SubscriptionItem & {
        current_period_end?: number | null;
      };
      return row.current_period_end;
    })
    .filter((n): n is number => typeof n === 'number');

  return {
    start:
      typeof legacy.current_period_start === 'number'
        ? legacy.current_period_start
        : itemStarts.length
          ? Math.min(...itemStarts)
          : null,
    end:
      typeof legacy.current_period_end === 'number'
        ? legacy.current_period_end
        : itemEnds.length
          ? Math.max(...itemEnds)
          : null,
  };
}
