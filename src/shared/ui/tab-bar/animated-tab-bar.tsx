import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

import { indicatorTarget } from './tab-indicator-geometry';

/**
 * Structural subset of React Navigation's BottomTabBarProps — expo-router
 * SDK 57 vendors its own React Navigation fork, so we type only the fields
 * this bar consumes instead of importing from a parallel package.
 */
interface TabRoute {
  key: string;
  name: string;
}

export interface AnimatedTabBarProps {
  state: { index: number; routes: TabRoute[] };
  descriptors: Record<string, { options?: { title?: string } } | undefined>;
  navigation: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => {
      defaultPrevented: boolean;
    };
    navigate: (name: string) => void;
  };
}

/** Route the floating center button belongs to. */
const CENTER_ROUTE = 'trade';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'home-outline',
  portfolio: 'pie-chart-outline',
  trade: 'swap-vertical',
  orders: 'receipt-outline',
  settings: 'person-outline',
};

const INDICATOR_WIDTH = 40;
const INDICATOR_HEIGHT = 3;
const CENTER_SIZE = 56;
const CURVE_SIZE = CENTER_SIZE + 14;

// Crisp, decisive motion: fast ease-out, no oscillation.
const SLIDE = { duration: 180, easing: Easing.out(Easing.cubic) } as const;
const MORPH = { duration: 160, easing: Easing.out(Easing.cubic) } as const;

/**
 * Custom bottom bar: red indicator slides along the top edge between tabs
 * and morphs into a curved notch when the floating center tab is active.
 * All motion runs on the UI thread (Reanimated shared values).
 */
export function AnimatedTabBar({ state, descriptors, navigation }: AnimatedTabBarProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);

  const indicatorX = useSharedValue(0);
  const curveProgress = useSharedValue(0); // 0 = straight bar, 1 = curve

  const centerIndex = state.routes.findIndex((r) => r.name === CENTER_ROUTE);

  useEffect(() => {
    if (barWidth === 0) return;
    const target = indicatorTarget(state.index, state.routes.length, barWidth, centerIndex);
    indicatorX.value = withTiming(target.centerX, SLIDE);
    curveProgress.value = withTiming(target.isCurve ? 1 : 0, MORPH);
  }, [state.index, state.routes.length, barWidth, centerIndex, indicatorX, curveProgress]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value - INDICATOR_WIDTH / 2 }],
    opacity: 1 - curveProgress.value,
  }));

  const curveStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: indicatorX.value - CURVE_SIZE / 2 },
      { translateY: (1 - curveProgress.value) * 8 },
    ],
    opacity: curveProgress.value,
  }));

  return (
    <View
      testID="tab-bar"
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {/* Sliding indicator: straight bar ↔ curved notch (crossfade + slide). */}
      <Animated.View
        testID="tab-indicator"
        pointerEvents="none"
        style={[styles.indicatorBar, { backgroundColor: colors.accent }, barStyle]}
      />
      <Animated.View
        testID="tab-indicator-curve"
        pointerEvents="none"
        style={[styles.indicatorCurve, { borderColor: colors.accent }, curveStyle]}
      />

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key] ?? {};
        const label = options?.title ?? route.name;
        const isFocused = state.index === index;
        const isCenter = route.name === CENTER_ROUTE;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        if (isCenter) {
          return (
            <View key={route.key} style={styles.slot}>
              <Pressable
                testID={`tab-${route.name}`}
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={label}
                onPress={onPress}
                style={[
                  styles.centerButton,
                  {
                    backgroundColor: isFocused ? colors.accent : colors.surface,
                    borderColor: isFocused ? colors.accent : colors.border,
                    shadowColor: colors.accent,
                  },
                ]}
              >
                <Ionicons
                  name={ICONS[route.name] ?? 'apps-outline'}
                  size={26}
                  color={isFocused ? '#ffffff' : colors.accent}
                />
              </Pressable>
              <ThemedText
                variant="caption"
                style={{ color: isFocused ? colors.accent : colors.textSecondary }}
              >
                {label}
              </ThemedText>
            </View>
          );
        }

        return (
          <Pressable
            key={route.key}
            testID={`tab-${route.name}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={label}
            onPress={onPress}
            style={styles.slot}
          >
            <Ionicons
              name={ICONS[route.name] ?? 'ellipse-outline'}
              size={22}
              color={isFocused ? colors.accent : colors.textSecondary}
            />
            <ThemedText
              variant="caption"
              style={{ color: isFocused ? colors.accent : colors.textSecondary }}
            >
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  indicatorBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: INDICATOR_WIDTH,
    height: INDICATOR_HEIGHT,
    borderBottomLeftRadius: INDICATOR_HEIGHT,
    borderBottomRightRadius: INDICATOR_HEIGHT,
  },
  indicatorCurve: {
    position: 'absolute',
    // Hugs the floating button: an open arc drawn by a top-only border.
    top: -CURVE_SIZE / 2 - 8,
    left: 0,
    width: CURVE_SIZE,
    height: CURVE_SIZE,
    borderRadius: CURVE_SIZE / 2,
    borderWidth: INDICATOR_HEIGHT,
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    backgroundColor: 'transparent',
  },
  centerButton: {
    width: CENTER_SIZE,
    height: CENTER_SIZE,
    borderRadius: CENTER_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -CENTER_SIZE / 2 - 6,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
