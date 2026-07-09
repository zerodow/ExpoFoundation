/**
 * Typed security event bus. RASP callbacks, integrity checks and the device
 * probe all publish here; consumers (logging, Sentry breadcrumbs, policy
 * enforcement) subscribe without coupling to the producers.
 */

export type ThreatType =
  | 'privilegedAccess' // root / jailbreak
  | 'debug'
  | 'simulator'
  | 'appIntegrity' // tampered signature / repack
  | 'unofficialStore'
  | 'hooks' // Frida & friends
  | 'deviceBinding'
  | 'obfuscationIssues'
  | 'devMode'
  | 'passcode'
  | 'screenshot'
  | 'screenRecording';

export interface SecurityEvent {
  threat: ThreatType;
  detail?: string;
  ts: number;
}

type Listener = (event: SecurityEvent) => void;

const listeners = new Set<Listener>();

export const securityEvents = {
  publish(threat: ThreatType, detail?: string): void {
    const event: SecurityEvent = { threat, detail, ts: Date.now() };
    for (const listener of listeners) listener(event);
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** Test helper. */
  listenerCount(): number {
    return listeners.size;
  },
};
