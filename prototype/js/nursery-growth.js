import { bloom } from './nursery-stage.js';

const { sin, cos, PI } = Math;
const unit = t => Math.max(0, Math.min(1, t));
const ease = t => unit(t) ** 2 * (3 - 2 * unit(t));
const growth = [.64, .76, .88, .94, 1];

// Exact critically damped step, shared by the camera and suspended body.
export function follow(position, speed, axis, target, rate, dt, tolerance = 0) {
  const distance = position[axis] - target;
  const impulse = speed[axis] + rate * distance;
  const decay = Math.exp(-rate * dt);
  position[axis] = target + (distance + impulse * dt) * decay;
  speed[axis] = (speed[axis] - rate * impulse * dt) * decay;
  if (Math.abs(distance) < tolerance && Math.abs(speed[axis]) < 5 * tolerance) {
    position[axis] = target;
    speed[axis] = 0;
  }
}

// The crown gathers first. The rim catches up, pushes water out, then
// flares slightly past its resting width as water fills the bell again.
function contraction(t) {
  const draw = ease(t / .25) * (1 - ease((t - .25) / .22));
  const push = ease((t - .23) / .31) * (1 - ease((t - .54) / .84));
  const recoil = ease((t - 1.03) / .46) * (1 - ease((t - 1.49) / .59));
  return push - .24 * draw - .18 * recoil;
}

// Plan the next glide stroke from the current landing spot, accounting for
// the crown below the waterline, side walls and longest tentacles above sand.
function planStroke(cruise, startX, startY, bounds, flow, beat) {
  const { minX, maxX, minY, maxY } = bounds;
  let dir = cruise.dir;
  const reach = .037 + .007 * flow + .004 * cos(beat * 1.4);
  if (startX + dir * reach * 1.15 > maxX) dir = -1;
  else if (startX + dir * reach * 1.15 < minX) dir = 1;
  cruise.dir = dir;
  const endX = Math.max(minX, Math.min(maxX, startX + dir * reach));
  const dx = endX - startX;
  // Flatten the climb when near the surface, lift gently when near sand.
  const headroom = unit((startY - minY) / .048);
  const floorRoom = unit((maxY - startY) / .042);
  const rise = .007 + .014 * headroom + .011 * (1 - floorRoom);
  const baseSink = .012 + .009 * (1 - headroom);
  const sink = baseSink * (.45 + .55 * floorRoom);
  const endY = Math.max(minY + .006, Math.min(maxY, startY - rise + sink));
  // Decide early whether the *following* beat will turn back from a wall so
  // the bell can tilt into the open water during the recovery tail.
  let nextDir = dir;
  if (endX + dir * reach * 1.15 > maxX) nextDir = -1;
  else if (endX + dir * reach * 1.15 < minX) nextDir = 1;
  return { beat, startX, startY, endX, endY, dx, rise, sink: endY - (startY - rise), dir, nextDir };
}

