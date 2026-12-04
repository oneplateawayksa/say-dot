import { StyleSheet, Text, View } from 'react-native';

import { STEPS } from '@/constants/room';
import { Colors, Fonts } from '@/constants/theme';
import type { RoomStepKey } from '@/types';

const HEDGE_WORDS = new Set([
  'maybe',
  'probably',
  'sorry',
  'just',
  'perhaps',
  'guess',
]);
const HEDGE_PHRASES = [
  'i think',
  'i guess',
  "i'm not sure",
  'im not sure',
  'i might be wrong',
];

function hedgeFlags(tokens: string[]): boolean[] {
  const flags = tokens.map(() => false);
  const lower = tokens.map((t) => t.toLowerCase().replace(/[^a-z']/g, ''));
  for (let i = 0; i < lower.length; i++) {
    if (HEDGE_WORDS.has(lower[i])) flags[i] = true;
    for (const phrase of HEDGE_PHRASES) {
      const parts = phrase.split(' ');
      if (
        parts.every((p, j) => lower[i + j] === p) &&
        parts.length > 0
      ) {
        for (let j = 0; j < parts.length; j++) flags[i + j] = true;
      }
    }
  }
  return flags;
}

export function ColorTranscript({
  text,
  segs,
}: {
  text: string;
  segs: (RoomStepKey | null)[];
}) {
  const raw = text.split(/\s+/).filter(Boolean);
  const byKey = Object.fromEntries(STEPS.map((s) => [s.key, s]));
  const hedges = hedgeFlags(raw);

  return (
    <View>
      <Text style={styles.body}>
        {raw.map((tok, i) => {
          if (hedges[i]) {
            return (
              <Text
                key={i}
                style={{
                  color: Colors.coral,
                  textDecorationLine: 'underline',
                }}
              >
                {tok}{' '}
              </Text>
            );
          }
          const k = segs[i];
          if (!k) {
            return (
              <Text key={i} style={{ color: Colors.soft }}>
                {tok}{' '}
              </Text>
            );
          }
          const s = byKey[k];
          return (
            <Text
              key={i}
              style={{
                backgroundColor: s.tint,
                color: Colors.navy,
                borderBottomWidth: 2.5,
                borderBottomColor: s.c,
              }}
            >
              {tok}{' '}
            </Text>
          );
        })}
      </Text>
      <View style={styles.legend}>
        {STEPS.map((s) => (
          <View key={s.key} style={styles.legItem}>
            <View style={[styles.swatch, { backgroundColor: s.c }]} />
            <Text style={styles.legText}>{s.name.replace(' the room', '')}</Text>
          </View>
        ))}
        <View style={styles.legItem}>
          <View style={[styles.swatch, { backgroundColor: '#C3CCDA' }]} />
          <Text style={styles.legText}>Filler</Text>
        </View>
        <View style={styles.legItem}>
          <View style={[styles.swatch, { backgroundColor: Colors.coral }]} />
          <Text style={styles.legText}>Hedge</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 14.5, lineHeight: 26, fontFamily: Fonts.regular },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 9, height: 9, borderRadius: 2 },
  legText: {
    fontSize: 11.5,
    fontFamily: Fonts.semiBold,
    color: Colors.muted,
  },
});
