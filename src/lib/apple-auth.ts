import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { AppError } from '@/lib/errors';

export function isNativeAppleSignInSupported(): boolean {
  return Platform.OS === 'ios';
}

/**
 * Native Sign in with Apple is available on iOS devices (and Expo Go).
 * Call `AppleAuthentication.isAvailableAsync()` before prompting.
 */
export async function isNativeAppleSignInAvailable(): Promise<boolean> {
  if (!isNativeAppleSignInSupported()) return false;
  // Expo Go includes the module; standalone needs the config plugin + capability.
  if (Constants.appOwnership === 'expo') {
    try {
      const AppleAuthentication = await import('expo-apple-authentication');
      return await AppleAuthentication.isAvailableAsync();
    } catch {
      return false;
    }
  }
  try {
    const AppleAuthentication = await import('expo-apple-authentication');
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

export function mapAppleSignInError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const message = err instanceof Error ? err.message : '';

  if (code === 'ERR_REQUEST_CANCELED' || /canceled|cancelled/i.test(message)) {
    return new AppError('Sign-in was cancelled', 'oauth_cancelled', err);
  }
  if (code === 'ERR_REQUEST_UNKNOWN' || /not available|unavailable/i.test(message)) {
    return new AppError(
      'Sign in with Apple is not available on this device.',
      'apple_unavailable',
      err
    );
  }

  if (err instanceof Error && message) {
    return new AppError(message, code || 'apple_signin_error', err);
  }

  return new AppError('Apple Sign-In failed', code || 'apple_signin_error', err);
}

export function appleFullName(
  fullName: {
    givenName?: string | null;
    middleName?: string | null;
    familyName?: string | null;
  } | null
): string | undefined {
  if (!fullName) return undefined;
  const parts = [fullName.givenName, fullName.middleName, fullName.familyName]
    .map((part) => (part || '').trim())
    .filter(Boolean);
  return parts.length ? parts.join(' ') : undefined;
}
