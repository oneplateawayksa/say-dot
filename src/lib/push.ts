import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { tryGetSupabase } from '@/lib/supabase';

const PRACTICE_CHANNEL_ID = 'practice-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(PRACTICE_CHANNEL_ID, {
    name: 'Practice reminders',
    // AndroidImportance.HIGH === 4 (expo-notifications)
    importance: 4,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#0B3A5B',
  });
}

function pushPlatform(): 'ios' | 'android' | 'web' | 'unknown' {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  if (Platform.OS === 'web') return 'web';
  return 'unknown';
}

function tokenFromDevicePush(result: Notifications.DevicePushToken): string | null {
  const data = result.data;
  if (typeof data === 'string' && data.length > 0) return data;
  return null;
}

/**
 * Request permission and return the native device push token
 * (FCM on Android, APNs on iOS). Requires a development or production
 * build with google-services.json — not Expo Go.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  // Physical device or emulator with Google Play — native FCM needs a build
  // that embeds google-services.json (Expo Go cannot provide app FCM tokens).
  if (!Device.isDevice && Platform.OS === 'ios') {
    return null;
  }

  await ensureAndroidChannel();

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;

  try {
    const deviceToken = await Notifications.getDevicePushTokenAsync();
    return tokenFromDevicePush(deviceToken);
  } catch (err) {
    console.warn('[push] getDevicePushTokenAsync failed', err);
    return null;
  }
}

/** Persist the device's native push token for the signed-in user. */
export async function syncPushTokenToSupabase(token: string): Promise<void> {
  const supabase = tryGetSupabase();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // Drop legacy Expo push tokens for this user once we have a native token.
  await supabase
    .from('push_tokens')
    .delete()
    .eq('user_id', user.id)
    .like('token', 'ExponentPushToken[%');

  const { error } = await supabase.from('push_tokens').upsert(
    {
      user_id: user.id,
      token,
      platform: pushPlatform(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'token' }
  );

  if (error) {
    console.warn('[push] failed to upsert push token', error.message);
  }
}

export async function registerAndSyncPushToken(): Promise<string | null> {
  const token = await registerForPushNotificationsAsync();
  if (token) {
    await syncPushTokenToSupabase(token);
  }
  return token;
}

export async function removePushTokenFromSupabase(): Promise<void> {
  const supabase = tryGetSupabase();
  if (!supabase) return;

  try {
    const token = tokenFromDevicePush(await Notifications.getDevicePushTokenAsync());
    if (!token) return;
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch {
    // Best-effort cleanup on sign-out.
  }
}
