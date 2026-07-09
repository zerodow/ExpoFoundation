import type { Quote } from '@/core/api/contracts/market';
import type { Order } from '@/core/api/contracts/order';

export type ConnectionState = 'idle' | 'connecting' | 'open' | 'degraded' | 'closed';

/** Callbacks a TickSource drives. Wired once by the RealtimeProvider. */
export interface TickSourceEvents {
  onQuote: (quote: Quote) => void;
  onOrderUpdate: (order: Order) => void;
  onStateChange: (state: ConnectionState) => void;
}

/**
 * Transport abstraction — the only seam between the app and the backend
 * protocol. Mock server and internal backend are just different
 * implementations; nothing above this interface may know about WebSocket.
 */
export interface TickSource {
  connect(): void;
  /** Intentional shutdown — no reconnect afterwards. */
  disconnect(): void;
  subscribe(tickers: string[]): void;
  unsubscribe(tickers: string[]): void;
  /**
   * Direct write — NEVER queued. Returns false when the link is not open so
   * callers (e.g. order placement) can refuse instead of silently deferring.
   */
  send(payload: unknown): boolean;
}

export type CreateTickSource = (events: TickSourceEvents) => TickSource;
