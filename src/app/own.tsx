import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, K, P } from '@/components/ui/Typography';
import { Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { isCrisisText } from '@/lib/daily';
import { useAppStore } from '@/store/app-store';
import type { Prompt } from '@/types';

const WHOS = ['My team', 'My manager', 'Interview panel', 'A client', 'A friend', 'Family'];
const LENS = [30, 60, 120];

export default function OwnSituationScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const addOwnPrompt = useAppStore((s) => s.addOwnPrompt);
  const [text, setText] = useState('');
  const [who, setWho] = useState('My manager');
  const [len, setLen] = useState(60);
  const [crisis, setCrisis] = useState(false);

  function prepare() {
    const t = text.trim();
    if (t.split(/\s+/).length < 4) {
      toast('Tell us a little more about the conversation first.');
      return;
    }
    if (isCrisisText(t)) {
      setCrisis(true);
      return;
    }
    const id = 'own' + Date.now();
    const short = t.length > 70 ? t.slice(0, 70).replace(/\s+\S*$/, '') + '…' : t;
    const prompt: Prompt = {
      id,
      q: `Your situation: ${short}`,
      cat: 'Everyday',
      d: 3,
      s: len,
      own: true,
      opener:
        who === 'Interview panel'
          ? 'The short answer is…'
          : 'What I’d like us to agree is…',
      hint: [
        `What do you want ${who.toLowerCase()} to take away?`,
        'Your one reason, then one example',
        'Say it without apologising',
        `What should ${who.toLowerCase()} do next?`,
      ],
      model: `Lead with what you want ${who.toLowerCase()} to agree to. Give one reason and one example. Say it plainly, then finish by asking for the next step.`,
    };
    addOwnPrompt(prompt, who);
    router.push({ pathname: '/prepare', params: { pid: id } });
  }

  if (crisis) {
    return (
      <Screen>
        <H1>You’re not alone</H1>
        <P>
          If you’re in crisis or thinking about harming yourself, please reach
          out for support rather than practising a speaking plan here.
        </P>
        <Card>
          <Text style={{ fontFamily: Fonts.bold, color: c.text, marginBottom: 8 }}>
            UK support
          </Text>
          <Text style={{ color: c.muted, lineHeight: 22 }}>
            Samaritans: 116 123 (free, 24/7){'\n'}
            Or speak to someone you trust, or emergency services if you’re in
            immediate danger.
          </Text>
        </Card>
        <Button title="Back to Studio" onPress={() => router.replace('/(tabs)/studio')} />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.close}>
          <Text style={{ color: c.text }}>✕</Text>
        </Pressable>
      </View>
      <View>
        <K mono>Personal practice</K>
        <H1 style={{ marginTop: 6 }}>
          Bring your own situation
        </H1>
        <P style={{ marginTop: 8 }}>
          What do you need to explain, and who will be listening?
        </P>
      </View>
      <Card>
        <Text style={styles.label}>Your situation</Text>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Tomorrow I’m pitching an idea to my team. I want them to…"
          placeholderTextColor={c.soft}
          style={styles.textarea}
        />
      </Card>
      <View>
        <Text style={[styles.label, { marginBottom: 9 }]}>Who’s listening?</Text>
        <View style={styles.chips}>
          {WHOS.map((w) => (
            <Chip key={w} label={w} blue={who === w} onPress={() => setWho(w)} />
          ))}
        </View>
      </View>
      <View>
        <Text style={[styles.label, { marginBottom: 9 }]}>How long will you have?</Text>
        <View style={styles.chips}>
          {LENS.map((l) => (
            <Chip
              key={l}
              label={l < 60 ? `${l} seconds` : `${l / 60} minute${l > 60 ? 's' : ''}`}
              blue={len === l}
              onPress={() => setLen(l)}
            />
          ))}
        </View>
      </View>
      <View style={{ flex: 1 }} />
      <Button title="Prepare my answer" onPress={prepare} />
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    top: { flexDirection: 'row' },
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
    label: { fontFamily: Fonts.bold, marginBottom: 8, color: c.text },
    textarea: {
      minHeight: 100,
      fontSize: 15,
      color: c.text,
      textAlignVertical: 'top',
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  });
}
