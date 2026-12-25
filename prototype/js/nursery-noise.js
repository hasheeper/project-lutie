// Fixed material coordinates keep inclusions and reflections in place on resize.
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const field = Float32Array.from({ length: 64 * 64 }, seeded(501));
export function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const row = (iy & 63) * 64, next = ((iy + 1) & 63) * 64;
  const a = ix & 63, b = (ix + 1) & 63;
  const u = x - ix, v = y - iy;
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (field[row + a] * (1 - s) + field[row + b] * s) * (1 - t)
    + (field[next + a] * (1 - s) + field[next + b] * s) * t;
}
