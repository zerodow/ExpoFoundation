import { useEffect, useState } from 'react';

/**
 * Sample the JS-thread frame rate via requestAnimationFrame. A stalling JS
 * thread (heavy renders, list work) drops this below 60 — the number to watch
 * while scrolling the large list.
 */
export function useJsFps(sampleMs = 500): number {
  const [fps, setFps] = useState(0);

  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let start = Date.now();

    const loop = () => {
      frames += 1;
      const elapsed = Date.now() - start;
      if (elapsed >= sampleMs) {
        setFps(Math.round((frames * 1000) / elapsed));
        frames = 0;
        start = Date.now();
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [sampleMs]);

  return fps;
}
