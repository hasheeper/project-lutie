import { removePaintedSurface } from './nursery-water.js';
import { rhythms } from './runtime/game/nursery-memory.js';

// All plates use the same UV coordinates. Keep their native aspect until the
// last draw, so that the glass, dial centres and reflected light crop together.
const manifest = new URL('../../references/game-hud/nursery/layers.json', import.meta.url);
const imageURL = file => new URL(`../../references/game-hud/nursery/${file}`, import.meta.url);
const clamp = v => Math.max(0, Math.min(1, v));
const mix = (a, b, t) => a + (b - a) * t;
const { sin, cos, exp, abs, sqrt } = Math;

export async function loadNursery() {
  const response = await fetch(manifest);
  if (!response.ok) throw new Error('Nursery layers: ' + response.status);
  const { layers, anchors, shoal } = await response.json();
  const [fish, ...images] = await Promise.all([shoal, ...layers].map(async ({ file }) => {
    const image = new Image();
    image.src = imageURL(file).href;
    await image.decode();
    return image;
  }));
  const { naturalWidth: width, naturalHeight: height } = images[0];
  if (images.some(image => image.naturalWidth !== width || image.naturalHeight !== height)) {
    throw new Error('Mismatched nursery plates');
  }
  const parallax = Object.fromEntries(layers.map(layer => [layer.group, layer.parallax]));
  return { anchors, images, width, height, parallax, shoal: { image: fish, rows: shoal.rows } };
}

export function surface(width, height, options) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas.getContext('2d', options);
}

// Complete an open path from right to left along the inside of the brass
// collar. Every submerged layer meets the same curved glass floor.
export function clipTankFloor(ctx, { x0, cx, x1, y1 }) {
  ctx.lineTo(x1, y1 - .021);
  ctx.quadraticCurveTo(cx, y1 + .016, x0, y1 - .021);
  ctx.closePath();
  ctx.clip();
}

// Gaussian tail: approach zero with a flat slope rather than a visible end ring.
// The same colour at every stop prevents a dark fringe in translucent water.
export function bloom(ctx, x, y, rx, ry, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx * 1.42, ry * 1.42);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  const intensity = color.length === 9 ? parseInt(color.slice(7), 16) : 255;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const alpha = Math.round(intensity * exp(-7.5 * t * t));
    light.addColorStop(t, color.slice(0, 7) + alpha.toString(16).padStart(2, '0'));
  }
  ctx.fillStyle = light;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// Reduced copies are only used for diffuse light and faint desk reflections.
function softCopy(image, spread) {
  const { width, height } = image;
  const reduced = surface(width / (height * spread), 1 / spread);
  reduced.imageSmoothingQuality = 'high';
  reduced.drawImage(image, 0, 0, reduced.canvas.width, reduced.canvas.height);
  return reduced.canvas;
}

// Focus at native resolution. Enlarging a thumbnail makes the arch stair-step
// even on a high-density display. Use a separable kernel on older WebKit.
function drawDefocused(ctx, image, sigma) {
  const { width, height } = ctx.canvas;
  if ('filter' in ctx) {
    ctx.save();
    ctx.filter = 'blur(' + sigma + 'px)';
    ctx.drawImage(image, 0, 0);
    ctx.restore();
    return;
  }
  const horizontal = surface(width, height);
  const weights = [1, 6, 15, 20, 15, 6, 1];
  for (const target of [horizontal, ctx]) {
    target.save();
    target.globalCompositeOperation = 'lighter';
    weights.forEach((weight, i) => {
      const offset = (i - 3) * sigma / Math.sqrt(1.5);
      target.globalAlpha = weight / 64;
      if (target === horizontal) target.drawImage(image, offset, 0);
      else target.drawImage(horizontal.canvas, 0, offset);
    });
    target.restore();
  }
}

function makeSea({ width, height, images: [sea] }) {
  const ctx = surface(width, height);
  ctx.drawImage(sea, 0, 0, width, height);
  const haze = ctx.createLinearGradient(0, 0, 0, height);
  haze.addColorStop(0, '#8fc3d618');
  haze.addColorStop(.7, '#679dbc2a');
  haze.addColorStop(1, '#1c39451f');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, width, height);

  return withHighlights(ctx);
}

