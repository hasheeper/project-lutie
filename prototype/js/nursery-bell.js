import { noise } from './nursery-noise.js';
import { surface } from './nursery-stage.js';

const { sin, cos, sqrt, exp } = Math;
const tau = 2 * Math.PI;
const segments = 80;
const unit = x => Math.max(0, Math.min(1, x));

// Distances are measured in bell radii. Neighbouring pieces of membrane
// pull on each other, so a dent travels around the bell after release.
export function makeBell({ dormant = false } = {}) {
  const rest = new Float32Array(segments);
  const offset = new Float32Array(segments);
  const velocity = new Float32Array(segments);
  const target = new Float32Array(segments);
  const edge = new Float32Array(segments + 1);
  const core = { x: 0, y: 0, vx: 0, vy: 0, light: 0 };
  let area = 0;
  for (let i = 0; i < segments; i++) {
    const a = tau * i / segments;
    rest[i] = 1 + .033 * sin(3 * a + .46) - .027 * cos(2 * a - .17) + .012 * sin(5 * a);
    area += rest[i] ** 2;
  }

  function radiusAt(angle) {
    const index = (angle / tau + 1) % 1 * segments;
    const i = Math.floor(index);
    return edge[i] + (edge[i + 1] - edge[i]) * (index - i);
  }

  function reset() {
    offset.fill(0);
    velocity.fill(0);
    core.x = core.y = core.vx = core.vy = core.light = 0;
  }

  function step(dt, state, contact, body) {
    if (dormant) {
      edge.set(rest);
      edge[segments] = rest[0];
      return;
    }
    const { reaction, pose, current, flow } = state;
    const { stroke, rise, sway } = pose;
    const x = contact.x - .044 * sway - reaction.x;
    const y = contact.y + .076 * rise - reaction.y;
    const distance = Math.hypot(x, y);
    const attention = unit((2.8 - distance) / 1.65);
    const hold = contact.pressed ? unit((1.5 - distance) / .46) : 0;
    const dx = x / Math.max(.54, distance), dy = y / Math.max(.54, distance);
    const pushX = reaction.pushX + dx * hold, pushY = reaction.pushY + dy * hold;
    const force = Math.hypot(pushX, pushY);
    const pressure = unit(force);
    const centre = unit(reaction.pulse + hold - force);
    const direction = Math.atan2(pushY, pushX);
    const squeeze = exp((cos(stroke) - 1) * 1.6);
    const speed = unit(Math.hypot(body.dragX, body.dragY));
    const heading = Math.atan2(body.dragY, body.dragX);
    for (let i = 0; i < segments; i++) {
      const a = tau * i / segments;
      const facing = cos(a - direction);
      const dent = Math.max(0, facing) ** 8;
      const breath = (.012 - .055 * squeeze) * cos(2 * a - .2 * sway);
      const ripple = .019 * sin(3 * a - stroke) + (.007 + .01 * flow) * sin(4 * a + current * 1.35);
      // A side press flattens the contact and lifts both shoulders.
      // A press through the centre squashes the whole bell vertically.
      const compression = .145 * dent + .025 * (2 * facing * facing - 1);
      // Water flattens the leading face and draws a narrower tail out of
      // the opposite side. Membrane tension carries that change past stops.
      const facingFlow = a - heading;
      const drag = speed * (.077 * cos(2 * facingFlow) + .046 * cos(3 * facingFlow));
      // The lower lip cinches while the crown is already starting to open.
      const draw = .118 * body.rim * Math.max(0, cos(2 * a)) * (1 + .37 * sin(a));
      const crown = .068 * body.squeeze * Math.max(0, -sin(a)) ** 3;
      target[i] = breath + ripple + crown - draw + .048 * centre * cos(2 * a) - pressure * compression - drag;
    }

    // A suspended nucleus has its own inertia. It trails the rising skin
    // and turns a little towards nearby movement through the glass.
    const aimX = .039 * attention * dx + .058 * reaction.pushX - .019 * sway - .105 * body.dragX;
    const aimY = .035 * attention * dy + .058 * reaction.pushY + .036 * rise - .105 * body.dragY;
    core.light += (unit(.38 * hold + reaction.pulse) - core.light) * (1 - exp(-dt * 6));
    const steps = Math.ceil(dt * 120);
    for (let n = 0; n < steps; n++) {
      const h = dt / steps;
      core.vx += h * (46 * (aimX - core.x) - 6.5 * core.vx);
      core.vy += h * (46 * (aimY - core.y) - 6.5 * core.vy);
      core.x += h * core.vx;
      core.y += h * core.vy;
      for (let i = 0; i < segments; i++) {
        const left = offset[(i + segments - 1) % segments], right = offset[(i + 1) % segments];
        const tension = 970 * (left + right - 2 * offset[i]);
        velocity[i] += h * (tension + 90 * (target[i] - offset[i]) - 5.9 * velocity[i]);
      }
      for (let i = 0; i < segments; i++) offset[i] += h * velocity[i];
    }
    // Conserve projected area: pushing in one side displaces the rest.
    let deformedArea = 0;
    for (let i = 0; i < segments; i++) {
      edge[i] = rest[i] + offset[i];
      deformedArea += edge[i] ** 2;
    }
    const correction = sqrt(area / deformedArea);
    for (let i = 0; i < segments; i++) edge[i] *= correction;
    edge[segments] = edge[0];
  }
  return { step, reset, edge, radiusAt, core, dormant };
}

