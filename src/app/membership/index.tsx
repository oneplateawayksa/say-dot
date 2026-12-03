import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { H1, Sm } from '@/components/ui/Typography';
import { Brand, Fonts, type ThemeColors } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/errors';
import { subscriptionService } from '@/services/subscription';
import { pullRemoteStateIntoStore } from '@/services/sync';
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
              try {
                const result = await subscriptionService.startTrialOrSubscribe(plan);
                await pullRemoteStateIntoStore();
                setOnboarded(true);
                setMember(true);
                toast(
                  result.pending
                    ? 'Payment received — activating membership…'
                    : 'Welcome to Say It Well'
                );
                router.replace('/(tabs)/studio');
              } catch (err) {
                toast(toUserMessage(err, 'Checkout failed'));
              }
            }}
          />
          <Sm style={{ textAlign: 'center', fontSize: 11.5 }}>
            Secure Stripe checkout. Cancel anytime from Manage membership.
          </Sm>
          <Button
            title="Restore purchases"
            variant="ghost"
            onPress={async () => {
              try {
                const result = await subscriptionService.restore();
                await pullRemoteStateIntoStore();
                if (result.active) {
                  setOnboarded(true);
                  setMember(true);
                  toast('Membership restored');
                  router.replace('/(tabs)/studio');
                } else {
                  toast('No active membership found');
                }
              } catch (err) {
                toast(toUserMessage(err, 'Could not restore'));
              }
            }}
            style={{ alignSelf: 'center' }}
          />
        </>
      ) : (
        <Card style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: Fonts.bold, color: c.text }}>
            Your membership is active.
          </Text>
          <Sm style={{ marginTop: 4 }}>
            Manage or cancel it in the Stripe billing portal.
          </Sm>
          <Button
            title="Manage membership"
            variant="soft"
            onPress={async () => {
              try {
                await subscriptionService.openBillingPortal();
              } catch (err) {
                toast(toUserMessage(err, 'Could not open billing portal'));
              }
            }}
            style={{ marginTop: 12 }}
          />
          <Button
            title="Refresh status"
            variant="ghost"
            onPress={async () => {
              try {
                const result = await subscriptionService.restore();
                await pullRemoteStateIntoStore();
                setMember(result.active);
                toast(
                  result.active
                    ? 'Membership is active'
                    : 'No active membership'
                );
                if (!result.active) router.replace('/membership');
              } catch (err) {
                toast(toUserMessage(err, 'Could not refresh membership'));
              }
            }}
            style={{ marginTop: 4 }}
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