function makeWall({ width, height, images, anchors: { wallLamp, archWindow } }) {
  const ctx = surface(width, height);
  drawDefocused(ctx, images[1], Math.min(width, height) * .0015);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(36, 63, 80, .53)';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.scale(width, height);
  ctx.globalCompositeOperation = 'screen';
  bloom(ctx, archWindow.x1, .35, .07, .54, '#5cb6cb2b');
  const { cx, cy, glowRadiusY: r } = wallLamp;
  const rx = r * height / width;
  bloom(ctx, cx, cy, rx * 1.38, r * 1.22, '#ff914632');
  bloom(ctx, cx, cy, rx * .67, r * .78, '#ff985e5c');
  bloom(ctx, cx, cy, rx * .23, r * .41, '#ffd9a998');
  bloom(ctx, cx, cy, rx * .112, r * .27, '#ffe6bfbb');
  ctx.restore();
  return withHighlights(ctx);
}

// Keep the narrow warm speculars while cooling the broad brushed metal faces.
// The rear lip of the lid descends into the water on the exported brass plate.
function bronze(scene) {
  const { width, height, images, anchors: { topRingInnerTrim: trim } } = scene;
  const metal = surface(width, height);
  drawDefocused(metal, images[3], height * .00042);
  const pixels = metal.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (!data[i + 3]) continue;
      if (v > trim.y0 && v < trim.y1) {
        const d = 2 * (x / width - trim.x0) / (trim.x1 - trim.x0) - 1;
        const edge = trim.y0 + .043 * d ** 4;
        data[i + 3] *= clamp((edge + .017 - v) / .017);
      }
      const r = data[i], g = data[i + 1], b = data[i + 2];
      // Let the room show through the dark cutout fringe on the collar.
      if (v < trim.y1) data[i + 3] *= .53 + .47 * clamp(g / 54);
      const mid = 1 - abs(g - 128) / 128;
      // The broad planes pick up blue skylight. Only the narrow lamp
      // reflection keeps its warm colour, with a soft shoulder at the peak.
      const peak = clamp((g - 154) / 101);
      const sky = .57 - peak * .17;
      data[i] = mix(r, g, sky) * .85 + 10 - 6 * peak;
      data[i + 1] = g * .86 + 10 + mid * 3 - 7 * peak;
      data[i + 2] = mix(b, g, sky) * .87 + 13 + mid * 5 - 6 * peak;
    }
  }
  metal.putImageData(pixels, 0, 0);
  return metal.canvas;
}

// Only small, broken caustic highlights survive the wood grain.
function caustic(x, y) {
  const u = x + .72 * sin(y * .67 + cos(x * 1.35)) + .11 * sin(2.7 * y + x);
  const v = y + .86 * cos(.7 * x + .46 * sin(y * 1.7)) + .18 * cos(3 * x - y);
  const fold = sin(u + v) + .83 * cos(1.34 * u - .8 * v) + .6 * sin(2.3 * v + .5 * u);
  const glint = (1 + cos(2.3 * x + .93 * y)) * .45 + .12;
  return glint ** 2 * (.56 / (1 + 86 * fold * fold) + .44 / (1 + 8 * fold * fold));
}

export const contactAt = (base, u) => base.cy - .032 * ((u - base.cx) / base.rx) ** 2;

