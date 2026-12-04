import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { Card } from '@/components/ui/Card';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { K, Sm } from '@/components/ui/Typography';
import { Brand, Fonts, FontSize, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';

function Row({
  label,
  icon,
  value,
  onPress,
  last,
  c,
}: {
  label: string;
  icon: IconName;
  value?: string;
  onPress?: () => void;
  last?: boolean;
  c: ThemeColors;
}) {
  const styles = makeStyles(c);
  const inner = (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={styles.iconTile}>
        <Icon name={icon} color={c.iconBlue} size={16} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? <Sm style={styles.value}>{value}</Sm> : null}
      {onPress ? <Icon name="chev" color={c.soft} size={16} /> : null}
    </View>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.85 }}>
        {inner}
      </Pressable>
    );
  }
  return inner;
}

export default function ProfileScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const name = useAppStore((s) => s.name);
  const goals = useAppStore((s) => s.goals);
  const days = useAppStore((s) => s.days);
  const time = useAppStore((s) => s.time);
  const takes = useAppStore((s) => s.takes);
  const member = useAppStore((s) => s.member);
  const getSetting = useAppStore((s) => s.getSetting);
  const clearTakes = useAppStore((s) => s.clearTakes);
  const resetAll = useAppStore((s) => s.resetAll);

  const ini = (name || 'You').slice(0, 2).toUpperCase();

  return (
    <Screen safeBottom={false} bottomExtra={28} contentStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{ini}</Text>
        </View>
        <View>
          <Text style={styles.name}>{name || 'Your profile'}</Text>
          <Sm>
            {member ? 'Member' : 'Free'} · {takes.length} take
            {takes.length === 1 ? '' : 's'}
          </Sm>
        </View>
      </View>

      <Card style={styles.focusCard}>
        <View style={styles.focusHead}>
          <K>Focus areas</K>
          <Pressable onPress={() => router.push('/focus' as never)}>
            <Text style={styles.changeLink}>Change</Text>
          </Pressable>
        </View>
        <View style={styles.chips}>
          {goals.length ? (
            goals.map((g) => <Chip key={g} label={g} />)
          ) : (
            <Sm>None yet</Sm>
          )}
        </View>
      </Card>

      <Card style={styles.menuCard}>
        <Row
          label="Practice reminders"
          icon="bell"
          value={`${days.join(', ')} · ${time}`}
          onPress={() => router.push('/settings')}
          c={c}
        />
        <Row
          label="Coach voice"
          icon="volume"
          value={String(getSetting('voice'))}
          onPress={() => router.push('/settings')}
          c={c}
        />
        <Row
          label="Membership"
          icon="crown"
          value={member ? 'Active' : 'Choose plan'}
          onPress={() => router.push('/membership')}
          c={c}
        />
        <Row
          label="Recordings and privacy"
          icon="lock"
          value={String(getSetting('autodel'))}
          onPress={() => router.push('/settings')}
          c={c}
        />
        <Row
          label="Settings"
          icon="settings"
          onPress={() => router.push('/settings')}
          c={c}
        />
        <Row
          label="Help & feedback"
          icon="chat"
          onPress={() => router.push('/report')}
          last
          c={c}
        />
      </Card>

      <Pressable
        onPress={() =>
          Alert.alert(
            'Delete recordings',
            "Delete all your recordings and transcripts? This can't be undone.",
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  clearTakes();
                  toast('All recordings deleted');
                },
              },
            ]
          )
        }
      >
        <Text style={styles.danger}>Delete all my recordings</Text>
      </Pressable>

      <Pressable
        onPress={() =>
          Alert.alert(
            'Reset',
            'Reset the whole app and start onboarding again?',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Reset',
                style: 'destructive',
                onPress: () => {
                  resetAll();
                  router.replace('/');
                },
              },
            ]
          )
        }
      >
        <Text style={styles.reset}>Reset prototype</Text>
      </Pressable>

      <Sm style={{ fontSize: FontSize.sm }}>
        Say It Well · progress and practice sync to your account when signed in.
      </Sm>
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 16 },
    header: { flexDirection: 'row', gap: 14, alignItems: 'center' },
    avatar: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: Brand.blue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: Brand.white,
      fontFamily: Fonts.extraBold,
      fontSize: FontSize.title,
    },
    name: {
      fontFamily: Fonts.extraBold,
      fontSize: FontSize.xl,
      color: c.text,
    },
    focusCard: {
      backgroundColor: c.pale,
      borderWidth: 0,
    },
    focusHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    changeLink: {
      fontFamily: Fonts.bold,
      fontSize: FontSize.sm,
      color: Brand.blue,
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
      marginTop: 9,
    },
    menuCard: { paddingVertical: 4, paddingHorizontal: 14 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 2,
    },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: c.line },
    iconTile: {
      width: 28,
      height: 28,
      borderRadius: 8,
      backgroundColor: c.iconTile,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowLabel: {
      flex: 1,
      fontFamily: Fonts.semiBold,
      fontSize: FontSize.body,
      color: c.text,
    },
    value: {
      maxWidth: 120,
      textAlign: 'right',
    },
    danger: {
      alignSelf: 'flex-start',
      color: Brand.danger,
      fontFamily: Fonts.bold,
      fontSize: FontSize.body,
      paddingHorizontal: 4,
    },
    reset: {
      alignSelf: 'flex-start',
      color: c.muted,
      fontFamily: Fonts.bold,
      fontSize: FontSize.body,
      paddingHorizontal: 4,
    },
  });
}
