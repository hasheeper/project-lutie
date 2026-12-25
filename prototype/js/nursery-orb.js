import { bloom, clipTankFloor, surface, withHighlights } from './nursery-stage.js';
import { spectrumColour } from './spectrum-ink.js';
import { noise, seeded } from './nursery-noise.js';
import { makeArms } from './nursery-hatch.js';
import { makeBell, makeMembrane } from './nursery-bell.js';

const tau = 2 * Math.PI;
const { sin, cos, sqrt } = Math;

function ellipse(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, tau);
  ctx.fillStyle = color;
  ctx.fill();
}

function glimmer(ctx, x, y, radius, strength) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  ctx.globalAlpha = strength;
  ctx.globalCompositeOperation = 'lighter';
  bloom(ctx, 0, 0, .89, .89, '#74fff855');
  for (let i = 0; i < 6; i++) {
    ctx.rotate(tau / 12);
    const span = i % 3 === 2 ? 1 : .54;
    bloom(ctx, 0, 0, span, .024, '#fffdf3dd');
  }
  bloom(ctx, 0, 0, .38, .38, '#ffffffd7');
  ctx.restore();
}

const unit = x => Math.max(0, Math.min(1, x));

// A tapered chain of translucent dabs follows each thread. The gradient
// is made once so that the moving tips keep the still portrait's soft edges.
const threads = [
  [[.78,.18], [1.41,-.03], [.86,-.7], [1.32,-.91]],
  [[-.7,.41], [-.98,.57], [-1.24,.45], [-1.31,.11]],
  [[.24,.76], [.65,1.04], [1.06,.74], [1.19,.39]],
];

function threadBrush(radius) {
  const brush = surface(radius * .24, radius * .24);
  const half = brush.canvas.width / 2;
  const tint = brush.createRadialGradient(half, half, 0, half, half, half);
  tint.addColorStop(0, '#e9ffffdb');
  tint.addColorStop(.26, '#b1f8ff97');
  tint.addColorStop(.65, '#85e8fa3b');
  tint.addColorStop(1, '#72dff300');
  brush.fillStyle = tint;
  brush.fillRect(0, 0, half * 2, half * 2);
  return brush.canvas;
}

function filament(ctx, brush, index, time, phase, flow, lift, bell, lookX, lookY, opacity, reach, body) {
  const [start, bend, curl, tip] = threads[index];
  const steps = 156;
  const side = Math.sign(start[0]);
  const attach = Math.atan2(start[1], start[0]);
  const edge = bell.radiusAt(attach);
  const trailX = .17 * bell.core.vx - .08 * lookX - .28 * body.dragX;
  const trailY = .17 * bell.core.vy - .08 * lookY - .28 * body.dragY;
  for (let i = 0; i < steps; i++) {
    const t = reach * i / steps, s = 1 - t;
    const sample = axis => s ** 3 * start[axis] + 3 * s * s * t * bend[axis]
      + 3 * t * t * s * curl[axis] + t ** 3 * tip[axis];
    // The root follows the membrane. Water drag trails the tip by about
    // a third of a second and the longer free ends bend independently.
    const lag = phase - .42 * t;
    const wave = sin(time * 1.68 - t * 3.7 + index * 2.1);
    const anchor = 1 + s * (edge - 1);
    const x = sample(0) * anchor + t * ((.05 + flow * .09) * wave + .055 * side * sin(lag) + trailX * t);
    const y = sample(1) * anchor + t * (.09 * cos(lag) + .084 * sin(time * .92 - t * 2 + index) + (trailY - lift) * t);
    const root = unit((Math.hypot(x, y) / edge - .91) / .17);
    const width = (.009 + .045 * s) * (1 + .16 * sin(t * 12));
    ctx.globalAlpha = opacity * root * unit((reach - t) * 9) * (.27 + .14 * sin(2.4 + t * 7));
    ctx.drawImage(brush, x - width, y - width, 2 * width, 2 * width);
  }
  ctx.globalAlpha = 1;
}

// The bell and the water share the instant of contraction.
export function swimPose(time) {
  const phase = time * 1.28 + .38 * sin(time * .68) + .16 * sin(time * .31);
  const stroke = phase + .28 * sin(phase);
  const sway = sin(.83 * time) + .57 * sin(.45 * time);
  return { phase, stroke, sway, rise: sin(stroke - .34), beat: Math.floor(stroke / tau) };
}

