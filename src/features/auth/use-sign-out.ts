import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';

import { sessionInvalidation } from '@/core/api/session-invalidation';
import { tokenManager } from '@/core/api/token-manager';
import { useOrdersStore } from '@/features/order/orders-store';

import { useSessionStore } from './session-store';

/**
 * Complete sign-out: wipes tokens (memory + Keychain/Keystore), the orders
 * store, the react-query cache, then flips session state. Logout must be
 * authoritative — no user data survives it (review finding C1).
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  const signOutState = useSessionStore((s) => s.signOut);

  return useCallback(async () => {
    await tokenManager.clear();
    useOrdersStore.getState().clear();
    queryClient.clear();
    signOutState();
  }, [queryClient, signOutState]);
}

/**
 * Wires refresh-failure/invalidated-storage teardown (review C2). Mounted
 * once in the root layout.
 */
export function useSessionInvalidationHandler() {
  const signOut = useSignOut();

  useEffect(
    () =>
      sessionInvalidation.register(() => {
        void signOut();
      }),
    [signOut],
  );
}
