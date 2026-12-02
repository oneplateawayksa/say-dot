import Constants from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

import { env } from '@/config/env';
import { AppError } from '@/lib/errors';

const webClientId = env.googleWebClientId;
const iosClientId = env.googleIosClientId;

let configured = false;

export function isNativeGoogleSignInAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  // Expo Go cannot load the native Google Sign-In module.
  if (Constants.appOwnership === 'expo') return false;
  // Dev clients and release binaries built before this module was added throw
  // if the package is imported. Probe the registry instead of importing it.
  try {
    return TurboModuleRegistry.get('RNGoogleSignin') != null;
  } catch {
    return false;
  }
}

export function requireGoogleWebClientId(): string {
  if (!webClientId) {
    throw new AppError(
      'Google Sign-In is not configured. Add the Web OAuth client ID for this environment (EXPO_PUBLIC_DEV_GOOGLE_WEB_CLIENT_ID or EXPO_PUBLIC_PROD_GOOGLE_WEB_CLIENT_ID).',
      'google_missing_web_client_id'
    );
  }
  return webClientId;
}

export async function configureGoogleSignIn(): Promise<void> {
  if (configured) return;
  requireGoogleWebClientId();

  const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({
    webClientId,
    ...(iosClientId ? { iosClientId } : {}),
    scopes: ['openid', 'profile', 'email'],
  });
  configured = true;
}

function errorCode(err: unknown): string | undefined {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: unknown }).code;
    return typeof code === 'string' || typeof code === 'number' ? String(code) : undefined;
  }
  return undefined;
}

export function mapGoogleSignInError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  const code = errorCode(err);
  const message = err instanceof Error ? err.message : '';

  // statusCodes from @react-native-google-signin/google-signin (string values).
  if (code === 'SIGN_IN_CANCELLED' || code === '12501') {
    return new AppError('Sign-in was cancelled', 'oauth_cancelled', err);
  }
  if (code === 'IN_PROGRESS') {
    return new AppError('Google Sign-In is already in progress', 'oauth_in_progress', err);
  }
  if (code === 'PLAY_SERVICES_NOT_AVAILABLE') {
    return new AppError(
      'Google Play Services is missing or outdated on this device.',
      'google_play_services',
      err
    );
  }
  // Android DEVELOPER_ERROR (10) usually means package name / SHA-1 mismatch.
  if (code === '10' || /DEVELOPER_ERROR/i.test(message)) {
    return new AppError(
      `Google Sign-In is misconfigured. Confirm the Android OAuth client package name (${env.androidPackage}) and SHA-1 fingerprint match this build.`,
      'google_developer_error',
      err
    );
  }
  if (code === '7' || /network/i.test(message)) {
    return new AppError(
      'Network error during Google Sign-In. Check your connection and try again.',
      'google_network_error',
      err
    );
  }

  if (err instanceof Error && message) {
    return new AppError(message, code || 'google_signin_error', err);
  }

  return new AppError('Google Sign-In failed', code || 'google_signin_error', err);
}