// The pulse leaves a wet sheen on the actual moving edge. A fainter
// reflection beside it follows the instrument's neutral response.
function wetRim(ctx, bell, body) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [angle, size] of [[-2.48,.042],[-2.1,.067],[-1.99,.025],[-1.35,.035],[-.91,.052],[-.62,.025]]) {
    const r = bell.radiusAt(angle);
    const x = r * cos(angle), y = -.03 + .95 * r * sin(angle);
    ctx.globalAlpha = .26 * body.reference;
    bloom(ctx, x * 1.06, y * 1.06, size * 1.8, size, '#c3f8ff');
    ctx.globalAlpha = body.drops;
    bloom(ctx, x, y, 2.2 * size, size * 2, '#cffffcb9');
    bloom(ctx, x - size * .2, y - size * .4, size * .75, size * .48, '#ffffff');
  }
  if (body.echo) {
    ctx.globalAlpha = .24;
    bloom(ctx, body.echo, .066, .12, .12, '#caffff');
  }
  ctx.restore();
}

// The observer moves across the tank, but the bell itself is shallow.
export function makeJelly(scene, { dormant = false } = {}) {
  const { width, height, anchors: { orbCenter } } = scene;
  const radius = height * orbCenter.radiusY;
  const brush = threadBrush(radius);
  const bell = makeBell({ dormant });
  const trailArms = makeArms(scene);
  const shade = makeMembrane(radius, bell);
  const random = seeded(3101);
  const motes = Array.from({ length: 88 }, () => ({
    angle: random() * tau, r: sqrt(random()) * .86, depth: random() * 2 - 1,
    size: .006 + .015 * random() ** 3, phase: random() * tau,
  }));
  // Broken wet glints spaced along the curved crown rather than a single
  // continuous white cap.
  const highlights = [
    [-2.24, .91, .115], [-1.92, .91, .085], [-2.61, .93, .055], [.97, .96, .14],
    [2.46, .92, .09], [-.26, .91, .048],
  ];
  const span = 4.6;
  const ctx = surface(radius * span, radius * span);
  ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
  ctx.scale(radius, radius);

  function draw({ state, exposure, eye, contact, dt, still, hatch, body }) {
    ctx.clearRect(-span / 2 - .01, -span / 2 - .01, span + .02, span + .02);
    const { pose, current, flow, lumen, reaction } = state;
    const { phase, stroke, sway, rise } = pose;
    const lookX = -.25 * Math.tanh(eye.x), lookY = -.25 * Math.tanh(eye.y);
    if (still) bell.reset();
    bell.step(still ? 0 : dt, state, contact, body);
    const { core } = bell;
    ctx.save();
    const opening = hatch?.open ?? (body.replay ? 1 : 0);
    const spread = opening * opening * (3 - 2 * opening);
    const foldY = y => y - Math.max(0, y - .08) * .75 * spread;
    const released = hatch && !still && !hatch.replay ? unit((hatch.time - .52) / 1.06) : spread;
    const free = released * (1 - spread);
    const size = body.scale * (1 - .105 * free - .12 * spread);
    ctx.scale(size, size);
    const centreX = .044 * sway + reaction.x;
    const centreY = -.076 * rise + reaction.y - .094 * spread;
    const angle = spread * (.084 * sin(stroke - .4) + .53 * body.turn + .095 * body.dragX);
    const width = 1 + body.squash + spread * (.14 - .12 * body.squeeze);
    const height = 1 - body.squash + spread * (-.065 + .092 * body.squeeze);
    ctx.translate(centreX, centreY);
    ctx.rotate(angle);
    ctx.scale(width, height);
    const starX = core.x + .1 * lookX + .071 * body.turn + body.tremor;
    const starY = core.y + .1 * lookY + .066 - .292 * spread;
    const skin = shade(state, lookX, lookY, exposure, starX, starY, spread, body.veins, body.rim, body.squeeze);
    // Feather the separating film on the empty canvas before adding the live bell.
    if (free && !still && hatch.time < 2.21) {
      ctx.save();
      ctx.translate(-1.24, .24 + .59 * released);
      ctx.scale(2.48, .96 - .46 * released);
      const edge = ctx.createLinearGradient(0, 0, 0, .55);
      edge.addColorStop(0, 'transparent');
      edge.addColorStop(1, '#fff');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, 1, 1);
      ctx.globalCompositeOperation = 'source-in';
      ctx.globalAlpha = .33 * sin(Math.PI * (hatch.time - .52) / 1.69);
      ctx.drawImage(skin, 0, skin.height * .6, skin.width, skin.height * .4, 0, 0, 1, 1);
      ctx.restore();
    }
    const lift = .16 * (lumen - .5) + .085 * reaction.pulse;
    const opacity = body.step === 0 ? 0 : 1 - released;
    const reach = body.step === 1 ? .44 : 1;
    for (let i = 0; opacity && i < threads.length; i++) {
      filament(ctx, brush, i, current, stroke, flow, lift, bell, lookX, lookY, opacity, reach, body);
    }
    const head = { centreX, centreY, size, angle, width, height };
    trailArms(ctx, brush, spread, state, body, head, dt, still);
    bloom(ctx, starX, starY, 1.18, 1.12, '#86e9e824');
    bloom(ctx, starX, starY, .66, .62, '#fff5dc24');
    ctx.drawImage(skin, -1.2, -1.2, 2.4, 2.4);
    if (body.drops || body.reference || body.echo) wetRim(ctx, bell, body);
    if (body.light) {
      ctx.globalAlpha = unit(body.light);
      bloom(ctx, starX, starY, .42, .39, '#defefb55');
      ctx.globalAlpha = 1;
    }

    // The inner grains travel with the light. Only the outer grains
    // are anchored to the skin, with a little slip through the depth.
    ctx.globalCompositeOperation = 'screen';
    for (const p of motes) {
      const a = p.angle + .14 * sin(p.phase + current * .63) + .055 * sin(stroke + p.depth);
      const r = p.r * (1 + .045 * sin(p.phase - stroke));
      const extent = bell.radiusAt(a);
      const x = extent * (r * cos(a) + (1 - r) * (starX + .11 * p.depth * lookX));
      const y = foldY(-.03 + .95 * extent * (r * sin(a) + (1 - r) * (starY + .11 * p.depth * lookY)));
      const size = p.size * (1.14 + .31 * core.light);
      ctx.globalAlpha = unit(.58 + .31 * cos(p.phase + current * 1.47) + .17 * core.light);
      ctx.drawImage(brush, x - size, y - size, 2 * size, 2 * size);
    }

    // Place small, discontinuous wet highlights along the curved membrane
    // tangent so the bell reads as soft wet gel rather than a polished dome.
    ctx.globalAlpha = unit(.42 + .22 * lumen + .24 * exposure);
    for (const [angle, depth, length] of highlights) {
      const a = angle + .18 * lookX * sin(angle) - .15 * lookY * cos(angle) + .027 * sin(stroke + angle);
      const r = depth * bell.radiusAt(a);
      const slope = (bell.radiusAt(a + .07) - bell.radiusAt(a - .07)) / .14;
      ctx.save();
      if (angle > 0) ctx.globalAlpha *= 1 - spread;
      ctx.translate(r * cos(a), foldY(-.03 + .95 * r * sin(a)));
      ctx.rotate(a + Math.PI / 2 - Math.atan(slope));
      const span = length * (1 + .14 * sin(phase + angle) + .08 * reaction.pulse);
      bloom(ctx, 0, 0, span * 1.35, span * .36, '#d9faff6e');
      bloom(ctx, 0, 0, span * .72, span * .18, '#fffff8b8');
      ctx.restore();
    }

    if (hatch?.warmth) {
      ctx.globalAlpha = hatch.warmth * .59;
      bloom(ctx, starX, starY, .71, .62, '#ffe6aa6e');
    }
    ctx.restore();
  }

  // A single cold exposure, independent of the live field, pointer and clock.
  if (dormant) {
    const state = { pose: swimPose(0), current: 0, lumen: 0, reaction: { pulse: 0 } };
    bell.step(0, state);
    ctx.save();
    ctx.scale(.48, .48);
    ctx.globalAlpha = .74;
    ellipse(ctx, 0, 0, .99, .95, '#0a293b');
    ctx.globalAlpha = .68;
    ctx.drawImage(shade(state, 0, 0, 0, 0, 0), -1.2, -1.2, 2.4, 2.4);
    bloom(ctx, -.23, -.34, .62, .43, '#b4dfff35');
    ctx.restore();
  }
  ctx.canvas.className = 'nursery__orb';
  const w = span * radius * 1.06 / width;
  const h = span * radius / height;
  return { canvas: ctx.canvas, draw, reset: bell.reset, width: w, height: h, left: orbCenter.cx - w / 2, top: orbCenter.cy - h / 2 };
}

