import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { H1, P, Sm } from '@/components/ui/Typography';
import { Brand, Fonts } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { noteIncomingUrl } from '@/lib/deep-links';
import { subscriptionService } from '@/services/subscription';
import { pullRemoteStateIntoStore } from '@/services/sync';
import { useAppStore } from '@/store/app-store';

WebBrowser.maybeCompleteAuthSession();

type Phase = 'confirming' | 'waiting' | 'opening';

const COPY: Record<Phase, { title: string; subtitle: string }> = {
  confirming: {
    title: 'Confirming membership',
    subtitle: 'Hang tight while we verify your payment.',
  },
  waiting: {
    title: 'Payment received',
    subtitle: 'Waiting for confirmation from Stripe…',
  },
  opening: {
    title: 'You’re in',
    subtitle: 'Opening your studio…',
  },
};

/** Soft payment-confirmed illustration for the success / pending screen. */
function PaymentConfirmArt({ accent, soft }: { accent: string; soft: string }) {
  return (
    <Svg width={148} height={148} viewBox="0 0 148 148" accessibilityElementsHidden>
      <Circle cx={74} cy={74} r={72} fill={soft} />
      <Circle cx={74} cy={74} r={56} fill="#FFFFFF" opacity={0.55} />

      {/* Card / receipt */}
      <Rect x={38} y={44} width={72} height={52} rx={12} fill="#FFFFFF" />
      <Rect
        x={38}
        y={44}
        width={72}
        height={52}
        rx={12}
        fill="none"
        stroke={accent}
        strokeWidth={2.2}
        opacity={0.35}
      />
      <Rect x={38} y={44} width={72} height={16} rx={12} fill={accent} opacity={0.18} />
      <Path
        d="M50 72h32M50 80h22"
        stroke={accent}
        strokeWidth={2.4}
        strokeLinecap="round"
        opacity={0.55}
      />

      {/* Check badge */}
      <Circle cx={98} cy={98} r={22} fill={Brand.teal} />
      <Circle cx={98} cy={98} r={22} fill="none" stroke="#FFFFFF" strokeWidth={3} />
      <Path
        d="M88 98l6.5 6.5 13-14"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function MembershipSuccessScreen() {
  const c = useThemeColors();
  const setMember = useAppStore((s) => s.setMember);
  const setOnboarded = useAppStore((s) => s.setOnboarded);
  const [phase, setPhase] = useState<Phase>('confirming');
  const finishing = useRef(false);

  const copy = useMemo(() => COPY[phase], [phase]);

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
          setPhase(i < 3 ? 'confirming' : 'waiting');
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
        setPhase('opening');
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
      <View style={styles.hero}>
        <PaymentConfirmArt accent={c.blue} soft={c.iconTile} />
        <H1 size={28} style={styles.title}>
          {copy.title}
        </H1>
        <P style={[styles.subtitle, { color: c.muted }]}>{copy.subtitle}</P>
      </View>

      <View style={styles.footer}>
        <ActivityIndicator color={c.iconBlue} />
        <Sm style={{ ...styles.footerHint, color: c.soft }}>This usually takes a few seconds</Sm>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  hero: {
    alignItems: 'center',
    maxWidth: 320,
  },
  title: {
    marginTop: 22,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 10,
    textAlign: 'center',
    fontSize: 15.5,
    lineHeight: 22,
    fontFamily: Fonts.regular,
  },
  footer: {
    position: 'absolute',
    bottom: 56,
    alignItems: 'center',
    gap: 12,
  },
  footerHint: {
    fontSize: 12.5,
  },
});
