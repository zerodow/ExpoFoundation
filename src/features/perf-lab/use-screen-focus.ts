import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Whether this screen is currently focused. Returns false when it is covered by
 * a pushed screen or when another tab is active — the signal used to pause
 * off-screen animations so they stop burning the UI thread.
 */
export function useScreenFocus(): boolean {
  const [focused, setFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  return focused;
}