const sands = [
  ['#dbeae6', '#8db6c0', '#487081'],
  ['#425b68', '#294150', '#112437'],
  ['#b7e3e2', '#6eaeb3', '#3d6f80'],
];

// The back dunes and front lip straddle the buried cores.
function paintDune(ctx, bed, index, sand) {
  const random = seeded(901 + index);
  const [crest, side, shade] = sands[sand];
  const w = bed.x1 - bed.x0, h = bed.y1 - bed.y0;
  const ridge = t => .21 + index * .158 + (sand ? .13 : 0)
    + .11 * sin(17 * t + index * 2) + .072 * sin(39 * t + index * 1.5)
    + .14 * (noise(t * 14, index) - .5) + .05 * (noise(t * 52, index) - .5);
  ctx.save();
  ctx.translate(bed.x0, bed.y0);
  ctx.scale(w, h);
  ctx.beginPath();
  ctx.moveTo(0, 1);
  for (let i = 0; i <= 340; i++) {
    ctx.lineTo(i / 340, ridge(i / 340) + .017 * random());
  }
  ctx.lineTo(1, 1);
  ctx.closePath();
  ctx.clip();
  const tint = ctx.createLinearGradient(0, .11 + index * .158, 0, .54 + index * .158);
  tint.addColorStop(0, crest);
  tint.addColorStop(.53, side);
  tint.addColorStop(1, shade);
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 1, 1);
  for (let i = 0; i < 22; i++) {
    const x = random(), y = ridge(x) + random() * .23;
    bloom(ctx, x, y, .035 + .08 * random(), .23, (i % 3 ? crest : shade) + '99');
  }
  for (let i = 0; i < 1220; i++) {
    const x = random(), y = ridge(x) + random() * .44;
    const r = .0003 + random() ** 4 * .0025;
    ctx.fillStyle = i % 4 ? crest + '81' : shade + '48';
    ctx.fillRect(x, y, r, r * 8);
  }
  ctx.restore();
}