function paintDesk(ctx, scene, metal) {
  const { width, height, images, anchors } = scene;
  const { baseContactShadow: base, deskHorizon, deskLip, wallLamp, tankGlass } = anchors;
  const start = Math.floor(height * (deskHorizon.yLeft - .015));
  const strip = surface(width, height - start, { willReadFrequently: true });
  strip.drawImage(images[2], 0, -start);
  const desk = strip.getImageData(0, 0, width, height - start);
  const wood = desk.data;
  strip.clearRect(0, 0, width, height - start);
  strip.drawImage(softCopy(metal, .005), 0, -start, width, height);
  const mirror = strip.getImageData(0, 0, width, height - start).data;

  for (let x = 0; x < width; x++) {
    const u = x / width;
    const horizon = u < .5 ? mix(deskHorizon.yLeft, deskHorizon.yCenter, u * 2)
      : mix(deskHorizon.yCenter, deskHorizon.yRight, 2 * u - 1);
    const lip = mix(deskLip.yLeft, deskLip.yRight, u);
    const dx = (u - base.cx) / base.rx;
    const contact = contactAt(base, u);
    const spill = exp(-((Math.max(0, abs(dx) - 1) / .29) ** 2));
    const lamp = exp(-(((u - wallLamp.cx) / .019) ** 2));
    const windowLight = exp(-(((u - .157) / .19) ** 2)) + .62 * exp(-(((u - .61) / .102) ** 2));
    // The two sides of the cylinder catch the window. The tabletop picks
    // these up in narrow columns and a much wider, dimmer pool of skylight.
    const rim = Math.min(abs(u - tankGlass.x0), abs(u - tankGlass.x1));
    const returnLight = .54 * exp(-((rim / .029) ** 2)) + .34 * exp(-((dx / .88) ** 2));
    for (let y = start; y < height; y++) {
      const i = ((y - start) * width + x) * 4;
      if (!wood[i + 3]) continue;
      const v = y / height;
      const grain = wood[i + 1];
      const top = clamp((lip - v) / .005);
      const depth = clamp((v - horizon) / (lip - horizon));
      const bounce = windowLight * top * (1 - depth * .64) * .82;
      const warm = lamp * top * (1 - depth) * (.88 + .12 * sin(v * 377));
      let r = wood[i] * .44 + 12 + 58 * bounce + 177 * warm;
      let g = grain * .51 + 21 + 123 * bounce + 100 * warm;
      let b = grain * .46 + 28 + 133 * bounce + 32 * warm;
      if (top) {
        const distance = v - contact;
        const shadow = clamp((1.06 - abs(dx)) * 16) * exp(-abs(distance - .004) / base.ry);
        const wobble = .45 * sin(v * 650 + u * 37) + .22 * cos(v * 1200 - u * 140);
        if (distance > 0 && abs(dx) < 1.03) {
          const mx = Math.round(x + width * .0017 * wobble);
          const my = Math.round(height * (contact - distance * 1.37 + .0014 * wobble));
          const j = ((my - start) * width + mx) * 4;
          if (mirror[j + 3]) {
            const fade = exp(-((distance / (base.ry * 2.7)) ** 2));
            const weight = top * mirror[j + 3] / 255 * .78 * fade * clamp((1 - depth) * 5);
            r = mix(r, mirror[j], weight);
            g = mix(g, mirror[j + 1], weight);
            b = mix(b, mirror[j + 2] + 9, weight);
          }
        }
        const light = caustic(u * 30, v * 142) * spill * (.26 + .34 * bounce)
          * top * (1 - depth ** 4) * clamp(grain / 76);
        const streak = exp(-(((u - base.cx) / .019) ** 2)) * top * (1 + .21 * sin(v * 576));
        const glaze = top * returnLight * (.85 + .15 * wobble) * clamp(1.46 - depth);
        // Keep the sharpest glints close to the glass, below the faceplate.
        const ripple = distance - base.ry * (1.24 + .21 * sin(12 * dx) + .14 * cos(19 * dx));
        const flash = exp(-((ripple / .0022) ** 2)) * exp(-((dx / .62) ** 4))
          * (.05 + .78 * (.5 + .5 * cos(21 * dx - 2.3 + .54 * sin(15 * dx))) ** 9) * top;
        const shade = 1 - shadow * (.38 + .32 * exp(-abs(distance - .004) / .006));
        r = (r + light * 69 + streak * 27 + glaze * 25 + flash * 62) * shade;
        g = (g + light * 139 + streak * 24 + glaze * 65 + flash * 110) * shade;
        b = (b + light * 154 + streak * 20 + glaze * 80 + flash * 118) * shade;
      }
      // The polished bevel catches light in fragments along the desk's
      // perspective line. Its lower edge is in shadow against the timber.
      const edge = (v - lip) / .005;
      const gleam = (.13 + .7 * windowLight + returnLight + lamp) * (.72 + .22 * cos(u * 47)
        + .16 * sin(u * 181) + .67 * (.5 + .5 * sin(u * 115 + cos(u * 71))) ** 8
        * (.5 + .5 * cos(43 * u + sin(u * 39))));
      const bevel = gleam * (.71 * exp(-((edge / .32) ** 2)) + .29 * exp(-((edge / 1.53) ** 2)));
      const bevelShade = 1 - .23 * exp(-(((edge - 1.12) / .64) ** 2));
      wood[i] = r * bevelShade + bevel * 66;
      wood[i + 1] = g * bevelShade + bevel * 98;
      wood[i + 2] = b * bevelShade + bevel * 105;
    }
  }
  strip.putImageData(desk, 0, 0);
  ctx.drawImage(strip.canvas, 0, start);
}

