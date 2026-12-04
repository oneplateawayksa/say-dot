import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Brand, Fonts, FontSize } from '@/constants/theme';
import { useThemeColors } from '@/hooks/use-theme';
import { dailyPrompt, weakRetakeTarget } from '@/lib/daily';
import { useAppStore } from '@/store/app-store';

const TAB_META: Record<string, { label: string; icon: IconName }> = {
  studio: { label: 'Studio', icon: 'home' },
  prompts: { label: 'Prompts', icon: 'list' },
  progress: { label: 'Progress', icon: 'chart' },
  profile: { label: 'Profile', icon: 'user' },
};

const BAR_HEIGHT = 64;
const FAB_SIZE = 58;
const NOTCH = 34;

export function BottomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const c = useThemeColors();
  const goals = useAppStore((s) => s.goals);
  const takes = useAppStore((s) => s.takes);
  const shuffle = useAppStore((s) => s.shuffle);
  const ownPrompts = useAppStore((s) => s.ownPrompts);
  const bottomPad = Math.max(insets.bottom, 10);
  const totalHeight = BAR_HEIGHT + bottomPad;

  const tabs = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options as {
      href?: string | null;
      hidden?: boolean;
    };
    if (options?.href === null || options?.hidden) return false;
    return Boolean(TAB_META[route.name]);
  });

  function startPractice() {
    const weak = weakRetakeTarget(takes);
    if (weak) {
      router.push({
        pathname: '/prepare',
        params: { pid: weak.pid, take: '2', guide: '1' },
      });
      return;
    }
    const prompt = dailyPrompt(goals, takes, shuffle, ownPrompts);
    router.push(`/prepare?pid=${prompt.id}`);
  }

  return (
    <View style={{ height: totalHeight, backgroundColor: 'transparent' }}>
      <View style={[styles.bar, { height: totalHeight }]}>
        <Svg
          width="100%"
          height={totalHeight}
          viewBox={`0 0 390 ${totalHeight}`}
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Path
            d={[
              'M0 1',
              'H152',
              `C166 1 167 ${NOTCH} 195 ${NOTCH}`,
              `C223 ${NOTCH} 224 1 238 1`,
              'H390',
              `V${totalHeight}`,
              'H0',
              'Z',
            ].join(' ')}
            fill={c.card}
          />
          <Path
            d={[
              'M0 1',
              'H152',
              `C166 1 167 ${NOTCH} 195 ${NOTCH}`,
              `C223 ${NOTCH} 224 1 238 1`,
              'H390',
            ].join(' ')}
            stroke={c.line}
            strokeWidth={1}
            fill="none"
          />
        </Svg>

        <View style={[styles.row, { height: BAR_HEIGHT }]}>
          {tabs.map((route, index) => {
            const meta = TAB_META[route.name];
            const focused = state.routes[state.index]?.key === route.key;
            const color = focused ? c.text : c.soft;
            const label = meta.label;

            return (
              <View key={route.key} style={styles.slot}>
                {index === 2 ? <View style={styles.centerGap} /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={focused ? { selected: true } : {}}
                  accessibilityLabel={label}
                  onPress={() => {
                    const event = emitter.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!focused && !event.defaultPrevented) {
                      navigateToTab(route.key);
                    }
                  }}
                  style={styles.tab}
                >
                  <Icon name={meta.icon} color={color} size={22} />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.label,
                      {
                        color,
                        fontFamily: focused ? Fonts.bold : Fonts.semiBold,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
                {index === 1 ? <View style={styles.centerGap} /> : null}
              </View>
            );
          })}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Start practice"
        onPress={startPractice}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: Brand.blue,
            top: -FAB_SIZE / 2 + 8,
            opacity: pressed ? 0.92 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
        ]}
      >
        <Icon name="mic" color={Brand.white} size={26} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    overflow: 'visible',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    paddingTop: 6,
  },
  slot: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  centerGap: {
    width: 36,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 4,
  },
  label: {
    fontSize: FontSize.xs,
    letterSpacing: 0.1,
  },
  fab: {
    position: 'absolute',
    left: '50%',
    marginLeft: -FAB_SIZE / 2,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Brand.blue,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 2,
  },
});