// Bake two shallow relief maps. Relief normals catch the window light even
// on small grains, while overlapping stones occlude one another in the gaps.
function minerals(ctx, scene, sand, front) {
  const { width, height, anchors: { sandBed: bed } } = scene;
  const random = seeded(721 + sand * 30 + Number(front));
  const crystal = sand === 2;
  const h = (bed.y1 - bed.y0) * height;
  const strip = surface((bed.x1 - bed.x0) * width, h * 1.4);
  const { width: cols, height: rows } = strip.canvas;
  const relief = new Float32Array(cols * rows);
  const mineral = new Float32Array(cols * rows);
  const pixels = strip.createImageData(cols, rows);
  const start = front ? .95 : .53;

  // Loose piles of wet gravel among fines, or smaller translucent chips
  // partially buried in the pale silt. The two exposures overlap at the cores.
  for (let layer = start; layer < 1.55; layer += .085) {
    for (let x = 0; x < cols;) {
      const u = x / h;
      const ridge = .073 * sin(u * 1.38 + start * 4) + .13 * (noise(u * 1.6, layer) - .5);
      const y = (layer + ridge + .11 * random()) * h;
      const cluster = .36 + .87 * noise(u * 1.4, layer * 4);
      const r = h * (.026 + random() ** 3 * cluster * (crystal ? .147 : .25));
      const aspect = crystal ? .28 + .48 * random() : .45 + .43 * random();
      const tilt = (random() - .5) * (crystal ? 1.74 : .81);
      const horizontal = cos(tilt), vertical = sin(tilt);
      const tint = random();
      const reach = Math.ceil(r * 1.23);
      for (let j = Math.max(0, Math.floor(y) - reach); j <= Math.min(rows - 1, y + reach); j++) {
        for (let i = Math.max(0, Math.floor(x) - reach); i <= Math.min(cols - 1, x + reach); i++) {
          const dx = (i - x) / r, dy = (j - y) / r;
          const a = dx * horizontal + dy * vertical;
          const b = (dy * horizontal - dx * vertical) / aspect;
          const chip = noise(a * 2 + x, b * 2 + y) - .5;
          const d = 1 - a * a - b * b + chip * (crystal ? .84 : .34);
          if (d <= 0) continue;
          const k = j * cols + i;
          const depth = r * (sqrt(d) + .09 * chip) * aspect;
          if (depth > relief[k]) {
            relief[k] = depth;
            mineral[k] = tint;
          }
        }
      }
      x += r * (.68 + .72 * random());
    }
  }

  const data = pixels.data;
  for (let j = 1; j < rows - 1; j++) {
    for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i;
      const z = relief[k];
      if (!z) continue;
      const nx = .5 * (relief[k - 1] - relief[k + 1]);
      const ny = .5 * (relief[k - cols] - relief[k + cols]);
      const normal = sqrt(1 + nx * nx + ny * ny);
      const light = unit((.42 - nx * .39 - ny * .82) / normal);
      const glint = unit((.85 - nx * .23 - ny * .47) / normal) ** 34;
      const grain = random() - .5;
      const skylight = unit(.25 + z * .21 - .07 * (relief[k - cols] + relief[k - 1]));
      const scatter = noise(i * .024, j * .032);
      const tone = mineral[k] * 40 + grain * 30 + scatter * 18;
      const p = 4 * k;
      if (crystal) {
        const pearl = tone + 56 * scatter + 90 * light * skylight + 165 * glint;
        data[p] = 45 + pearl + 37 * mineral[k];
        data[p + 1] = 113 + .83 * pearl + 26 * (1 - mineral[k]);
        data[p + 2] = 158 + .63 * pearl;
        data[p + 3] = 125 + glint * 110 + 33 * grain;
      } else {
        const value = (.33 + .67 * skylight) * (tone + light * 65 + glint * 37);
        data[p] = 8 + value * .87;
        data[p + 1] = 22 + value * .91;
        data[p + 2] = 33 + value * .94;
        data[p + 3] = 245;
      }
    }
  }
  strip.putImageData(pixels, 0, 0);
  ctx.drawImage(strip.canvas, bed.x0, bed.y0 - h * .4 / height, cols / width, rows / height);
}

