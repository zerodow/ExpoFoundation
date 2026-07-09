/**
 * Market number formatters. Singleton Intl instances — creating them per call
 * is a known hot-path cost on price boards.
 */

const priceFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const quantityFormatter = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 0,
});

/** VN convention: prices quoted in thousands of VND with 2 decimals max. */
export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return priceFormatter.format(value);
}

export function formatQuantity(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '—';
  return quantityFormatter.format(value);
}

/** Signed percent with 2 decimals: +1.25% / -0.80% / 0.00% */
export function formatChangePercent(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

/** Compact volume: 1.2K / 3.4M — board columns are narrow. */
export function formatVolume(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '—';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return quantityFormatter.format(value);
}
