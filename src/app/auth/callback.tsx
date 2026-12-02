import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Sm } from '@/components/ui/Typography';
import { useThemeColors } from '@/hooks/use-theme';
import { completeAuthFromUrl } from '@/lib/auth-callback';
import { AppError } from '@/lib/errors';

WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const url = Linking.useURL();
  const c = useThemeColors();
  const [message, setMessage] = useState('Finishing sign-in…');

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const incoming = url ?? (await Linking.getInitialURL());
      if (!incoming || cancelled) return;
      try {
        const session = await completeAuthFromUrl(incoming);
        if (cancelled) return;
        if (session) {
          router.replace('/');
          return;
        }
        setMessage('This sign-in link did not include a session.');
      } catch (err: unknown) {
        if (cancelled) return;
        setMessage(
          err instanceof AppError || err instanceof Error
            ? err.message
            : 'Could not finish sign-in'
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url]);

  const failed = message !== 'Finishing sign-in…';

  return (
    <View style={[styles.wrap, { backgroundColor: c.ground }]}>
      {failed ? null : <ActivityIndicator color={c.text} />}
      <Sm style={{ marginTop: 12, color: c.muted, textAlign: 'center' }}>{message}</Sm>
      {failed ? (
        <Button
          title="Back"
          variant="ghost"
          onPress={() => router.replace('/')}
          style={{ marginTop: 16 }}
        />
      ) : null}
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
