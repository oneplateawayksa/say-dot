/**
 * Expo app config. Keeps `app.json` as the base and injects Google Sign-In
 * settings that must come from env (no secrets — Client IDs only).
 */
const appJson = require('./app.json');

function reversedIosUrlScheme(clientId) {
  const match = String(clientId || '')
    .trim()
    .match(/^([a-z0-9-]+)\.apps\.googleusercontent\.com$/i);
  return match ? `com.googleusercontent.apps.${match[1]}` : null;
}

const webClientId =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ||
  process.env.SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID?.trim() ||
  '';

const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || '';

const iosUrlScheme =
  process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim() ||
  reversedIosUrlScheme(iosClientId) ||
  // Fallback so Android prebuild works without Firebase; replace with a real
  // iOS client reversed ID before shipping iOS Google Sign-In.
  reversedIosUrlScheme(webClientId);

/** @type {import('expo/config').ExpoConfig} */
const expo = {
  ...appJson.expo,
  android: {
    ...appJson.expo.android,
    package: 'com.sayitwell.app',
  },
  ios: {
    ...appJson.expo.ios,
    bundleIdentifier: appJson.expo.ios?.bundleIdentifier || 'com.sayitwell.app',
  },
  plugins: [
    ...(appJson.expo.plugins || []).filter(
      (plugin) =>
        plugin !== '@react-native-google-signin/google-signin' &&
        !(Array.isArray(plugin) && plugin[0] === '@react-native-google-signin/google-signin')
    ),
    iosUrlScheme
      ? [
          '@react-native-google-signin/google-signin',
          { iosUrlScheme },
        ]
      : '@react-native-google-signin/google-signin',
  ],
};

module.exports = { expo };
