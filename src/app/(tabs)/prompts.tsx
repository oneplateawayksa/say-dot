import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { H1, P } from '@/components/ui/Typography';
import { CATS } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { mainGoal } from '@/content/goals';
import { PROMPTS } from '@/content/prompts';
import { useAppStore } from '@/store/app-store';

export default function PromptsScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const params = useLocalSearchParams<{ cat?: string }>();
  const goals = useAppStore((s) => s.goals);
  const mainCat = mainGoal(goals).cat;
  const catKeys = useMemo(() => {
    const rest = Object.keys(CATS).filter((k) => k !== mainCat);
    return [mainCat, 'All', ...rest];
  }, [mainCat]);
  const [search, setSearch] = useState('');
  const [catOverride, setCatOverride] = useState<string | null>(null);
  const cat = catOverride ?? params.cat ?? mainCat;
  const takes = useAppStore((s) => s.takes);
  const done = useMemo(() => new Set(takes.map((t) => t.pid)), [takes]);

  const list = PROMPTS.filter(
    (p) =>
      !p.own &&
      (cat === 'All' || p.cat === cat) &&
      p.q.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Screen safeBottom={false} bottomExtra={28} contentStyle={styles.content}>
      <H1>Prompts</H1>

      <Card style={styles.searchCard}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search prompts"
          placeholderTextColor={c.soft}
          style={styles.searchInput}
        />
      </Card>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {catKeys.map((key) => (
          <Chip
            key={key}
            label={key}
            on={key === cat}
            onPress={() => setCatOverride(key)}
          />
        ))}
      </ScrollView>

      <View style={styles.list}>
        {list.length === 0 ? (
          <P>No prompts match &quot;{search}&quot;.</P>
        ) : (
          list.map((p) => {
            const cc = CATS[p.cat];
            return (
              <Pressable
                key={p.id}
                onPress={() => router.push(`/prepare?pid=${p.id}`)}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { opacity: 0.92 },
                ]}
              >
                <View style={styles.rowTop}>
                  <Chip
                    label={p.cat}
                    bg={cc.tint}
                    color={cc.fg}
                    style={styles.catChip}
                  />
                  <View style={styles.dots}>
                    {[0, 1, 2, 3, 4].map((k) => (
                      <View
                        key={k}
                        style={[styles.dot, k < p.d && styles.dotOn]}
                      />
                    ))}
                  </View>
                </View>
                <View style={styles.rowBottom}>
                  <Text style={styles.q}>{p.q}</Text>
                  <View style={styles.meta}>
                    {done.has(p.id) ? (
                      <Text style={styles.check}>✓</Text>
                    ) : null}
                    <Text style={styles.secs}>{p.s}s</Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    content: { gap: 14 },
    searchCard: { paddingVertical: 4, paddingHorizontal: 12 },
    searchInput: {
      fontFamily: Fonts.regular,
      fontSize: 15,
      color: c.text,
      paddingVertical: 10,
    },
    chips: { gap: 8, paddingRight: 8 },
    list: { gap: 10 },
    row: {
      backgroundColor: c.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.line,
      padding: 14,
      gap: 10,
    },
    rowTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    catChip: { alignSelf: 'flex-start' },
    dots: { flexDirection: 'row', gap: 4 },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.line,
    },
    dotOn: { backgroundColor: Brand.blue },
    rowBottom: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
      alignItems: 'flex-start',
    },
    q: {
      flex: 1,
      fontFamily: Fonts.semiBold,
      fontSize: 15.5,
      color: c.text,
      lineHeight: 21,
    },
    meta: { alignItems: 'flex-end', gap: 4 },
    check: { color: Brand.teal, fontFamily: Fonts.bold },
    secs: { fontFamily: Fonts.semiBold, fontSize: 12, color: c.muted },
  });
}
