import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DayName } from '@/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const DAY_MAP: Record<DayName, number> = {
  Sun: 1,
  Mon: 2,
  Tue: 3,
  Wed: 4,
  Thu: 5,
  Fri: 6,
  Sat: 7,
};

/** Request permission and schedule local reminders (MVP — no server push). */
export async function setupPracticeReminders(
  days: DayName[],
  time: string,
  promptHint?: string
) {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let final = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    final = status;
  }
  if (final !== 'granted') return false;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const [h, m] = time.split(':').map((n) => parseInt(n, 10) || 0);
  const body = promptHint
    ? `Today’s prompt: ${promptHint}`
    : 'Time for a quick speaking practice.';

  for (const day of days) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Say It Well',
        body,
        sound: Platform.OS === 'ios' ? 'default' : undefined,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: DAY_MAP[day],
        hour: h,
        minute: m,
      },
    });
  }
  return true;
}
