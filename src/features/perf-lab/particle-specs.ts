import { marketColors } from '@/core/theme/tokens';

import { mulberry32, pick } from './prng';
import type { ParticleSpec } from './particle';

const PALETTE = [
  marketColors.up,
  marketColors.down,
  marketColors.reference,
  marketColors.ceiling,
  marketColors.floor,
] as const;

/**
 * Build the spec for one particle. Seeded by index + dimensions only (NOT the
 * total count) so a given index always yields the same particle — this is what
 * lets the field change count without reshuffling the particles that remain.
 */
export function buildParticleSpec(index: number, width: number, height: number): ParticleSpec {
  const rand = mulberry32(index * 2654435761 + Math.round(width) * 31 + Math.round(height) + 1);
  const maxRadius = Math.min(width, height) / 2;
  const radiusFactor = 0.15 + rand() * 0.85;

  return {
    id: index,
    size: 8 + Math.floor(rand() * 14),
    color: pick(PALETTE, rand()),
    radiusX: maxRadius * radiusFactor,
    radiusY: maxRadius * radiusFactor * (0.5 + rand() * 0.7),
    speed: 0.3 + rand() * 1.6,
    phase: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 3,
    pulse: 0.5 + rand() * 2.5,
    vertical: 1 + Math.floor(rand() * 3),
  };
}

/**
 * A stable pool of {size} particle specs for the given dimensions. Rendering
 * pool.slice(0, count) keeps the surviving particles' object identities intact,
 * so lowering the count only unmounts the tail instead of re-rendering all.
 */
export function buildParticlePool(size: number, width: number, height: number): ParticleSpec[] {
  const pool: ParticleSpec[] = [];
  for (let i = 0; i < size; i += 1) pool.push(buildParticleSpec(i, width, height));
  return pool;
}
