import { useEffect, useState } from 'react';
import {
  runOnJS,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

interface AnimationClock {
  /** Milliseconds since the first frame — the shared time base for particles. */
  clock: SharedValue<number>;
  /** Measured UI-thread frame rate, refreshed ~2x/sec (frozen while paused). */
  uiFps: number;
}

/**
 * Drives a UI-thread millisecond clock from the frame loop and reports the real
 * UI-thread FPS. When `active` is false (screen off-screen) the loop is stopped:
 * the clock freezes, so every particle's animated style stops re-running and an
 * unfocused screen costs nothing per frame.
 */
export function useAnimationClock(active = true): AnimationClock {
  const clock = useSharedValue(0);
  const frames = useSharedValue(0);
  const lastReport = useSharedValue(0);
  const [uiFps, setUiFps] = useState(0);

  const frameCallback = useFrameCallback((frame) => {
    'worklet';
    clock.value = frame.timeSinceFirstFrame;
    frames.value += 1;
    const since = frame.timeSinceFirstFrame - lastReport.value;
    if (since >= 500) {
      runOnJS(setUiFps)(Math.round((frames.value * 1000) / since));
      frames.value = 0;
      lastReport.value = frame.timeSinceFirstFrame;
    }
  });

  useEffect(() => {
    frameCallback.setActive(active);
  }, [active, frameCallback]);

  return { clock, uiFps };
}
