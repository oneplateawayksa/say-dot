/**
 * Single resolver for public app configuration.
 *
 * Node (app.config.js) and the Expo bundle (src/config/env.ts) both call
 * `resolveFromMap`. The bundle must pass values from static `process.env.EXPO_PUBLIC_*`
 * reads — Expo only inlines those.
 *
 * Private keys (Stripe secret, webhook secret, service role, Google client
 * secret, OpenAI) are never read here and must never use an EXPO_PUBLIC_ name.
 */

const APP_RETURN_PATHS = new Set([
  'auth/callback',
  'membership',
  'membership/success',
  'membership/cancel',
]);

const DEFAULTS = {
  // Development uses the same scheme and application id as the binary that is
  // already installed. The hosted Stripe bridge currently accepts `saydot` and
  // `exp` only, and the native app only opens `saydot`. A separate
  // `saydotdev` / `com.sayitwell.app.dev` identity is opt-in via
  // EXPO_PUBLIC_DEV_APP_SCHEME and EXPO_PUBLIC_DEV_ANDROID_PACKAGE after a new
  // native build and a stripe-return deploy.
  development: {
    scheme: 'saydot',
    androidPackage: 'com.sayitwell.app',
    iosBundleIdentifier: 'com.sayitwell.app',
    appName: 'Say It Well',
  },
  production: {
    scheme: 'saydot',
    androidPackage: 'com.sayitwell.app',
    iosBundleIdentifier: 'com.sayitwell.app',
    appName: 'Say It Well',
  },
};

function blank(value) {
  return String(value ?? '').trim();
}

function resolveAppEnvironment(flag, fallback) {
  const value = blank(flag).toLowerCase();
  if (value === 'production' || value === 'prod') return 'production';
  if (value === 'development' || value === 'dev' || value === 'preview') {
    return 'development';
  }
  return fallback === 'production' ? 'production' : 'development';
}

/**
 * Use the selected environment's value. The unprefixed legacy variable is used
 * only when neither environment has its own value, so a development key cannot
 * leak into a production build (or the reverse) once either side is set.
 */
function pickScoped(appEnv, devValue, prodValue, legacyValue) {
  const dev = blank(devValue);
  const prod = blank(prodValue);
  const legacy = blank(legacyValue);
  const selected = appEnv === 'production' ? prod : dev;
  const other = appEnv === 'production' ? dev : prod;
  if (selected) return selected;
  if (other) return '';
  return legacy;
}

function reversedIosUrlScheme(clientId) {
  const match = blank(clientId).match(/^([a-z0-9-]+)\.apps\.googleusercontent\.com$/i);
  return match ? `com.googleusercontent.apps.${match[1]}` : '';
}

function assertScheme(scheme) {
  if (!/^[a-z][a-z0-9+.-]*$/.test(scheme)) {
    throw new Error(
      `Invalid app scheme "${scheme}". Use a lowercase scheme such as saydot or saydotdev.`
    );
  }
}

function assertApplicationId(id, label) {
  if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(id)) {
    throw new Error(`Invalid ${label} "${id}".`);
  }
}

function resolveFromMap(map, fallback) {
  const source = map || {};
  const appEnv = resolveAppEnvironment(
    source.EXPO_PUBLIC_APP_ENV || source.APP_ENV,
    fallback
  );
  const defaults = DEFAULTS[appEnv];

  const scheme = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_APP_SCHEME,
    source.EXPO_PUBLIC_PROD_APP_SCHEME,
    ''
  ) || defaults.scheme;
  const androidPackage = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_ANDROID_PACKAGE,
    source.EXPO_PUBLIC_PROD_ANDROID_PACKAGE,
    ''
  ) || defaults.androidPackage;
  const iosBundleIdentifier = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_IOS_BUNDLE_IDENTIFIER,
    source.EXPO_PUBLIC_PROD_IOS_BUNDLE_IDENTIFIER,
    ''
  ) || defaults.iosBundleIdentifier;
  const appName = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_APP_NAME,
    source.EXPO_PUBLIC_PROD_APP_NAME,
    ''
  ) || defaults.appName;

  assertScheme(scheme);
  assertApplicationId(androidPackage, 'Android package');
  assertApplicationId(iosBundleIdentifier, 'iOS bundle identifier');

  const supabaseUrl = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_SUPABASE_URL,
    source.EXPO_PUBLIC_PROD_SUPABASE_URL,
    source.EXPO_PUBLIC_SUPABASE_URL
  ).replace(/\/$/, '');
  const supabaseAnonKey = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_SUPABASE_ANON_KEY,
    source.EXPO_PUBLIC_PROD_SUPABASE_ANON_KEY,
    source.EXPO_PUBLIC_SUPABASE_ANON_KEY
  );
  const googleWebClientId = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID,
    source.EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID,
    source.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || source.SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID
  );
  const googleIosClientId = pickScoped(
    appEnv,
    source.EXPO_PUBLIC_DEV_GOOGLE_IOS_CLIENT_ID,
    source.EXPO_PUBLIC_PROD_GOOGLE_IOS_CLIENT_ID,
    source.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
  );
  const googleIosUrlScheme =
    pickScoped(
      appEnv,
      source.EXPO_PUBLIC_DEV_GOOGLE_IOS_URL_SCHEME,
      source.EXPO_PUBLIC_PROD_GOOGLE_IOS_URL_SCHEME,
      source.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME
    ) ||
    reversedIosUrlScheme(googleIosClientId) ||
    reversedIosUrlScheme(googleWebClientId);

  return {
    configVersion: 1,
    appEnv,
    scheme,
    androidPackage,
    iosBundleIdentifier,
    appName,
    supabaseUrl,
    supabaseAnonKey,
    googleWebClientId,
    googleIosClientId,
    googleIosUrlScheme,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
    isGoogleConfigured: Boolean(googleWebClientId),
  };
}

function resolveFromProcessEnv(fallback) {
  return resolveFromMap(process.env, fallback);
}

function allowedSchemes() {
  return new Set([
    'saydot',
    'saydotdev',
    'exp',
    'exps',
    'com.sayitwell.app',
    'com.sayitwell.app.dev',
  ]);
}

function schemeAllowed(protocol) {
  return allowedSchemes().has(protocol) || protocol.startsWith('exp+');
}

/**
 * App deep links Stripe and OAuth are allowed to open.
 * Keep this in sync with supabase/functions/_shared/redirects.ts.
 */
function isAllowedDeepLink(target) {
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

module.exports = {
  APP_RETURN_PATHS,
  DEFAULTS,
  resolveAppEnvironment,
  resolveFromMap,
  resolveFromProcessEnv,
  isAllowedDeepLink,
  reversedIosUrlScheme,
};