// The falling specimen passes between these two cached banks of sand.
export function makeSand(scene, sand, front) {
  const { anchors: { tankGlass, sandBed }, width, height } = scene;
  const { x0, x1, cx, y1 } = tankGlass;
  const top = sandBed.y0 - (front ? .028 : .19);
  const ctx = surface(width * (x1 - x0), height * (y1 - top));
  ctx.setTransform(width, 0, 0, height, -x0 * width, -top * height);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x1, top);
  clipTankFloor(ctx, tankGlass);
  if (front) {
    paintDune(ctx, sandBed, 2, sand);
    if (sand === 0) paintDune(ctx, sandBed, 3, sand);
    else minerals(ctx, scene, sand, true);
    // Curve the sandbed smoothly into the cylindrical glass walls with soft
    // cool side-wall shading so bright dunes never read as pasted cutouts.
    const curve = ctx.createLinearGradient(x0, 0, x1, 0);
    curve.addColorStop(0, '#1031445c');
    curve.addColorStop(.14, '#10314418');
    curve.addColorStop(.5, '#10314400');
    curve.addColorStop(.86, '#10314418');
    curve.addColorStop(1, '#1031445c');
    ctx.fillStyle = curve;
    ctx.fillRect(x0, sandBed.y0 - .02, x1 - x0, y1 - sandBed.y0 + .04);
    // Keep the light returned by the sand close to the glass foot.
    for (const x of [x0 + .013, x1 - .013]) {
      bloom(ctx, x, sandBed.y0 + .023, .026, .055, '#92d8e424');
    }
    bloom(ctx, cx, sandBed.y0 + .025, .12, .028, '#9ce4e61e');
  } else {
    // Keep reflected sand glow hugging the ridge so open mid-water stays clear.
    const [crest, side] = sands[sand];
    const random = seeded(138);
    const beach = sandBed.y0 + .028;
    ctx.globalAlpha = sand === 1 ? .32 : sand === 2 ? .44 : .48;
    bloom(ctx, cx, beach, .36, .054, side + '46');
    for (let i = 0; i < 16; i++) {
      const t = (i + .5) / 16;
      const x = sandBed.x0 + t * (sandBed.x1 - sandBed.x0);
      const rise = .021 + .032 * random();
      bloom(ctx, x, beach + .01 * sin(t * 17), .02 + .046 * random(), rise, side + '3c');
      bloom(ctx, x, beach + .004, .036, rise * .42, crest + '30');
    }
    ctx.globalAlpha = 1;
    paintDune(ctx, sandBed, 0, sand);
    if (sand === 0) paintDune(ctx, sandBed, 1, sand);
    else minerals(ctx, scene, sand, false);
  }
  ctx.restore();
  return { canvas: withHighlights(ctx), left: x0, top, width: x1 - x0, height: y1 - top };
}

