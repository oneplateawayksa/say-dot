/**
 * Expo app config. `app.json` is the base. Scheme, application ids, Google
 * Sign-In, and `extra.publicEnv` all come from env.config.js so native
 * callbacks and the JavaScript bundle use the same environment.
 */
const appJson = require('./app.json');
const { resolveFromProcessEnv } = require('./env.config');

const fallback = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const publicEnv = resolveFromProcessEnv(fallback);

const SECRET_ENV_NAMES = [
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET',
  'OPENAI_API_KEY',
];

const serialized = JSON.stringify(publicEnv);
for (const name of SECRET_ENV_NAMES) {
  const value = process.env[name];
  if (value && value.length > 8 && serialized.includes(value)) {
    throw new Error(`Refusing to embed ${name} in the app config. Do not put secrets in EXPO_PUBLIC_ variables.`);
  }
}

const scheme = publicEnv.scheme;

/** @type {import('expo/config').ExpoConfig} */
const expo = {
  ...appJson.expo,
  name: publicEnv.appName,
  scheme,
  android: {
    ...appJson.expo.android,
    package: publicEnv.androidPackage,
    googleServicesFile:
      appJson.expo.android?.googleServicesFile || './google-services.json',
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: false,
        category: ['BROWSABLE', 'DEFAULT'],
        data: [
          { scheme, host: 'auth', pathPrefix: '/callback' },
          { scheme, host: 'membership' },
          { scheme, pathPrefix: '/auth/callback' },
          { scheme, pathPrefix: '/membership' },
        ],
      },
    ],
  },
  ios: {
    ...appJson.expo.ios,
    bundleIdentifier: publicEnv.iosBundleIdentifier,
  },
  plugins: [
    ...(appJson.expo.plugins || []).filter(
      (plugin) =>
        plugin !== '@react-native-google-signin/google-signin' &&
        !(Array.isArray(plugin) && plugin[0] === '@react-native-google-signin/google-signin')
    ),
    publicEnv.googleIosUrlScheme
      ? [
          '@react-native-google-signin/google-signin',
          { iosUrlScheme: publicEnv.googleIosUrlScheme },
        ]
      : '@react-native-google-signin/google-signin',
  ],
  extra: {
    ...(appJson.expo.extra || {}),
    publicEnv,
  },
};

module.exports = { expo };
