import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  Alert,
  AppState,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1 } from '@/components/ui/Typography';
import { Fonts, FontSize, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { applyAppearance } from '@/lib/appearance';
import { toUserMessage } from '@/lib/errors';
import { setupPracticeReminders } from '@/lib/reminders';
import { authService } from '@/services/auth';
import { subscriptionService } from '@/services/subscription';
import { pullRemoteStateIntoStore } from '@/services/sync';
import { deviceTimezone, useAppStore } from '@/store/app-store';
import type { AppSettings } from '@/types';

const TIMEZONES = [
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Australia/Sydney',
  'UTC',
];

const APPEARANCE_OPTS: AppSettings['appearance'][] = ['Light', 'Dark', 'System'];
const VOICE_OPTS: AppSettings['voice'][] = ['System', 'Off'];
const COMMIT_OPTS: AppSettings['commit'][] = [5, 10, 15];
const AUTODEL_OPTS: AppSettings['autodel'][] = [
  'Keep',
  'After 30 days',
  'After 90 days',
];
const SIGNIN_OPTS: AppSettings['signin'][] = ['Apple', 'Google', 'Email'];

function timeToDate(value: string): Date {
  const [hRaw, mRaw] = value.split(':');
  const h = Math.min(23, Math.max(0, parseInt(hRaw || '0', 10) || 0));
  const m = Math.min(59, Math.max(0, parseInt(mRaw || '0', 10) || 0));
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

function dateToTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function permissionLabel(granted: boolean | undefined, fallback = 'Device managed') {
  if (granted == null) return fallback;
  return granted ? 'Allowed' : 'Not allowed';
}

function Row({
  label,
  icon,
  right,
  onPress,
  last,
  c,
}: {
  label: string;
  icon: IconName;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
  c: ThemeColors;
}) {
  const styles = makeStyles(c);
  const Comp = onPress ? Pressable : View;
  return (
    <Comp
      onPress={onPress}
      style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: c.line }]}
    >
      <View style={styles.iconTile}>
        <Icon name={icon} color={c.iconBlue} size={20} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {right ?? <Icon name="chev" color={c.text} size={18} />}
    </Comp>
  );
}

function Sect({
  title,
  children,
  c,
}: {
  title: string;
  children: React.ReactNode;
  c: ThemeColors;
}) {
  const styles = makeStyles(c);
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      <Text style={styles.sect}>{title}</Text>
      <Card style={{ borderRadius: 22, paddingVertical: 8, paddingHorizontal: 18 }}>
        {children}
      </Card>
    </View>
  );
}

