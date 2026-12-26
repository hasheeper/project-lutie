import { makeGlass, makeInstruments, makeRoom, makeShade, surface } from './nursery-stage.js';
import { waterSamples, tuningAt } from './runtime/game/nursery.js';
import { follow, growthPose, drawStimulus } from './nursery-growth.js';
import { makeJelly, makeSand } from './nursery-orb.js';
import { createLens, createWaterline } from './nursery-water.js';
import { createCurrent } from './nursery-current.js';
import { installDials, installTemperature } from './nursery-dials.js';
import { rhythms } from './runtime/game/nursery-memory.js';
import { createSeascape } from './nursery-sea.js';
import { createImpressions } from './nursery-impressions.js';

// Comparable horizontal and vertical travel in a wide viewport.
const travelX = .0092, travelY = .0156;
const frameX = .025, frameY = .025;
const maxGain = 2;
const percent = value => value * 100 + '%';

function place(parent, { canvas, left, top, width, height }) {
  Object.assign(canvas.style, {
    left: percent(left), top: percent(top), width: percent(width), height: percent(height),
  });
  parent.append(canvas);
}

// All offsets are in full plate UV, even for a small cropped sprite.
function move(element, dx, dy, width = 1, height = 1) {
  element.style.transform = 'translate3d(' + percent(dx / width) + ',' + percent(dy / height) + ',0)';
}

function aim(position) {
  const t = Math.min(1, Math.abs(position - .5) / .48);
  return Math.sign(.5 - position) * t * (1 + t * (1 - t));
}

