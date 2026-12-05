import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RoomLetter } from '@/components/room/RoomLetter';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { H1, K, Sm } from '@/components/ui/Typography';
import { STEPS } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { mainGoal } from '@/content/goals';
import { useAppStore } from '@/store/app-store';

export default function PlanScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const goals = useAppStore((s) => s.goals);
  const days = useAppStore((s) => s.days);
  const time = useAppStore((s) => s.time);
  const len = useAppStore((s) => s.len);
  const takes = useAppStore((s) => s.takes);
  const setStep = useAppStore((s) => s.setStep);
  const setEditingSchedule = useAppStore((s) => s.setEditingSchedule);
  const g = mainGoal(goals);

  const rows: [string, string][] = [
    ['Practice days', days.join(', ') || '—'],
    ['Reminder', time],
    ['Session length', `${len} minutes`],
    ['Takes so far', String(takes.length)],
  ];

  return (
    <Screen contentStyle={styles.content}>
      <View>
        <K mono style={{ color: c.text }}>
          Your plan
        </K>
        <H1 style={{ marginTop: 6 }}>
          My practice plan
        </H1>
      </View>

      <LinearGradient
        colors={['#0A1736', '#26478A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.focus}
      >
        <View style={styles.focusTop}>
          <K mono style={{ color: '#A9C2F0' }}>
            Focus
          </K>
          <Pressable onPress={() => router.push('/focus' as never)}>
            <Text style={styles.changeFocus}>Change focus</Text>
          </Pressable>
        </View>
        <Text style={styles.focusTitle}>
          {goals[0] || 'Speaking with confidence'}
          {goals.length > 1 ? ` · +${goals.length - 1}` : ''}
        </Text>
        <Text style={styles.focusBody}>{g.focus}</Text>
      </LinearGradient>

      <Card style={styles.metaCard}>
        {rows.map(([a, b], i) => (
          <View
            key={a}
            style={[styles.metaRow, i < rows.length - 1 && styles.metaBorder]}
          >
            <Text style={styles.metaLabel}>{a}</Text>
            <Sm style={{ fontSize: 14 }}>{b}</Sm>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={styles.stepsTitle}>This week&apos;s steps</Text>
        {STEPS.map((s) => (
          <View key={s.key} style={styles.stepRow}>
            <RoomLetter step={s} size={26} />
            <Text style={styles.stepLine}>{s.line}</Text>
          </View>
        ))}
      </Card>

      <Button
        title="Edit my schedule"
        variant="out"
        onPress={() => {
          setStep(7);
          setEditingSchedule(true);
          router.push('/(onboarding)');
        }}
      />

      <Button title="Back to studio" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 16 },
    focus: {
      borderRadius: 22,
      padding: 20,
    },
    focusTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    changeFocus: {
      fontFamily: Fonts.bold,
      fontSize: 13,
      color: '#DCE6F7',
    },
    focusTitle: {
      fontSize: 22,
      fontFamily: Fonts.extraBold,
      letterSpacing: -0.6,
      color: Brand.white,
      marginTop: 6,
    },
    focusBody: {
      fontSize: 14.5,
      color: '#DCE6F7',
      marginTop: 6,
      fontFamily: Fonts.regular,
    },
    metaCard: { paddingVertical: 4, paddingHorizontal: 16 },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 14,
    },
    metaBorder: { borderBottomWidth: 1, borderBottomColor: c.line },
    metaLabel: {
      fontFamily: Fonts.semiBold,
      fontSize: 15,
      color: c.text,
    },
    stepsTitle: {
      fontFamily: Fonts.extraBold,
      fontSize: 16,
      color: c.text,
      marginBottom: 10,
    },
    stepRow: {
      flexDirection: 'row',
      gap: 10,
      alignItems: 'center',
      marginBottom: 8,
    },
    stepLine: {
      flex: 1,
      fontSize: 14,
      color: c.muted,
      fontFamily: Fonts.regular,
    },
  });
}
