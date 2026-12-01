import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { AppError } from '@/lib/errors';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '';
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? '';

let configured = false;

export function isNativeGoogleSignInAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  // Expo Go cannot load the native Google Sign-In module.
  if (Constants.appOwnership === 'expo') return false;
  return Platform.OS === 'android' || Platform.OS === 'ios';
}

export function requireGoogleWebClientId(): string {
  if (!webClientId) {
    throw new AppError(
      'Google Sign-In is not configured. Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (Web OAuth client ID) to .env.',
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
      'Google Sign-In is misconfigured. Confirm the Android OAuth client package name (com.sayitwell.app) and SHA-1 fingerprint match this build.',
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
