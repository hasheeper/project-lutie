import { bloom, clipTankFloor, contactAt, surface } from './nursery-stage.js';
import { seeded } from './nursery-noise.js';
import { swimPose } from './nursery-orb.js';

const { sin, cos, exp } = Math;
const unit = n => Math.max(0, Math.min(1, n));

// The window reflects in two small patches. Distant bubbles lose the small
// specular first, then the darker crescent just inside the surface.
function bubbleSprite(size, focus) {
  const ctx = surface(size, size);
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 3, size / 3);
  ctx.globalAlpha = .28 + .62 * focus;
  const body = ctx.createRadialGradient(.12, .19, 0, 0, 0, 1.2);
  body.addColorStop(0, '#79d8de26');
  body.addColorStop(.47, '#12577416');
  body.addColorStop(.62, '#07345177');
  body.addColorStop(.81, '#79dce145');
  body.addColorStop(1, '#85dfe600');
  ctx.fillStyle = body;
  ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
  ctx.rotate(-.64);
  bloom(ctx, 0, -.78, .96, .53, '#b7f2fbba');
  bloom(ctx, -.09, .79, 1.19, .38, '#93f3f4ad');
  ctx.globalAlpha = focus * focus;
  bloom(ctx, -.13, -.79, .53, .32, '#ffffff');
  bloom(ctx, .32, .75, .54, .22, '#e6ffffaa');
  return ctx.canvas;
}

// A few suspended points of light form a small constellation. Its shape
// belongs to the remembered core and follows it when burial slots change.
function starMark(core, height) {
  const hue = core.image.dataset.tint;
  let seed = 17;
  for (const letter of core.id) seed = Math.imul(seed, 31) + letter.charCodeAt(0);
  const random = seeded(seed);
  const ctx = surface(height * .055, height * .055);
  ctx.scale(ctx.canvas.width, ctx.canvas.height);
  const points = [
    [.14, .32 + .38 * random()], [.47, .42 + .15 * random()],
    [.68, .15 + .18 * random()], [.87, .45 + .32 * random()],
  ];
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.strokeStyle = hue + '92';
  ctx.lineWidth = .016;
  ctx.stroke();
  for (const [x, y] of points) {
    bloom(ctx, x, y, .12, .12, hue + '9c');
    bloom(ctx, x, y, .054, .054, '#ffffffe8');
  }
  const [x, y] = points[1];
  bloom(ctx, x, y, .18, .027, '#fffff5d4');
  bloom(ctx, x, y, .027, .26, '#fffff5d4');
  return ctx.canvas;
}