// Cache only pigment and suspended folds in material space. The viewing
// ray, depth, lighting and silhouette are evaluated on the moving body.
function pigmentField(size) {
  const pigment = new Float32Array(size * size);
  const folds = new Float32Array(size * size);
  for (let row = 0; row < size; row++) {
    const v = (row / size - .5) * 18;
    for (let col = 0; col < size; col++) {
      const u = (col / size - .5) * 18;
      const mist = noise(u, v) * .53 + noise(u * 2.12, v * 2.31) * .32 + noise(u * 6, v * 5) * .15;
      const curl = noise(u * 1.4 - mist, v - mist * 2);
      const fold = noise(u * 1.77 - curl, v * 1.43 + 2.5 * mist);
      const i = row * size + col;
      pigment[i] = mist + .26 * exp(-(((curl - .5) * 14) ** 2));
      folds[i] = unit((fold - .53) * 6);
    }
  }
  return { pigment, folds };
}

// Smooth falloff for the light lobes and the narrow rim.
function falloff(x) {
  const t = 1 + .25 * x * x;
  return 1 / (t * t * t * t);
}

// Unequal strands of luminous tissue. Each starts at the nucleus and
// tapers into the gel. Their directions live in the same material space
// as the pigment, so compressing a side shortens the strands under it.
function makeStrands() {
  return [
    [-2.91, .36], [-2.21, .5], [-1.52, .42], [-1.12, .25], [-.45, .51],
    [.17, .34], [.9, .44], [1.69, .32], [2.4, .49], [3.05, .47],
  ].map(([angle, length]) => ({
    angle, length, x: 0, y: 0, bend: 0, reach: 0, fleck: 0, glint: 0,
  }));
}

function starlight(strands, x, y, mist, fold) {
  const d2 = x * x + y * y;
  if (d2 > .36) return 0;
  const d = sqrt(d2);
  const heart = .84 * falloff(d * 10) + 1.7 * falloff(d * 29);
  const width = .017 - .02 * d;
  let light = 0;
  // Keep indexed access here. A per-pixel for…of loop is costly in WebKit.
  for (let i = 0; i < strands.length; i++) {
    const strand = strands[i];
    const along = strand.x * x + strand.y * y;
    if (along <= 0 || along >= strand.reach) continue;
    const across = strand.x * y - strand.y * x - strand.bend * d2;
    if (Math.abs(across) > width * 3) continue;
    const t = along / strand.reach;
    const fleck = strand.glint * falloff((along - strand.fleck) * 85);
    light += (1 - t * t + fleck) * falloff(across / width);
  }
  // The same folds that reflect light at the skin interrupt it at depth.
  return heart + Math.min(1, d * 18) * light * (.19 + .54 * mist - .17 * fold);
}

