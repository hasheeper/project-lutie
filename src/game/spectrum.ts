import type { Points, Spectrum } from './core-types.ts';

export const EPS = 1e-6;
export const AXES = ['p', 'k', 'm'] as const;
export const ZERO = Object.freeze({ p: 0, k: 0, m: 0 });
export const totalPoints = ({ p, k, m }: Points) => p + k + m;
export const scalePoints = ({ p, k, m }: Points, scale: number): Points => ({ p: p * scale, k: k * scale, m: m * scale });
export const sumPoints = (a: Points, b: Points): Points => ({ p: a.p + b.p, k: a.k + b.k, m: a.m + b.m });

export function validPoints(value: unknown): value is Points {
  if (!value || typeof value !== 'object') return false;
  const points = value as Points;
  return AXES.every(axis => Number.isFinite(points[axis]) && points[axis] >= 0) && Number.isFinite(totalPoints(points));
}

export function clampPoints(points: Points, min: number, max: number): Points {
  const total = totalPoints(points);
  if (!total) return { p:min, k:0, m:0 };
  const target = Math.min(max, Math.max(min,total));
  // Normalize before scaling so even a finite subnormal model weight cannot overflow.
  const factor = target / total;
  if (!Number.isFinite(factor)) return { p:points.p/total*target, k:points.k/total*target, m:points.m/total*target };
  return scalePoints(points,factor);
}

export function spectrumOf(points: Points): Spectrum {
  const total = totalPoints(points);
  return { ...scalePoints(points, 1 / Math.max(100, total)), empty: Math.max(0, 100 - total) / 100 };
}

export function effectiveMask(spectrum: Spectrum) {
  return AXES.reduce((mask, axis, index) => mask | (spectrum[axis] + EPS >= 0.1 ? 1 << index : 0), 0);
}

export function dimensionCount(mask: number) {
  return Number(!!(mask & 1)) + Number(!!(mask & 2)) + Number(!!(mask & 4));
}

export function dominantAxis(points: Points) {
  return AXES.reduce((best, axis) => points[axis] > points[best] ? axis : best);
}

export const isMind = (spectrum: Spectrum) =>
  spectrum.m + EPS >= 0.25 && spectrum.m + EPS >= spectrum.p && spectrum.m + EPS >= spectrum.k;

export function reinforcementOf(spectrum: Spectrum, ordinary: number, connections: number, repeats: number) {
  const activity = 1 + 0.3 * Math.max(0, dimensionCount(effectiveMask(spectrum)) - 1) + spectrum.m;
  return (1 + ordinary + 1.5 * connections + repeats) * activity;
}
