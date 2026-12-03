import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { useAuth } from '@/providers/AuthProvider';
import { useAppStore } from '@/store/app-store';

export default function Index() {
  const { ready, configured, session } = useAuth();
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.onboarded);
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const member = useAppStore((s) => s.member);
  const editingSchedule = useAppStore((s) => s.editingSchedule);

  if (!hydrated || !ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: Brand.navy,
        }}
      >
        <ActivityIndicator color={Brand.blue2} size="large" />
      </View>
    );
  }

  // First launch: full 12-step onboarding tour
  if (!onboardingComplete) {
    return <Redirect href="/(onboarding)" />;
  }

  // Returning users without a session: auth screen (onboarding step 11)
  if (configured && !session) {
    return <Redirect href="/(onboarding)" />;
  }

  // Signed in but still need membership / schedule edit
  if (editingSchedule || !onboarded || !member) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(tabs)/studio" />;
}
