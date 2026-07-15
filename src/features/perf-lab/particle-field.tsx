import { useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { ANIMATION_LAB } from './config';
import { Particle } from './particle';
import { buildParticlePool } from './particle-specs';

/** Pool size covers the largest preset so any count is a slice of one pool. */
const POOL_SIZE = Math.max(...ANIMATION_LAB.presets);

interface ParticleFieldProps {
  count: number;
  clock: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
}

/**
 * A self-measuring container that renders {count} particles orbiting its
 * centre, all driven by the shared {clock}. The specs come from a stable pool
 * (rebuilt only when the container resizes), so changing {count} just unmounts
 * or reveals the tail — the surviving particles never re-render. Reused by the
 * animation tab and the combined-stress screen.
 */
export function ParticleField({ count, clock, style }: ParticleFieldProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const pool = useMemo(
    () => (size.width > 0 && size.height > 0 ? buildParticlePool(POOL_SIZE, size.width, size.height) : []),
    [size.width, size.height],
  );
  const specs = useMemo(() => pool.slice(0, count), [pool, count]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  };

  return (
    <View testID="particle-field" style={[styles.field, style]} onLayout={onLayout}>
      {specs.map((spec) => (
        <Particle
          key={spec.id}
          spec={spec}
          clock={clock}
          centerX={size.width / 2}
          centerY={size.height / 2}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    overflow: 'hidden',
  },
});
