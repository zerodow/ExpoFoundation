import type { CreateTickSource } from './tick-source';
import { createWsTickSource } from './ws-tick-source';

/**
 * Production wiring: WS endpoint from env. Dev default points at the local
 * mock server (`npm run mock:ws`).
 */
export function createAppTickSource(): CreateTickSource {
  const url = process.env.EXPO_PUBLIC_WS_URL ?? 'ws://localhost:8081';
  return (events) => createWsTickSource({ url, events });
}
