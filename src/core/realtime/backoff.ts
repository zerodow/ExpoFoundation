export interface BackoffOptions {
  baseMs?: number;
  maxMs?: number;
  /** 0..1 — fraction of the delay randomized to avoid thundering herds. */
  jitterRatio?: number;
  /** Injectable for deterministic tests. */
  random?: () => number;
}

/** Exponential backoff with jitter: base·2^attempt capped at max, ±jitter. */
export function computeBackoffDelay(attempt: number, options: BackoffOptions = {}): number {
  const { baseMs = 500, maxMs = 30_000, jitterRatio = 0.2, random = Math.random } = options;
  const exp = Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt));
  const jitter = exp * jitterRatio * (random() * 2 - 1);
  return Math.max(0, Math.round(exp + jitter));
}