function paintWater(ctx, scene) {
  const { width, height, images, anchors: { tankGlass, waterSurface } } = scene;
  const water = surface(width, height);
  water.drawImage(images[4], 0, 0);
  removePaintedSurface(water, scene.anchors, false);
  water.scale(width, height);
  water.globalCompositeOperation = 'destination-out';
  // Preserve the painted cylindrical shading of l2-water while gently
  // opening the optical centre so the refracted deep sea reads naturally
  // without flattening into a digital cyan pane.
  const radius = (tankGlass.x1 - tankGlass.x0) / 2;
  const middle = (waterSurface.y1 + tankGlass.y1) / 2;
  bloom(water, tankGlass.cx, middle, radius * 1.38, .36, '#0000009a');
  water.globalCompositeOperation = 'source-atop';
  const tint = water.createLinearGradient(0, tankGlass.y0, 0, tankGlass.y1);
  tint.addColorStop(0, '#0f2b3db0');
  tint.addColorStop(.18, '#286f828e');
  tint.addColorStop(.48, '#17485d92');
  tint.addColorStop(.78, '#1d566978');
  tint.addColorStop(.92, '#3d798664');
  tint.addColorStop(1, '#719da34c');
  water.fillStyle = tint;
  water.fillRect(0, 0, 1, 1);
  ctx.drawImage(water.canvas, 0, 0);
}

// Keep the painted front-glass curvature and narrow window reflections while
// leaving the central viewing window clean and cohesive with the room.
export function makeGlass(scene) {
  const { width, height, images, anchors: { waterSurface, sandBed, tankGlass } } = scene;
  const front = surface(width, height);
  const reflection = images[5];
  // Compress across the reflected window, not along the cylinder. A narrow
  // vertical glint remains even where the broad reflection dissolves.
  const streak = surface(width / (height * .016), height);
  streak.imageSmoothingQuality = 'high';
  front.drawImage(reflection, 0, 0);
  removePaintedSurface(front, scene.anchors, true);
  streak.drawImage(front.canvas, 0, 0, streak.canvas.width, height);
  const { x0, x1 } = tankGlass;
  // Keep subtle scattered glass thickness near the curved walls, leaving the
  // central open water clear.
  const inner = streak.createLinearGradient(x0 * streak.canvas.width, 0, x1 * streak.canvas.width, 0);
  inner.addColorStop(.02, '#0000');
  inner.addColorStop(.1, '#000');
  inner.addColorStop(.23, '#0000');
  inner.addColorStop(.78, '#0000');
  inner.addColorStop(.9, '#000');
  inner.addColorStop(.98, '#0000');
  streak.globalCompositeOperation = 'destination-in';
  streak.fillStyle = inner;
  streak.fillRect(0, 0, streak.canvas.width, height);
  const wings = front.createLinearGradient(x0 * width, 0, x1 * width, 0);
  for (const [position, opacity] of [[0, 0], [.06, .02], [.115, .28], [.22, .62], [.33, .42],
    [.67, .4], [.78, .66], [.885, .36], [.95, .04], [1, 0]]) {
    wings.addColorStop(position, 'rgba(0,0,0,' + opacity + ')');
  }
  front.globalCompositeOperation = 'destination-out';
  front.fillStyle = wings;
  front.fillRect(0, 0, width, height);
  front.globalCompositeOperation = 'destination-in';
  const transmission = front.createLinearGradient(0, 0, 0, height);
  transmission.addColorStop(0, '#00000070');
  transmission.addColorStop(waterSurface.y0, '#000000a6');
  transmission.addColorStop(waterSurface.y1, '#000000dc');
  transmission.addColorStop((sandBed.y0 + waterSurface.y1) / 2, '#00000050');
  transmission.addColorStop(sandBed.y0, '#000000a8');
  transmission.addColorStop(sandBed.y1, '#000000f0');
  front.fillStyle = transmission;
  front.fillRect(0, 0, width, height);
  front.globalCompositeOperation = 'source-over';
  front.globalAlpha = .2;
  front.drawImage(streak.canvas, 0, 0, width, height);
  // Feather the ends of the moving reflection before separating it from
  // the rim. The glass foot must stay attached to the table at every angle.
  const top = tankGlass.y0, span = x1 - x0, depth = tankGlass.y1 - top;
  const mask = surface(width * span, height * depth);
  const w = mask.canvas.width, h = mask.canvas.height;
  const across = mask.createLinearGradient(0, 0, w, 0);
  across.addColorStop(.05, '#0000');
  across.addColorStop(.12, '#000');
  across.addColorStop(.88, '#000');
  across.addColorStop(.95, '#0000');
  mask.fillStyle = across;
  mask.fillRect(0, 0, w, h);
  const along = mask.createLinearGradient(0, 0, 0, h);
  along.addColorStop(.07, '#0000');
  along.addColorStop(.16, '#000');
  along.addColorStop(.79, '#000');
  along.addColorStop(.97, '#0000');
  mask.globalCompositeOperation = 'destination-in';
  mask.fillStyle = along;
  mask.fillRect(0, 0, w, h);
  const glint = surface(w, h);
  glint.drawImage(front.canvas, -x0 * width, -top * height);
  glint.globalCompositeOperation = 'destination-in';
  glint.drawImage(mask.canvas, 0, 0);
  front.globalCompositeOperation = 'destination-out';
  front.globalAlpha = 1;
  front.drawImage(mask.canvas, x0 * width, top * height);
  return { glass: front.canvas, glint: glint.canvas };
}

