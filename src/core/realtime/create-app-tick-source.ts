import type { CreateTickSource } from './tick-source';
import { createWsTickSource } from './ws-tick-source';

/**
 * Production wiring: WS endpoint from env. Dev default points at the local
 * mock server (`npm run mock:ws`).
 */
export function createAppTickSource(): CreateTickSource {
  const url = process.env.EXPO_PUBLIC_WS_URL;
  if (!url && !__DEV__) {
    // Never let a release build silently talk to localhost (review M7).
    throw new Error('EXPO_PUBLIC_WS_URL is required in production builds');
  }
  return (events) => createWsTickSource({ url: url ?? 'ws://localhost:8083', events });
}
