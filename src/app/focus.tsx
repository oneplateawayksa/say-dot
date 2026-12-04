import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, K, P, Sm } from '@/components/ui/Typography';
import { CATS } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { GOAL_LIST } from '@/content/goals';
import { useThemeColors } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';
import type { GoalName } from '@/types';

export default function ChangeFocusScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const goals = useAppStore((s) => s.goals);
  const setGoals = useAppStore((s) => s.setGoals);

  const [main, setMain] = useState<GoalName>(
    goals[0] || 'Speaking with confidence'
  );
  const [also, setAlso] = useState<GoalName[]>(() =>
    goals
      .filter((g) => g !== (goals[0] || 'Speaking with confidence'))
      .slice(0, 3)
  );

  const allGoals = useMemo(() => GOAL_LIST.map(([g]) => g), []);

  function selectMain(goal: GoalName) {
    setMain(goal);
    setAlso((prev) => {
      const withoutNew = prev.filter((g) => g !== goal);
      if (main !== goal && !withoutNew.includes(main)) {
        return [...withoutNew, main].slice(0, 3);
      }
      return withoutNew.slice(0, 3);
    });
  }

  function toggleAlso(goal: GoalName) {
    if (goal === main) return;
    setAlso((prev) => {
      if (prev.includes(goal)) return prev.filter((g) => g !== goal);
      if (prev.length >= 3) return prev;
      return [...prev, goal];
    });
  }

  function save() {
    const next = [main, ...also.filter((g) => g !== main).slice(0, 3)];
    setGoals(next);
    toast('Focus updated');
    router.back();
  }

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.close}>
          <Text style={styles.closeX}>×</Text>
        </Pressable>
        <K>Your plan</K>
        <View style={{ width: 40 }} />
      </View>

      <H1>Change your focus</H1>
      <P style={{ marginTop: -4 }}>
        Pick one main focus. Add others to practise as well.
      </P>

      <Text style={styles.section}>Main focus</Text>
      <Sm style={{ marginTop: -8 }}>Tap one</Sm>
      <View style={styles.list}>
        {allGoals.map((goal) => {
          const cat = GOAL_LIST.find(([g]) => g === goal)?.[1] || 'Confidence';
          const cc = CATS[cat];
          const on = main === goal;
          return (
            <Pressable
              key={goal}
              onPress={() => selectMain(goal)}
              style={[
                styles.goalRow,
                on && { borderWidth: 2, borderColor: cc.fg },
              ]}
            >
              <View
                style={[
                  styles.radio,
                  on && { borderColor: cc.fg, backgroundColor: cc.fg },
                ]}
              >
                {on ? <View style={styles.radioDot} /> : null}
              </View>
              <Text style={styles.goalLabel}>{goal}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.section}>Also practise</Text>
      <Sm style={{ marginTop: -8 }}>Optional</Sm>
      <View style={styles.chips}>
        {allGoals
          .filter((g) => g !== main)
          .map((goal) => (
            <Chip
              key={goal}
              label={goal}
              on={also.includes(goal)}
              onPress={() => toggleAlso(goal)}
            />
          ))}
      </View>

      <View style={{ flex: 1 }} />
      <Button title="Save focus" onPress={save} />
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 14 },
    top: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    close: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeX: {
      fontSize: 24,
      color: c.text,
      lineHeight: 26,
      fontFamily: Fonts.medium,
    },
    section: {
      fontFamily: Fonts.extraBold,
      fontSize: 16,
      color: c.text,
      marginTop: 6,
    },
    list: { gap: 8 },
    goalRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      backgroundColor: c.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.line,
    },
    radio: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: c.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: Brand.white,
    },
    goalLabel: {
      flex: 1,
      fontFamily: Fonts.semiBold,
      fontSize: 15,
      color: c.text,
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
  });
}
