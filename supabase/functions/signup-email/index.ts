import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const email = String(body.email ?? '')
      .trim()
      .toLowerCase();
    const password = String(body.password ?? '');
    const displayName = String(body.displayName ?? '').trim();

    if (!email.includes('@')) {
      return json({ error: 'Enter a valid email address' }, 400);
    }
    if (password.length < 6) {
      return json({ error: 'Password must be at least 6 characters' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceKey || !anonKey) {
      return json({ error: 'Auth is not configured' }, 500);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Create a confirmed user so onboarding can continue without email verify.
    const { error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: displayName
        ? { full_name: displayName, name: displayName }
        : undefined,
    });

    if (createError) {
      const message = createError.message || 'Could not create account';
      const status = /already|registered|exists/i.test(message) ? 409 : 400;
      return json(
        {
          error: /already|registered|exists/i.test(message)
            ? 'An account with this email already exists. Log in instead.'
            : message,
        },
        status
      );
    }

    const anon = createClient(supabaseUrl, anonKey);
    const { data: signedIn, error: signInError } =
      await anon.auth.signInWithPassword({ email, password });

    if (signInError || !signedIn.session) {
      return json(
        {
          error:
            signInError?.message ||
            'Account created but could not start a session',
        },
        500
      );
    }

    return json({
      access_token: signedIn.session.access_token,
      refresh_token: signedIn.session.refresh_token,
      user: signedIn.user,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Signup failed';
    return json({ error: message }, 500);
  }
});
