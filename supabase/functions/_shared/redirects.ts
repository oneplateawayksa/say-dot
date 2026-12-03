/**
 * Deep links the mobile app is allowed to open after Stripe Checkout,
 * the billing portal, or an auth redirect.
 *
 * Keep in sync with `isAllowedDeepLink` in `env.config.js`.
 */

function blank(value: string): string {
  return value.trim();
}

export function allowedAppSchemes(): Set<string> {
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

export function isAllowedDeepLink(target: string): boolean {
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
  // Linking.createURL sometimes emits scheme:///path — normalize before parse.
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

/** Stripe success/cancel/return URLs must be this project's HTTPS bridge. */
export function isAllowedStripeRedirect(value: string, supabaseUrl: string): boolean {
  let url: URL;
  let base: URL;
  try {
    url = new URL(value);
    base = new URL(supabaseUrl);
  } catch {
    return false;
  }

  if (url.origin !== base.origin) return false;
  const path = url.pathname.replace(/\/$/, '');
  if (!path.endsWith('/functions/v1/stripe-return')) return false;
  const to = url.searchParams.get('to') ?? '';
  return isAllowedDeepLink(to);
}