export function makeMembrane(radius, bell) {
  const span = 2.4;
  const size = Math.ceil(radius * span);
  const ctx = surface(size, size);
  const pixels = ctx.createImageData(size, size);
  const data = pixels.data;
  const distance = new Float32Array(size * size);
  const sector = new Float32Array(size * size);
  const grazing = new Float32Array(segments + 1);
  const foldScale = new Float32Array(size);
  const lip = new Float32Array(size);
  const stride = Math.ceil(size * 1.55);
  const { pigment, folds } = pigmentField(stride);
  const strands = makeStrands();
  const scale = span / size;
  for (let row = 0; row < size; row++) {
    const y = ((row + .5) * scale - span / 2 + .03) / .95;
    for (let col = 0; col < size; col++) {
      const x = (col + .5) * scale - span / 2;
      const i = row * size + col;
      distance[i] = sqrt(x * x + y * y);
      sector[i] = (Math.atan2(y, x) / tau + 1) % 1 * segments;
    }
  }

  function shade(state, lookX, lookY, exposure, starX, starY, spread = 0, growth = 0, squeeze = 0, flex = 0) {
    const { current, pose, reaction, lumen } = state;
    const { edge, core } = bell;
    const driftX = .24 * sin(current * .71) - .45 * lookX - 1.7 * core.x;
    const driftY = .28 * cos(current * .54) - .56 * lookY - 1.7 * core.y;
    const twist = .18 * sin(pose.stroke) + .13 * sin(current * 1.52) + .43 * reaction.pulse;
    const compress = unit(Math.max(0, flex) * .72 + Math.max(0, squeeze) * .55);
    const thickness = 8.4 - ((state.flow ?? .5) - .5) * 5.2 - compress * 1.5;
    const skyPower = .74 + .24 * lumen + .28 * exposure;
    const pulse = bell.dormant ? 0 : .98 + .15 * lumen + .084 * sin(pose.phase - .51) + .24 * core.light + .18 * growth;
    for (const strand of strands) {
      const phase = pose.stroke + strand.angle * 3;
      const angle = strand.angle + .065 * sin(phase) - .14 * core.vx;
      strand.x = cos(angle);
      strand.y = sin(angle);
      strand.bend = .19 * cos(phase * .72) + .12 * twist;
      strand.reach = strand.length * (1 + .09 * sin(phase - .7) + .07 * core.light + .28 * growth);
      // A pulse catches individual inclusions as it travels outwards.
      const front = (3 + (pose.stroke + 4 * strand.angle) / tau) % 1;
      strand.fleck = strand.reach * (.27 + .67 * front);
      strand.glint = 1.75 * sin(front * Math.PI) ** 4;
    }
    for (let i = 0; i < segments; i++) {
      const slope = (edge[i + 1] - edge[(i + segments - 1) % segments]) * segments / (2 * tau);
      const normal = tau * i / segments - Math.atan(slope / edge[i]);
      grazing[i] = .5 + .5 * cos(2 * normal - 1.72 + .38 * lookX - .23 * lookY);
    }
    grazing[segments] = grazing[0];
    // Fold the lower membrane in material space. Pigment, grain, the core
    // and the refracted rim stay continuous throughout the change in shape.
    if (spread) {
      for (let col = 0; col < size; col++) {
        const x = (col + .5) * scale - span / 2;
        const depth = sqrt(Math.max(0, 1 - x * x));
        const scallop = .025 * cos(17 * x + .51 * sin(current) + 2 * x * x) + .022 * sin(9 * x - current);
        // Looking just under the dome, the near lip arches over the
        // nucleus. The far lip is visible through the open cavity.
        lip[col] = .14 - (.28 - .11 * squeeze) * depth + scallop;
        const hem = .172 + .057 * squeeze + .026 * cos(16 * x - current) - .4 * scallop;
        foldScale[col] = 1 / (1 - spread * (1 - hem));
      }
    }
    for (let row = 0; row < size; row++) {
      const py = ((row + .5) * scale - span / 2 + .03) / .95;
      const folded = spread > 0 && py > .14;
      for (let col = 0; col < size; col++) {
        const i = row * size + col, p = i * 4;
        const angle = sector[i], k = Math.floor(angle), mix = angle - k;
        const extent = edge[k] + mix * (edge[k + 1] - edge[k]);
        const surfaceY = folded ? .14 + (py - .14) * foldScale[col] : py;
        const r = (folded ? sqrt(Math.max(0, distance[i] ** 2 - py ** 2 + surfaceY ** 2)) : distance[i]) / extent;
        if (r >= 1.03) {
          data[p + 3] = 0;
          continue;
        }
        const x = ((col + .5) * scale - span / 2) / extent;
        const y = surfaceY / extent;
        const z = sqrt(Math.max(0, 1 - r * r));
        const u = x * 4.5 + 1.76 + z * (.84 + driftX + y * twist);
        const v = y * 5.6 - 1.16 + z * (driftY - .54 - x * twist);
        const s = (u / 18 + .5) * stride, t = (v / 18 + .5) * stride;
        const ix = Math.floor(s), iy = Math.floor(t);
        const a = iy * stride + ix, b = a + stride;
        const dx = s - ix, dy = t - iy;
        const mist = (pigment[a] * (1 - dx) + pigment[a + 1] * dx) * (1 - dy)
          + (pigment[b] * (1 - dx) + pigment[b + 1] * dx) * dy;
        const fold = (folds[a] * (1 - dx) + folds[a + 1] * dx) * (1 - dy)
          + (folds[b] * (1 - dx) + folds[b + 1] * dx) * dy;
        const reflected = fold * falloff((r - .78) * 3.4) * (.53 + y * .42);
        const sx = x - starX, sy = y - starY;
        const light = pulse * starlight(strands, sx, sy, mist, fold);
        const emission = light / (.66 + light);
        // Luminous anime watercolor-gel palette matching concept-hatch-vs-dormant:
        // pale translucent ice-aqua body, champagne-ivory star heart, and clean
        // curved edge highlights without heavy dark-navy CGI shading.
        const heart = pulse * falloff(sx * 2.0) * falloff((sy - .04) * 2.15);
        const bounce = falloff((x - .28 + .15 * lookX) * 2.05) * falloff((y - .64) * 3.3);
        const crownBreak = .36 + .64 * unit(mist * 1.1 + fold * .68 - .08);
        const sky = skyPower * crownBreak * falloff((x + .34 + .17 * lookX) * 3.2) * falloff((y + .81 + .08 * lookY) * 5.8);
        const glancing = grazing[k] + mix * (grazing[k + 1] - grazing[k]);
        const rimBreak = .48 + .52 * unit(mist * 1.05 + fold * .5);
        const rim = falloff((r - .977) / (.016 + .028 * mist)) * (.24 + .58 * glancing) * rimBreak;
        const membrane = falloff((r - .905) * thickness) * (.13 + .3 * mist + .14 * compress);
        const scatter = (mist - .5) * 46 + rim * 116 + membrane * 64;
        let red = 58 + 92 * heart + 64 * bounce + 78 * sky + scatter * .92 + 44 * reflected;
        let green = 152 + 86 * heart + 54 * bounce + 62 * sky + scatter + 42 * reflected;
        let blue = 186 + 38 * heart + 34 * bounce + 54 * sky + scatter * .86 + 30 * reflected;
        // Relaxed bell stays airy and translucent; contraction visibly thickens
        // the wall. Unhatched gel sphere retains a gentle luminous volume.
        const domeBody = spread ? (.36 + .16 * z + .15 * compress) : (.52 + .22 * z);
        let opacity = unit(domeBody + rim * .88 + .26 * bounce + .22 * heart + .2 * emission + .08 * fold);
        if (spread) {
          const below = py - lip[col];
          const cavity = unit(.5 + below * 11) * spread;
          const skirt = falloff(below * 50) * (.22 + .56 * mist + .38 * fold) * spread;
          // Soft translucent sea-teal depth under the arched front lip separates
          // front rim, far rim and oral arm roots without bruising dark navy.
          const underShadow = unit(.5 + (below - .015) * 14) * falloff((below - .08) * 9.5) * spread;
          const farLip = falloff((r - .965) * 26) * cavity * (.24 + .44 * mist);
          const tissue = spread * heart;
          red += 58 * tissue + 84 * skirt - 24 * underShadow + 44 * farLip;
          green += 32 * tissue + 72 * skirt - 16 * underShadow + 54 * farLip;
          blue += 18 * tissue + 58 * skirt - 4 * underShadow + 58 * farLip;
          opacity = unit(opacity * (1 - .4 * cavity) + .42 * skirt + .12 * underShadow + .26 * farLip);
        }
        data[p] = unit((red + (255 - red) * emission) / 255) * 255;
        data[p + 1] = unit((green + (252 - green) * emission) / 255) * 255;
        data[p + 2] = unit((blue + (242 - blue) * emission) / 255) * 255;
        data[p + 3] = 255 * unit((1.03 - r) / .075) * opacity;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return ctx.canvas;
  }
  return shade;
}
