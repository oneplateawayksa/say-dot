import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, Sm } from '@/components/ui/Typography';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { subscriptionService } from '@/services/subscription';
import { useAppStore } from '@/store/app-store';

export default function MembershipScreen() {
  const c = useThemeColors();
  const styles = makeStyles(c);
  const { toast } = useToast();
  const member = useAppStore((s) => s.member);
  const plan = useAppStore((s) => s.membershipPlan);
  const setMembershipPlan = useAppStore((s) => s.setMembershipPlan);
  const setMember = useAppStore((s) => s.setMember);
  const setOnboarded = useAppStore((s) => s.setOnboarded);

  return (
    <Screen>
      <View style={styles.top}>
        <Button
          title="← Back"
          variant="ghost"
          onPress={() => router.back()}
          style={{ paddingHorizontal: 0, minHeight: 40 }}
        />
      </View>
      <H1>Choose how you practise.</H1>
      <Card style={{ gap: 9 }}>
        {[
          'Unlimited prompts and practice',
          'R.O.O.M. feedback on every take',
          'Take 2 and compare',
          'Progress tracking and streaks',
        ].map((t) => (
          <Text key={t} style={{ fontSize: 14.5, color: c.text }}>
            ✓  {t}
          </Text>
        ))}
      </Card>

      {!member ? (
        <>
          <Pressable
            onPress={() => setMembershipPlan('year')}
            style={[styles.opt, plan === 'year' && styles.optOn]}
          >
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Best value</Text>
            </View>
            <View style={styles.optRow}>
              <Text style={styles.optTitle}>Yearly</Text>
              <Text style={styles.optPrice}>£69.99</Text>
            </View>
            <Sm>£5.83 a month · 3-day free trial</Sm>
          </Pressable>
          <Pressable
            onPress={() => setMembershipPlan('month')}
            style={[styles.opt, plan === 'month' && styles.optOn]}
          >
            <View style={styles.optRow}>
              <Text style={styles.optTitle}>Monthly</Text>
              <Text style={styles.optPrice}>£7.99</Text>
            </View>
            <Sm>Billed monthly · cancel anytime</Sm>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Button
            title={
              plan === 'year'
                ? 'Start my 3-day free trial'
                : 'Subscribe for £7.99 a month'
            }
            onPress={async () => {
              await subscriptionService.startTrialOrSubscribe(plan);
              setOnboarded(true);
              setMember(true);
              toast('Welcome to Say It Well');
              router.replace('/(tabs)/studio');
            }}
          />
          <Sm style={{ textAlign: 'center', fontSize: 11.5 }}>
            Prototype preview: no payment is taken.
          </Sm>
          <Button
            title="Restore purchases"
            variant="ghost"
            onPress={() =>
              toast('Restore purchases (connects to the App Store in the real app)')
            }
            style={{ alignSelf: 'center' }}
          />
        </>
      ) : (
        <Card style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: Fonts.bold, color: c.text }}>
            Your membership is active.
          </Text>
          <Sm style={{ marginTop: 4 }}>
            Manage or cancel it in your App Store settings.
          </Sm>
          <Button
            title="Lapse membership (dev)"
            variant="ghost"
            onPress={() => {
              setMember(false);
              toast('Membership lapsed — recording locked.');
              router.replace('/membership');
            }}
            style={{ marginTop: 12 }}
          />
        </Card>
      )}
    </Screen>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    top: { flexDirection: 'row' },
    opt: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      padding: 16,
    },
    optOn: { borderColor: Brand.blue, borderWidth: 2 },
    optRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
    },
    optTitle: { fontFamily: Fonts.bold, fontSize: 17, color: c.text },
    optPrice: { fontFamily: Fonts.bold, fontSize: 20, color: c.text },
    badge: {
      position: 'absolute',
      top: -13,
      right: 14,
      backgroundColor: Brand.coral,
      borderRadius: 99,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    badgeText: {
      fontFamily: Fonts.extraBold,
      fontSize: 12,
      color: Brand.navy,
    },
  });
}
