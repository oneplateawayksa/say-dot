import Constants from 'expo-constants';

import {
  resolveFromMap,
  type AppEnvironment,
  type PublicEnv,
} from '../../env.config';

export type { AppEnvironment, PublicEnv };

/**
 * Public configuration for the build that is running.
 * Add every future environment-dependent value here — screens and services
 * must not read `process.env` themselves.
 *
 * Expo inlines only static `process.env.EXPO_PUBLIC_*` property access.
 * `extra.publicEnv` (written by app.config.js) is preferred so the JavaScript
 * bundle matches the native scheme, package, and bundle id.
 */
function staticMap(): Record<string, string | undefined> {
  return {
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    EXPO_PUBLIC_DEV_SUPABASE_URL: process.env.EXPO_PUBLIC_DEV_SUPABASE_URL,
    EXPO_PUBLIC_PROD_SUPABASE_URL: process.env.EXPO_PUBLIC_PROD_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_DEV_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_DEV_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_PROD_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_PROD_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID,
    EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID,
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    EXPO_PUBLIC_DEV_GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_DEV_GOOGLE_IOS_CLIENT_ID,
    EXPO_PUBLIC_PROD_GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_PROD_GOOGLE_IOS_CLIENT_ID,
    EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    EXPO_PUBLIC_DEV_GOOGLE_IOS_URL_SCHEME: process.env.EXPO_PUBLIC_DEV_GOOGLE_IOS_URL_SCHEME,
    EXPO_PUBLIC_PROD_GOOGLE_IOS_URL_SCHEME: process.env.EXPO_PUBLIC_PROD_GOOGLE_IOS_URL_SCHEME,
    EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME,
    EXPO_PUBLIC_DEV_APP_SCHEME: process.env.EXPO_PUBLIC_DEV_APP_SCHEME,
    EXPO_PUBLIC_PROD_APP_SCHEME: process.env.EXPO_PUBLIC_PROD_APP_SCHEME,
    EXPO_PUBLIC_DEV_ANDROID_PACKAGE: process.env.EXPO_PUBLIC_DEV_ANDROID_PACKAGE,
    EXPO_PUBLIC_PROD_ANDROID_PACKAGE: process.env.EXPO_PUBLIC_PROD_ANDROID_PACKAGE,
    EXPO_PUBLIC_DEV_IOS_BUNDLE_IDENTIFIER: process.env.EXPO_PUBLIC_DEV_IOS_BUNDLE_IDENTIFIER,
    EXPO_PUBLIC_PROD_IOS_BUNDLE_IDENTIFIER: process.env.EXPO_PUBLIC_PROD_IOS_BUNDLE_IDENTIFIER,
    EXPO_PUBLIC_DEV_APP_NAME: process.env.EXPO_PUBLIC_DEV_APP_NAME,
    EXPO_PUBLIC_PROD_APP_NAME: process.env.EXPO_PUBLIC_PROD_APP_NAME,
  };
}

function readEmbeddedEnv(): PublicEnv | null {
  const extra = Constants.expoConfig?.extra as { publicEnv?: PublicEnv } | undefined;
  const embedded = extra?.publicEnv;
  if (!embedded || embedded.configVersion !== 1) return null;
  if (embedded.appEnv !== 'development' && embedded.appEnv !== 'production') return null;
  if (!embedded.scheme || !embedded.androidPackage || !embedded.iosBundleIdentifier) return null;
  return embedded;
}

const fallback: AppEnvironment =
  typeof __DEV__ !== 'undefined' && __DEV__ ? 'development' : 'production';

export const env: PublicEnv = readEmbeddedEnv() ?? resolveFromMap(staticMap(), fallback);

export const SUPABASE_CONFIG_HINT =
  'Supabase is not configured for this environment. Set EXPO_PUBLIC_APP_ENV to development or production and provide that environment’s EXPO_PUBLIC_DEV_* or EXPO_PUBLIC_PROD_* values.';