export function makeRoom(scene) {
  const base = surface(scene.width, scene.height);
  const metal = bronze(scene);
  paintDesk(base, scene, metal);
  base.drawImage(metal, 0, 0);
  paintWater(base, scene);
  return { sea: makeSea(scene), wall: makeWall(scene), table: withHighlights(base) };
}

function disc(ctx, radius, finish) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.fillStyle = finish;
  ctx.fill();
}

function brushed(ctx, colors) {
  const finish = ctx.createConicGradient(-Math.PI / 2, 0, 0);
  colors.forEach((tone, index) => finish.addColorStop(index / colors.length, tone));
  finish.addColorStop(1, colors[0]);
  return finish;
}

function engraved(ctx, label, x, y, size) {
  // Paint type at the projected backing resolution to avoid rounding tiny UV sizes.
  ctx.save();
  ctx.translate(x, y);
  const { d, e, f } = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, e, f);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 ' + size * d + 'px "Avenir Next", "PingFang SC", sans-serif';
  ctx.letterSpacing = size * d * .13 + 'px';
  ctx.fillStyle = '#e4dfd1';
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

function dial(ctx, centre, aspect, value, side, label) {
  const { cx, cy, radiusY: r, arcRadiusY } = centre;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(r * aspect, r);
  const arc = arcRadiusY / r;
  const angle = (value - .5) * Math.PI * 1.42;
  bloom(ctx, .12, .23, 1.61, 1.23, '#080807ef');
  disc(ctx, 1.12, '#191713');
  disc(ctx, 1.075, brushed(ctx, ['#908d82','#53504a','#1b1c1e','#302f2c','#6c6357','#a39a88']));
  disc(ctx, 1.03, '#302f2a');
  for (let i = 0; i < 66; i++) {
    ctx.save();
    ctx.rotate(angle + i * Math.PI / 33);
    ctx.fillStyle = i % 3 ? '#cbbca54f' : '#e1c3987c';
    ctx.fillRect(-.022, -1.04, .044, .26);
    ctx.restore();
  }
  // The face projects slightly toward the viewer. Knurl and slot turn;
  // the reflection of the left lamp stays on the left.
  ctx.save();
  ctx.translate(side * .18, -.048);
  disc(ctx, .97, '#312d28');
  disc(ctx, .94, brushed(ctx, ['#a49f90','#dcd5bf','#726858','#464542','#817360','#c5baa5','#6c604e','#e1dac8']));
  disc(ctx, .87, '#47443d');
  disc(ctx, .836, brushed(ctx, ['#827869','#a69983','#776e61','#655f56','#55514b','#948878',
    '#7d7161','#b1a793','#8c7f6d','#615c54','#7b7060','#afa592']));
  bloom(ctx, -.34, -.51, .79, .54, '#eadfc52c');
  for (let i = 1; i < 25; i++) {
    ctx.strokeStyle = i % 2 ? '#49331d25' : '#ffefc02b';
    ctx.lineWidth = .012;
    ctx.beginPath();
    ctx.arc(0, 0, i / 30, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.rotate(angle);
  ctx.fillStyle = '#664c30';
  ctx.fillRect(-.067, -.905, .134, .45);
  bloom(ctx, 0, -.71, .3, .47, '#9affffba');
  ctx.fillStyle = '#ddffff';
  ctx.fillRect(-.043, -.88, .086, .37);
  ctx.restore();

  for (let i = -12; i <= 12; i++) {
    const tick = i * Math.PI * 1.42 / 24;
    const major = i % 6 === 0;
    const length = major ? .29 : .08;
    ctx.save();
    ctx.rotate(tick);
    if (tick <= angle) bloom(ctx, 0, -arc, .23, .34, '#52e6ff36');
    ctx.fillStyle = major ? '#fff1be' : tick <= angle ? '#a5f7ffdc' : '#8ddcea76';
    ctx.fillRect(-.034, -arc - length / 2, .068, length);
    ctx.restore();
  }
  ctx.restore();
  engraved(ctx, label, cx, cy + r * 1.53, r * .39);
}

// Sample the actual lit controls in plate space, so their reflections match
// the tick marks and lamp. Reduce the vertical detail at the grazing angle.
function reflectInstruments(ctx, anchors, patch) {
  const { dialFlow, dialLumen, pilotLamp, baseContactShadow: base, deskLip } = anchors;
  const { a: w, d: h, e: left, f: top } = ctx.getTransform();
  const radius = dialFlow.arcRadiusY * 1.35;
  const rx = radius * h / w;
  patch.resetTransform();
  const { width, height } = patch.canvas;
  const fade = patch.createRadialGradient(.5, .5, 0, .5, .5, .5);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(.56, '#ffffffa3');
  fade.addColorStop(1, '#fff0');
  patch.scale(width, height);
  patch.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const instrument of [dialFlow, pilotLamp, dialLumen]) {
    const { cx, cy } = instrument;
    const contact = contactAt(base, cx);
    const center = contact + (contact - cy) * .5;
    const lip = mix(deskLip.yLeft, deskLip.yRight, cx);
    patch.globalCompositeOperation = 'copy';
    patch.drawImage(ctx.canvas, left + (cx - rx) * w, top + (cy - radius) * h,
      rx * w * 2, radius * h * 2, 0, 0, 1, 1);
    patch.globalCompositeOperation = 'destination-in';
    patch.fillStyle = fade;
    patch.fillRect(0, 0, 1, 1);
    // Align each reflected scanline to the output grid at every display scale.
    const bottom = Math.round(top + center * h + height / 2);
    const strength = instrument === pilotLamp ? .56 : .4;
    ctx.save();
    ctx.resetTransform();
    for (let row = 0; row < height; row++) {
      const y = bottom - row - 1;
      const v = (y - top) / h;
      const grain = sin(721 * v + cx * 17) + .56 * cos(1513 * v);
      ctx.globalAlpha = strength * (.82 + .12 * grain) * clamp((lip - v) / .015) * clamp((v - contact) / base.ry);
      ctx.drawImage(patch.canvas, 0, row, width, 1, left + w * (cx - rx + .0014 * grain), y, 2 * rx * w, 1);
    }
    ctx.restore();
    if (instrument === pilotLamp) bloom(ctx, cx, center, rx * .93, radius * .58, '#ffc67642');
  }
  ctx.restore();
}

export function makeShade(scene) {
  const { anchors: { dialFlow, waterSurface, tankGlass, rightPanel }, width, height } = scene;
  const ctx = surface(width, height);
  ctx.scale(width, height);
  const shade = ctx.createLinearGradient(0, 0, 1, 0);
  shade.addColorStop(0, '#04172415');
  shade.addColorStop(tankGlass.cx, '#04172400');
  shade.addColorStop(tankGlass.x1, '#04172400');
  shade.addColorStop(rightPanel.x0, '#04172458');
  shade.addColorStop(rightPanel.x0 + .045, '#0417248a');
  shade.addColorStop(1, '#04172469');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1, 1);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  bloom(ctx, dialFlow.cx - .05, tankGlass.y0, .049, .065, '#ffdfb02e');
  for (const x of [tankGlass.x0, tankGlass.x1]) {
    // Define glass wall thickness with one crisp vertical bevel glint and
    // a restrained secondary sheen near the waterline and sand foot.
    const inward = Math.sign(tankGlass.cx - x);
    bloom(ctx, x, waterSurface.y0, .028, .072, '#bcf8ff26');
    bloom(ctx, x + inward * .0035, waterSurface.y1 + .012, .0022, .11, '#dffcff8a');
    bloom(ctx, x + inward * .014, (waterSurface.y1 + tankGlass.y1) * .48, .009, .18, '#95dce81a');
    bloom(ctx, x + inward * .006, tankGlass.y1 - .088, .0032, .11, '#fff6d884');
    bloom(ctx, x + inward * .013, tankGlass.y1 - .062, .015, .085, '#9ee0e834');
    bloom(ctx, x + inward * .011, tankGlass.y1 - .032, .026, .036, '#ffe6ba4a');
  }
  ctx.restore();
  return ctx.canvas;
}

