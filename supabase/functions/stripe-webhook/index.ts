import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import Stripe from 'https://esm.sh/stripe@17.7.0?target=deno';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-11-20.acacia',
  httpClient: Stripe.createFetchHttpClient(),
});

const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!signature || !webhookSecret) {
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
    return new Response(message, { status: 400 });
  }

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
    await supabase.from('subscriptions').upsert(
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
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.supabase_user_id;
        const plan = (session.metadata?.plan === 'month' ? 'month' : 'year') as
          | 'year'
          | 'month';
        if (!userId) break;

        await supabase.from('transactions').upsert(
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
        if (!userId) break;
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
        if (!profile) break;

        await supabase.from('transactions').insert({
          user_id: profile.id,
          stripe_invoice_id: invoice.id,
          stripe_payment_intent_id:
            typeof invoice.payment_intent === 'string'
              ? invoice.payment_intent
              : null,
          amount_cents: invoice.amount_paid,
          currency: invoice.currency,
          status:
            event.type === 'invoice.payment_succeeded' ? 'succeeded' : 'failed',
          description: invoice.description || event.type,
          raw: invoice as unknown as Record<string, unknown>,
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
            .update({ status: 'refunded', raw: charge as unknown as Record<string, unknown> })
            .eq('stripe_payment_intent_id', paymentIntent);
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook handler failed';
    return new Response(message, { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
