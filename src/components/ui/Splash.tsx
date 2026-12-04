import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';

import { Brand, Fonts } from '@/constants/theme';

const LOGO_SIZE = 64;
const DOT = LOGO_SIZE * 0.24;
const DOT_GAP = LOGO_SIZE * 0.04;
const INTRO_MS = 700;
const BEAT_MS = 1400;
const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);

/** Full-screen branded splash — matches the HTML “say.” pulse animation. */
export function Splash() {
  const reduceMotion = useReducedMotion();
  const logoOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const logoScale = useSharedValue(reduceMotion ? 1 : 0.92);
  const beatScale = useSharedValue(1);
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;

    logoOpacity.value = withTiming(1, { duration: INTRO_MS, easing: EASE_OUT });
    logoScale.value = withTiming(1, { duration: INTRO_MS, easing: EASE_OUT });

    beatScale.value = withDelay(
      INTRO_MS,
      withRepeat(
        withSequence(
          withTiming(1.28, {
            duration: BEAT_MS * 0.2,
            easing: Easing.inOut(Easing.ease),
            reduceMotion: ReduceMotion.System,
          }),
          withTiming(1, {
            duration: BEAT_MS * 0.2,
            easing: Easing.inOut(Easing.ease),
            reduceMotion: ReduceMotion.System,
          }),
          withTiming(1, {
            duration: BEAT_MS * 0.6,
            reduceMotion: ReduceMotion.System,
          })
        ),
        -1,
        false,
        undefined,
        ReduceMotion.System
      )
    );

    ringScale.value = withDelay(
      INTRO_MS,
      withRepeat(
        withSequence(
          withTiming(3.2, {
            duration: BEAT_MS * 0.7,
            easing: Easing.out(Easing.ease),
            reduceMotion: ReduceMotion.System,
          }),
          withTiming(3.2, {
            duration: BEAT_MS * 0.3,
            reduceMotion: ReduceMotion.System,
          })
        ),
        -1,
        false,
        undefined,
        ReduceMotion.System
      )
    );

    ringOpacity.value = withDelay(
      INTRO_MS,
      withRepeat(
        withSequence(
          withTiming(0.55, { duration: 0, reduceMotion: ReduceMotion.System }),
          withTiming(0, {
            duration: BEAT_MS * 0.7,
            easing: Easing.out(Easing.ease),
            reduceMotion: ReduceMotion.System,
          }),
          withTiming(0, {
            duration: BEAT_MS * 0.3,
            reduceMotion: ReduceMotion.System,
          })
        ),
        -1,
        false,
        undefined,
        ReduceMotion.System
      )
    );
  }, [reduceMotion, logoOpacity, logoScale, beatScale, ringScale, ringOpacity]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const beatStyle = useAnimatedStyle(() => ({
    transform: [{ scale: beatScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  return (
    <View
      style={styles.screen}
      accessibilityRole="image"
      accessibilityLabel="say."
    >
      <StatusBar style="light" />
      <Animated.View style={[styles.logo, logoStyle]}>
        <Text style={styles.word}>say</Text>
        <View style={styles.dotWrap}>
          <Animated.View style={[styles.ring, ringStyle]} />
          <Animated.View style={[styles.dot, beatStyle]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.navy,
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  word: {
    fontFamily: Fonts.extraBold,
    fontSize: LOGO_SIZE,
    lineHeight: LOGO_SIZE,
    letterSpacing: LOGO_SIZE * -0.06,
    color: Brand.white,
  },
  dotWrap: {
    width: DOT,
    height: DOT,
    marginLeft: DOT_GAP,
    alignItems: 'center',
    justifyContent: 'center',
    // Sit the circular mark on the text baseline like the HTML period.
    transform: [{ translateY: LOGO_SIZE * 0.02 }],
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: Brand.blue2,
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderRadius: DOT / 2,
    backgroundColor: Brand.blue2,
  },
});
