import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { Splash } from '@/components/ui/Splash';
import { useAuth } from '@/providers/AuthProvider';
import { useAppStore } from '@/store/app-store';

/** Hold long enough for the logo intro + first beat to land. */
const SPLASH_MIN_MS = 1400;

export default function Index() {
  const { ready, configured, session } = useAuth();
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.onboarded);
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const member = useAppStore((s) => s.member);
  const editingSchedule = useAppStore((s) => s.editingSchedule);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), SPLASH_MIN_MS);
    return () => clearTimeout(t);
  }, []);

  if (!hydrated || !ready || !splashDone) {
    return <Splash />;
  }

  // First launch: full onboarding tour
  if (!onboardingComplete) {
    return <Redirect href="/(onboarding)" />;
  }

  // Returning users without a session: dedicated log-in screen
  if (configured && !session) {
    return <Redirect href="/(onboarding)" />;
  }

  // Signed in but still need membership / schedule edit
  if (editingSchedule || !onboarded || !member) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(tabs)/studio" />;
}
