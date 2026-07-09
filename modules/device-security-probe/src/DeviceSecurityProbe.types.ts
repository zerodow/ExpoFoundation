/** Snapshot of device-level security posture, gathered natively. */
export interface SecuritySnapshot {
  /** Device has a passcode/biometric lock configured. */
  isDeviceSecure: boolean;
  /** Heuristic only — freeRASP owns authoritative emulator detection. */
  isEmulatorHint: boolean;
  osVersion: string;
}
