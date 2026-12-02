import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, Sm } from '@/components/ui/Typography';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/errors';
import { useAppStore } from '@/store/app-store';

export default function ReportScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const addReport = useAppStore((s) => s.addReport);
  const reports = useAppStore((s) => s.reports);
  const [type, setType] = useState<'Feedback' | 'Report a bug'>('Feedback');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!msg.trim()) {
      toast('Add a short message first.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await addReport({ type, msg: msg.trim(), at: new Date().toISOString() });
      toast('Thanks. Your feedback was saved to your account.');
      router.back();
    } catch (err) {
      toast(toUserMessage(err, 'Could not save feedback. Sign in and try again.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <View style={styles.top}>
        <H1>Give feedback</H1>
        <Button title="Close" variant="soft" onPress={() => router.back()} />
      </View>
      <Card style={{ borderRadius: 22, gap: 14 }}>
        <Text style={styles.legend}>What would you like to share?</Text>
        {(['Feedback', 'Report a bug'] as const).map((t) => (
          <Pressable key={t} onPress={() => setType(t)} style={styles.radio}>
            <View style={[styles.dot, type === t && styles.dotOn]} />
            <Text style={styles.radioLabel}>{t}</Text>
          </Pressable>
        ))}
        <Text style={styles.legend}>Your message</Text>
        <TextInput
          value={msg}
          onChangeText={setMsg}
          multiline
          placeholder="What happened, or what would you change?"
          placeholderTextColor={c.soft}
          style={styles.textarea}
        />
        <Sm>
          Reports are saved to your account so the team can review them.
        </Sm>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button
            title={saving ? 'Saving…' : 'Save report'}
            onPress={() => void save()}
            disabled={saving}
            style={{ width: 'auto', flex: 1 }}
          />
          <Button
            title="Cancel"
            variant="soft"
            onPress={() => router.back()}
            style={{ flex: 1 }}
            disabled={saving}
          />
        </View>
        {reports.length ? (
          <Sm style={{ fontSize: 12.5 }}>
            {reports.length} report{reports.length > 1 ? 's' : ''} saved.
          </Sm>
        ) : null}
      </Card>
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
    legend: { fontSize: 17, color: c.text, fontFamily: Fonts.regular },
    radio: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
    dot: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: c.line,
    },
    dotOn: { borderColor: Brand.blue, backgroundColor: Brand.blue },
    radioLabel: { fontSize: 17, color: c.text },
    textarea: {
      minHeight: 100,
      borderWidth: 1.5,
      borderColor: c.line,
      borderRadius: 14,
      padding: 12,
      fontSize: 15,
      color: c.text,
      textAlignVertical: 'top',
    },
  });
}
