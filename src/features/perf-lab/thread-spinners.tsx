import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/core/theme/theme-provider';
import { ThemedText } from '@/shared/ui/themed-text';

const ICON = 'aperture' as const;
const ICON_SIZE = 40;

/**
 * UI-thread spinner: rotation derived from the shared clock every frame on the
 * UI thread. Keeps spinning even while the JS thread is blocked — the whole
 * point of running animation off the JS thread (Reanimated).
 */
export function UiSpinner({ clock }: { clock: SharedValue<number> }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(clock.value / 1000) * 120}deg` }],
  }));

  return (
    <View style={styles.cell}>
      <Animated.View style={style}>
        <Ionicons name={ICON} size={ICON_SIZE} color={colors.accent} />
      </Animated.View>
      <ThemedText variant="caption" secondary>
        UI thread
      </ThemedText>
    </View>
  );
}

/**
 * JS-thread spinner: rotation advanced by requestAnimationFrame + setState on
 * the JS thread. Freezes whenever the JS thread is busy (e.g. parsing an API
 * payload) because its frame callback cannot fire. Isolated in its own
 * component so its per-frame re-render never touches the surrounding screen.
 */
export function JsSpinner() {
  const { colors } = useTheme();
  const [angle, setAngle] = useState(0);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      setAngle((a) => (a + 4) % 360);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <View style={styles.cell}>
      <View style={{ transform: [{ rotate: `${angle}deg` }] }}>
        <Ionicons name={ICON} size={ICON_SIZE} color={colors.textSecondary} />
      </View>
      <ThemedText variant="caption" secondary>
        JS thread
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
});
