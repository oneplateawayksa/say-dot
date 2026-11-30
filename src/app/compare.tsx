import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, K, Sm } from '@/components/ui/Typography';
import { STEPS, band, overall } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app-store';
import type { Take } from '@/types';

function TakeCard({
  t,
  label,
  highlight,
  c,
}: {
  t: Take;
  label: string;
  highlight?: boolean;
  c: ThemeColors;
}) {
  const styles = makeStyles(c);
  const ov = overall(t.scores);
  const [, bl, bc] = band(ov);
  return (
    <Card
      style={
        highlight
          ? { ...styles.takeCard, borderWidth: 2, borderColor: Brand.coral }
          : styles.takeCard
      }
    >
      <View style={styles.top}>
        <Text style={styles.takeLabel}>{label}</Text>
        <Text style={[styles.takeScore, { color: bc }]}>
          {ov}
          <Sm style={{ fontFamily: Fonts.semiBold, fontSize: 12 }}>
            {' '}
            /10 · {bl}
          </Sm>
        </Text>
      </View>
      <Sm style={{ marginVertical: 10, fontSize: 12 }}>
        Audio playback is available for recordings made in this session.
      </Sm>
      <View style={styles.chips}>
        {STEPS.map((s) => {
          const ok = t.scores[s.key] >= 7;
          return (
            <Chip
              key={s.key}
              label={`${s.name.split(' ')[0]} ${t.scores[s.key]}`}
              bg={ok ? s.tint : c.iconTile}
              color={ok ? s.dk : c.soft}
              style={{ paddingVertical: 5, paddingHorizontal: 9 }}
            />
          );
        })}
      </View>
    </Card>
  );
}

export default function CompareScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const { a: aId, b: bId } = useLocalSearchParams<{ a: string; b: string }>();
  const takes = useAppStore((s) => s.takes);
  const a = useMemo(() => takes.find((x) => x.id === aId), [takes, aId]);
  const b = useMemo(() => takes.find((x) => x.id === bId), [takes, bId]);

  if (!a || !b) {
    return (
      <Screen>
        <H1>Takes not found</H1>
        <Button title="Back to studio" onPress={() => router.replace('/(tabs)/studio')} />
      </Screen>
    );
  }

  const diff = +(overall(b.scores) - overall(a.scores)).toFixed(1);
  const diffMsg =
    diff > 0
      ? `points: from ${overall(a.scores)} to ${overall(b.scores)}. That’s what practice sounds like.`
      : diff === 0
        ? 'points change. Try the coach tip on one more take.'
        : 'Different take, same lesson. Focus on one step and go again.';

  return (
    <Screen>
      <K>Your progress, today</K>
      <H1>Hear the difference.</H1>
      <TakeCard t={a} label={`Take ${a.take}`} c={c} />
      <TakeCard t={b} label={`Take ${b.take}`} highlight c={c} />
      <View style={styles.diffCard}>
        <Text style={styles.diffNum}>
          {diff > 0 ? `+${diff}` : `${diff}`}
        </Text>
        <Text style={styles.diffMsg}>{diffMsg}</Text>
      </View>
      <View style={{ flex: 1 }} />
      <Button
        title="Share before and after"
        variant="out"
        onPress={() =>
          toast('Sharing before-and-after clips arrives in the next version.')
        }
      />
      <Button
        title="Done"
        onPress={() => {
          toast('Nice work. Streak updated.');
          router.replace('/(tabs)/studio');
        }}
      />
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    takeCard: { borderRadius: 20 },
    top: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    takeLabel: {
      fontFamily: Fonts.bold,
      fontSize: 16,
      color: c.text,
    },
    takeScore: {
      fontFamily: Fonts.extraBold,
      fontSize: 18,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    diffCard: {
      backgroundColor: Brand.navy,
      borderRadius: 20,
      padding: 16,
      flexDirection: 'row',
      gap: 14,
      alignItems: 'center',
    },
    diffNum: {
      fontSize: 34,
      fontFamily: Fonts.extraBold,
      color: Brand.coral,
    },
    diffMsg: {
      flex: 1,
      fontSize: 14.5,
      lineHeight: 20,
      color: Brand.white,
      fontFamily: Fonts.regular,
    },
  });
}
