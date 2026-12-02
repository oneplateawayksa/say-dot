import { RecordingPresets, useAudioRecorder } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { WaveformBars } from '@/components/room/WaveformBars';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { K } from '@/components/ui/Typography';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { getPrompt } from '@/content/prompts';
import { SAMPLES } from '@/lib/analyse';
import { fmtTime, todayISO } from '@/lib/daily';
import { toUserMessage } from '@/lib/errors';
import {
  cancelMicRecording,
  startMicRecording,
  stopMicRecording,
} from '@/lib/recording';
import { feedbackService } from '@/services/feedback';
import { transcriptionService } from '@/services/transcription';
import { useAppStore } from '@/store/app-store';
import type { Prompt, Take } from '@/types';

type FinishTakeFn = (
  text: string,
  duration: number,
  sample?: boolean,
  audioUri?: string | null
) => void;

export default function RecordScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const params = useLocalSearchParams<{
    pid: string;
    take?: string;
    baseline?: string;
    notes?: string;
  }>();
  const takeNum = Number(params.take || '1') || 1;
  const baseline = params.baseline === '1' || params.baseline === 'true';
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const addTake = useAppStore((s) => s.addTake);
  const setStep = useAppStore((s) => s.setStep);
  const p = useMemo(
    () => getPrompt(params.pid || '', ownPrompts),
    [params.pid, ownPrompts]
  );

  const notes = useMemo(() => {
    try {
      const parsed = JSON.parse(params.notes || '["","","",""]');
      return Array.isArray(parsed) ? parsed.map(String) : ['', '', '', ''];
    } catch {
      return ['', '', '', ''];
    }
  }, [params.notes]);

  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [secs, setSecs] = useState(0);
  const [liveText, setLiveText] = useState('');
  const [showFallback, setShowFallback] = useState(false);
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('Tap to start');
  const startedAt = useRef<number | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingRef = useRef(false);
  const processingRef = useRef(false);
  const liveTextRef = useRef('');
  const promptRef = useRef<Prompt | null>(null);
  const finishTakeRef = useRef<FinishTakeFn>(() => {});
  const maxSecsRef = useRef(45);

  useEffect(() => {
    promptRef.current = p ?? null;
    maxSecsRef.current = (p?.s ?? 45) + 15;
  }, [p]);

  useEffect(() => {
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      void cancelMicRecording(audioRecorder);
    };
  }, [audioRecorder]);

  const stopTick = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  const finishTake: FinishTakeFn = (
    text,
    duration,
    sample = false,
    audioUri = null
  ) => {
    const prompt = promptRef.current;
    if (!prompt) return;
    const trimmed = (text || '').trim();
    if (!trimmed) {
      toast('Add a few words first.');
      return;
    }
    const a = feedbackService.analyseTake(trimmed, duration, prompt);
    const id = `t${Date.now()}`;
    const take: Take = {
      id,
      pid: prompt.id,
      take: takeNum,
      date: todayISO(),
      ts: Date.now(),
      secs: duration,
      text: trimmed,
      scores: a.scores,
      segs: a.segs,
      reasons: a.reasons,
      tip: a.tip,
      weak: a.weak,
      headline: a.headline,
      delivery: a.delivery,
      baseline,
      sample,
      notes: [...notes],
      audioUri,
    };
    void (async () => {
      try {
        await addTake(take);
      } catch (err) {
        toast(
          toUserMessage(
            err,
            'Saved on this device, but not to your account. Sign in to sync.'
          )
        );
      }
      if (baseline) {
        setStep(8);
        toast('Saved as your day-1 recording');
        router.replace('/(onboarding)');
        return;
      }
      router.replace({ pathname: '/feedback', params: { id } });
    })();
  };

  useEffect(() => {
    finishTakeRef.current = finishTake;
  });

  const processRecording = async (elapsed: number) => {
    processingRef.current = true;
    setProcessing(true);
    setStatus('Transcribing with OpenAI…');
    try {
      const audioUri = await stopMicRecording(audioRecorder);
      if (!audioUri) {
        const typedFallback = liveTextRef.current.trim();
        if (typedFallback) {
          finishTakeRef.current(typedFallback, elapsed, false, null);
          return;
        }
        setShowFallback(true);
        setStatus('Stopped');
        return;
      }

      const result = await transcriptionService.transcribeAudio(audioUri);
      liveTextRef.current = result.text;
      setLiveText(result.text);
      setStatus('Done');
      finishTakeRef.current(result.text, elapsed, false, audioUri);
    } catch (err) {
      setStatus('Stopped');
      toast(toUserMessage(err, 'We couldn’t transcribe that take.'));
      const typedFallback = liveTextRef.current.trim();
      if (typedFallback) {
        finishTakeRef.current(typedFallback, elapsed, false, null);
        return;
      }
      setShowFallback(true);
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  const stopRec = () => {
    if (!recordingRef.current || processingRef.current) return;
    recordingRef.current = false;
    setRecording(false);
    stopTick();
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - (startedAt.current || Date.now())) / 1000)
    );
    setSecs(elapsed);

    if (elapsed < 5) {
      void cancelMicRecording(audioRecorder);
      toast('That was a bit short. Try again for at least 5 seconds.');
      liveTextRef.current = '';
      setLiveText('');
      setSecs(0);
      setStatus('Tap to start');
      return;
    }

    void processRecording(elapsed);
  };

  const startRec = async () => {
    if (processingRef.current) return;
    setShowFallback(false);
    setTyped('');
    liveTextRef.current = '';
    setLiveText('');
    setStatus('Starting mic…');
    try {
      await startMicRecording(audioRecorder);
    } catch (err) {
      toast(toUserMessage(err, 'Could not start recording.'));
      setStatus('Tap to start');
      return;
    }
    recordingRef.current = true;
    setRecording(true);
    setStatus('Recording… tap to stop');
    startedAt.current = Date.now();
    setSecs(0);
    stopTick();
    tickRef.current = setInterval(() => {
      const s = Math.round((Date.now() - (startedAt.current || Date.now())) / 1000);
      setSecs(s);
      if (s >= maxSecsRef.current) stopRec();
    }, 250);
  };

  const toggleRec = () => {
    if (processingRef.current) return;
    if (recordingRef.current) stopRec();
    else void startRec();
  };

  const useSample = () => {
    stopTick();
    setRecording(false);
    const sample = SAMPLES[takeNum > 1 ? 2 : 1];
    finishTake(sample, Math.round((p?.s ?? 45) * 0.85), true);
  };

  if (!p) {
    return (
      <Screen>
        <Text style={styles.prompt}>Prompt not found</Text>
        <Button title="Back" onPress={() => router.replace('/(tabs)/studio')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable
          accessibilityLabel="Cancel"
          onPress={() =>
            baseline
              ? router.replace('/(onboarding)')
              : router.replace('/(tabs)/studio')
          }
          style={styles.close}
        >
          <Text style={styles.closeX}>×</Text>
        </Pressable>
        <K>
          Take {takeNum}
          {baseline ? ' · day 1' : ''}
        </K>
        <View style={{ width: 40 }} />
      </View>

      <Text style={styles.prompt}>{p.q}</Text>

      <View style={styles.panel}>
        <WaveformBars live={recording} />
        <Text style={styles.timer}>
          {fmtTime(secs)}{' '}
          <Text style={styles.timerMax}>/ {fmtTime(p.s)}</Text>
        </Text>
        <Pressable
          accessibilityLabel={recording ? 'Stop recording' : 'Start recording'}
          onPress={toggleRec}
          disabled={processing}
          style={[
            styles.recBtn,
            recording && styles.recPulse,
            processing && { opacity: 0.6 },
          ]}
        >
          {recording ? (
            <View style={styles.stopSquare} />
          ) : (
            <Icon name="mic" color={Brand.navy} size={32} strokeWidth={2.4} />
          )}
        </Pressable>
        <Text style={styles.status}>{status}</Text>
      </View>

      <Card>
        <K style={{ marginBottom: 8 }}>Transcript</K>
        <Text style={[styles.live, liveText ? { color: c.text } : null]}>
          {liveText ||
            (processing
              ? 'Turning your recording into text…'
              : 'Your words appear here after you stop.')}
        </Text>
        {!recording && !processing ? (
          <TextInput
            value={liveText}
            onChangeText={(v) => {
              liveTextRef.current = v;
              setLiveText(v);
            }}
            placeholder="Or type as you rehearse…"
            placeholderTextColor={c.soft}
            multiline
            style={styles.liveInput}
          />
        ) : null}
      </Card>

      {showFallback ? (
        <Card style={{ backgroundColor: c.tipBg, borderWidth: 0 }}>
          <Text style={styles.fallbackTitle}>
            We couldn’t transcribe that take.
          </Text>
          <Text style={styles.fallbackBody}>
            Type roughly what you said to get R.O.O.M. feedback.
          </Text>
          <TextInput
            value={typed}
            onChangeText={setTyped}
            placeholder="What you said…"
            placeholderTextColor={c.soft}
            multiline
            style={styles.typed}
          />
          <Button
            title="Get feedback"
            onPress={() => finishTake(typed, secs || Math.round(p.s * 0.8))}
            style={{ marginTop: 10 }}
          />
        </Card>
      ) : null}

      <View style={{ flex: 1 }} />
      <Button
        title="No microphone? Use a sample answer"
        variant="ghost"
        onPress={useSample}
        style={{ alignSelf: 'center' }}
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
    prompt: {
      fontSize: 22,
      fontFamily: Fonts.extraBold,
      letterSpacing: -0.6,
      lineHeight: 28,
      color: c.text,
    },
    panel: {
      backgroundColor: Brand.navy,
      borderRadius: 24,
      paddingVertical: 22,
      paddingHorizontal: 18,
      alignItems: 'center',
      gap: 14,
    },
    timer: {
      fontSize: 30,
      fontFamily: Fonts.bold,
      color: Brand.white,
      fontVariant: ['tabular-nums'],
    },
    timerMax: {
      fontSize: 16,
      color: Brand.darkMuted,
      fontFamily: Fonts.medium,
    },
    recBtn: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: Brand.coral,
      alignItems: 'center',
      justifyContent: 'center',
    },
    recPulse: {
      opacity: 0.92,
    },
    stopSquare: {
      width: 22,
      height: 22,
      borderRadius: 5,
      backgroundColor: Brand.navy,
    },
    status: {
      fontSize: 13,
      color: Brand.darkMuted,
      fontFamily: Fonts.regular,
    },
    live: {
      fontSize: 14.5,
      lineHeight: 22,
      minHeight: 44,
      color: c.muted,
      fontFamily: Fonts.regular,
    },
    liveInput: {
      marginTop: 8,
      fontSize: 14.5,
      fontFamily: Fonts.regular,
      color: c.text,
      minHeight: 40,
      padding: 0,
    },
    fallbackTitle: {
      fontFamily: Fonts.bold,
      color: c.tipFg,
      fontSize: 15,
    },
    fallbackBody: {
      fontSize: 14,
      marginTop: 4,
      color: c.text,
      fontFamily: Fonts.regular,
    },
    typed: {
      marginTop: 10,
      minHeight: 88,
      borderRadius: 12,
      backgroundColor: c.card,
      padding: 12,
      fontSize: 14,
      fontFamily: Fonts.regular,
      color: c.text,
      textAlignVertical: 'top',
    },
  });
}
