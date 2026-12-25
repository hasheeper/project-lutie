import { noise } from './nursery-noise.js';

const clamp = x => Math.max(0, Math.min(1, x));
const { sqrt, exp } = Math;

// The eye is below the waterline, so the nearer edge projects above the far one.
function plane({ tankGlass, waterSurface }) {
  const cx = tankGlass.cx;
  const rx = (tankGlass.x1 - tankGlass.x0) / 2 - waterSurface.insetX;
  const cy = (waterSurface.y0 + waterSurface.y1) / 2;
  const ry = (waterSurface.y1 - waterSurface.y0) / 2;
  return { cx, cy, rx, ry };
}

// The glass stays at the table's depth. The window sampled through it moves
// with the room, with a shorter projected travel towards the curved sides.
export function createLens(scene, sea, offshore, wall) {
  const { width, height, anchors } = scene;
  const { cx, cy, rx, ry } = plane(anchors);
  const left = cx - rx, top = cy - ry;
  const w = Math.round(2 * rx * width);
  const h = Math.round((anchors.tankGlass.y1 - top) * height);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const mask = canvas.cloneNode();
  const tint = mask.getContext('2d');
  const pixels = tint.createImageData(w, h);
  const data = pixels.data;
  for (let col = 0; col < w; col++) {
    const x = (col + .5) * 2 / w - 1;
    const depth = sqrt(1 - x * x);
    const start = ry * (1 - depth) * height;
    for (let row = 0; row < h; row++) {
      const i = (row * w + col) * 4;
      // Match the muted slate-ocean absorption of the painted master plate:
      // keep the cylinder interior slightly deeper and calmer than the sunlit
      // sea outside so the tank sits inside the room rather than popping cyan.
      const v = row / h;
      const path = (.52 + .48 * depth) * (.44 + .56 * exp(-(((v - .5) / .29) ** 2)))
        * (1 - .78 * v ** 3);
      data[i] = 255 * (1 - .27 * path);
      data[i + 1] = 255 * (1 - .23 * path);
      data[i + 2] = 255 * (1 - .17 * path);
      data[i + 3] = 255 * clamp((row - start) / (ry * height))
        * clamp(depth * 3) * clamp((1 - row / h) * 12);
    }
  }
  tint.putImageData(pixels, 0, 0);

  // Approximate the cubic by narrower strips as its curvature increases.
  // Adjacent strips share integer destination edges to avoid hairline seams.
  function sourceX(col) {
    const x = col * 2 / w - 1;
    return (cx + rx * x * (.94 + .51 * x * x)) * width;
  }
  const strips = [];
  let start = 0;
  while (start < w) {
    const edge = Math.abs(start * 2 / w - 1);
    const end = Math.min(w, start + Math.max(1, Math.round(w * (.046 - .035 * edge))));
    const source = sourceX(start);
    // At grazing angles the glass reflects the room. Let passing fish
    // disappear behind the rim before their refracted image becomes visible.
    const angle = Math.abs(sourceX((start + end) / 2) / width - cx) / rx;
    const transmission = clamp((1 - angle) / .28);
    strips.push({ start, span: end - start, source, length: sourceX(end) - source, transmission });
    start = end;
  }

  function sample(image, dx, dy) {
    const scaleX = image.width / width, scaleY = image.height / height;
    for (const strip of strips) {
      if (image === offshore) ctx.globalAlpha = strip.transmission;
      ctx.drawImage(image, (strip.source + dx * width) * scaleX, (top + dy) * image.height, strip.length * scaleX, h * scaleY,
        strip.start, 0, strip.span, h);
    }
    ctx.globalAlpha = 1;
  }
  function draw(x, y) {
    const { near, far, mid } = scene.parallax;
    ctx.globalCompositeOperation = 'source-over';
    sample(sea, x * (near - far), y * (near - far));
    sample(offshore, x * (near - far), y * (near - far));
    sample(wall, x * (near - mid), y * (near - mid));
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
  }
  return { canvas, draw, left, top, width: 2 * rx, height: h / height };
}

// Both source plates contain the painted ripples. Bridge the contaminated
// rows along the glass columns in premultiplied colour, retaining each
// column's own window reflection, edge thickness and underwater tint.
export function removePaintedSurface(ctx, anchors, front) {
  const { width, height } = ctx.canvas;
  const { bakedWaterline, tankGlass } = anchors;
  const { cx, cy, rx, ry } = plane(anchors);
  const left = Math.floor(tankGlass.x0 * width);
  const top = Math.floor(bakedWaterline.y0 * height);
  const w = Math.ceil(tankGlass.x1 * width) - left;
  const h = Math.ceil(bakedWaterline.y1 * height) - top;
  const strip = ctx.getImageData(left, top, w, h);
  const data = strip.data;
  for (let col = 0; col < w; col++) {
    const dx = ((left + col) / width - cx) / rx;
    const depth = ry * sqrt(Math.max(0, 1 - dx * dx));
    const start = (cy - depth) * height - top;
    const span = Math.max(ry * .35, 2 * depth) * height;
    const a = col * 4, b = ((h - 1) * w + col) * 4;
    for (let row = 1, i = a + w * 4; row < h - 1; row++, i += w * 4) {
      const t = front ? row / (h - 1) : clamp((row - start) / span);
      const air = data[a + 3] * (1 - t), water = data[b + 3] * t;
      const alpha = air + water;
      data[i + 3] = alpha;
      if (alpha < 1) continue;
      for (let c = 0; c < 3; c++) {
        data[i + c] = (air * data[a + c] + water * data[b + c]) / alpha;
      }
    }
  }
  ctx.putImageData(strip, left, top);
}

