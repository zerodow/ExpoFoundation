import { useEffect } from 'react';
import {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/**
 * Flash-on-change animation. JS thread sets one shared value per flush;
 * the 300ms color decay runs entirely on the UI thread.
 */
export function usePriceFlash(last: number | undefined, flashColor: string) {
  const intensity = useSharedValue(0);

  useEffect(() => {
    if (last === undefined) return;
    intensity.value = 1;
    intensity.value = withTiming(0, { duration: 300 });
  }, [last, intensity]);

  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(intensity.value, [0, 1], ['transparent', flashColor]),
  }));
}
