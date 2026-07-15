import { useEffect, useRef } from 'react';

/**
 * Runs `onTick` every {intervalMs} while `active`. The callback is kept in a ref
 * and refreshed each render, so the interval always invokes the latest closure
 * (with current data) without restarting on every render.
 */
export function useTickEngine(onTick: () => void, active: boolean, intervalMs: number): void {
  const saved = useRef(onTick);
  useEffect(() => {
    saved.current = onTick;
  }, [onTick]);

  useEffect(() => {
    if (!active || intervalMs <= 0) return;
    const timer = setInterval(() => saved.current(), intervalMs);
    return () => clearInterval(timer);
  }, [active, intervalMs]);
}
