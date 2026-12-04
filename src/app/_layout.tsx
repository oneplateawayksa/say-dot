import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';

import { ToastProvider } from '@/components/ui/Toast';
import { useThemeColors } from '@/hooks/use-theme';
import { applyAppearance } from '@/lib/appearance';
import { AuthProvider } from '@/providers/AuthProvider';
import { useAppStore } from '@/store/app-store';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 400, fade: true });

function RootNavigator() {
  const c = useThemeColors();
  const hydrated = useAppStore((s) => s.hydrated);
  const appearance = useAppStore((s) => s.settings.appearance) ?? 'Light';

  useEffect(() => {
    if (!hydrated) return;
    applyAppearance(appearance);
    void SystemUI.setBackgroundColorAsync(c.ground);
  }, [hydrated, appearance, c.ground]);

  return (
    <>
      <StatusBar style={c.statusBar} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.ground },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="prepare" />
        <Stack.Screen name="record" />
        <Stack.Screen name="feedback" />
        <Stack.Screen name="compare" />
        <Stack.Screen name="plan" />
        <Stack.Screen name="focus" />
        <Stack.Screen name="own" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="report" />
        <Stack.Screen name="tour" />
        <Stack.Screen name="membership" />
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="docs/[slug]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    // Drop pre-v4 persist keys only (current key sayitwell.v4 is kept)
    AsyncStorage.multiRemove([
      'sayitwell.v1',
      'sayitwell.v2',
      'sayitwell.v3',
    ]).catch(() => {});
  }, []);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <AuthProvider>
      <ToastProvider>
        <RootNavigator />
      </ToastProvider>
    </AuthProvider>
  );
}
