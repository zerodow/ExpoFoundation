import { useStore } from 'zustand';

import type { ConnectionState } from '../tick-source';
import { useRealtime } from '../realtime-provider';

/** Live connection state for banners ("reconnecting…") and gating UI. */
export function useConnectionState(): ConnectionState {
  const { connectionStore } = useRealtime();
  return useStore(connectionStore, (slice) => slice.state);
}
