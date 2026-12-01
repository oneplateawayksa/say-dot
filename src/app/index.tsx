import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { useAuth } from '@/providers/AuthProvider';
import { useAppStore } from '@/store/app-store';

export default function Index() {
  const { ready, configured, session } = useAuth();
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.onboarded);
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

  // When Supabase is configured, require a live session before the main app
  if (configured && !session) {
    return <Redirect href="/(onboarding)" />;
  }

  // Always show onboarding until both plan save + membership are done
  if (editingSchedule || !onboarded || !member) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(tabs)/studio" />;
}
