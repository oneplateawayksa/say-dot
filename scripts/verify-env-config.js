/**
 * Confirms development and production public config stay isolated,
 * and that app.config.js embeds the same values in the native manifest.
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const envConfigPath = path.join(__dirname, '..', 'env.config.js');
const appConfigPath = path.join(__dirname, '..', 'app.config.js');

function loadEnvConfig() {
  delete require.cache[envConfigPath];
  return require(envConfigPath);
}

function withEnv(vars, fn) {
  const previous = {};
  const keys = new Set([
    ...Object.keys(process.env).filter(
      (key) => key.startsWith('EXPO_PUBLIC_') || key === 'APP_ENV' || key === 'NODE_ENV'
    ),
    ...Object.keys(vars),
  ]);
  for (const key of keys) previous[key] = process.env[key];
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, vars);
  try {
    return fn();
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

function loadAppConfig() {
  delete require.cache[appConfigPath];
  delete require.cache[envConfigPath];
  return require(appConfigPath);
}

const dev = {
  EXPO_PUBLIC_APP_ENV: 'development',
  EXPO_PUBLIC_DEV_SUPABASE_URL: 'https://dev-project.supabase.co',
  EXPO_PUBLIC_DEV_SUPABASE_ANON_KEY: 'dev-anon',
  EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID: 'dev-web.apps.googleusercontent.com',
  EXPO_PUBLIC_PROD_SUPABASE_URL: 'https://prod-project.supabase.co',
  EXPO_PUBLIC_PROD_SUPABASE_ANON_KEY: 'prod-anon',
  EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID: 'prod-web.apps.googleusercontent.com',
  EXPO_PUBLIC_SUPABASE_URL: 'https://legacy.supabase.co',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon',
  STRIPE_SECRET_KEY: 'sk_test_should_not_embed',
  SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET: 'google-secret-should-not-embed',
};

const { resolveFromMap, isAllowedDeepLink } = loadEnvConfig();

const development = resolveFromMap(dev, 'production');
assert.equal(development.appEnv, 'development');
assert.equal(development.supabaseUrl, 'https://dev-project.supabase.co');
assert.equal(development.supabaseAnonKey, 'dev-anon');
assert.equal(development.googleWebClientId, 'dev-web.apps.googleusercontent.com');
assert.equal(development.scheme, 'saydot');
assert.equal(development.androidPackage, 'com.sayitwell.app');
assert.equal(development.iosBundleIdentifier, 'com.sayitwell.app');
assert.equal(JSON.stringify(development).includes('sk_test_should_not_embed'), false);
assert.equal(JSON.stringify(development).includes('google-secret-should-not-embed'), false);
assert.equal(JSON.stringify(development).includes('legacy-anon'), false);
assert.equal(JSON.stringify(development).includes('prod-anon'), false);

const production = resolveFromMap(
  { ...dev, EXPO_PUBLIC_APP_ENV: 'production' },
  'development'
);
assert.equal(production.appEnv, 'production');
assert.equal(production.supabaseUrl, 'https://prod-project.supabase.co');
assert.equal(production.supabaseAnonKey, 'prod-anon');
assert.equal(production.googleWebClientId, 'prod-web.apps.googleusercontent.com');
assert.equal(production.scheme, 'saydot');
assert.equal(production.androidPackage, 'com.sayitwell.app');
assert.equal(production.iosBundleIdentifier, 'com.sayitwell.app');
assert.equal(JSON.stringify(production).includes('dev-anon'), false);

const preview = resolveFromMap({ ...dev, EXPO_PUBLIC_APP_ENV: 'preview' }, 'production');
assert.equal(preview.appEnv, 'development');
assert.equal(preview.supabaseUrl, 'https://dev-project.supabase.co');

const legacyOnly = resolveFromMap(
  {
    EXPO_PUBLIC_APP_ENV: 'production',
    EXPO_PUBLIC_SUPABASE_URL: 'https://legacy.supabase.co/',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon',
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'legacy-web.apps.googleusercontent.com',
  },
  'development'
);
assert.equal(legacyOnly.supabaseUrl, 'https://legacy.supabase.co');
assert.equal(legacyOnly.scheme, 'saydot');

const noLeak = resolveFromMap(
  {
    EXPO_PUBLIC_APP_ENV: 'production',
    EXPO_PUBLIC_DEV_SUPABASE_URL: 'https://dev-project.supabase.co',
    EXPO_PUBLIC_DEV_SUPABASE_ANON_KEY: 'dev-anon',
    EXPO_PUBLIC_SUPABASE_URL: 'https://legacy.supabase.co',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon',
  },
  'development'
);
assert.equal(noLeak.supabaseUrl, '');
assert.equal(noLeak.supabaseAnonKey, '');
assert.equal(noLeak.isSupabaseConfigured, false);

assert.equal(isAllowedDeepLink('saydot://membership/success'), true);
assert.equal(isAllowedDeepLink('saydot:///membership/success'), true);
assert.equal(isAllowedDeepLink('saydotdev://auth/callback?code=abc&sb_flow_id=1'), true);
assert.equal(isAllowedDeepLink('exp://127.0.0.1:8081/--/membership/cancel'), true);
assert.equal(isAllowedDeepLink('exp://192.168.1.10:8081/membership/success'), true);
assert.equal(isAllowedDeepLink('exp+say-dot://membership/success'), true);
assert.equal(isAllowedDeepLink('https://evil.example/membership/success'), false);
assert.equal(isAllowedDeepLink('saydot://settings'), false);
assert.equal(isAllowedDeepLink('http://localhost:8081/auth/callback'), true);

withEnv(dev, () => {
  const config = loadAppConfig();
  assert.equal(config.expo.scheme, 'saydot');
  assert.equal(config.expo.android.package, 'com.sayitwell.app');
  assert.equal(config.expo.ios.bundleIdentifier, 'com.sayitwell.app');
  assert.equal(config.expo.extra.publicEnv.supabaseUrl, 'https://dev-project.supabase.co');
  const filters = config.expo.android.intentFilters[0].data;
  assert.ok(filters.every((entry) => entry.scheme === 'saydot'));
  assert.equal(JSON.stringify(config.expo).includes('sk_test_should_not_embed'), false);
});

withEnv({ ...dev, EXPO_PUBLIC_APP_ENV: 'production', NODE_ENV: 'production' }, () => {
  const config = loadAppConfig();
  assert.equal(config.expo.scheme, 'saydot');
  assert.equal(config.expo.name, 'Say It Well');
  assert.equal(config.expo.android.package, 'com.sayitwell.app');
  assert.equal(config.expo.ios.bundleIdentifier, 'com.sayitwell.app');
  assert.equal(config.expo.extra.publicEnv.supabaseUrl, 'https://prod-project.supabase.co');
  assert.equal(config.expo.extra.publicEnv.appEnv, 'production');
  assert.equal(JSON.stringify(config.expo.extra.publicEnv).includes('dev-project'), false);
});

console.log('env config isolation ok');
