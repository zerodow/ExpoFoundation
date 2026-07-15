import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/** Static per-particle traits; motion is derived from these plus the clock. */
export interface ParticleSpec {
  id: number;
  size: number;
  color: string;
  radiusX: number;
  radiusY: number;
  speed: number;
  phase: number;
  spin: number;
  pulse: number;
  vertical: number;
}

interface ParticleProps {
  spec: ParticleSpec;
  clock: SharedValue<number>;
  centerX: number;
  centerY: number;
}

/**
 * One animated node. Its whole transform (orbit, pulse, spin) is recomputed on
 * the UI thread every frame from the shared clock — mounting many of these is
 * the animation stress test.
 */
export const Particle = memo(function Particle({ spec, clock, centerX, centerY }: ParticleProps) {
  const style = useAnimatedStyle(() => {
    const t = clock.value / 1000;
    const angle = t * spec.speed + spec.phase;
    const x = centerX + Math.cos(angle) * spec.radiusX - spec.size / 2;
    const y = centerY + Math.sin(angle * spec.vertical) * spec.radiusY - spec.size / 2;
    const scale = 0.6 + 0.4 * Math.sin(t * spec.pulse + spec.phase);
    return {
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${t * spec.spin}rad` },
        { scale },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.node,
        { width: spec.size, height: spec.size, borderRadius: spec.size / 2, backgroundColor: spec.color },
        style,
      ]}
    />
  );
});

const styles = StyleSheet.create({
  node: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
