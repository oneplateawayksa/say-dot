import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

import { isAllowedStripeRedirect } from '../_shared/redirects.ts';
import { createStripe } from '../_shared/stripe.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const yearPrice = Deno.env.get('STRIPE_PRICE_YEARLY');
    const monthPrice = Deno.env.get('STRIPE_PRICE_MONTHLY');

    if (!stripeKey || !yearPrice || !monthPrice) {
      return new Response(JSON.stringify({ error: 'Stripe is not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const anon = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userErr,
    } = await anon.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const plan = body.plan === 'month' ? 'month' : 'year';
    const successUrl = String(body.successUrl || '');
    const cancelUrl = String(body.cancelUrl || '');
    console.log('[create-checkout-session] init', {
      userId: user.id,
      plan,
      successUrl,
      cancelUrl,
    });
    if (
      !isAllowedStripeRedirect(successUrl, supabaseUrl) ||
      !isAllowedStripeRedirect(cancelUrl, supabaseUrl)
    ) {
      console.warn('[create-checkout-session] invalid redirect URLs', {
        successUrl,
        cancelUrl,
      });
      return new Response(JSON.stringify({ error: 'Invalid redirect URLs' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const stripe = createStripe();

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id, display_name')
      .eq('id', user.id)
      .single();

    let customerId = profile?.stripe_customer_id as string | null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        name: profile?.display_name || undefined,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;
      await supabase
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id);
    }

    const priceId = plan === 'year' ? yearPrice : monthPrice;
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      subscription_data: {
        trial_period_days: plan === 'year' ? 3 : undefined,
        metadata: { supabase_user_id: user.id, plan },
      },
      metadata: { supabase_user_id: user.id, plan },
    });

    await supabase.from('transactions').upsert(
      {
        user_id: user.id,
        stripe_checkout_session_id: session.id,
        amount_cents: session.amount_total,
        currency: session.currency,
        status: 'pending',
        description: `Checkout ${plan}`,
        raw: session as unknown as Record<string, unknown>,
      },
      { onConflict: 'stripe_checkout_session_id' }
    );

    console.log('[create-checkout-session] created', {
      sessionId: session.id,
      url: session.url,
    });

    return new Response(JSON.stringify({ url: session.url, id: session.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed';
    console.error('[create-checkout-session] error', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
