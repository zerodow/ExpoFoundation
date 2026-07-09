import { formatChangePercent, formatPrice, formatQuantity, formatVolume } from '../format';

describe('formatPrice', () => {
  it('formats with vi-VN grouping', () => {
    expect(formatPrice(23450)).toBe('23.450');
  });

  it('keeps up to 2 decimals', () => {
    expect(formatPrice(23.45)).toBe('23,45');
  });

  it('returns placeholder for non-finite input', () => {
    expect(formatPrice(NaN)).toBe('—');
    expect(formatPrice(Infinity)).toBe('—');
  });
});

describe('formatQuantity', () => {
  it('formats integers with grouping', () => {
    expect(formatQuantity(1500000)).toBe('1.500.000');
  });

  it('rejects negatives and non-finite', () => {
    expect(formatQuantity(-1)).toBe('—');
    expect(formatQuantity(NaN)).toBe('—');
  });
});

describe('formatChangePercent', () => {
  it('adds explicit plus sign for gains', () => {
    expect(formatChangePercent(1.254)).toBe('+1.25%');
  });

  it('keeps minus sign for losses', () => {
    expect(formatChangePercent(-0.8)).toBe('-0.80%');
  });

  it('formats zero without sign', () => {
    expect(formatChangePercent(0)).toBe('0.00%');
  });

  it('returns placeholder for non-finite input', () => {
    expect(formatChangePercent(NaN)).toBe('—');
  });
});

describe('formatVolume', () => {
  it('compacts millions', () => {
    expect(formatVolume(3_400_000)).toBe('3.4M');
  });

  it('compacts thousands', () => {
    expect(formatVolume(1_200)).toBe('1.2K');
  });

  it('keeps small values plain', () => {
    expect(formatVolume(950)).toBe('950');
  });

  it('rejects negatives and non-finite', () => {
    expect(formatVolume(-5)).toBe('—');
    expect(formatVolume(NaN)).toBe('—');
  });
});
