import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import Stripe from 'https://esm.sh/stripe@17.7.0?target=denonext';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-11-20.acacia',
  httpClient: Stripe.createFetchHttpClient(),
});

const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!signature || !webhookSecret) {
    console.error('[stripe-webhook] misconfigured: missing signature or secret');
    return new Response('Webhook misconfigured', { status: 400 });
  }

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      cryptoProvider
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid signature';
    console.error('[stripe-webhook] signature verification failed', message);
    return new Response(message, { status: 400 });
  }

  console.log('[stripe-webhook] event received', {
    id: event.id,
    type: event.type,
    livemode: event.livemode,
  });

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  async function upsertSubscriptionFromStripe(
    sub: Stripe.Subscription,
    userId: string,
    plan: 'year' | 'month'
  ) {
    const priceId = sub.items.data[0]?.price?.id ?? null;
    const { error } = await supabase.from('subscriptions').upsert(
      {
        user_id: userId,
        plan,
        status: sub.status,
        provider: 'stripe',
        stripe_subscription_id: sub.id,
        stripe_price_id: priceId,
        trial_ends_at: sub.trial_end
          ? new Date(sub.trial_end * 1000).toISOString()
          : null,
        current_period_start: sub.current_period_start
          ? new Date(sub.current_period_start * 1000).toISOString()
          : null,
        current_period_end: sub.current_period_end
          ? new Date(sub.current_period_end * 1000).toISOString()
          : null,
        cancel_at_period_end: !!sub.cancel_at_period_end,
      },
      { onConflict: 'stripe_subscription_id' }
    );
    if (error) {
      console.error('[stripe-webhook] subscription upsert failed', error);
      throw error;
    }
    console.log('[stripe-webhook] subscription upserted', {
      userId,
      subscriptionId: sub.id,
      status: sub.status,
      plan,
    });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.supabase_user_id;
        const plan = (session.metadata?.plan === 'month' ? 'month' : 'year') as
          | 'year'
          | 'month';
        console.log('[stripe-webhook] checkout.session.completed', {
          sessionId: session.id,
          userId,
          plan,
          paymentStatus: session.payment_status,
          mode: session.mode,
        });
        if (!userId) {
          console.warn('[stripe-webhook] missing supabase_user_id on session');
          break;
        }

        const { error: txError } = await supabase.from('transactions').upsert(
          {
            user_id: userId,
            stripe_checkout_session_id: session.id,
            stripe_payment_intent_id:
              typeof session.payment_intent === 'string'
                ? session.payment_intent
                : null,
            amount_cents: session.amount_total,
            currency: session.currency,
            status: 'succeeded',
            description: 'Checkout completed',
            raw: session as unknown as Record<string, unknown>,
          },
          { onConflict: 'stripe_checkout_session_id' }
        );
        if (txError) {
          console.error('[stripe-webhook] transaction upsert failed', txError);
          throw txError;
        }

        if (session.subscription) {
          const sub = await stripe.subscriptions.retrieve(
            String(session.subscription)
          );
          await upsertSubscriptionFromStripe(sub, userId, plan);
        }

        await supabase
          .from('profiles')
          .update({ onboarded: true })
          .eq('id', userId);
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        console.log('[stripe-webhook] checkout.session.expired', {
          sessionId: session.id,
        });
        if (session.id) {
          await supabase
            .from('transactions')
            .update({ status: 'canceled', raw: session as unknown as Record<string, unknown> })
            .eq('stripe_checkout_session_id', session.id)
            .eq('status', 'pending');
        }
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const userId =
          sub.metadata?.supabase_user_id ||
          (
            await supabase
              .from('profiles')
              .select('id')
              .eq('stripe_customer_id', String(sub.customer))
              .maybeSingle()
          ).data?.id;
        if (!userId) {
          console.warn('[stripe-webhook] subscription event missing user', {
            subscriptionId: sub.id,
          });
          break;
        }
        const plan = (sub.metadata?.plan === 'month' ? 'month' : 'year') as
          | 'year'
          | 'month';
        await upsertSubscriptionFromStripe(sub, String(userId), plan);
        break;
      }

      case 'invoice.payment_succeeded':
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = String(invoice.customer || '');
        const { data: profile } = await supabase
          .from('profiles')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .maybeSingle();
        if (!profile) {
          console.warn('[stripe-webhook] invoice without profile', {
            invoiceId: invoice.id,
            customerId,
          });
          break;
        }

        const status =
          event.type === 'invoice.payment_succeeded' ? 'succeeded' : 'failed';
        const row = {
          user_id: profile.id,
          stripe_invoice_id: invoice.id,
          stripe_payment_intent_id:
            typeof invoice.payment_intent === 'string'
              ? invoice.payment_intent
              : null,
          amount_cents: invoice.amount_paid,
          currency: invoice.currency,
          status,
          description: invoice.description || event.type,
          raw: invoice as unknown as Record<string, unknown>,
        };

        // Prefer idempotent upsert when an invoice id is present.
        if (invoice.id) {
          const { data: existing } = await supabase
            .from('transactions')
            .select('id')
            .eq('stripe_invoice_id', invoice.id)
            .maybeSingle();
          if (existing?.id) {
            await supabase.from('transactions').update(row).eq('id', existing.id);
          } else {
            await supabase.from('transactions').insert(row);
          }
        } else {
          await supabase.from('transactions').insert(row);
        }
        console.log('[stripe-webhook] invoice recorded', {
          invoiceId: invoice.id,
          status,
        });
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntent =
          typeof charge.payment_intent === 'string'
            ? charge.payment_intent
            : null;
        if (paymentIntent) {
          await supabase
            .from('transactions')
            .update({
              status: 'refunded',
              raw: charge as unknown as Record<string, unknown>,
            })
            .eq('stripe_payment_intent_id', paymentIntent);
          console.log('[stripe-webhook] charge refunded', { paymentIntent });
        }
        break;
      }

      default:
        console.log('[stripe-webhook] ignored event type', event.type);
        break;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook handler failed';
    console.error('[stripe-webhook] handler error', message);
    return new Response(message, { status: 500 });
  }

  console.log('[stripe-webhook] done', { id: event.id, type: event.type });
  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
