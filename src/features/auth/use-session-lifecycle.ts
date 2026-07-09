import { useEffect } from 'react';
import { AppState } from 'react-native';

import { shouldLockAfterBackground } from '@/core/security/session-gate';

import { useSessionStore } from './session-store';

/**
 * Locks an active session when the app spends longer than the threshold in
 * background. Mounted once in the root layout.
 */
export function useSessionLifecycle() {
  const lock = useSessionStore((s) => s.lock);
  const setBackgroundedAt = useSessionStore((s) => s.setBackgroundedAt);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const { status, backgroundedAt } = useSessionStore.getState();
      if (nextState === 'background' && status === 'active') {
        setBackgroundedAt(Date.now());
        return;
      }
      if (nextState === 'active' && status === 'active') {
        if (shouldLockAfterBackground(backgroundedAt, Date.now())) {
          lock();
        }
        setBackgroundedAt(null);
      }
    });
    return () => subscription.remove();
  }, [lock, setBackgroundedAt]);
}
