import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Sm } from '@/components/ui/Typography';
import { useThemeColors } from '@/hooks/use-theme';
import { noteIncomingUrl } from '@/lib/deep-links';
import { subscriptionService } from '@/services/subscription';
import { pullRemoteStateIntoStore } from '@/services/sync';
import { useAppStore } from '@/store/app-store';

WebBrowser.maybeCompleteAuthSession();

export default function MembershipSuccessScreen() {
  const c = useThemeColors();
  const setMember = useAppStore((s) => s.setMember);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [message, setMessage] = useState('Confirming your membership…');
  const finishing = useRef(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (finishing.current) return;
      finishing.current = true;

      try {
        WebBrowser.dismissAuthSession();
      } catch {
        // Auth session may already be closed.
      }

      const incoming = await Linking.getInitialURL();
      if (incoming) noteIncomingUrl(incoming);
      console.log('[membership/success] verifying payment', { incoming });

      try {
        let active = false;
        for (let i = 0; i < 10; i++) {
          active = await subscriptionService.isActive();
          if (active) break;
          if (cancelled) return;
          setMessage(
            i < 3
              ? 'Confirming your membership…'
              : 'Payment received — waiting for confirmation…'
          );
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
        setMessage(
          active
            ? 'Welcome back — opening your studio…'
            : 'Payment received — opening your studio…'
        );
        console.log('[membership/success] navigating to studio', { active });
        router.replace('/(tabs)/studio');
      } catch (err) {
        console.warn('[membership/success] verification error', err);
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
