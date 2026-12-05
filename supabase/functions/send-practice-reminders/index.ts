/**
 * Cron / manual trigger: send FCM (Android) / native device push for users
 * whose local reminder_time matches now in their profile timezone.
 *
 * Invoke with Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>
 * Optional JSON body: { "time": "08:30", "day": "Mon" } to override.
 *
 * Requires secret: FIREBASE_SERVICE_ACCOUNT_JSON
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

import {
  isExpoPushToken,
  loadServiceAccount,
  sendFcmMessage,
} from '../_shared/fcm.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

const DAY_MAP: Record<string, string> = {
  Sun: 'Sun',
  Mon: 'Mon',
  Tue: 'Tue',
  Wed: 'Wed',
  Thu: 'Thu',
  Fri: 'Fri',
  Sat: 'Sat',
  Sunday: 'Sun',
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function localParts(timeZone: string, d = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone || 'UTC',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const hour = get('hour').padStart(2, '0');
  const minute = get('minute').padStart(2, '0');
  const weekday = DAY_MAP[get('weekday')] || get('weekday');

  return { time: `${hour}:${minute}`, day: weekday };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) {
      return json({ error: 'Server not configured' }, 500);
    }

    const auth = req.headers.get('Authorization') || '';
    if (!auth.includes(serviceKey)) {
      return json({ error: 'Unauthorized' }, 401);
    }

    let overrideTime: string | undefined;
    let overrideDay: string | undefined;
    if (req.method === 'POST') {
      try {
        const body = await req.json();
        overrideTime = body?.time ? String(body.time) : undefined;
        overrideDay = body?.day ? String(body.day) : undefined;
      } catch {
        // empty body is fine for cron
      }
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: plans, error: plansError } = await admin
      .from('practice_plans')
      .select('user_id, days, reminder_time');

    if (plansError) return json({ error: plansError.message }, 500);
    if (!plans?.length) return json({ ok: true, sent: 0, matched: 0 });

    const planUserIds = plans.map((p) => p.user_id);
    const { data: profiles, error: profilesError } = await admin
      .from('profiles')
      .select('id, timezone')
      .in('id', planUserIds);

    if (profilesError) return json({ error: profilesError.message }, 500);

    const tzByUser = new Map(
      (profiles || []).map((p) => [p.id, p.timezone || 'UTC'])
    );

    const dueUserIds = plans
      .filter((p) => {
        const tz = tzByUser.get(p.user_id) || 'UTC';
        const local = localParts(tz);
        const time = overrideTime || local.time;
        const day = overrideDay || local.day;
        return (
          p.reminder_time === time &&
          Array.isArray(p.days) &&
          p.days.includes(day)
        );
      })
      .map((p) => p.user_id);

    if (dueUserIds.length === 0) {
      return json({ ok: true, sent: 0, matched: 0 });
    }

    const { data: tokens, error: tokensError } = await admin
      .from('push_tokens')
      .select('token, user_id, platform')
      .in('user_id', dueUserIds);

    if (tokensError) return json({ error: tokensError.message }, 500);

    const nativeTokens = (tokens || []).filter(
      (t) => t.token && !isExpoPushToken(t.token)
    );
    const skippedExpo = (tokens || []).length - nativeTokens.length;

    if (nativeTokens.length === 0) {
      return json({
        ok: true,
        sent: 0,
        matched: dueUserIds.length,
        skippedExpo,
        note: skippedExpo
          ? 'Only legacy Expo push tokens found; re-open the app on a native build to register FCM/APNs tokens.'
          : 'No device tokens registered.',
      });
    }

    const account = loadServiceAccount();
    const results: unknown[] = [];
    let sent = 0;

    for (const row of nativeTokens) {
      // Android stores FCM registration tokens. iOS stores APNs device tokens;
      // FCM can still deliver to iOS when the Firebase app has an APNs key and
      // the client registered through FCM — otherwise Android is the primary path.
      const result = await sendFcmMessage(account, row.token, {
        title: 'Say It Well',
        body: 'Time for a quick speaking practice.',
        channelId: 'practice-reminders',
        data: { type: 'practice_reminder' },
      });
      results.push({
        user_id: row.user_id,
        platform: row.platform,
        ok: result.ok,
        status: result.status,
        body: result.body,
      });
      if (result.ok) sent += 1;
    }

    return json({
      ok: true,
      sent,
      matched: dueUserIds.length,
      skippedExpo,
      fcm: results,
    });
  } catch (err) {
    return json(
      { error: err instanceof Error ? err.message : 'Unexpected error' },
      500
    );
  }
});
