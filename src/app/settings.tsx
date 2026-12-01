import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  Alert,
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
import { setupPracticeReminders } from '@/lib/reminders';
import { toUserMessage } from '@/lib/errors';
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

  useEffect(() => {
    applyAppearance(getSetting('appearance'));
    let cancelled = false;
    void (async () => {
      try {
        const n = await Notifications.getPermissionsAsync();
        if (!cancelled) setNotifLabel(n.granted ? 'Allowed' : 'Device managed');
      } catch {
        if (!cancelled) setNotifLabel('Device managed');
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when settings opens
  }, []);

  const cycle = <K extends keyof AppSettings>(key: K, opts: AppSettings[K][]) => {
    const cur = getSetting(key);
    const i = opts.indexOf(cur);
    const next = opts[(i + 1) % opts.length];
    setSetting(key, next);
    return next;
  };

  const saveReminderTime = async (value: string) => {
    const cleaned = value.trim();
    if (!/^\d{1,2}:\d{2}$/.test(cleaned)) {
      toast('Use 24-hour time like 08:30');
      setTime(time);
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
            const existing = await Notifications.getPermissionsAsync();
            if (existing.granted) {
              toast('Notifications are allowed. Change them in system Settings if needed.');
              await openSystemSettings();
              return;
            }
            const next = await Notifications.requestPermissionsAsync();
            setNotifLabel(next.granted ? 'Allowed' : 'Device managed');
            if (next.granted) {
              await setupPracticeReminders(days, time);
              toast('Notifications allowed. Practice reminders are on.');
            } else {
              toast('Enable notifications in system Settings.');
              await openSystemSettings();
            }
          }}
        />
        <Row
          label="Practice reminder time"
          icon="clock"
          c={c}
          right={
            <TextInput
              value={time}
              onChangeText={setTime}
              onEndEditing={(e) => saveReminderTime(e.nativeEvent.text)}
              onSubmitEditing={(e) => saveReminderTime(e.nativeEvent.text)}
              keyboardType="numbers-and-punctuation"
              style={styles.time}
              accessibilityLabel="Practice reminder time"
            />
          }
        />
        <Row
          label="Microphone"
          icon="mic"
          last
          c={c}
          right={<Text style={styles.val}>Device managed</Text>}
          onPress={async () => {
            toast('Microphone access is requested the first time you record. Manage it in system Settings.');
            await openSystemSettings();
          }}
        />
      </Sect>

      <Sect title="Preferences" c={c}>
        <Row
          label="Coach voice"
          icon="volume"
          c={c}
          right={<Text style={styles.val}>{getSetting('voice')}</Text>}
          onPress={() => {
            const next = cycle('voice', ['System', 'Off']);
            toast(next === 'Off' ? 'Coach voice turned off.' : 'Coach voice set to System.');
          }}
        />
        <Row
          label="Daily commitment (minutes)"
          icon="flame"
          c={c}
          right={<Text style={styles.val}>{getSetting('commit')}</Text>}
          onPress={() => {
            const next = cycle('commit', [5, 10, 15]);
            toast(`Daily commitment set to ${next} minutes.`);
          }}
        />
        <Row
          label="Appearance"
          icon="sun"
          c={c}
          right={<Text style={styles.val}>{getSetting('appearance')}</Text>}
          onPress={() => {
            const next = cycle('appearance', APPEARANCE_OPTS);
            applyAppearance(next);
            toast(
              next === 'Light'
                ? 'Using light appearance.'
                : next === 'Dark'
                  ? 'Using dark appearance.'
                  : 'Following system appearance.'
            );
          }}
        />
        <Row
          label="Time zone"
          icon="globe"
          c={c}
          right={<Text style={styles.val}>{getSetting('timezone')}</Text>}
          onPress={() => {
            const zones = [deviceTimezone(), ...TIMEZONES.filter((z) => z !== deviceTimezone())];
            const next = cycle('timezone', zones);
            toast(`Time zone set to ${next}.`);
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
          onPress={() => {
            const next = cycle('autodel', ['Keep', 'After 30 days', 'After 90 days']);
            toast(
              next === 'Keep'
                ? 'Recordings will be kept on this device.'
                : `Older recordings will be removed ${next.toLowerCase()}.`
            );
          }}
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
          onPress={() => {
            const next = cycle('signin', ['Apple', 'Google', 'Email']);
            toast(`Preferred sign-in method set to ${next}.`);
          }}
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
              style={styles.time}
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
                      router.replace('/(onboarding)');
                      toast('Account data deleted on this device.');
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
  });
}
