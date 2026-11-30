import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Brand } from '@/constants/theme';
import { useAppStore } from '@/store/app-store';

export default function Index() {
  const hydrated = useAppStore((s) => s.hydrated);
  const onboarded = useAppStore((s) => s.onboarded);
  const member = useAppStore((s) => s.member);
  const editingSchedule = useAppStore((s) => s.editingSchedule);

  if (!hydrated) {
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

  // Always show onboarding until both plan save + membership are done
  if (editingSchedule || !onboarded || !member) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(tabs)/studio" />;
}
