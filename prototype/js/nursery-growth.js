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
  if (hatch.departure) {
    const from = hatch.departure;
    const age = hatch.time - from.start;
    const settle = 1 - ease(age / .32);
    const coast = ease((age - .26) / 1.06);
    const dip = sin(PI * unit(age / .58));
    body.squeeze = from.squeeze * settle + contraction(age);
    body.rim = from.rim * settle + contraction(age - .155);
    body.lean = from.turn * settle - .42 * Math.tanh(from.x / .04) * (1 - settle) * (1 - coast);
    return {
      x: from.x * (1 - coast),
      y: from.y * (1 - coast) + .008 * dip - .018 * coast,
      near: false, arrived: 1,
    };
  }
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
  const shade = unit((state.lumen - .9) * 20);
  const respX = Math.max(minX, Math.min(maxX, dx * (1 - .4 * shade) - .026 * shade));
  const respY = Math.max(minY + .014, Math.min(maxY, dy + .022 * shade));

  if (still) {
    const arrived = Number(t >= hatch.moveAt);
    body.lean = respTurn * .48 * arrived;
    return { x: respX * arrived, y: respY * arrived, near, arrived };
  }

  const { moveAt: moveStart, glideAt: glideStart } = hatch;
  const age = Math.max(0, t - moveStart);

  if (body.cruise?.hatch !== hatch) {
    const openDir = respX > .02 ? -1
      : respX < -.02 ? 1
      : sin(state.current + .6) >= 0 ? 1 : -1;
    body.cruise = {
      hatch,
      dir: openDir,
      startX: body.x,
      startY: body.y,
      stroke: null,
    };
  }
  const cruise = body.cruise;

  if (t < glideStart) {
    const period = glideStart - moveStart;
    const active = age > 0;
    const tuck = hatch.temperature === 19 ? sin(PI * unit((t - 2.6) / .9)) : 0;
    body.squeeze = active ? contraction(age) : .64 * tuck;
    body.rim = active ? contraction(age - .155) : 0;
    const dip = active ? ease(age / .31) * (1 - ease((age - .31) / .34)) : 0;
    const coast = active ? 1 - (1 - ease((age - .34) / .92)) ** 2 : 0;
    const hang = active ? 1 - ease((age - 1.05) / Math.max(.4, period - 1.05)) : 0;
    const lift = coast * hang;
    const approach = active ? 1 - (1 - ease((age - .16) / 1.18)) ** 3 : 0;
    const headroom = unit((respY - minY) / .046);
    const riseAmp = .008 + .014 * headroom;
    let x = cruise.startX + (respX - cruise.startX) * approach + respTurn * (.007 * lift - .003 * dip);
    let y = cruise.startY + (respY - cruise.startY) * approach + .009 * dip - riseAmp * lift + .014 * tuck;
    if (!hatch.replay) y -= .022 * sin(PI * unit((t - .82) / 1.83));
    // Begin tilting the bell toward open water near the end of the response
    // so the next contraction launches naturally out of the landing spot.
    const preTurn = ease((t - glideStart + .48) / .48);
    const baseLean = respTurn * ease(age / .34) * (1 - .42 * ease((age - .75) / .95)) * (1 + .18 * dip - .14 * lift);
    const nextLean = cruise.dir * .52;
    body.lean = baseLean * (1 - preTurn) + nextLean * preTurn;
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
function drift(body, x, y, radius, aspect, dt, still, rate) {
  if (still) {
    body.x = x;
    body.y = y;
    body.speed.x = body.speed.y = body.dragX = body.dragY = 0;
    return;
  }
  follow(body, body.speed, 'x', x, rate, dt);
  follow(body, body.speed, 'y', y, rate, dt);
  body.dragX = Math.tanh(body.speed.x * .62 / (radius * aspect));
  body.dragY = Math.tanh(body.speed.y * .62 / radius);
}

// Touch travels through the film, sound mainly displaces the suspended core.
function receiveObject(body, stimulus, age, still) {
  const t = still ? .5 : unit((age - .18) / 1.45);
  const reach = sin(PI * t);
  let x = -.012 * reach, y = 0;
  body.lean = -reach;
  body.light = reach;
  if (stimulus.kind === 'touch') {
    y = .015 * reach;
    body.squash = .064 * reach;
  }
  switch (stimulus.id) {
    case 'pebble':
      x -= .014 * sin(2 * PI * t);
      break;
    case 'glass-float':
      y = .032 * sin(2 * PI * t);
      body.squash = 2.8 * y;
      break;
    case 'moisture-blanket':
      body.drops = ease(t * 3) * (1 - ease((t - .8) * 5));
      break;
    case 'picture-leaf':
      body.squash *= .55 + .55 * cos(6 * PI * t);
      break;
    case 'herbarium-press':
      body.tremor = .068 * sin(38 * t) * sin(PI * unit((t - .26) / .24));
      break;
    case 'drift-bottle':
      y *= 1.9;
      body.light *= .42;
      break;
    case 'ring':
      body.tremor = .046 * reach * sin(18 * t);
      break;
    case 'music-box':
      body.tremor = .048 * reach * sin(36 * t - 16 * t * t);
      break;
    case 'ocean-shell':
      body.lean *= cos(2 * PI * t);
      x *= 1.6 * cos(2 * PI * t);
      break;
    case 'sound-box':
      body.tremor = .044 * sin(10 * t) * (1 - t);
      body.squash = .044 * reach;
      break;
    case 'ether-sand':
      body.light *= .64 - .36 * cos(5 * PI * t);
      y = .018 * reach;
      break;
  }
  return { x, y };
}

// The sprite and contact inverse both consume this pose in full-plate UV.
export function growthPose(body, scene, state, input, still, dt) {
  const { orbCenter: orb, sandBed, tankGlass } = scene.anchors;
  const { meal, test, bed, stimulus, hatch, watching, sample, guided, handoff, temperatureTrial, peek } = input;
  const { time, flow, lumen } = state;
  const stage = body.step;
  let size = stage === 2 && !sample ? .82 : growth[stage];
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
    ({ x, y } = receiveObject(body, stimulus, time - stimulus.start, still));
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
    if (guided && !hatch) {
      const shade = ease((lumen - .9) / .04);
      const dim = ease((.2 - lumen) / .2);
      const edge = ease((lumen - .72) / .18) * (1 - shade);
      x += .014 * edge - .042 * shade;
      y += .013 * dim + .019 * shade;
      size *= 1 - .09 * shade;
      body.lean = .63 * edge - .86 * shade;
      body.squash += .058 * shade;
      body.light = dim * .52;
    }
  }
  if (test && time - test.start < 2) {
    const t = time - test.start;
    const lift = ease(t / .86) * (1 - ease((t - .93) / 1.04));
    const hanging = 1.13 + (1 - test.hydration) * 2.5;
    if (!still) y -= .43 * orb.radiusY * lift;
    const check = still ? (t < 1 ? .74 : 1.38) : t;
    body.drops = ease((check - .36) / .24) * (1 - ease((check - hanging) / .25));
    body.reference = ease((check - .36) / .24) * (1 - ease((check - 1.13) / .25));
    const wave = still ? Number(t >= 1) : sin(PI * unit((t - 1.05) / .95)) * sin((t - 1.05) * 16);
    body.tremor = wave * (.06 + (test.stimulus - 1) * .5);
    body.echo = wave * .06;
    body.light = Math.abs(wave) * .68;
  }
  if (temperatureTrial) {
    const t = time - temperatureTrial.start;
    const age = t - temperatureTrial.wait;
    const tuck = still ? 0 : sin(PI * unit(t / temperatureTrial.wait));
    const lean = still ? Number(age >= 0 && age < temperatureTrial.linger)
      : ease(age / .38) * (1 - ease((age - temperatureTrial.linger - .38) / .42));
    body.squash += .065 * tuck;
    body.light += .63 * lean;
    y += .009 * tuck - .012 * lean;
    body.lean -= .52 * lean;
  }
  if (peek) {
    const reach = still ? 1 : sin(PI * unit((time - peek.start - .15) / 1.3));
    x += .024 * reach;
    y -= .014 * reach;
    body.lean += .84 * reach;
    body.light += .66 * reach;
  }
  if (stage === 4 && !hatch) size *= 1 - state.reaction.pulse * .07;
  // The membrane gathers before a change, releases into the new size,
  // then the threads unfurl behind it. Keep the hit area on the same pose.
  const arrival = time - body.arrivedAt;
  const reach = stage === 0 ? 0 : stage === 1 ? .44 : 1;
  body.reach = reach;
  if (guided && body.arrivedAt !== undefined && !still && !hatch) {
    const gather = handoff?.forward ? ease(1 - (handoff.end - time) / .38) : 0;
    const release = stage ? 1 - ease(arrival / .64) : 0;
    const pulse = Math.max(gather, release);
    const unfurl = ease((arrival - .12) / .72);
    body.reach = body.startReach + (reach - body.startReach) * unfurl;
    size += (body.startSize - size) * (1 - ease(arrival / .58));
    size *= 1 - .035 * gather;
    body.squash += pulse * .042;
    body.light = Math.max(body.light, pulse * .78);
    y += .008 * pulse;
  }
  if (watching) {
    size *= 1.035;
    body.light = .56;
  }
  if (hatch) {
    const motion = swimResponse(body, hatch, scene, state, still);
    x += motion.x;
    y += motion.y;
    size *= 1 + motion.arrived * (motion.near ? .05 : .01);
    body.light = hatch.departure ? ease((hatch.time - hatch.departure.start - .45) / .96) : hatch.warmth;
    if (hatch.replyAt !== undefined) {
      const answer = still ? .4 : sin(PI * unit((hatch.time - hatch.replyAt) / 1.15));
      body.lean += .24 * answer * Math.tanh((hatch.point.x - orb.cx - body.x) / .04);
      body.light += .64 * answer;
    }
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
  const lingering = hatch?.temperature === 21 && !hatch.departure && hatch.time > hatch.arriveAt && hatch.time < hatch.glideAt;
  drift(body, x, y, orb.radiusY * body.scale, scene.height / scene.width, dt, still, lingering ? 7 : 12);
}

// Keep refractions and contact marks local to the side facing the keepsake.
function scatter(ctx, stimulus, t, u, v) {
  const { id, colour } = stimulus;
  const spread = sin(PI * t);
  ctx.save();
  ctx.translate(u, v);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = spread * .75;
  if (id === 'shard' || id === 'lamp-prism') {
    const colours = id === 'shard' ? [colour, colour, colour] : ['#ffa577', '#9fffdc', '#a2bcff'];
    colours.forEach((tint, i) => {
      const phase = t * 3 + i * 2.1;
      bloom(ctx, .33 * cos(phase), .42 * sin(phase), .14, .24, tint);
    });
  } else if (id === 'ether-sand' || id === 'storm-glass') {
    const snow = id === 'storm-glass';
    for (let i = 0; i < 12; i++) {
      const dx = .32 * sin(i * 3.7 + t);
      const dy = .82 * (t - .55) + .21 * cos(i * 7);
      bloom(ctx, dx, dy, .055, snow ? .13 : .055, snow ? '#edfaff' : colour);
    }
  } else if (id === 'silver-spoon' || id === 'thermo-card') {
    bloom(ctx, 0, 0, .34, .56, '#84dfff');
    ctx.globalAlpha = spread * ease((t - .28) / .38);
    const radius = id === 'thermo-card' ? .52 * t : .21;
    bloom(ctx, 0, 0, radius, .54, '#ffb765');
  } else if (id === 'nacre-shell') {
    bloom(ctx, .28 * spread, .48 * cos(PI * t), .22, .69, '#88eaff');
  } else if (id === 'magnifying-glass' || id === 'field-scope') {
    const size = .58 - .47 * ease(t * 1.6);
    bloom(ctx, 0, 0, size, size, id === 'field-scope' ? '#aff6ff' : '#ffbb6c');
    if (id === 'field-scope') bloom(ctx, .19, -.09, size * .64, size * .64, '#ccfaff');
  } else if (id === 'waterproof-marker') {
    bloom(ctx, 0, .38 * cos(PI * t), .037, .46, '#83ebff');
  } else {
    ctx.globalAlpha *= .58;
    bloom(ctx, 0, 0, .28, .53, colour);
  }
  ctx.restore();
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
  if (touch && !touch.drag) {
    const progress = unit((performance.now() - touch.start) / 500);
    bloom(ctx, (touch.x - x) / rx, (touch.y - y) / r, .66 + progress, .89 + progress, '#ffdaa855');
  }
  if (body.step === 1 && memory) {
    const source = (memory.sourceX - x) / rx;
    const level = (memory.sourceY - y) / r;
    const t = !stimulus ? 1 : still ? .64 : unit((state.time - stimulus.start) / 1.46);
    for (const [distance, radius] of [[.62, .11], [.825, .062]]) {
      const u = source + distance;
      const v = level + distance * (.5 + .064 * sin(state.current - distance));
      const size = radius * (1 + .07 * sin(state.current - distance));
      ctx.drawImage(memory.film, u - size, v - size, 2 * size, 2 * size);
    }
    if (t < 1) {
      const arrival = ease(t * 1.45);
      const u = source + (-.65 - source) * arrival;
      const v = level * (1 - arrival) - (stimulus.kind === 'light' ? .22 * sin(PI * t) : 0);
      scatter(ctx, stimulus, t, u, v);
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
      const t = still ? .41 : (hatch.time - hatch.moveAt - .64 - i * .27) / 1.98;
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
