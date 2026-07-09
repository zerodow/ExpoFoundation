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
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

import { tabBarShapePaths } from './tab-bar-shape';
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
/** Diameter of the icon-only order button seated inside the bump. */
const CENTER_SIZE = 52;
/** How far the curved edge rises above the straight top edge. */
const BUMP_HEIGHT = 34;
/** Small margin so the accent stroke never clips at the canvas top. */
const BUMP_APEX_Y = 2;
/** Half of the bump opening along the straight edge. */
const BUMP_HALF_WIDTH = 56;
/** Button center sits slightly above the straight edge, inside the bump. */
const CENTER_LIFT = 2;
/** Height of the icon+label row below the curved edge. */
const CONTENT_HEIGHT = 54;

// Crisp, decisive motion: fast ease-out, no oscillation.
const SLIDE = { duration: 180, easing: Easing.out(Easing.cubic) } as const;
const MORPH = { duration: 160, easing: Easing.out(Easing.cubic) } as const;

/**
 * Custom bottom bar drawn as one SVG shape: the top border runs straight and
 * bends into a smooth bump hugging the center order button (icon only, no
 * label). A red indicator slides along the straight edge between side tabs;
 * when the center tab is active the indicator hands off to an accent stroke
 * along the bump curve. All motion runs on the UI thread (Reanimated).
 */
export function AnimatedTabBar({ state, descriptors, navigation }: AnimatedTabBarProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);

  const indicatorX = useSharedValue(0);
  const curveProgress = useSharedValue(0); // 0 = straight-edge indicator, 1 = bump stroke

  const centerIndex = state.routes.findIndex((r) => r.name === CENTER_ROUTE);
  const paddingBottom = Math.max(insets.bottom, spacing.sm);
  // The bar only claims the content strip in layout; the bump overflows
  // upward over the screen content so no reserved band shows behind it.
  const barHeight = CONTENT_HEIGHT + paddingBottom;
  const canvasHeight = BUMP_HEIGHT + barHeight;

  const slotWidth = state.routes.length > 0 ? barWidth / state.routes.length : 0;
  const bumpCenterX =
    centerIndex >= 0 ? slotWidth * centerIndex + slotWidth / 2 : barWidth / 2;

  const shape = tabBarShapePaths({
    width: barWidth,
    height: canvasHeight,
    lineY: BUMP_HEIGHT,
    centerX: bumpCenterX,
    apexY: BUMP_APEX_Y,
    halfWidth: BUMP_HALF_WIDTH,
  });

  useEffect(() => {
    if (barWidth === 0) return;
    const target = indicatorTarget(state.index, state.routes.length, barWidth, centerIndex);
    indicatorX.value = withTiming(target.centerX, SLIDE);
    curveProgress.value = withTiming(target.isCurve ? 1 : 0, MORPH);
  }, [state.index, state.routes.length, barWidth, centerIndex, indicatorX, curveProgress]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value - INDICATOR_WIDTH / 2 }],
    opacity: 1 - curveProgress.value,
  }));

  const bumpStrokeStyle = useAnimatedStyle(() => ({
    opacity: curveProgress.value,
  }));

  return (
    <View
      testID="tab-bar"
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={{ height: barHeight }}
      pointerEvents="box-none"
    >
      {/* Bar body: straight top edge bending into the bump around the center tab.
          The canvas overhangs the layout box so the bump floats over content. */}
      {barWidth > 0 && (
        <Svg
          width={barWidth}
          height={canvasHeight}
          style={[styles.canvas, { height: canvasHeight }]}
          pointerEvents="none"
        >
          <Path d={shape.background} fill={colors.surface} />
          <Path
            d={shape.topEdge}
            stroke={colors.border}
            strokeWidth={StyleSheet.hairlineWidth}
            fill="none"
          />
        </Svg>
      )}

      {/* Accent stroke along the bump — the center tab's "indicator". */}
      <Animated.View
        testID="tab-indicator-curve"
        pointerEvents="none"
        style={[styles.canvas, { height: canvasHeight }, bumpStrokeStyle]}
      >
        {barWidth > 0 && (
          <Svg width={barWidth} height={canvasHeight}>
            <Path
              d={shape.bump}
              stroke={colors.accent}
              strokeWidth={INDICATOR_HEIGHT}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        )}
      </Animated.View>

      {/* Sliding indicator hugging the straight edge (side tabs only). */}
      <Animated.View
        testID="tab-indicator"
        pointerEvents="none"
        style={[styles.indicatorBar, { backgroundColor: colors.accent }, indicatorStyle]}
      />

      <View style={[styles.row, { paddingBottom }]}>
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
              <View key={route.key} style={styles.centerSlot}>
                <Pressable
                  testID={`tab-${route.name}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isFocused }}
                  accessibilityLabel={label}
                  onPress={onPress}
                  hitSlop={8}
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
                    size={24}
                    color={isFocused ? '#ffffff' : colors.accent}
                  />
                </Pressable>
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
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    top: -BUMP_HEIGHT,
    left: 0,
    right: 0,
  },
  row: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingTop: 6,
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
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
  centerButton: {
    width: CENTER_SIZE,
    height: CENTER_SIZE,
    borderRadius: CENTER_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // Seat the circle inside the bump: its center lands slightly above the
    // straight edge (row top == straight edge line).
    marginTop: -(CENTER_SIZE / 2 + CENTER_LIFT),
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
});