// On the shelf the optical tube is slender. Below the waterline its facets
// spread out over the sand; both exposures contain the archive's same core.
export function paintCrystal(ctx, core, submerged) {
  const { width, height } = ctx.canvas;
  const tone = spectrumColour(core.spectrum) ?? [140, 208, 255];
  const specimen = document.createElement('canvas');
  specimen.width = specimen.height = height;
  window.Lutie.Web.paintCore(specimen, { ...core, tone });
  const warm = tone[0] > tone[2];
  const hue = warm ? '#ffca86' : core.isMind ? '#b9d7f7' : submerged ? '#54e5df' : '#62cdee';
  ctx.canvas.dataset.tint = hue;
  ctx.save();
  ctx.scale(width, height);
  bloom(ctx, .5, .52, .56, .62, hue + '49');
  ctx.translate(.5, .5);
  ctx.scale(submerged ? .41 : .22, .42);
  const top = [0, -1], tip = [0, 1];
  const left = [-.94, -.48], right = [.94, -.46], low = [-1, .51], high = [.98, .53];
  const a = [-.51, -.35], btm = [-.46, .42], c = [.36, -.34], d = [.46, .44];
  if (submerged) {
    top[0] = -.14;
    left[1] = -.31;
    right[1] = -.12;
    low[0] = -1.2;
    high[0] = 1.15;
    high[1] = .78;
    c[0] = .15;
    c[1] = -.24;
    d[0] = .68;
  }
  const facet = (pts, fill) => {
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const contour = [top, right, high, tip, low, left];
  const face = ctx.createLinearGradient(-.65, -.9, .4, 1);
  face.addColorStop(0, '#eefdfbeb');
  face.addColorStop(.25, hue);
  face.addColorStop(.49, warm ? '#a47447ad' : core.isMind ? '#485c819e' : '#136389ad');
  face.addColorStop(.87, hue);
  face.addColorStop(1, '#fffee9');
  facet(contour, face);
  ctx.clip();
  // Faces meet by differences in transmission. Only the bevel facing the
  // window reflects a bright sliver, broken up by mineral inclusions.
  facet([left, top, a], '#ffffff69');
  facet([top, c, a], '#11435c42');
  facet([top, right, c], '#ffffff5b');
  facet([left, a, btm, low], '#b7ffff46');
  facet([c, right, high, d], '#162d4f53');
  facet([a, c, d, btm], hue + '51');
  facet([low, btm, tip], '#ffffff88');
  facet([btm, d, tip], hue + '63');
  facet([d, high, tip], '#ffffff73');
  facet([left, top, [a[0], a[1] - .22]], '#ffffffe0');
  facet([c, top, [.26, -.49]], '#ffffff9b');
  facet([right, high, [.77, .27]], '#cfffff88');
  const random = seeded(core.id.charCodeAt(0) * 47);
  for (let i = 0; i < (submerged ? 125 : 26); i++) {
    const x = 2 * random() - 1, y = 1.85 * random() - .86;
    const size = .04 + .38 * random() ** 2;
    facet([[x, y], [x + size * .49, y - size], [x + size * random(), y + size * .53]],
      ['#ffffff37', hue + '61', '#1440621c'][i % 3]);
  }
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = submerged ? .38 : .28;
  ctx.drawImage(specimen, -1.12, -1.1, 2.24, 2.44);
  ctx.globalAlpha = 1;
  bloom(ctx, -.1, .28, .72, .56, hue + 'a4');
  bloom(ctx, -.13, .45, .68, .44, '#fff9df96');
  glimmer(ctx, a[0], a[1], submerged ? .24 : .33, submerged ? .42 : .57);
  ctx.restore();
}

