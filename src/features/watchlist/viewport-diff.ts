/**
 * Pure viewport diff — extracted from the screen so subscription logic is
 * unit-testable without FlashList viewability simulation.
 */
export interface ViewportDiff {
  entered: string[];
  exited: string[];
}

export function diffViewport(previous: Set<string>, visible: string[]): ViewportDiff {
  const next = new Set(visible);
  const entered = visible.filter((t) => !previous.has(t));
  const exited = [...previous].filter((t) => !next.has(t));
  return { entered, exited };
}