export function mountNursery(root, scene, L, options = {}) {
  const { dormant = false, initial, onDials, onCore } = options;
  const { width, height, parallax, anchors: { tankGlass, orbCenter } } = scene;
  const guided = !!options.onGesture && !dormant;
  let arriving = options.arriving;
  const body = { x: 0, y: 0, speed: { x: 0, y: 0 }, turn: 0, scale: guided ? .64 : 1, step: guided ? 0 : 4 };
  let sample, meal, test, bed, stimulus, hatch, handoff;
  let temperature = initial?.temperature ?? 20;
  let temperatureTrial, glareSince, peek, afterglow;
  let sheltered = false;
  let watching = false;
  let idleSince = performance.now();
  let touch, firstTap;
  const viewport = root.querySelector('.nursery__plate');
  const world = document.createElement('div');
  world.className = 'nursery__world';
  const near = document.createElement('div');
  near.className = 'nursery__near';
  const { sea, wall, table } = makeRoom(scene);
  const ocean = createSeascape(scene, sea);
  const lens = createLens(scene, sea, ocean.offshore, wall);
  const { glass, glint } = makeGlass(scene);
  const water = createWaterline(scene, ocean.daylight);
  water.update(0);
  const jelly = makeJelly(scene, { dormant });
  const controls = makeInstruments(scene);
  const shade = makeShade(scene);
  const current = createCurrent(scene, water, L.Audio, { ...options, body });
  const { x0, y0, x1, y1 } = tankGlass;
  const tankWidth = x1 - x0, tankHeight = y1 - y0;
  const tankBox = { left: x0, top: y0, width: tankWidth, height: tankHeight };
  viewport.append(world);
  world.append(sea, ocean.offshore, wall, near);
  place(near, lens);
  near.append(table);
  const rear = document.createElement('div');
  const lip = document.createElement('div');
  near.append(rear);
  place(near, { canvas: current.back.canvas, ...tankBox });
  near.append(lip);
  const impressions = createImpressions(scene, near, L, dormant);
  place(near, jelly);
  place(near, water);
  place(near, { canvas: current.front.canvas, ...tankBox });
  near.append(glass);
  place(near, { canvas: glint, ...tankBox });
  near.append(shade);
  place(near, current.reflection);
  place(near, controls);

  const lamp = scene.anchors.wallLamp;
  const lampButton = document.createElement('button');
  lampButton.className = 'nursery__lamp';
  lampButton.hidden = !dormant;
  lampButton.type = 'button';
  lampButton.setAttribute('aria-label', '拧暖左侧灯');
  Object.assign(lampButton.style, {
    left: percent(lamp.cx), top: percent(lamp.cy),
    width: percent(lamp.glowRadiusY * height / width), height: percent(lamp.glowRadiusY),
  });
  lampButton.onclick = () => dormant ? leaveWarmth('lamp', lamp) : options.onGesture('lamp');
  if (guided || dormant) world.append(lampButton);

  const speed = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  let spanX, spanY;
  let lensX, lensY, lensDirty;
  function resize() {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    // Frame the tank a little closer to centre, allowing for full travel
    // on the short side of the crop even at maximum parallax gain.
    const zoom = Math.max(
      w * (1 + 2 * (frameX + travelX * maxGain)) / width,
      h * (1 + 2 * (frameY + travelY * maxGain)) / height,
    );
    spanX = width * zoom / w;
    spanY = height * zoom / h;
    world.style.width = percent(spanX);
    world.style.height = percent(spanY);
    world.style.left = percent((1 - spanX) / 2 + frameX);
    world.style.top = percent((1 - spanY) / 2 + frameY);
    project();
  }

  function project() {
    const x = eye.x * travelX / spanX;
    const y = eye.y * travelY / spanY;
    move(sea, x * parallax.far, y * parallax.far);
    move(ocean.offshore, x * parallax.far, y * parallax.far);
    move(wall, x * parallax.mid, y * parallax.mid);
    move(near, x * parallax.near, y * parallax.near);
    move(glint, -.42 * x, -.34 * y, tankWidth, tankHeight);
    current.view.x = -.1 * x;
    current.view.y = -.14 * y;
    if (guided || dormant) lampButton.style.translate = percent(x * parallax.mid * width / (lamp.glowRadiusY * height)) + " " + percent(y * parallax.mid / lamp.glowRadiusY);
    water.setView(eye.y);
    lensX = x;
    lensY = y;
    lensDirty = true;
  }
  resize();

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = root.closest('.stage');
  const reduced = () => motion.matches || stage?.hasAttribute('data-reduced-motion');
  const events = new AbortController();
  const { signal } = events;
  let raw, lastSand, lastView;
  let paused = reduced();
  let fade = 0;
  let dirty = false;
  const dials = installDials(near, scene, (values, key, x, sound) => {
    dirty = true;
    test = temperatureTrial = null;
    if (values.lumen > .72 && peek) {
      peek = null;
      options.onLightReturn(false);
    }
    if (sound) L.Audio?.nurseryDial(x, values[key]);
    onDials?.(values);
  }, signal, initial, guided);
  const setTemperature = guided && installTemperature(near, scene.anchors.pilotLamp, value => {
    if (body.step !== 3 || handoff) return;
    temperature = value;
    test = null;
    temperatureTrial = { start: current.state.time, ...rhythms[value] };
    dirty = true;
    options.onTemperature(value);
    L.Audio?.nurseryDial(scene.anchors.pilotLamp.cx, (value - 19) / 2);
  });
  function drawControls() {
    const showTemperature = dormant || guided && body.step >= 3;
    controls.draw(dials.values, showTemperature ? temperature : undefined);
    if (guided || dormant) {
      const reading = showTemperature ? ' · 水温' + rhythms[temperature].name : '';
      viewport.setAttribute('aria-label', '生态缸与黄铜旋钮' + reading);
    }
  }
  drawControls();
  let returning = false;
  let gain = L.store.get('parallax');
  const contact = { x: 4, y: 0, pressed: false };
  let pointer, press, stroked = false;

  // Invert the live near-plane and bell offsets even while the pointer
  // holds still and the camera is still settling.
  function locateContact() {
    if (!pointer) {
      contact.x = 4;
      contact.y = 0;
      return;
    }
    const u = .5 + (pointer.u - .5 - frameX) / spanX - lensX * parallax.near - current.view.x;
    const v = .5 + (pointer.v - .5 - frameY) / spanY - lensY * parallax.near - current.view.y;
    contact.x = (u - orbCenter.cx - body.x) * width / (height * orbCenter.radiusY * 1.06 * body.scale);
    contact.y = (v - orbCenter.cy - body.y) / (orbCenter.radiusY * body.scale);
  }

  function clearContact() {
    pointer = press = null;
    contact.pressed = false;
  }

  function recentre() {
    clearContact();
    target.x = target.y = 0;
    returning = true;
  }

  function stroke() {
    if (stroked) return;
    stroked = true;
    L.Audio?.nurseryStroke(orbCenter.cx);
  }

  function trackPointer(event) {
    if (!event.isPrimary || reduced() || world.hidden) return;
    if (event.target !== viewport || dials.dragging) {
      clearContact();
      return;
    }
    const box = viewport.getBoundingClientRect();
    const u = (event.clientX - box.left) / box.width;
    const v = (event.clientY - box.top) / box.height;
    pointer = { u, v };
    if (press) {
      if (Math.hypot(u - press.u, v - press.v) > .01) stroke();
      return;
    }
    if (!gain || event.buttons || event.pointerType === 'touch') return;
    target.x = gain * aim(u);
    target.y = gain * aim(v);
    returning = false;
  }
  function position(event) {
    const rect = near.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  }
  function inGlass({ x, y }) {
    return x >= water.left && x <= water.left + water.width && y >= y0 && y <= y1;
  }
  function wakeUp() {
    idleSince = performance.now();
    if (watching) {
      watching = false;
      fade = .3;
      options.onWatch(false);
    }
  }
  function cancelTouch() {
    clearTimeout(touch?.hold);
    touch = firstTap = null;
    wakeUp();
  }
  function validTouch(event) {
    if (!touch || touch.id !== event.pointerId) return false;
    const point = position(event);
    return inGlass(point) && Math.hypot(point.x - touch.x, (point.y - touch.y) * height / width) < .014;
  }
  function warmLamp() {
    const glow = document.createElement('div');
    glow.className = 'nursery__lamplight';
    glow.style.background = 'radial-gradient(ellipse at ' + percent(lamp.cx) + ' ' + percent(lamp.cy)
      + ', #ffbd6390, #ffc77b38 33%, transparent 70%)';
    world.append(glow);
    return glow;
  }
  // The empty tank retains heat in the glass. It never runs the hatching clock.
  function leaveWarmth(gesture, point) {
    afterglow?.glow?.remove();
    afterglow = { gesture, point, start: current.state.time, glow: gesture === 'lamp' ? warmLamp() : null };
    fade = rhythms[temperature].linger + .6;
  }
  function palm(point) {
    if (dormant) leaveWarmth('palm', point);
    else options.onGesture('palm', point);
  }
  function startTouch(event) {
    if (hatch && !['palm', 'lamp'].includes(hatch.gesture)) return;
    const point = position(event);
    if (!inGlass(point)) return;
    wakeUp();
    const id = event.pointerId;
    viewport.setPointerCapture(id);
    touch = { ...point, id, start: event.timeStamp };
    if (hatch) {
      touch.drag = true;
      return;
    }
    touch.hold = setTimeout(() => {
      if (!touch || touch.id !== id) return;
      touch.drag = true;
      firstTap = null;
      palm(point);
    }, 500);
  }
  function shiftLight(point, origin) {
    hatch.point = point;
    if (hatch.time >= hatch.arriveAt) {
      hatch.glideAt = hatch.time + rhythms[temperature].linger;
      if (body.cruise) body.cruise.stroke = null;
      const travel = point.x - origin.x;
      hatch.track = null;
      if (hatch.gesture === 'palm' && !hatch.followed && Math.abs(travel) >= .024) {
        hatch.track = { bodyX: origin.bodyX, dir: Math.sign(travel) };
      }
    }
    fade = .3;
  }
  function dragLight(event) {
    const point = position(event);
    if (!inGlass(point)) return;
    if (dormant) return leaveWarmth('palm', point);
    if (!hatch || hatch.departure || handoff) return;
    const dx = point.x - touch.x;
    if (Math.abs(dx) < .002 && Math.abs(point.y - touch.y) < .003) return;
    if (!touch.origin || hatch.time < hatch.arriveAt) touch.origin = { x: touch.x, bodyX: body.x };
    Object.assign(touch, point);
    shiftLight(point, touch.origin);
  }
  function endTouch(event) {
    if (touch.drag) return cancelTouch();
    if (!validTouch(event)) return cancelTouch();
    const point = position(event);
    const elapsed = event.timeStamp - touch.start;
    clearTimeout(touch.hold);
    touch = null;
    if (elapsed >= 500) return palm(point);
    if (elapsed > 240) return cancelTouch();
    const second = firstTap && event.timeStamp - firstTap.time <= 600 &&
      Math.hypot((point.x - firstTap.x) * width / height, point.y - firstTap.y) < .062;
    knock(point.x, point.y, !!second);
    if (second) {
      firstTap = null;
      if (!dormant) options.onGesture('knock', point);
    } else {
      firstTap = { ...point, time: event.timeStamp };
    }
  }
  root.addEventListener('pointermove', event => {
    if (guided && body.step === 4 && !hatch) wakeUp();
    if (touch?.drag && touch.id === event.pointerId) return dragLight(event);
    if (touch && !validTouch(event)) cancelTouch();
    trackPointer(event);
  }, { signal });
  root.addEventListener('keydown', event => {
    wakeUp();
    if (!hatch || hatch.done || hatch.departure || handoff || !['palm', 'lamp'].includes(hatch.gesture)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = hatch.point.x + (event.key === 'ArrowRight' ? .046 : -.046);
    const x = Math.max(water.left, Math.min(water.left + water.width, next));
    shiftLight({ x, y: hatch.point.y }, { x: hatch.point.x, bodyX: body.x });
  }, { signal });
  root.addEventListener('pointerdown', wakeUp, { signal });
  window.addEventListener('blur', cancelTouch, { signal });
  viewport.addEventListener('pointercancel', cancelTouch, { signal });
  viewport.addEventListener('lostpointercapture', event => {
    if (touch?.id === event.pointerId) cancelTouch();
  }, { signal });
  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stroked = false;
    if ((guided || dormant) && body.step === 4 && event.target === viewport) return startTouch(event);
    if (dormant || event.target !== viewport || jelly.canvas.hidden || world.hidden || reduced()) return;
    trackPointer(event);
    locateContact();
    if (Math.hypot(contact.x, contact.y) > 1.38) return;
    press = { ...pointer, id: event.pointerId, start: event.timeStamp };
    contact.pressed = true;
    viewport.setPointerCapture(event.pointerId);
  }, { signal });
  viewport.addEventListener('pointerup', event => {
    if (!event.isPrimary) return;
    if (touch) return endTouch(event);
    if (press && event.timeStamp - press.start > 220) stroke();
    press = null;
    contact.pressed = false;
    if (event.pointerType === 'touch') pointer = null;
  }, { signal });
  viewport.addEventListener('pointercancel', clearContact, { signal });
  root.addEventListener('pointerleave', recentre, { signal });
  window.addEventListener('blur', recentre, { signal });

  function resetCamera() {
    recentre();
    speed.x = speed.y = eye.x = eye.y = 0;
    project();
  }
  const unsubscribe = L.store.on('parallax', value => {
    gain = L.clamp(value, 0, maxGain);
    if (!gain) resetCamera();
    else recentre();
  }, true);
  function drop(x = orbCenter.cx, item) {
    if (dormant) return;
    if (item) {
      sample = item;
      options.onDrop?.();
      if (reduced()) options.onAbsorb?.();
      meal = { ...item, x, start: current.state.time, level: water.level(x) };
      current.clearSample();
    }
    current.drop(x, reduced(), item?.tint);
    fade = .25;
  }

  function imprint(item, colour) {
    stimulus = { start: current.state.time, kind: item.kind, id: item.id, colour };
    fade = .3;
    L.Audio?.nurserySubmerge(impressions.decor.x, 'decor');
  }

  function knock(x, y, reply = true) {
    current.knock(x, y, reduced());
    L.Audio?.nurseryKnock(x, reply && !dormant && !jelly.canvas.hidden);
    fade = .25;
  }

  viewport.addEventListener('click', event => {
    if (event.target !== viewport || world.hidden || stroked) return;
    if (dormant || guided && body.step === 4) return;
    const { x, y } = position(event);
    if (!inGlass({ x, y })) return;
    const crystal = !dormant && current.coreAt(x, y);
    if (crystal && !onCore) return crystal.button.click();
    if (crystal && onCore(crystal.id)) return;
    if (y > scene.anchors.sandBed.y0 - .038 && (body.step === 0 || !guided)) {
      pressBed(x);
    } else if (!dormant && y < water.level(x, 1) + .022) {
      drop(x, body.step === 2 ? sample : undefined);
    } else knock(x, y);
  }, { signal });

  function pressBed(x) {
    fade = .3;
    if (!guided || reduced()) {
      if (guided) options.onContact();
      return current.touchBed(x, reduced());
    }
    bed = { x, start: current.state.time, sand: lastSand };
  }

  function arrive() {
    arriving = false;
    pressBed(orbCenter.cx);
  }

  function trial() {
    temperatureTrial = null;
    test = { start: current.state.time, ...tuningAt(dials.values.flow) };
    if (!reduced()) current.displaceSurface(.4);
    L.Audio?.nurserySubmerge(orbCenter.cx, 'decor');
    fade = 2.1;
  }

  // Finish the selected action before replacing it. A quick advance can
  // shorten its tail without speeding up the camera, sea or idle breathing.
  function settle(target, done) {
    cancelTouch();
    recentre();
    const forward = target > body.step;
    const now = current.state.time;
    let end = now + .2;
    if (forward) {
      end = now + (body.step === 3 ? .62 : .38);
      if (bed) end = Math.max(end, bed.start + 2.42);
      if (stimulus) end = Math.max(end, stimulus.start + 1.43);
      if (meal) end = Math.max(end, meal.start + 2.32);
      if (test) end = Math.max(end, test.start + 2);
      if (dials.values.lumen <= .72 && (sheltered || peek && !peek.done)) end = Math.max(end, now + 1.25);
    }
    handoff = { forward, end, pace: Math.max(1, (end - now) / 1.08), done };
  }

  function stageStep(step, draft, replay) {
    cancelTouch();
    recentre();
    hatch?.glow?.remove();
    hatch = null;
    body.arrivedAt = current.state.time;
    body.startSize = body.scale;
    body.startReach = body.reach ?? 0;
    body.step = step;
    body.replay = replay;
    lampButton.hidden = step !== 4;
    const previous = sample;
    sample = step >= 2 ? waterSamples.find(item => item.id === draft.sampleId) : undefined;
    if (sample !== previous) current.clearSample(sample?.tint);
    meal = test = bed = stimulus = temperatureTrial = peek = null;
    glareSince = undefined;
    sheltered = false;
    dials.lock(step !== 3, step < 3 ? { flow: .5, lumen: .5 } : draft);
    setTemperature(step, temperature);
    drawControls();
    fade = .35;
    if (step === 0 && !arriving) arrive();
    if (step === 3) trial();
    draw(0);
  }

  function hatchBell(gesture, done, point) {
    if (dormant || hatch) return;
    if (!touch?.drag) cancelTouch();
    recentre();
    lampButton.hidden = true;
    const target = {
      lamp: { x: x0 + .06, y: lamp.cy },
      palm: { x: orbCenter.cx - .095, y: orbCenter.cy + .04 },
      knock: { x: orbCenter.cx + .09, y: orbCenter.cy - .032 },
      watch: { x: orbCenter.cx, y: orbCenter.cy + .022 },
    };
    const rhythm = rhythms[temperature];
    const moveAt = 2.6 + rhythm.wait;
    const arriveAt = moveAt + 1.2;
    hatch = { gesture, done, point: point ?? target[gesture], elapsed: 0, time: body.replay ? 2.6 : 0, open: body.replay ? 1 : 0, warmth: 0,
      moveAt, arriveAt, glideAt: arriveAt + rhythm.linger, temperature,
      replay: body.replay, secondTap: gesture === 'knock' && !point, last: performance.now() };
    if (gesture === 'lamp') hatch.glow = warmLamp();
    if (hatch.secondTap) knock(hatch.point.x, hatch.point.y, false);
  }
  document.addEventListener('visibilitychange', () => {
    cancelTouch();
    if (hatch) hatch.last = performance.now();
  }, { signal });

  function unfold() {
    const now = performance.now();
    const delta = (now - hatch.last) / 1000;
    hatch.elapsed += delta;
    hatch.time += delta * (paused ? 7 : 1);
    hatch.last = now;
    if (hatch.secondTap && hatch.elapsed >= .29) {
      knock(hatch.point.x, hatch.point.y);
      hatch.secondTap = false;
    }
    if (hatch.glow) hatch.glow.style.opacity = Math.min(1, hatch.elapsed * 2);
    const t = hatch.time - (hatch.replay ? 2.6 : 0);
    if (!hatch.replay) hatch.open = paused ? Number(t > 2.6) : Math.min(1, Math.max(0, (t - 1.04) / 1.42));
    hatch.warmth = paused ? 0 : Math.sin(Math.PI * Math.min(1, t / 2.8)) ** 2;
    if (!hatch.replay && !hatch.sounded && t >= .56) {
      hatch.sounded = true;
      L.Audio?.nurseryHatch();
    }
    return hatch.time >= hatch.arriveAt && !hatch.secondTap;
  }

  function checkLight() {
    const { time, lumen } = current.state;
    if (dials.values.lumen > .9 && lumen > .9) {
      glareSince ??= time;
      if (time - glareSince >= .3) sheltered = true;
    } else {
      glareSince = undefined;
    }
    if (sheltered && dials.values.lumen <= .72) {
      sheltered = false;
      peek = { start: time, done: false };
    }
  }

  function draw(dt) {
    if (ocean.update(dt, paused) || lensDirty) {
      lens.draw(lensX, lensY);
      lensDirty = false;
    }
    const exposure = ocean.daylight.sample(orbCenter.cx);
    if (afterglow) {
      const age = current.state.time - afterglow.start;
      afterglow.opacity = Math.min(1, (rhythms[temperature].linger + .45 - age) / .45);
      if (afterglow.glow) afterglow.glow.style.opacity = Math.max(0, afterglow.opacity);
      if (afterglow.opacity <= 0) {
        afterglow.glow?.remove();
        afterglow = null;
      }
    }
    current.step(dt, dials.values, paused, exposure, hatch ?? afterglow, dt * (handoff?.pace ?? 1));
    impressions.draw(current, body, dt, paused);
    if (!dormant && !jelly.canvas.hidden) {
      if (bed && !bed.touched && (paused || current.state.time - bed.start >= 1.18)) {
        bed.touched = true;
        options.onContact?.();
        current.touchBed(bed.x, paused);
      }
      if (meal && !meal.absorbed && (paused || current.state.time - meal.start >= 2.05)) {
        meal.absorbed = true;
        options.onAbsorb?.();
      }
      if (test) {
        const elapsed = current.state.time - test.start;
        const phase = elapsed < 1.05 ? 'hydration' : elapsed < 2 ? 'stimulus' : '';
        if (phase !== test.phase) options.onTrial?.(phase);
        test.phase = phase;
        if (!phase) test = null;
      }
      if (guided && body.step === 3) checkLight();
      if (temperatureTrial && current.state.time - temperatureTrial.start > temperatureTrial.wait + temperatureTrial.linger + .8) {
        temperatureTrial = null;
        options.onTrial('');
      }
      const input = { meal, test, bed, stimulus, memory: impressions.decor, hatch, watching, touch, sample, guided, handoff,
        temperatureTrial, peek };
      const previousRim = body.rim;
      growthPose(body, scene, current.state, input, paused, dt);
      if (previousRim < .7 && body.rim >= .7) current.displaceSurface(.72);
      move(jelly.canvas, body.x + current.view.x, body.y + current.view.y, jelly.width, jelly.height);
      drawStimulus(current, scene, input, body, paused);
      locateContact();
      jelly.draw({ state: current.state, exposure, eye, contact, dt, still: paused, hatch, body });
      if (peek && !peek.done && (paused || current.state.time - peek.start >= .84 && current.state.lumen <= .735)) {
        peek.done = true;
        options.onLightReturn(true);
      }
      if (hatch?.track && hatch.replyAt === undefined && !hatch.departure && hatch.time < hatch.glideAt &&
          (body.x - hatch.track.bodyX) * hatch.track.dir >= .014) {
        hatch.track = null;
        hatch.followed = true;
        options.onFollow();
      }
      if (hatch?.onReply && (paused || hatch.time - hatch.replyAt >= 1.15)) {
        hatch.onReply();
        hatch.onReply = null;
      }
    }
  }
  function reply(onReply) {
    if (!hatch || hatch.done) return;
    hatch.replyAt = hatch.time;
    hatch.onReply = onReply;
    knock(hatch.point.x, hatch.point.y);
    draw(0);
  }

  function depart() {
    if (!hatch) return;
    recentre();
    // Let the next contraction carry her into the chamber, from wherever
    // the player caught her in the open-water glide.
    const { x, y, turn, squeeze, rim } = body;
    hatch.departure = { start: hatch.time, x, y, turn, squeeze, rim };
  }

  function toggleSea(key) {
    ocean.toggle(key);
    draw(0);
  }
  const stop = L.loop.add((_, dt) => {
    if (document.hidden || world.hidden) return;
    const still = reduced();
    if (still !== paused) {
      paused = still;
      if (paused) {
        resetCamera();
        current.reset(!jelly.canvas.hidden);
      }
      fade = .25;
    }
    if (dirty) {
      drawControls();
      dirty = false;
      fade = Math.max(fade, .42);
    }
    if (guided && body.step === 4 && !hatch && !watching && !touch && performance.now() - idleSince >= 3000) {
      watching = true;
      options.onWatch(true);
      fade = .3;
    }
    const finished = hatch && unfold() ? hatch.done : null;
    if (paused && fade <= 0 && !lensDirty && !hatch?.done && !handoff && !afterglow && !temperatureTrial) return;
    fade -= dt;
    if (dials.dragging) {
      target.x = eye.x;
      target.y = eye.y;
      speed.x = speed.y = 0;
    } else if (eye.x !== target.x || eye.y !== target.y || speed.x || speed.y) {
      const rate = returning ? 6.5 : 9;
      follow(eye, speed, 'x', target.x, rate, dt, .001);
      follow(eye, speed, 'y', target.y, rate, dt, .001);
      project();
    }
    draw(dt);
    if (finished) {
      hatch.done = null;
      finished(jelly.canvas);
    }
    if (handoff && (paused || current.state.time >= handoff.end)) {
      const { done } = handoff;
      handoff = null;
      done();
    }
  });

  const banks = new Map();
  function frontBank(sand) {
    if (!banks.has(sand)) banks.set(sand, makeSand(scene, sand, true));
    return banks.get(sand);
  }

  // Show a magnified cut from the actual bank through each specimen lens.
  function sandSample(index) {
    const { canvas } = frontBank(index);
    const ctx = surface(96, 96);
    const size = canvas.height * .79;
    ctx.drawImage(canvas, canvas.width * .43, canvas.height * .18, size, size, 0, 0, 96, 96);
    return ctx.canvas;
  }

  function show(view, sand, cores) {
    world.hidden = view === 'raw';
    if (world.hidden && !raw) {
      const plate = surface(width, height);
      for (const image of scene.images) plate.drawImage(image, 0, 0);
      raw = plate.canvas;
      raw.className = 'nursery__raw';
      viewport.append(raw);
    }
    if (raw) raw.hidden = !world.hidden;
    const furnished = view === 'first' || view === 'cores';
    controls.canvas.hidden = shade.hidden = rear.hidden = lip.hidden = jelly.canvas.hidden = !furnished;
    dials.show(furnished);
    if (view !== lastView) {
      clearContact();
      jelly.reset();
      current.reset(furnished);
    }
    if (furnished && sand !== lastSand) {
      rear.replaceChildren();
      lip.replaceChildren();
      place(rear, makeSand(scene, sand, false));
      place(lip, frontBank(sand));
      const changed = lastSand !== undefined;
      lastSand = sand;
      if (changed && guided) pressBed(orbCenter.cx);
    }
    current.select(cores, view === lastView, reduced(), sand);
    fade = .35;
    lastView = view;
    draw(0);
  }

  function dispose() {
    cancelTouch();
    if (press && viewport.hasPointerCapture(press.id)) viewport.releasePointerCapture(press.id);
    events.abort();
    unsubscribe();
    stop();
    viewport.replaceChildren();
  }
  function reflect(choices, step) {
    impressions.update(choices, step);
    fade = .35;
    impressions.draw(current, body, 0, paused);
  }
  return { show, sandSample, dispose, resize, drop, reply, arrive, depart, toggleSea, reflect, imprint, hatchBell, settle, stage: stageStep, tune: dials.tune, trial };
}