// Draw the back currents behind the animal and the near ones over its skin.
// Both canvases stop at the glass edges and share the plate's UV transform.
export function createCurrent(scene, water, audio, { dormant, initial, tint, body }) {
  const { width, height, anchors: { tankGlass, sandBed, orbCenter, waterSurface, baseContactShadow, deskLip } } = scene;
  const { x0, x1, y0, y1, cx } = tankGlass;
  const aspect = height / width;
  const random = seeded(208);
  function layer() {
    const ctx = surface((x1 - x0) * width, (y1 - y0) * height);
    ctx.setTransform(width, 0, 0, height, -x0 * width, -y0 * height);
    return ctx;
  }
  const back = layer(), front = layer();
  const view = { x: 0, y: 0 };
  const deskTop = baseContactShadow.cy - baseContactShadow.ry;
  const desk = surface(width * baseContactShadow.rx * 2, height * (deskLip.yRight - deskTop));
  desk.setTransform(width, 0, 0, height, -width * (cx - baseContactShadow.rx), -height * deskTop);
  const sprites = [.35, .62, .9].map(f => bubbleSprite(height * .035, f));
  const reaction = { x: 0, y: 0, pushX: 0, pushY: 0, pulse: 0 };
  const state = { time: 0, breath: 0, current: 0, flow: initial?.flow ?? .5, lumen: initial?.lumen ?? .5, pose: swimPose(0), reaction };
  let tintStart = -Infinity;
  let previousTint;
  let previousStrength = 0;
  const fleck = surface(height * .018, height * .018);
  fleck.scale(fleck.canvas.width, fleck.canvas.height);
  bloom(fleck, .5, .5, .36, .36, '#c3f6f555');
  const specks = Array.from({ length: 38 }, () => ({
    x: x0 + .015 + random() * (x1 - x0 - .03), y: sandBed.y0 - random() ** 2 * .32,
    r: .0012 + random() ** 2 * .0035, phase: random() * 12,
  }));
  const bubbles = [], splashes = [], drops = [], taps = [];
  let nextBubble = 3.1, response, furnished = false;
  let wake;
  let cores = [];
  let sand = 0;
  const imprints = [];
  function touchBed(x, still) {
    if (imprints.length >= 4) imprints.shift();
    imprints.push({ x, start: state.time, still });
    if (sand === 1) audio?.nurseryKnock(x, false);
    if (sand === 2) audio?.nurseryDial(x, .83);
    if (sand === 0) audio?.nurserySubmerge(x, 'sand');
  }

  function sandMarks() {
    const y = sandBed.y0 + (sandBed.y1 - sandBed.y0) * .42;
    for (let j = imprints.length - 1; j >= 0; j--) {
      const mark = imprints[j];
      const t = (state.time - mark.start) / (mark.still ? .24 : 1.35);
      if (t >= 1) {
        imprints.splice(j, 1);
        continue;
      }
      front.save();
      front.translate(mark.x, y);
      front.scale(aspect, 1);
      front.globalAlpha = 1 - t;
      if (mark.still) {
        bloom(front, 0, 0, .072, .025, '#ffffffc2');
      } else if (sand === 0) {
        bloom(front, 0, 0, .089 * (1 - t), .016, '#214567de');
        for (let i = 0; i < 64; i++) {
          const dx = sin(i * 7) * (.024 + .073 * sin(t * Math.PI));
          const dy = (.014 + .046 * cos(i) ** 2) * sin(Math.PI * Math.sqrt(t));
          front.drawImage(fleck.canvas, dx - .005, -dy - .005, .01, .01);
        }
      } else if (sand === 1) {
        for (let i = 0; i < 9; i++) {
          const bounce = Math.max(0, sin(t * 8 - i * .13));
          const x = sin(i * 7) * (.022 + .018 * t);
          const v = -.017 * bounce * (1 - t) + .008 * cos(i);
          bloom(front, x, v, .012, .008, '#0d2c41c4');
          bloom(front, x - .003, v - .004, .007, .002, '#c3d9e0b0');
        }
      } else {
        for (let i = -6; i <= 6; i++) {
          const pulse = unit(1 - Math.abs(t - .2 - .084 * Math.abs(i)) * 5);
          if (!pulse) continue;
          front.globalAlpha = pulse * .53;
          const u = i * .019;
          const v = .012 * sin(i * 4);
          bloom(front, u, v, .036, .058, '#83fffbce');
          bloom(front, u, v, .012, .009, '#ffffff');
        }
      }
      front.restore();
    }
  }

  function emit(x, y, size, depth = random() * 1.6 - .8) {
    if (bubbles.length >= 4) return;
    bubbles.push({ x, y, size, depth, phase: random() * 6.28, age: 0 });
  }
  emit(cx - .112, .51, .0048, .36);
  emit(cx + .103, .354, .0038, -.43);

  function displaceSurface(strength) {
    if (wake && wake.age < .42) return;
    const x = orbCenter.cx + body.x + (.044 * state.pose.sway + reaction.x) * aspect * orbCenter.radiusY * body.scale;
    wake = { x, age: 0, strength };
  }

  function splash(x, depth, strength) {
    if (splashes.length >= 10) splashes.shift();
    splashes.push({ x, depth, strength, start: state.time });
  }

  function knock(x, y, still) {
    if (taps.length >= 3) taps.shift();
    taps.push({ x, y, start: state.time });
    if (still || !furnished || dormant) return;
    const radius = orbCenter.radiusY * body.scale;
    const dx = (x - orbCenter.cx - view.x - body.x) / (aspect * radius * 1.06) - .044 * state.pose.sway - reaction.x;
    const dy = (y - orbCenter.cy - view.y - body.y) / radius + .076 * state.pose.rise - reaction.y;
    const d = Math.max(.48, Math.hypot(dx, dy));
    response = { x: dx / d, y: dy / d, start: state.time, released: false };
  }

  function react(dt) {
    if (!response) return;
    const age = state.time - response.start;
    // Pressure reaches the near side first. The centre of mass gives a
    // little, then floats upward as the bell recovers.
    const t = Math.max(0, age - .07);
    const pressure = t * 10 * exp(1 - t * 10);
    const release = Math.max(0, t - .19);
    const float = release * 3.6 * exp(1 - release * 3.6);
    const follow = 1 - exp(-dt * 17);
    reaction.pushX += (response.x * pressure - reaction.pushX) * follow;
    reaction.pushY += (response.y * pressure - reaction.pushY) * follow;
    reaction.pulse += (pressure - reaction.pulse) * follow;
    const drift = 1 - exp(-dt * 6);
    reaction.x += (-.047 * reaction.pushX - reaction.x) * drift;
    reaction.y += (-.047 * reaction.pushY - .052 * float - reaction.y) * drift;
    if (t > .52 && !response.released) {
      response.released = true;
      displaceSurface(.67);
      const radius = orbCenter.radiusY * body.scale;
      const x = orbCenter.cx + body.x + aspect * radius * (.044 * state.pose.sway + response.x * .76);
      const y = orbCenter.cy + body.y + radius * (reaction.y - .076 * state.pose.rise - .79);
      if (body.step < 4 && random() < .62) emit(x, y, .0049, -.46);
    }
    if (age > 2.8) resetReaction();
  }

  function resetReaction() {
    response = null;
    reaction.x = reaction.y = reaction.pushX = reaction.pushY = reaction.pulse = 0;
  }

  function drift(dt) {
    const { flow, current } = state;
    nextBubble -= dt * (.72 + flow * .56);
    if (nextBubble <= 0) {
      const x = cx + (random() < .5 ? -1 : 1) * (.074 + random() * .099);
      if (bubbles.length < 2) emit(x, sandBed.y0 + .012, .0035 + random() * .002);
      nextBubble = 3.4 + random() * 2.8;
    }
    for (const p of specks) {
      const x = p.x + (.003 + flow * .009) * sin(current * .62 + p.phase) + view.x * 1.6;
      const y = p.y + .008 * cos(current * .46 + p.phase) + view.y * 1.6;
      const r = p.r * 1.42;
      back.drawImage(fleck.canvas, x - aspect * r, y - r, 2 * aspect * r, 2 * r);
    }
    // A few submerged eddies become visible at high flow, with soft ends.
    if (flow > .68) {
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        const phase = current * .82 + i * 2.6;
        for (let j = 0; j < 36; j++) {
          const t = j / 36;
          const x = cx + side * (.082 + .054 * t + .014 * cos(phase + t * 2));
          const y = .43 + .118 * sin(phase + t * .63) - .106 * t;
          back.globalAlpha = (flow - .68) * .35 * sin(t * Math.PI);
          back.drawImage(fleck.canvas, x - .003, y - .005, .006, .01);
        }
      }
      back.globalAlpha = 1;
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const p = bubbles[i];
      p.age += dt;
      p.y -= dt * (.025 + p.size * 4.8 + flow * .023);
      const wave = sin(current * .93 + p.phase) + .23 * cos(p.age * 3.3);
      // The near wall is at -1, the animal at 0 and the back wall at +1.
      const offset = 1 + p.depth;
      const x = p.x + (.002 + flow * .012) * wave + view.x * offset;
      const y = p.y + view.y * offset;
      const remaining = y - water.level(x, p.depth);
      if (remaining < 0) {
        splash(x, p.depth, p.size * 68);
        bubbles.splice(i, 1);
        continue;
      }
      const ctx = p.depth < 0 ? front : back;
      const r = p.size * 1.5 * (1 + .045 * wave);
      const sprite = p.depth > .4 ? sprites[0] : p.depth > -.34 ? sprites[1] : sprites[2];
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(aspect, .95 + .045 * sin(p.age * 4));
      ctx.rotate(.34 * wave);
      ctx.globalAlpha = .72 * unit(remaining / (p.size * 2));
      ctx.drawImage(sprite, -r, -r, 2 * r, 2 * r);
      ctx.restore();
    }
  }

  function drop(x, still, colour) {
    if (colour) {
      // A falling sample can be replaced. A landed one disperses into the next.
      for (let i = drops.length - 1; i >= 0; i--) {
        if (!drops[i].landed) drops.splice(i, 1);
        else drops[i].replaced ??= state.time;
      }
      previousTint = tint;
      previousStrength = unit((state.time - tintStart) / 1.8);
      tint = colour;
      tintStart = still ? -Infinity : state.time + .32;
    }
    if (still) {
      audio?.nurseryDrop(x);
      return knock(x, water.level(x), true);
    }
    if (drops.length >= 4) drops.shift();
    let dye;
    if (colour) {
      const brush = surface(.074 * height, .074 * height);
      brush.scale(brush.canvas.width, brush.canvas.height);
      bloom(brush, .5, .5, .51, .51, colour);
      dye = brush.canvas;
    }
    drops.push({ x, start: state.time, landed: false, colour, dye });
  }

  // Thin, asymmetric trails roll back under the sinking head of the sample.
  function diffuse(p, level, u, fading) {
    const density = .57 * fading * (1 - u) ** 1.35;
    const drift = state.flow * .053 * sin(state.current);
    for (let j = 0; j < 5; j++) {
      const side = j % 2 ? 1 : -1;
      const length = .19 + .034 * sin(4.3 * j);
      for (let i = 0; i < 44; i++) {
        const f = i / 43;
        const curl = f * f * 5.1 + u * 1.8 + .7 * j;
        const x = p.x + u * f * (drift + side * (.037 + .031 * cos(curl)) + .017 * sin(j + 6 * f));
        const y = level + .007 + u * (.021 + length * f + .048 * f * sin(curl));
        const radius = .013 + u * (.032 + .05 * f) * (.76 + .24 * cos(2 * curl));
        back.globalAlpha = density * (.034 + .16 * f) * (1 - f ** 8);
        back.drawImage(p.dye, x - radius * aspect, y - radius, 2 * radius * aspect, 2 * radius);
      }
    }
    back.globalAlpha = 1;
  }

  // Light scatters in a loose plume for 1.8 seconds after contact.
  function pour() {
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i];
      const t = state.time - p.start;
      const level = water.level(p.x);
      if (t < .32) {
        const y = level - .055 * (1 - (t / .32) ** 2);
        front.globalAlpha = unit(t * 14);
        bloom(front, p.x, y, .012, .025, (p.colour ?? '#86fff9') + 'bd');
        bloom(front, p.x, y, .006, .013, '#dafef6');
        bloom(front, p.x - .001, y - .002, .002, .004, '#ffffff');
        front.globalAlpha = 1;
        continue;
      }
      if (!p.landed) {
        p.landed = true;
        audio?.nurseryDrop(p.x);
        splash(p.x, 0, 1);
        if (furnished) emit(p.x, level + .03, .004);
      }
      const u = unit((t - .32) / 1.8);
      const fading = p.replaced === undefined ? 1 : unit(1 - (state.time - p.replaced) / .32);
      if (u >= 1 || fading <= 0) {
        drops.splice(i, 1);
        continue;
      }
      if (p.dye) {
        diffuse(p, level, u, fading);
        continue;
      }
      for (let j = 0; j < 28; j++) {
        const f = j / 27;
        const side = j % 2 ? 1 : -1;
        const angle = f * 4.9 + u * 2.6;
        const x = p.x + u * f * (.043 * state.flow * sin(state.current) + side * .049 * (1 + cos(angle)));
        const y = level + .009 + u * (.046 + f * .18 - .028 * sin(angle));
        back.globalAlpha = fading * (1 - u) ** 1.35 * (.16 + .68 * f);
        bloom(back, x, y, .005 + u * .018, .016 + u * .043, j % 3 ? '#4be3d44d' : '#a0fff784');
      }
      back.globalAlpha = 1;
    }
  }

  function ripples(still) {
    for (let i = splashes.length - 1; i >= 0; i--) {
      const p = splashes[i];
      const t = (state.time - p.start) / .68;
      if (t >= 1) {
        splashes.splice(i, 1);
        continue;
      }
      front.globalAlpha = unit((1 - t) * p.strength);
      for (const sign of [-1, 1]) {
        const x = p.x + sign * .046 * (1 - (1 - t) ** 2) * p.strength;
        const y = water.level(x, p.depth) - .004 * sin(t * 7);
        bloom(front, x, y, .018, .003, '#e2ffffda');
        bloom(front, x - sign * .006, y + .003, .026, .006, '#75f5ed6a');
      }
    }
    for (let i = taps.length - 1; i >= 0; i--) {
      const p = taps[i];
      const t = (state.time - p.start) / (still ? .24 : .8);
      if (t >= 1) {
        taps.splice(i, 1);
        continue;
      }
      front.globalAlpha = 1 - t;
      bloom(front, p.x, p.y, .022, .037, '#aeffff79');
      if (still) continue;
      const r = .012 + .076 * (1 - (1 - t) ** 2);
      for (let j = 0; j < 54; j++) {
        const a = j * Math.PI / 27;
        const d = r * (1 + .036 * sin(4 * a + 8 * t));
        front.save();
        front.translate(p.x + d * aspect * cos(a), p.y + d * sin(a));
        front.scale(aspect, 1);
        front.rotate(a);
        front.globalAlpha = unit(.14 + .16 * sin(3 * a + 5 * t) + .07 * cos(7 * a)) * (1 - t) ** 2;
        front.drawImage(fleck.canvas, -.007, -.028, .014, .056);
        front.restore();
      }
    }
    front.globalAlpha = 1;
  }

  function select(selected, interactive, still, substrate) {
    if (substrate !== sand) imprints.length = 0;
    sand = substrate;
    const animate = interactive && !still;
    if (interactive) {
      for (const p of cores) {
        if (!selected.some(core => core.id === p.core.id)) {
          audio?.nurseryDrop(p.x);
          touchBed(p.x, still);
        }
      }
    }
    cores = selected.map(core => {
      const existing = cores.find(p => p.core.id === core.id);
      const x = sandBed.x0 + (sandBed.x1 - sandBed.x0) * core.x;
      if (existing && animate) return { ...existing, core, x };
      if (interactive && still && !existing) audio?.nurserySubmerge(x, 'core');
      const start = animate ? state.time : -Infinity;
      const mark = existing?.mark ?? starMark(core, height);
      return { core, mark, x, start, wet: !animate, landed: !animate };
    });
  }

  function crystals() {
    if (!cores.length) return;
    back.save();
    back.beginPath();
    back.moveTo(x0, y0);
    back.lineTo(x1, y0);
    clipTankFloor(back, tankGlass);
    const bottom = sandBed.y0 + (sandBed.y1 - sandBed.y0) * [.84, .58, .68][sand];
    for (const p of cores) {
      const { height: size, image } = p.core;
      const age = state.time - p.start;
      const t = unit((age - .17) / 1.04);
      const level = water.level(p.x);
      const landing = unit((age - 1.21) / .55);
      const roll = sand === 1 ? .009 * sin(landing * Math.PI) : 0;
      const x = p.x + sin(Math.PI * t) * .009 * state.flow + roll;
      const y = level - Math.abs(roll) * 2 - .052 * (1 - unit(age / .17) ** 2) + (bottom - level) * (1 - (1 - t) ** 1.36);
      if (!p.wet && age >= .17) {
        p.wet = true;
        splash(x, 0, 1);
      }
      if (!p.landed && t >= 1) {
        p.landed = true;
        audio?.nurserySubmerge(x, 'core');
        touchBed(x, false);
        emit(x + .016, bottom - size * .35, .005);
      }
      p.y = y;
      const halo = image.dataset.tint;
      back.save();
      back.translate(x, y);
      const apparent = size * (.37 + .63 * unit(age / .36));
      back.scale(aspect * apparent, apparent);
      back.globalAlpha = unit(age * 6);
      bloom(back, 0, -.18, .66, .58, halo + '2e');
      if (t > .9) bloom(back, 0, -.02, .64, .18, '#195469a4');
      back.rotate(.35 * (1 - t) + roll * 40);
      back.drawImage(image, -.5, -.85, 1, 1);
      bloom(back, 0, -.08, .48, .26, halo + '52');
      back.restore();
      if (landing > 0) {
        const phase = state.current * .79 + x * 41;
        const w = size * .44;
        const u = x - aspect * (w * .5 + size * .052);
        const v = y - size * .73 - .011 - w * .5 + .0025 * sin(phase);
        back.globalAlpha = landing * (dormant ? .46 : .76 + .11 * cos(phase));
        back.drawImage(p.mark, u, v, w * aspect, w);
        back.globalAlpha = 1;
      }
    }
    back.restore();
  }

  function coreAt(x, y) {
    return cores.find(p => p.landed && Math.abs(p.x - x) < p.core.height * aspect * .49
      && y > p.y - p.core.height * .83 && y < p.y + .005)?.core;
  }

  // Map UI droplet swatch colours to painterly underwater optical grades so
  // nutrient samples tint the water column itself (mostly behind the animal)
  // rather than laying an opaque flat colour wash over her and the sand.
  const sampleGrades = {
    '#83b9c3': { body: '#24586a', top: '#8ac9d4', glow: '#75bac7', veil: '#5897a6', bodyA: .18, topA: .13, veilA: .03 },
    '#ffc98d': { body: '#2c6260', top: '#f0cb93', glow: '#e7be82', veil: '#d9b583', bodyA: .16, topA: .22, veilA: .038 },
    '#9bf5da': { body: '#1c5f63', top: '#8ee6d3', glow: '#7bd8c6', veil: '#6bc4b5', bodyA: .18, topA: .16, veilA: .032 },
    '#627bbc': { body: '#19355c', top: '#6d94cf', glow: '#5a7eb8', veil: '#4a6ba3', bodyA: .26, topA: .14, veilA: .036 },
  };
  const gradeOf = colour => sampleGrades[colour] ?? {
    body: colour, top: colour, glow: colour, veil: colour, bodyA: .15, topA: .12, veilA: .03,
  };

  function clipWater(ctx) {
    ctx.beginPath();
    ctx.moveTo(x0, water.level(x0));
    for (let i = 0; i <= 70; i++) {
      const x = x0 + (x1 - x0) * i / 70;
      ctx.lineTo(x, water.level(x, -1));
    }
    clipTankFloor(ctx, tankGlass);
  }

  function tintWater(colour, amount, plane) {
    if (!colour || amount <= 0) return;
    const g = gradeOf(colour);
    if (plane === 'back') {
      back.save();
      clipWater(back);
      const bodyGrad = back.createLinearGradient(0, waterSurface.y0, 0, y1);
      bodyGrad.addColorStop(0, g.top + '66');
      bodyGrad.addColorStop(.24, g.body + 'cc');
      bodyGrad.addColorStop(.82, g.body + '99');
      bodyGrad.addColorStop(1, g.body + '33');
      back.globalAlpha = g.bodyA * amount;
      back.fillStyle = bodyGrad;
      back.fillRect(x0, y0, x1 - x0, y1 - y0);
      back.globalCompositeOperation = 'screen';
      back.globalAlpha = g.topA * amount;
      bloom(back, cx - .04, waterSurface.y1 + .05, .24, .11, g.top + 'cc');
      bloom(back, cx + .01, sandBed.y0 + .01, .22, .052, g.glow + '99');
      back.restore();
    } else {
      front.save();
      clipWater(front);
      front.globalAlpha = g.veilA * amount;
      front.fillStyle = g.veil;
      front.fillRect(x0, y0, x1 - x0, y1 - y0);
      front.restore();
    }
  }

  // Cylindrical depth vignette for low lumen, keeping Lutie's bioluminescent
  // core as a quiet local light source inside dark water rather than pasting
  // a flat grey sheet across the whole tank.
  const wallShade = front.createLinearGradient(x0, 0, x1, 0);
  wallShade.addColorStop(0, '#041421b8');
  wallShade.addColorStop(.18, '#04142152');
  wallShade.addColorStop(.5, '#04142138');
  wallShade.addColorStop(.82, '#04142152');
  wallShade.addColorStop(1, '#041421b8');
  const depthShadow = back.createLinearGradient(0, waterSurface.y0, 0, y1);
  depthShadow.addColorStop(0, '#04131f70');
  depthShadow.addColorStop(.25, '#03121ee0');
  depthShadow.addColorStop(1, '#020e19ec');

  function illuminateBack() {
    const power = state.lumen - .5;
    if (tint) {
      const mix = unit((state.time - tintStart) / 1.8);
      if (previousTint && mix < 1) tintWater(previousTint, previousStrength * (1 - mix), 'back');
      tintWater(tint, mix, 'back');
    }
    if (power < 0) {
      const dim = Math.abs(power) * 2;
      back.save();
      clipWater(back);
      back.globalAlpha = dim * .62;
      back.fillStyle = depthShadow;
      back.fillRect(x0, y0, x1 - x0, y1 - y0);
      back.restore();
    } else if (power > 0) {
      const bright = power * 2;
      back.save();
      clipWater(back);
      back.globalCompositeOperation = 'screen';
      back.globalAlpha = bright * .34;
      bloom(back, cx - .06, waterSurface.y1 + .02, .22, .11, '#b8eceeaa');
      bloom(back, cx + .04, waterSurface.y1 + .06, .16, .16, '#84d0dd5c');
      bloom(back, cx - .01, sandBed.y0 + .008, .22, .055, '#cfe9e572');
      back.restore();
    }
  }

  function illuminateFront(exposure, hatch) {
    const power = state.lumen - .5;
    if (tint) {
      const mix = unit((state.time - tintStart) / 1.8);
      if (previousTint && mix < 1) tintWater(previousTint, previousStrength * (1 - mix), 'front');
      tintWater(tint, mix, 'front');
    }
    if (power < 0) {
      const dim = Math.abs(power) * 2;
      front.save();
      clipWater(front);
      front.globalAlpha = dim * .46;
      front.fillStyle = wallShade;
      front.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (!dormant) {
        front.globalCompositeOperation = 'screen';
        front.globalAlpha = dim * .22;
        bloom(front, orbCenter.cx + body.x, orbCenter.cy + body.y, .11, .14, '#88dfe652');
      }
      front.restore();
    } else if (power > 0) {
      const bright = power * 2;
      front.save();
      clipWater(front);
      front.globalCompositeOperation = 'screen';
      front.globalAlpha = bright * .22;
      bloom(front, cx - .05, waterSurface.y1 + .01, .2, .055, '#d4f3f582');
      bloom(front, cx, sandBed.y0 + .015, .18, .035, '#e8f4e85c');
      front.restore();
    }
    if (hatch?.gesture === 'palm' || hatch?.gesture === 'lamp' && !dormant) {
      front.save();
      clipWater(front);
      const { x, y } = hatch.point;
      front.globalAlpha = dormant ? hatch.opacity * .56 : .21 + .49 * hatch.warmth;
      bloom(front, x, y, .104, .18, '#fcbc7690');
      front.restore();
    }
    desk.clearRect(0, 0, 1, 1);
    desk.globalAlpha = state.lumen * (.21 + .28 * exposure);
    for (let i = 0; i < 6; i++) {
      const phase = i * 2.4 + state.current * .54;
      const dx = .21 * sin(i * 2.4) + .009 * sin(phase);
      const y = contactAt(baseContactShadow, cx + dx) + .018 + .007 * cos(phase * 2.4);
      bloom(desk, cx + dx, y, .028, .006, '#8ae9f5b0');
    }
  }

  function step(dt, knobs, still, exposure, hatch, actionDt = dt) {
    const follow = still ? 1 : 1 - exp(-dt * 4);
    state.flow += (knobs.flow - state.flow) * follow;
    state.lumen += (knobs.lumen - state.lumen) * follow;
    state.time += actionDt;
    if (!still) {
      state.breath += dt;
      state.current += dt * (.31 + state.flow * 1.38);
      if (wake) {
        wake.age += dt;
        if (wake.age >= 1.8) wake = null;
      }
      const beat = state.pose.beat;
      state.pose = swimPose(state.breath);
      if (hatch && !dormant) state.pose.rise *= 1 - .74 * hatch.open;
      if (furnished && !dormant) {
        if (!hatch && (beat !== state.pose.beat || state.breath === 0)) displaceSurface(1);
        react(dt);
      }
      water.update(state.current, wake);
    }
    back.clearRect(0, 0, 1, 1);
    front.clearRect(0, 0, 1, 1);
    if (furnished) {
      illuminateBack();
      crystals();
      sandMarks();
      if (!still) drift(dt);
      illuminateFront(exposure, hatch);
    }
    pour();
    ripples(still);
  }

  function reset(active) {
    furnished = active;
    tintStart = -Infinity;
    wake = null;
    desk.clearRect(0, 0, 1, 1);
    for (const p of cores) {
      p.start = -Infinity;
      p.landed = p.wet = true;
    }
    splashes.length = taps.length = drops.length = 0;
    resetReaction();
  }
  function clearSample(colour) {
    drops.length = taps.length = splashes.length = 0;
    tint = colour;
    previousTint = undefined;
    tintStart = -Infinity;
    resetReaction();
  }
  const reflection = {
    canvas: desk.canvas, left: cx - baseContactShadow.rx, top: deskTop,
    width: 2 * baseContactShadow.rx, height: deskLip.yRight - deskTop,
  };
  return { back, front, fleck: fleck.canvas, bubble: sprites[2], reflection, state, view, knock, drop, step, select, coreAt, reset, touchBed, clearSample, displaceSurface };
}
