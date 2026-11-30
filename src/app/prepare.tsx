import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { RoomLetter } from '@/components/room/RoomLetter';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { H1, K, Sm } from '@/components/ui/Typography';
import { CATS, STEPS } from '@/constants/room';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { getPrompt } from '@/content/prompts';
import { useAppStore } from '@/store/app-store';

export default function PrepareScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { pid } = useLocalSearchParams<{ pid: string }>();
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const p = useMemo(() => getPrompt(pid || '', ownPrompts), [pid, ownPrompts]);
  const [notes, setNotes] = useState(['', '', '', '']);
  const [showOpener, setShowOpener] = useState(false);

  if (!p) {
    return (
      <Screen>
        <H1>Prompt not found</H1>
        <Button title="Back to studio" onPress={() => router.replace('/(tabs)/studio')} />
      </Screen>
    );
  }

  const cc = CATS[p.cat];
  const title = p.own
    ? p.q.replace(/^Your situation:\s*/, '')
    : p.q;

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={styles.close}
        >
          <Text style={styles.closeX}>×</Text>
        </Pressable>
        <Chip
          label={`${p.own ? 'Your situation' : p.cat} · ${p.s}s`}
          bg={cc.tint}
          color={cc.fg}
        />
        <View style={{ width: 40 }} />
      </View>

      <K>{p.own ? 'You’re rehearsing' : 'They ask'}</K>
      <H1 size={p.own ? 20 : 26} style={{ marginTop: -10 }}>
        {title}
      </H1>

      <View style={styles.top}>
        <Text style={styles.h2}>Plan with R.O.O.M.</Text>
        <Sm style={{ fontFamily: Fonts.semiBold }}>Optional</Sm>
      </View>

      <View style={styles.list}>
        {STEPS.map((s, i) => (
          <View key={s.key} style={styles.noteRow}>
            <RoomLetter step={s} size={30} />
            <View style={{ flex: 1 }}>
              <Text style={styles.noteName}>{s.name}</Text>
              <TextInput
                value={notes[i]}
                onChangeText={(v) => {
                  const next = [...notes];
                  next[i] = v;
                  setNotes(next);
                }}
                placeholder={p.hint[i]}
                placeholderTextColor={c.soft}
                style={styles.noteInput}
              />
            </View>
          </View>
        ))}
      </View>

      {showOpener ? (
        <Text style={styles.opener}>
          Try opening with:{' '}
          <Text style={{ fontFamily: Fonts.bold }}>{p.opener}</Text>
        </Text>
      ) : (
        <Button
          title="Need a first line?"
          variant="ghost"
          onPress={() => setShowOpener(true)}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 36 }}
        />
      )}

      <View style={{ flex: 1 }} />

      <Button
        title="Start recording"
        variant="coral"
        left={<View style={styles.recDot} />}
        onPress={() =>
          router.push({
            pathname: '/record',
            params: {
              pid: p.id,
              take: '1',
              notes: JSON.stringify(notes),
            },
          })
        }
      />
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
    h2: {
      fontSize: 17,
      fontFamily: Fonts.bold,
      color: c.text,
    },
    list: { gap: 8 },
    noteRow: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'flex-start',
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 16,
      padding: 12,
    },
    noteName: {
      fontFamily: Fonts.bold,
      fontSize: 14,
      color: c.text,
    },
    noteInput: {
      fontSize: 14,
      fontFamily: Fonts.regular,
      color: c.text,
      marginTop: 3,
      padding: 0,
    },
    opener: {
      fontSize: 14,
      fontFamily: Fonts.regular,
      color: c.text,
    },
    recDot: {
      width: 11,
      height: 11,
      borderRadius: 6,
      backgroundColor: Brand.navy,
    },
  });
}