// Redraw only the narrow control strip and its reflections when a dial turns.
export function makeInstruments(scene) {
  const { anchors, width, height } = scene;
  const { dialFlow, dialLumen, pilotLamp, faceplate, deskLip } = anchors;
  const left = faceplate.x0, top = faceplate.y0;
  const span = faceplate.x1 - left;
  const depth = deskLip.yRight - top;
  const ctx = surface(span * width, depth * height);
  ctx.setTransform(width, 0, 0, height, -left * width, -top * height);
  const radius = dialFlow.arcRadiusY * 1.35 * height;
  const patch = surface(radius * .78, radius);
  function draw({ flow, lumen }, temperature) {
    ctx.clearRect(0, 0, 1, 1);
    dial(ctx, dialFlow, height / width, flow, -1, '流度  FLOW');
    dial(ctx, dialLumen, height / width, lumen, 1, '照度  LUMEN');
    const { cx, cy, width: w, height: h } = pilotLamp;
    if (temperature) {
      engraved(ctx, '水温', cx, cy - h * 4.8, h * 2.55);
      for (const [key, rhythm] of Object.entries(rhythms)) {
        const x = cx + (Number(key) - 20) * w * 1.5;
        const lit = temperature === Number(key);
        const colour = {19:'#8fe3fc', 20:'#a9f4da', 21:'#ffc176'}[key];
        if (lit) bloom(ctx, x, cy, w, h * 4.2, colour + 'ab');
        ctx.beginPath();
        ctx.roundRect(x - w / 2, cy - h / 2, w, h, h / 2);
        ctx.fillStyle = lit ? colour : '#1e2223';
        ctx.fill();
        engraved(ctx, rhythm.name, x, cy + h * 4.4, h * (lit ? 3.1 : 2.65));
      }
    } else {
      bloom(ctx, cx, cy, w, h * 5, '#ff944e78');
      bloom(ctx, cx, cy, w * .68, h * 2.3, '#ffba59f0');
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2);
      ctx.fillStyle = '#fff1c9';
      ctx.fill();
      engraved(ctx, 'NORRENS · 01', cx, cy + h * 4.4, h * 2.41);
    }
    reflectInstruments(ctx, anchors, patch);
  }
  return { canvas: ctx.canvas, left, top, width: span, height: depth, draw };
}

// Cache light on its own plate, so a lamp's halo follows the wall and the
// highlights on the brass move with the table. No pixel reads during motion.
export function withHighlights(ctx) {
  const { canvas } = ctx;
  const { width, height } = canvas;
  const highlights = surface(width / 4, height / 4);
  highlights.drawImage(canvas, 0, 0, highlights.canvas.width, highlights.canvas.height);
  const pixels = highlights.getImageData(0, 0, highlights.canvas.width, highlights.canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const light = data[i] * .27 + data[i + 1] * .59 + data[i + 2] * .14;
    const shoulder = clamp((light - 128) / 105);
    data[i + 3] *= shoulder;
  }
  highlights.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.resetTransform();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = .12;
  ctx.drawImage(softCopy(highlights.canvas, .012), 0, 0, width, height);
  ctx.globalAlpha = .055;
  ctx.drawImage(softCopy(highlights.canvas, .029), 0, 0, width, height);
  ctx.restore();
  return canvas;
}