export default function SettingsScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const time = useAppStore((s) => s.time);
  const setTime = useAppStore((s) => s.setTime);
  const days = useAppStore((s) => s.days);
  const getSetting = useAppStore((s) => s.getSetting);
  const setSetting = useAppStore((s) => s.setSetting);
  const name = useAppStore((s) => s.name);
  const setName = useAppStore((s) => s.setName);
  const setMember = useAppStore((s) => s.setMember);
  const signOut = useAppStore((s) => s.signOut);
  const resetAll = useAppStore((s) => s.resetAll);
  const resetAnnouncements = useAppStore((s) => s.resetAnnouncements);

  const [notifLabel, setNotifLabel] = useState('Tap to manage');
  const [micLabel, setMicLabel] = useState('Tap to manage');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [draftTime, setDraftTime] = useState(() => timeToDate(time));
  const [restoring, setRestoring] = useState(false);

  const refreshPermissions = useCallback(async () => {
    try {
      const n = await Notifications.getPermissionsAsync();
      setNotifLabel(permissionLabel(n.granted));
    } catch {
      setNotifLabel('Device managed');
    }
    try {
      const m = await getRecordingPermissionsAsync();
      setMicLabel(permissionLabel(m.granted));
    } catch {
      setMicLabel('Device managed');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      applyAppearance(getSetting('appearance'));
      void refreshPermissions();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') void refreshPermissions();
      });
      return () => sub.remove();
    }, [getSetting, refreshPermissions])
  );

  const chooseOption = <T extends string | number>(
    title: string,
    opts: T[],
    current: T,
    onPick: (next: T) => void
  ) => {
    Alert.alert(
      title,
      undefined,
      [
        ...opts.map((opt) => ({
          text: String(opt) === String(current) ? `${opt} ✓` : String(opt),
          onPress: () => onPick(opt),
        })),
        { text: 'Cancel', style: 'cancel' as const },
      ],
      { cancelable: true }
    );
  };

  const saveReminderTime = async (value: string) => {
    const cleaned = value.trim();
    if (!/^\d{1,2}:\d{2}$/.test(cleaned)) {
      toast('Use 24-hour time like 08:30');
      return;
    }
    const [hRaw, mRaw] = cleaned.split(':');
    const h = Math.min(23, Math.max(0, parseInt(hRaw, 10)));
    const m = Math.min(59, Math.max(0, parseInt(mRaw, 10)));
    const normalized = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    setTime(normalized);
    const ok = await setupPracticeReminders(days, normalized);
    toast(
      ok
        ? `Reminder set for ${normalized}`
        : 'Time saved. Allow notifications to schedule reminders.'
    );
  };

  const openTimePicker = () => {
    setDraftTime(timeToDate(time));
    setShowTimePicker(true);
  };

  const confirmTimePicker = async (date: Date) => {
    setShowTimePicker(false);
    await saveReminderTime(dateToTime(date));
  };

  const openSystemSettings = async () => {
    try {
      await Linking.openSettings();
    } catch {
      toast('Open your phone’s Settings app to manage permissions.');
    }
  };

  return (
    <Screen contentStyle={{ gap: 10 }}>
      <StatusBar style={c.statusBar} />
      <View style={styles.top}>
        <H1>Settings</H1>
        <Button title="Close" variant="soft" onPress={() => router.back()} />
      </View>

      <Sect title="Subscription" c={c}>
        <Row
          label="Membership options"
          icon="crown"
          c={c}
          onPress={() => router.push('/membership')}
        />
        <Row
          label="Restore purchases"
          icon="refresh"
          last
          c={c}
          onPress={async () => {
            if (restoring) return;
            setRestoring(true);
            try {
              const result = await subscriptionService.restore();
              await pullRemoteStateIntoStore();
              if (result.active) {
                setMember(true);
                toast('Purchases restored. Membership is active.');
              } else {
                toast('No active purchases found on this account.');
              }
            } catch (err) {
              toast(toUserMessage(err, 'Could not restore purchases'));
            } finally {
              setRestoring(false);
            }
          }}
        />
      </Sect>

      <Sect title="Permissions" c={c}>
        <Row
          label="Notifications"
          icon="bell"
          c={c}
          right={<Text style={styles.val}>{notifLabel}</Text>}
          onPress={async () => {
            try {
              const existing = await Notifications.getPermissionsAsync();
              if (existing.granted) {
                setNotifLabel('Allowed');
                toast('Notifications are allowed. Change them in system Settings if needed.');
                await openSystemSettings();
                return;
              }
              const next = await Notifications.requestPermissionsAsync();
              setNotifLabel(permissionLabel(next.granted));
              if (next.granted) {
                await setupPracticeReminders(days, time);
                toast('Notifications allowed. Practice reminders are on.');
              } else {
                toast('Enable notifications in system Settings.');
                await openSystemSettings();
              }
            } catch (err) {
              toast(toUserMessage(err, 'Could not update notifications'));
            }
          }}
        />
        <Row
          label="Practice reminder time"
          icon="clock"
          c={c}
          right={
            <Pressable
              onPress={openTimePicker}
              style={styles.time}
              accessibilityRole="button"
              accessibilityLabel="Practice reminder time"
            >
              <Text style={styles.timeText}>{time}</Text>
            </Pressable>
          }
          onPress={openTimePicker}
        />
        <Row
          label="Microphone"
          icon="mic"
          last
          c={c}
          right={<Text style={styles.val}>{micLabel}</Text>}
          onPress={async () => {
            try {
              const existing = await getRecordingPermissionsAsync();
              if (existing.granted) {
                setMicLabel('Allowed');
                toast('Microphone is allowed. Change it in system Settings if needed.');
                await openSystemSettings();
                return;
              }
              const next = await requestRecordingPermissionsAsync();
              setMicLabel(permissionLabel(next.granted));
              if (next.granted) {
                toast('Microphone allowed. You’re ready to record.');
              } else {
                toast('Enable microphone access in system Settings.');
                await openSystemSettings();
              }
            } catch (err) {
              toast(toUserMessage(err, 'Could not update microphone access'));
            }
          }}
        />
      </Sect>

      <Sect title="Preferences" c={c}>
        <Row
          label="Coach voice"
          icon="volume"
          c={c}
          right={<Text style={styles.val}>{getSetting('voice')}</Text>}
          onPress={() =>
            chooseOption('Coach voice', VOICE_OPTS, getSetting('voice'), (next) => {
              setSetting('voice', next);
              toast(next === 'Off' ? 'Coach voice turned off.' : 'Coach voice set to System.');
            })
          }
        />
        <Row
          label="Daily commitment (minutes)"
          icon="flame"
          c={c}
          right={<Text style={styles.val}>{getSetting('commit')}</Text>}
          onPress={() =>
            chooseOption(
              'Daily commitment',
              COMMIT_OPTS,
              getSetting('commit'),
              (next) => {
                setSetting('commit', next);
                toast(`Daily commitment set to ${next} minutes.`);
              }
            )
          }
        />
        <Row
          label="Appearance"
          icon="sun"
          c={c}
          right={<Text style={styles.val}>{getSetting('appearance')}</Text>}
          onPress={() =>
            chooseOption(
              'Appearance',
              APPEARANCE_OPTS,
              getSetting('appearance'),
              (next) => {
                setSetting('appearance', next);
                applyAppearance(next);
                toast(
                  next === 'Light'
                    ? 'Using light appearance.'
                    : next === 'Dark'
                      ? 'Using dark appearance.'
                      : 'Following system appearance.'
                );
              }
            )
          }
        />
        <Row
          label="Time zone"
          icon="globe"
          c={c}
          right={<Text style={styles.val}>{getSetting('timezone')}</Text>}
          onPress={() => {
            const zones = [
              deviceTimezone(),
              ...TIMEZONES.filter((z) => z !== deviceTimezone()),
            ];
            chooseOption('Time zone', zones, getSetting('timezone'), (next) => {
              setSetting('timezone', next);
              toast(`Time zone set to ${next}.`);
            });
          }}
        />
        <Row
          label="Reset announcements"
          icon="bulb"
          last
          c={c}
          onPress={() => {
            resetAnnouncements();
            toast('Tips and announcements will show again.');
          }}
        />
      </Sect>

      <Sect title="Privacy" c={c}>
        <Row
          label="Auto-delete recordings"
          icon="trash"
          last
          c={c}
          right={<Text style={styles.val}>{getSetting('autodel')}</Text>}
          onPress={() =>
            chooseOption(
              'Auto-delete recordings',
              AUTODEL_OPTS,
              getSetting('autodel'),
              (next) => {
                setSetting('autodel', next);
                toast(
                  next === 'Keep'
                    ? 'Recordings will be kept on this device.'
                    : `Older recordings will be removed ${next.toLowerCase()}.`
                );
              }
            )
          }
        />
      </Sect>

      <Sect title="Community" c={c}>
        <Row
          label="Help & feedback"
          icon="chat"
          c={c}
          onPress={() => router.push('/report')}
        />
        <Row
          label="Quick tour"
          icon="play"
          last
          c={c}
          onPress={() => router.push('/tour')}
        />
      </Sect>

      <Sect title="Account" c={c}>
        <Row
          label="Sign-in method"
          icon="lock"
          c={c}
          right={<Text style={styles.val}>{getSetting('signin')} account</Text>}
          onPress={() =>
            chooseOption(
              'Preferred sign-in method',
              SIGNIN_OPTS,
              getSetting('signin'),
              (next) => {
                setSetting('signin', next);
                toast(`Preferred sign-in method set to ${next}.`);
              }
            )
          }
        />
        <Row
          label="Edit name"
          icon="user"
          c={c}
          right={
            <TextInput
              value={name}
              onChangeText={setName}
              onEndEditing={(e) => {
                const trimmed = e.nativeEvent.text.trim();
                setName(trimmed);
                if (trimmed) toast('Name updated.');
              }}
              placeholder="Name"
              placeholderTextColor={c.soft}
              style={styles.nameInput}
              accessibilityLabel="Edit name"
            />
          }
        />
        <Row
          label="Terms of service"
          icon="doc"
          c={c}
          onPress={() =>
            router.push({ pathname: '/docs/[slug]', params: { slug: 'terms' } })
          }
        />
        <Row
          label="Privacy policy"
          icon="lock"
          c={c}
          onPress={() =>
            router.push({ pathname: '/docs/[slug]', params: { slug: 'privacy' } })
          }
        />
        <Row
          label="Sign out"
          icon="logout"
          c={c}
          onPress={() => {
            Alert.alert('Sign out of Say It Well?', undefined, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Sign out',
                style: 'destructive',
                onPress: async () => {
                  try {
                    await authService.signOut();
                  } catch (err) {
                    toast(toUserMessage(err, 'Could not sign out'));
                  }
                  signOut();
                  router.replace('/(onboarding)');
                },
              },
            ]);
          }}
        />
        <Row
          label="Delete account"
          icon="trash"
          last
          c={c}
          onPress={() => {
            Alert.alert(
              'Delete your account and all recordings?',
              'This can’t be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      await authService.deleteAccount();
                      resetAll();
                      signOut();
                      router.replace('/(onboarding)');
                      toast('Your account has been deleted.');
                    } catch (err) {
                      toast(toUserMessage(err, 'Could not delete account'));
                    }
                  },
                },
              ]
            );
          }}
        />
      </Sect>

      <View style={styles.footer}>
        <Button
          title="My practice plan"
          variant="ghost"
          onPress={() => router.push('/plan')}
          style={{ minHeight: 'auto' as unknown as number, padding: 0 }}
        />
      </View>

      {showTimePicker && Platform.OS === 'android' ? (
        <DateTimePicker
          value={draftTime}
          mode="time"
          is24Hour
          display="default"
          presentation="dialog"
          onValueChange={(_, date) => {
            void confirmTimePicker(date);
          }}
          onDismiss={() => setShowTimePicker(false)}
        />
      ) : null}

      <Modal
        visible={showTimePicker && Platform.OS !== 'android'}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <Pressable style={styles.pickerScrim} onPress={() => setShowTimePicker(false)}>
          <Pressable style={styles.pickerSheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.pickerTitle}>Practice reminder time</Text>
            <DateTimePicker
              value={draftTime}
              mode="time"
              display="spinner"
              onValueChange={(_, date) => setDraftTime(date)}
            />
            <View style={styles.pickerActions}>
              <Button title="Cancel" variant="ghost" onPress={() => setShowTimePicker(false)} />
              <Button title="Save" onPress={() => void confirmTimePicker(draftTime)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    top: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    sect: {
      fontSize: FontSize.xl,
      fontFamily: Fonts.extraBold,
      letterSpacing: -0.6,
      color: c.text,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 13,
    },
    iconTile: {
      width: 40,
      height: 40,
      borderRadius: 11,
      backgroundColor: c.iconTile,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowLabel: {
      flex: 1,
      fontSize: FontSize.body,
      color: c.text,
      fontFamily: Fonts.regular,
    },
    val: {
      fontSize: FontSize.md,
      color: c.text,
      maxWidth: 140,
      textAlign: 'right',
    },
    time: {
      borderWidth: 1.5,
      borderColor: c.line,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 7,
      minWidth: 80,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timeText: {
      fontSize: FontSize.body,
      textAlign: 'center',
      color: c.text,
      fontFamily: Fonts.regular,
    },
    nameInput: {
      fontSize: FontSize.body,
      borderWidth: 1.5,
      borderColor: c.line,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 7,
      minWidth: 80,
      textAlign: 'center',
      color: c.text,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor: c.line,
      paddingTop: 14,
      marginTop: 8,
    },
    pickerScrim: {
      flex: 1,
      backgroundColor: 'rgba(11, 58, 91, 0.35)',
      justifyContent: 'flex-end',
    },
    pickerSheet: {
      backgroundColor: c.card,
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      paddingHorizontal: 18,
      paddingTop: 18,
      paddingBottom: 28,
      gap: 12,
    },
    pickerTitle: {
      fontSize: FontSize.lg,
      fontFamily: Fonts.extraBold,
      color: c.text,
      letterSpacing: -0.4,
    },
    pickerActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 8,
    },
  });
}
