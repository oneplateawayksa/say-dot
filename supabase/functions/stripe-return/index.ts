/**
 * HTTPS bridge for Stripe Checkout / Billing Portal return URLs.
 *
 * Stripe requires https success/cancel URLs. ASWebAuthenticationSession and
 * Android Custom Tabs only reliably hand control back to the app when the
 * bridge answers with an HTTP 302 to the app scheme.
 *
 * Do NOT return text/html from this function on *.supabase.co — the platform
 * rewrites GET text/html to text/plain, so browsers show raw source and never
 * run meta-refresh / JS redirects.
 *
 * Query: ?to=<encodeURIComponent(appDeepLink)>
 * Example: ?to=saydot%3A%2F%2Fmembership%2Fsuccess
 */

function blank(value: string): string {
  return value.trim();
}

function allowedAppSchemes(): Set<string> {
  const configured =
    Deno.env.get('ALLOWED_APP_SCHEMES') ??
    'saydot,saydotdev,exp,exps,com.sayitwell.app,com.sayitwell.app.dev';
  return new Set(
    configured
      .split(',')
      .map((scheme) => scheme.trim().toLowerCase().replace(/:$/, ''))
      .filter(Boolean)
  );
}

function schemeAllowed(protocol: string): boolean {
  return allowedAppSchemes().has(protocol) || protocol.startsWith('exp+');
}

/** Keep in sync with `_shared/redirects.ts` / `env.config.js`. */
function isAllowedDeepLink(target: string): boolean {
  let value = blank(target);
  for (let i = 0; i < 2; i += 1) {
    try {
      const decoded = decodeURIComponent(value);
      if (decoded === value) break;
      value = decoded;
    } catch {
      break;
    }
  }
  if (!value || /[\s\\]/.test(value)) return false;
  value = value.replace(/^([a-z][a-z0-9+.-]*):\/{3,}/i, '$1://');

  let protocol = '';
  let hostname = '';
  let pathname = '';
  try {
    const url = new URL(value);
    protocol = url.protocol.replace(/:$/, '').toLowerCase();
    hostname = url.hostname;
    pathname = url.pathname || '';
  } catch {
    return false;
  }

  const pathOnly = `${hostname}${pathname}`.split('?')[0];
  const hasReturnPath =
    pathOnly.includes('auth/callback') ||
    pathOnly.includes('membership/success') ||
    pathOnly.includes('membership/cancel') ||
    /membership\/?$/.test(pathOnly);

  if (protocol === 'http' || protocol === 'https') {
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') return false;
    return hasReturnPath;
  }

  if (!schemeAllowed(protocol)) return false;
  return hasReturnPath;
}

Deno.serve((req) => {
  const url = new URL(req.url);
  const to = url.searchParams.get('to')?.trim() ?? '';

  console.log('[stripe-return] request', {
    method: req.method,
    to,
    userAgent: req.headers.get('user-agent') ?? '',
  });

  if (!to || !isAllowedDeepLink(to)) {
    console.warn('[stripe-return] rejected return link', { to });
    return new Response('Missing or invalid return link', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    console.log('[stripe-return] 302 to app', { to });
    return new Response(null, {
      status: 302,
      headers: {
        Location: to,
        'Cache-Control': 'no-store',
      },
    });
  }

  console.log('[stripe-return] plain fallback', { to });
  return new Response(`Open this link to return to the app:\n${to}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
});
