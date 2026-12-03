import Constants from 'expo-constants';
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

function easProjectId(): string | undefined {
  return (
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas
      ?.projectId
  );
}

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

/** Request permission and return an Expo push token (FCM-backed on Android). */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  // Physical device or emulator with Google Play — Expo Go can get a token but
  // production FCM needs a native build with google-services.json.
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

  const projectId = easProjectId();
  if (!projectId) {
    console.warn('[push] Missing EAS projectId; cannot register Expo push token');
    return null;
  }

  try {
    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;
    return token;
  } catch (err) {
    console.warn('[push] getExpoPushTokenAsync failed', err);
    return null;
  }
}

/** Persist the device's Expo push token for the signed-in user. */
export async function syncPushTokenToSupabase(token: string): Promise<void> {
  const supabase = tryGetSupabase();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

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
    const projectId = easProjectId();
    if (!projectId) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    if (!token) return;
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch {
    // Best-effort cleanup on sign-out.
  }
}