function swimResponse(body, hatch, scene, state, still) {
  const { orbCenter: orb, tankGlass, waterSurface, sandBed } = scene.anchors;
  const { flow } = state;
  const t = hatch.time ?? 0;
  const dx = hatch.point.x - orb.cx;
  const dy = hatch.point.y - orb.cy;
  const near = hatch.gesture === 'watch' || hatch.gesture === 'palm';
  const respTurn = Math.tanh(dx / .044);
  const aspect = scene.height / scene.width;
  const s = .88;
  const bellHalfW = 1.14 * s * orb.radiusY * 1.06 * aspect;
  const marginX = bellHalfW + .044;
  const minX = tankGlass.x0 + marginX - orb.cx;
  const maxX = tankGlass.x1 - marginX - orb.cx;
  // Crown ceiling leaves clean water beneath the meniscus; floor leaves
  // room for trailing tentacles to curve gracefully above the sand ridge.
  const minY = Math.max(-.052, waterSurface.y1 + .034 + orb.radiusY * .95 - orb.cy);
  const maxY = Math.min(.022, sandBed.y0 - .014 - orb.radiusY * 1.38 - orb.cy);
  const bounds = { minX, maxX, minY, maxY };
  const respX = Math.max(minX, Math.min(maxX, dx));
  const respY = Math.max(minY + .014, Math.min(maxY, dy));

  if (still) {
    const arrived = Number(t > 2.6);
    body.lean = respTurn * .48 * arrived;
    return { x: respX * arrived, y: respY * arrived, near, arrived };
  }

  const moveStart = hatch.replay ? 2.6 : 2.34;
  // Give the player time to read the first response (palm rest, knock bubbles,
  // warm lamp edge, or watch approach) before turning out into open water.
  const responseDur = hatch.gesture === 'palm' ? 2.15
    : hatch.gesture === 'lamp' ? 2.02
    : hatch.gesture === 'watch' ? 1.98 : 1.84;
  const glideStart = moveStart + responseDur;
  const age = Math.max(0, t - moveStart);

  if (body.cruise?.hatch !== hatch) {
    const openDir = respX > .02 ? -1
      : respX < -.02 ? 1
      : sin(state.current + .6) >= 0 ? 1 : -1;
    body.cruise = {
      hatch,
      dir: openDir,
      startX: hatch.replay ? body.x : 0,
      startY: hatch.replay ? body.y : 0,
      stroke: null,
    };
  }
  const cruise = body.cruise;

  if (t < glideStart) {
    const period = responseDur;
    const u = Math.min(t - moveStart, period);
    const active = age > 0;
    body.squeeze = active ? contraction(age) : 0;
    body.rim = active ? contraction(age - .155) : 0;
    const dip = active ? ease(age / .31) * (1 - ease((age - .31) / .34)) : 0;
    const coast = active ? 1 - (1 - ease((age - .34) / .92)) ** 2 : 0;
    const hang = active ? 1 - ease((age - 1.05) / Math.max(.4, period - 1.05)) : 0;
    const lift = coast * hang;
    const approach = active ? 1 - (1 - ease((age - .16) / 1.18)) ** 3 : 0;
    const headroom = unit((respY - minY) / .046);
    const riseAmp = .008 + .014 * headroom;
    let x = cruise.startX + (respX - cruise.startX) * approach + respTurn * (.007 * lift - .003 * dip);
    let y = cruise.startY + (respY - cruise.startY) * approach + .009 * dip - riseAmp * lift;
    if (!hatch.replay) y -= .022 * sin(PI * unit((t - .82) / 1.83));
    // Begin tilting the bell toward open water near the end of the response
    // so the next contraction launches naturally out of the landing spot.
    const preTurn = ease((u - (period - .48)) / .48);
    const baseLean = respTurn * (1 - .42 * ease((age - .75) / .95)) * (1 + .18 * dip - .14 * lift);
    const nextLean = cruise.dir * .52;
    body.lean = baseLean * (1 - preTurn) + nextLean * preTurn;
    if (!hatch.replay) body.lean *= ease((t - 1.35) / 1.27);
    cruise.landX = x;
    cruise.landY = y;
    return { x, y, near, arrived: approach };
  }

  // Open-water glide phase: each contraction launches from the previous landing
  // spot, carrying the bell horizontally across open water in shallow arcs.
  const elapsed = t - glideStart;
  const period = 2.74 - .42 * flow;
  const beat = Math.floor(elapsed / period);
  const tLocal = elapsed - beat * period;
  if (!cruise.stroke || cruise.stroke.beat !== beat) {
    const originX = cruise.stroke ? cruise.stroke.endX : (cruise.landX ?? respX);
    const originY = cruise.stroke ? cruise.stroke.endY : (cruise.landY ?? respY);
    cruise.stroke = planStroke(cruise, originX, originY, bounds, flow, beat);
  }
  const stroke = cruise.stroke;
  body.squeeze = contraction(tLocal);
  body.rim = contraction(tLocal - .155);
  const dip = ease(tLocal / .29) * (1 - ease((tLocal - .29) / .3));
  const glide = 1 - (1 - ease((tLocal - .24) / 1.46)) ** 2.6;
  const climb = ease((tLocal - .32) / .86);
  const settle = ease((tLocal - 1.1) / Math.max(.5, period - 1.1));
  const x = stroke.startX + stroke.dx * glide - stroke.dir * .004 * dip;
  const y = stroke.startY + .006 * dip - stroke.rise * climb + stroke.sink * settle;
  // Tilt into the glide before contraction, then begin turning early at the
  // recovery tail if the next stroke will reverse away from a wall.
  const bank = stroke.dir * (.56 + .12 * dip - .18 * settle);
  const wallTurn = stroke.nextDir !== stroke.dir ? ease((tLocal - (period - .72)) / .72) : 0;
  body.lean = bank * (1 - wallTurn) + (stroke.nextDir * .48) * wallTurn + .08 * sin(elapsed * 1.45);
  return { x, y, near, arrived: 1 };
}

// Track velocity through direction changes. The film and the suspended
// nucleus both need the speed relative to the water, in body radii/s.
function drift(body, x, y, radius, aspect, dt, still) {
  if (still) {
    body.x = x;
    body.y = y;
    body.speed.x = body.speed.y = body.dragX = body.dragY = 0;
    return;
  }
  follow(body, body.speed, 'x', x, 12, dt);
  follow(body, body.speed, 'y', y, 12, dt);
  body.dragX = Math.tanh(body.speed.x * .62 / (radius * aspect));
  body.dragY = Math.tanh(body.speed.y * .62 / radius);
}

