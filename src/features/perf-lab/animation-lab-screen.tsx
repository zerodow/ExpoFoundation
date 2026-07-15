import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme/theme-provider';
import { Screen } from '@/shared/ui/screen';
import { ThemedText } from '@/shared/ui/themed-text';

import { ANIMATION_LAB } from './config';
import { ParticleCountControl } from './particle-count-control';
import { ParticleField } from './particle-field';
import { PerfHud } from './perf-hud';
import { useAnimationClock } from './use-animation-clock';
import { useJsFps } from './use-js-fps';
import { useScreenFocus } from './use-screen-focus';

/**
 * Complex-animation performance experiment: N particles orbiting, pulsing and
 * spinning, each recomputed every frame on the UI thread. Presets ramp the
 * count so you can watch UI FPS degrade against JS FPS staying flat. A link
 * pushes the combined screen (list + animation) while these particles keep
 * running underneath.
 */
export function AnimationLabScreen() {
  const { colors, spacing } = useTheme();
  const jsFps = useJsFps();
  // Pause the particles whenever this tab is not focused (covered by the
  // combined screen, or on another tab) so it stops loading the UI thread.
  const focused = useScreenFocus();
  const { clock, uiFps } = useAnimationClock(focused);
  const [count, setCount] = useState<number>(ANIMATION_LAB.defaultCount);

  return (
    <Screen padded={false} testID="screen-perf-anim">
      <View style={[styles.header, { paddingHorizontal: spacing.lg, borderBottomColor: colors.border }]}>
        <ThemedText variant="title">Animation phức tạp</ThemedText>
        <ThemedText variant="caption" secondary>
          {`${count} hạt chuyển động trên UI thread (Reanimated)`}
        </ThemedText>
      </View>

      <ParticleField count={count} clock={clock} style={styles.field} />

      <View style={[styles.controls, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}>
        <ParticleCountControl count={count} onChange={setCount} />
        <Pressable
          testID="open-combined-stress"
          onPress={() => router.push('/perf-combo')}
          style={[styles.link, { borderColor: colors.accent }]}
        >
          <Ionicons name="layers-outline" size={16} color={colors.accent} />
          <ThemedText variant="caption" style={[styles.linkText, { color: colors.accent }]}>
            Mở màn hình kết hợp (list + animation)
          </ThemedText>
        </Pressable>
        <Pressable
          testID="open-contention"
          onPress={() => router.push('/perf-contention')}
          style={[styles.link, { borderColor: colors.accent }]}
        >
          <Ionicons name="pulse-outline" size={16} color={colors.accent} />
          <ThemedText variant="caption" style={[styles.linkText, { color: colors.accent }]}>
            Mở test contention (API + render + animation)
          </ThemedText>
        </Pressable>
      </View>

      <PerfHud
        lines={[
          { label: 'UI', value: `${uiFps} fps` },
          { label: 'JS', value: `${jsFps} fps` },
          { label: 'Hạt', value: `${count}` },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 8,
    paddingBottom: 8,
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  field: {
    flex: 1,
  },
  controls: {
    paddingTop: 10,
    gap: 12,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
  linkText: {
    fontWeight: '600',
  },
});
