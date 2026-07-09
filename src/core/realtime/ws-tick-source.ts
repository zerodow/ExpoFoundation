import { serverMessageSchema } from '@/core/api/contracts/ws-envelope';

import { computeBackoffDelay, type BackoffOptions } from './backoff';
import type { ConnectionState, TickSource, TickSourceEvents } from './tick-source';

/** Minimal WebSocket surface — satisfied by RN's global and by test fakes. */
export interface WebSocketLike {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
}

export interface WsTickSourceOptions {
  url: string;
  events: TickSourceEvents;
  pingIntervalMs?: number;
  /** Consecutive unanswered pings before the link counts as dead. */
  maxMissedPongs?: number;
  backoff?: BackoffOptions;
  /** Injectable for tests; defaults to the platform WebSocket. */
  createWebSocket?: (url: string) => WebSocketLike;
}

const OPEN = 1;

/**
 * Production TickSource over WebSocket: state machine
 * idle → connecting → open → (degraded → reconnect) | closed.
 * Outbound frames queue while connecting and drop on close — the
 * SubscriptionManager replays the active set on every (re)open.
 */
export function createWsTickSource({
  url,
  events,
  pingIntervalMs = 15_000,
  maxMissedPongs = 2,
  backoff,
  createWebSocket = (u) => new WebSocket(u) as unknown as WebSocketLike,
}: WsTickSourceOptions): TickSource {
  let ws: WebSocketLike | undefined;
  let state: ConnectionState = 'idle';
  let attempt = 0;
  let missedPongs = 0;
  let intentionalClose = false;
  let queue: string[] = [];
  let pingTimer: ReturnType<typeof setInterval> | undefined;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

  function setState(next: ConnectionState): void {
    if (state === next) return;
    state = next;
    events.onStateChange(next);
  }

  function sendRaw(data: string): void {
    if (ws && ws.readyState === OPEN) {
      ws.send(data);
    } else if (state === 'connecting') {
      queue.push(data);
    }
    // Not connected and not connecting → drop; resubscribe happens on open.
  }

  function stopPing(): void {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = undefined;
    }
  }

  function startPing(): void {
    stopPing();
    missedPongs = 0;
    pingTimer = setInterval(() => {
      missedPongs += 1;
      if (missedPongs > maxMissedPongs) {
        // Link is dead even though TCP hasn't noticed. Force the cycle.
        setState('degraded');
        ws?.close();
        return;
      }
      sendRaw(JSON.stringify({ type: 'ping', ts: Date.now() }));
    }, pingIntervalMs);
  }

  function scheduleReconnect(): void {
    const delay = computeBackoffDelay(attempt, backoff);
    attempt += 1;
    reconnectTimer = setTimeout(() => {
      openSocket();
    }, delay);
  }

  function openSocket(): void {
    setState('connecting');
    ws = createWebSocket(url);

    ws.onopen = () => {
      attempt = 0;
      setState('open');
      const pending = queue;
      queue = [];
      for (const frame of pending) sendRaw(frame);
      startPing();
    };

    ws.onmessage = (event) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(event.data));
      } catch {
        return; // Never let a malformed frame take the pipeline down.
      }
      const msg = serverMessageSchema.safeParse(parsed);
      if (!msg.success) return;

      switch (msg.data.type) {
        case 'tick':
          events.onQuote(msg.data.payload);
          break;
        case 'orderUpdate':
          events.onOrderUpdate(msg.data.payload);
          break;
        case 'pong':
          missedPongs = 0;
          break;
      }
    };

    ws.onerror = () => {
      // onclose always follows onerror; reconnect handled there.
    };

    ws.onclose = () => {
      stopPing();
      queue = [];
      if (intentionalClose) {
        setState('closed');
        return;
      }
      setState('connecting');
      scheduleReconnect();
    };
  }

  return {
    connect(): void {
      if (state === 'connecting' || state === 'open') return;
      intentionalClose = false;
      attempt = 0;
      openSocket();
    },

    disconnect(): void {
      intentionalClose = true;
      stopPing();
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
      }
      queue = [];
      if (ws) {
        ws.close();
      } else {
        setState('closed');
      }
    },

    subscribe(tickers: string[]): void {
      if (tickers.length === 0) return;
      sendRaw(JSON.stringify({ type: 'subscribe', payload: { tickers } }));
    },

    unsubscribe(tickers: string[]): void {
      if (tickers.length === 0) return;
      sendRaw(JSON.stringify({ type: 'unsubscribe', payload: { tickers } }));
    },

    send(payload: unknown): void {
      sendRaw(JSON.stringify(payload));
    },
  };
}