// The sprite and contact inverse both consume this pose in full-plate UV.
export function growthPose(body, scene, state, input, still, dt) {
  const { orbCenter: orb, sandBed, tankGlass } = scene.anchors;
  const { meal, test, bed, stimulus, hatch, watching, sample, guided } = input;
  const { time, flow, lumen } = state;
  const stage = body.step;
  let size = growth[stage];
  let x = 0, y = 0;
  body.squash = body.tremor = body.light = body.lean = body.squeeze = body.rim = 0;
  body.drops = body.reference = body.echo = 0;
  body.veins = stage > 2 || sample ? 1 : stage === 2 ? .23 : 0;
  if (bed && !still) {
    const t = time - bed.start;
    const descent = ease(t / 1.02) * (1 - ease((t - 1.32) / 1.55));
    const contact = sin(PI * unit((t - .99) / .54));
    const basalt = bed.sand === 1;
    x = Math.max(-.073, Math.min(.073, bed.x - orb.cx)) * descent;
    y = (sandBed.y0 - orb.cy - orb.radiusY * .46) * descent;
    if (basalt) y -= .019 * sin(PI * unit((t - 1.11) / .8));
    if (!bed.sand) y += .016 * contact;
    body.squash = contact * (basalt ? .11 : .052);
    body.light = sin(PI * unit((t - 1.11) / .97));
  }
  if (stage === 1 && stimulus) {
    const age = time - stimulus.start;
    const reach = still ? 1 : sin(PI * unit((age - .18) / 1.45));
    body.lean = -reach;
    body.light = reach;
    x = -.012 * reach;
    if (stimulus.kind === 'touch') {
      y = .015 * reach;
      body.squash = .064 * reach;
    } else if (stimulus.kind === 'sound' && !still) {
      body.tremor = .037 * reach * sin(age * 13);
    }
  }
  if (meal && !still) {
    const t = time - meal.start;
    const side = meal.x < orb.cx ? -1 : 1;
    const turn = sin(PI * unit((t - .29) / 2.2));
    const pulse = onset => sin(PI * unit((t - onset) / .63));
    body.lean = side * turn;
    size = .82 + .06 * ease((t - .8) / 1.32);
    body.veins = .23 + .77 * ease((t - 1.12) / .93);
    if (meal.id === 'bay') {
      x = .014 * side * sin(2 * PI * unit((t - .5) / 1.92));
      body.light = pulse(1.36);
    } else if (meal.id === 'shoal') {
      x = side * .022 * turn;
      body.light = turn;
    } else if (meal.id === 'well') {
      body.light = pulse(.76) + pulse(1.67);
      body.veins *= .36 + .64 * ease((t - 1.63) / .55);
    } else {
      y = -.015 * pulse(.72) - .022 * pulse(1.48);
      x = side * .017 * sin(2 * PI * unit((t - .45) / 2.2));
      body.squash = -y * 2.8;
      body.light = -y * 17;
    }
  }
  if (stage >= 3) {
    size *= 1 + (guided ? .027 : .075) * (lumen - flow);
    if (lumen > .9 && !hatch) x -= .035 * (lumen - .9) * 10;
  }
  if (test && time - test.start < 2) {
    const t = time - test.start;
    const lift = ease(t / .86) * (1 - ease((t - .93) / 1.04));
    const hanging = 1.13 + (1 - test.hydration) * 2.5;
    if (!still) y = -.43 * orb.radiusY * lift;
    const check = still ? (t < 1 ? .74 : 1.38) : t;
    body.drops = ease((check - .36) / .24) * (1 - ease((check - hanging) / .25));
    body.reference = ease((check - .36) / .24) * (1 - ease((check - 1.13) / .25));
    const wave = still ? Number(t >= 1) : sin(PI * unit((t - 1.05) / .95)) * sin((t - 1.05) * 16);
    body.tremor = wave * (.06 + (test.stimulus - 1) * .5);
    body.echo = wave * .06;
    body.light = Math.abs(wave) * .68;
  }
  if (stage === 4 && !hatch) size *= 1 - state.reaction.pulse * .07;
  if (watching) {
    size *= 1.035;
    body.light = .56;
  }
  if (hatch) {
    const motion = swimResponse(body, hatch, scene, state, still);
    x += motion.x;
    y += motion.y;
    size *= 1 + motion.arrived * (motion.near ? .05 : .01);
    body.light = hatch.warmth;
  } else {
    body.cruise = null;
  }
  if (!still) {
    const tide = state.current;
    x += (.002 + .005 * flow) * (sin(.83 * tide) + .45 * cos(1.37 * tide));
    y += .006 * sin(.67 * tide + .8) + .003 * cos(1.26 * tide);
  }
  const response = still ? 1 : 1 - Math.exp(-dt * 8);
  body.scale += (size - body.scale) * response;
  body.turn += (body.lean - body.turn) * response;
  drift(body, x, y, orb.radiusY * body.scale, scene.height / scene.width, dt, still);
}

