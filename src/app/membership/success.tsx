import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Sm } from '@/components/ui/Typography';
import { useThemeColors } from '@/hooks/use-theme';
import { subscriptionService } from '@/services/subscription';
import { pullRemoteStateIntoStore } from '@/services/sync';
import { useAppStore } from '@/store/app-store';

WebBrowser.maybeCompleteAuthSession();

export default function MembershipSuccessScreen() {
  const c = useThemeColors();
  const setMember = useAppStore((s) => s.setMember);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [message, setMessage] = useState('Confirming your membership…');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        for (let i = 0; i < 8; i++) {
          if (await subscriptionService.isActive()) break;
          if (cancelled) return;
          await new Promise((r) => setTimeout(r, 1000));
        }

        try {
          await pullRemoteStateIntoStore();
        } catch {
          // Checkout already finished; continue even if sync lags.
        }
        if (cancelled) return;

        setOnboarded(true);
        setMember(true);
        setMessage('Welcome back — opening your studio…');
        router.replace('/(tabs)/studio');
      } catch {
        // Still mark membership locally so the user is not stuck after paying.
        if (!cancelled) {
          setOnboarded(true);
          setMember(true);
          router.replace('/(tabs)/studio');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [setMember, setOnboarded]);

  return (
    <View style={[styles.wrap, { backgroundColor: c.ground }]}>
      <ActivityIndicator color={c.text} />
      <Sm style={{ marginTop: 12, color: c.muted }}>{message}</Sm>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
