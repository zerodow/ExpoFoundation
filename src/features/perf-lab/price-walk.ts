/** Random-walk a price one step, bounded to ±15% of a reference price. */
export function nextPrice(reference: number, previous: number): number {
  const drifted = previous * (1 + (Math.random() - 0.5) * 0.01);
  const bounded = Math.min(reference * 1.15, Math.max(reference * 0.85, drifted));
  return Math.round(bounded * 100) / 100;
}