// Reflect broad areas of the dark lid and bright window. Small changes of
// slope break the reflection into foreshortened patches towards the back.
function reflection(x, z, time) {
  const drift = noise(x * 5 + time, z * 1.6);
  const v = z * 4.1 + 1.45 * drift + .39 * noise(x * 18, z * 7 - time);
  const u = x * 8 + noise(x * 8 - time, v * .73);
  const slope = noise(u, v + time) * .65
    + noise(u * 2.6 + drift, v * 2.4 - time) * .25
    + noise(u * 5.2, v * 4.4) * .1;
  const sky = clamp((slope - .51) * 5.8);
  return .62 * slope + .32 * sky * sky + 1.05 * clamp((slope - .765) * 15);
}

export function createWaterline(scene, daylight) {
  const { width, height, anchors } = scene;
  const { cx, cy, rx, ry } = plane(anchors);
  // Only sample the thin band of moving light. Interpolate two successive
  // exposures so the glints move continuously between field updates.
  const left = cx - rx, top = cy - ry * 1.18;
  const scale = height * .68;
  const canvas = document.createElement('canvas');
  const w = canvas.width = Math.ceil(2 * rx * width * .68);
  const h = canvas.height = Math.ceil((cy - top) * 2 * scale);
  const ctx = canvas.getContext('2d');
  let previous = canvas.cloneNode(), next = canvas.cloneNode();
  const pixels = ctx.createImageData(w, h);
  const rgba = pixels.data;
  const columns = [];
  for (let col = 0; col < w; col++) {
    const x = (col + .5) * 2 / w - 1;
    const half = sqrt(1 - x * x);
    const side = clamp(half * 3);
    const light = .54 + .39 * noise(x * 4, 31) + .27 * noise(x * 11, 17);
    const radius = half * ry * scale;
    const near = h / 2 - radius;
    const far = near + 2 * radius;
    columns.push({ col, x, side, light, near, far });
  }

  function sample(buffer, time, wake) {
    const phase = time * .22;
    const edge = scale * .00165;
    // A stroke lifts the reflection locally. Two fading slopes travel out
    // through the broken highlights without drawing a ring on the glass.
    const age = wake ? clamp((wake.age - .23) / 1.57) : 0;
    const strength = age && wake.strength * Math.sin(Math.PI * age) * (1 - age);
    rgba.fill(0);
    for (const { col, x, side, light, near, far } of columns) {
      const exposure = 1 + .55 * daylight.sample(cx + x * rx);
      let wave = 0;
      if (strength) {
        const offset = Math.abs(cx + x * rx - wake.x);
        const d = (offset - .128 * age) / (.016 + .023 * age);
        wave = strength * (exp(-d * d) - .66 * exp(-((d + 1.42) ** 2)));
      }
      const ripple = noise(x * 13, phase) + .41 * noise(x * 39, 3 - phase) - .7;
      const front = near + (ripple - .64 * wave) * edge * side;
      const glint = clamp(1.85 * noise(x * 9, 8 + phase) + .58 * noise(x * 48, phase) - .71);
      for (let row = 0; row < h; row++) {
        const a = (row + .5 - front) / edge, b = (far - row - .5) / edge;
        if (a < -3 || b < -2) continue;
        const z = (row + .5 - h / 2) / (ry * scale);
        const reflected = reflection(x, z + .15 * wave, phase) * light * (1 + .48 * wave) * exposure;
        const lip = exp(-a * a) * (.07 + .82 * glint * glint) * exposure;
        const bounce = exp(-b * b * .55) * (.09 + clamp((reflected - .2) * 2));
        const shine = lip + bounce * .68;
        const inside = clamp(a + .5) * clamp((b + 1.5) / 9);
        const i = (row * w + col) * 4;
        rgba[i] = 28 + 113 * reflected + 161 * shine;
        rgba[i + 1] = 96 + 122 * reflected + 154 * shine;
        rgba[i + 2] = 113 + 108 * reflected + 130 * shine;
        rgba[i + 3] = 255 * side * clamp(inside * (.39 + .49 * reflected) + shine * .9);
      }
    }
    buffer.getContext('2d').putImageData(pixels, 0, 0);
  }

  const step = 1 / 16;
  let start = 0, tilt = 1;
  sample(previous, start);
  sample(next, step);
  function update(time, wake) {
    if (time >= start + step) {
      start += step;
      [previous, next] = [next, previous];
      if (time >= start + step) {
        start = time;
        sample(previous, start, wake);
      }
      sample(next, start + step, wake);
    }
    const mix = clamp((time - start) / step);
    ctx.globalCompositeOperation = 'copy';
    ctx.globalAlpha = 1 - mix;
    ctx.drawImage(previous, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = mix;
    ctx.drawImage(next, 0, 0);
  }
  function setView(eyeY) {
    // Raising the eye towards the waterline foreshortens the ellipse.
    tilt = 1 - .085 * eyeY;
    canvas.style.transform = 'scaleY(' + tilt + ')';
  }
  function level(x, depth = 0) {
    const dx = (x - cx) / rx;
    return cy + depth * ry * tilt * sqrt(Math.max(0, 1 - dx * dx));
  }
  return { canvas, update, level, setView, left, top, width: 2 * rx, height: 2 * (cy - top) };
}