// Reuse the water's scattering brush and bubble reflections for close
// interactions. The source follows the glass, the destination follows her.
export function drawStimulus(current, scene, input, body, still) {
  const { meal, stimulus, touch, hatch, memory } = input;
  const { orbCenter } = scene.anchors;
  const r = orbCenter.radiusY, rx = r * scene.height / scene.width;
  const x = orbCenter.cx + body.x, y = orbCenter.cy + body.y;
  const { state, front: ctx, fleck, bubble } = current;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, r);
  if (touch) {
    const progress = unit((performance.now() - touch.start) / 500);
    bloom(ctx, (touch.x - x) / rx, (touch.y - y) / r, .66 + progress, .89 + progress, '#ffdaa855');
  }
  if (body.step === 1 && memory) {
    const source = (memory.sourceX - x) / rx;
    const level = (memory.sourceY - y) / r;
    const t = still || !stimulus ? 1 : unit((state.time - stimulus.start) / 1.18);
    for (const [distance, radius] of [[.62, .11], [.825, .062]]) {
      const u = source + distance;
      const v = level + distance * (.5 + .064 * sin(state.current - distance));
      const size = radius * (1 + .07 * sin(state.current - distance));
      ctx.drawImage(memory.film, u - size, v - size, 2 * size, 2 * size);
    }
    if (t < 1) {
      const u = source + (-.65 - source) * ease(t);
      const v = level * (1 - ease(t)) - (stimulus.kind === 'light' ? .22 * sin(PI * t) : 0);
      ctx.globalAlpha = sin(PI * t) * .44;
      bloom(ctx, u, v, .28, .53, stimulus.colour);
    }
  }
  if (!still && meal) {
    const t = state.time - meal.start;
    const side = meal.x < orbCenter.cx ? -1 : 1;
    const radius = body.scale;
    ctx.save();
    ctx.scale(side, 1);
    ctx.globalCompositeOperation = 'screen';
    // A loose plume curls onto the near side, then disperses into the bell.
    const count = meal.id === 'tide' ? 2 : 1;
    for (let j = 0; j < count; j++) {
      const age = t - .32 - j * .65;
      if (age < 0 || age > 2.24) continue;
      for (let i = 0; i < 52; i++) {
        const q = i / 52;
        const p = unit((age - .63 * q) / 1.61);
        if (p <= 0 || p >= 1) continue;
        const entry = ease(p * 2.8);
        const absorb = ease((p - .33) * 1.56);
        let a = -.98, depth = radius;
        if (meal.id === 'bay') {
          a += 5.04 * absorb;
          depth *= 1.18 - .37 * absorb;
        } else if (meal.id === 'well') {
          depth *= 1 - absorb;
        } else if (meal.id === 'shoal') {
          a += 1.74 * absorb;
        } else {
          a += 3.11 * absorb;
          depth *= 1 + j * .24;
        }
        const u = (meal.x - x) * side / rx * (1 - entry) + entry * cos(a) * depth + .078 * sin(i * 13 + t);
        const v = (meal.level - y) / r * (1 - entry) + entry * sin(a) * depth + .09 * cos(i * 21 - t);
        const size = .12 + .18 * q + .065 * sin(i * 4);
        ctx.globalAlpha = sin(PI * p) * (.12 + .12 * cos(i * 8) ** 2);
        ctx.drawImage(fleck, u - size, v - size, 2 * size, 2 * size);
      }
    }
    ctx.restore();
  }
  if (hatch?.gesture === 'knock') {
    const side = hatch.point.x < orbCenter.cx ? -1 : 1;
    for (let i = 0; i < 2; i++) {
      const t = still ? .41 : (hatch.time - 3.07 - i * .27) / 1.98;
      if (t < 0 || t >= 1) continue;
      const dx = side * (.82 + .42 * t + .13 * i);
      const dy = .16 - t * 1.65 - i * .21;
      const size = i ? .091 : .13;
      ctx.globalAlpha = (1 - t) * ease(t * 6);
      ctx.drawImage(bubble, dx - size, dy - size, size * 2, size * 2);
    }
  }
  ctx.restore();
}
