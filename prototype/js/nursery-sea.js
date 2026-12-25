import { bloom, surface } from './nursery-stage.js';
import { noise } from './nursery-noise.js';

const { sin, cos } = Math;
const unit = value => Math.max(0, Math.min(1, value));

// Refract a shallow strip of the painted surface. Sample at fractional
// coordinates so even the brightest little crests drift without stepping.
function movingSurface(sea, width, height) {
  const ctx = surface(width, height * .16);
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.drawImage(sea, 0, 0, width, height);
  const source = ctx.getImageData(0, 0, w, h).data;
  const frame = ctx.createImageData(w, h);
  const data = frame.data;
  const vertical = new Float32Array(w);
  const lateral = new Float32Array(w);
  return function draw(target, time) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      vertical[x] = h * (.015 * sin(u * 63 - time) + .008 * sin(u * 139 + 1.2 * time));
      lateral[x] = w * .0032 * sin(49 * u - time * .71);
    }
    for (let y = 0; y < h; y++) {
      const v = y / h;
      const drift = w * .0021 * sin(v * 17 + time * 1.12);
      const rise = h * .009 * sin(v * 24 - time * .82);
      const alpha = 210 * unit((1 - v) * 2);
      for (let x = 0; x < w; x++) {
        const sx = Math.max(0, Math.min(w - 2, x + lateral[x] + drift));
        const sy = Math.max(0, Math.min(h - 2, y + vertical[x] + rise));
        const left = Math.floor(sx), top = Math.floor(sy);
        const dx = sx - left, dy = sy - top;
        const i = 4 * (y * w + x);
        const first = 4 * (top * w + left), second = first + 4 * w;
        for (let c = 0; c < 3; c++) {
          const a = source[first + c] * (1 - dx) + source[first + 4 + c] * dx;
          const b = source[second + c] * (1 - dx) + source[second + 4 + c] * dx;
          data[i + c] = a * (1 - dy) + b * dy;
        }
        data[i + 3] = alpha;
      }
    }
    ctx.putImageData(frame, 0, 0);
    target.drawImage(ctx.canvas, 0, 0, 1, h / height);
  };
}

// Trace just the brightest crests. As the light travels it fans out from
// the overhead opening and loses its fine streaks before the broad penumbra.
function skylightPaths(pixels, width, height) {
  const peaks = [];
  for (let i = 0; i < pixels.length; i += 4) {
    const brightness = (pixels[i] + pixels[i + 1]) * .5;
    if (brightness < 156) continue;
    const pixel = i / 4;
    const x = (pixel % width + .5) / width;
    const y = (Math.floor(pixel / width) + .5) / height;
    peaks.push({ x, y, brightness });
  }
  peaks.sort((a, b) => b.brightness - a.brightness);
  const paths = new Float32Array(width * height);
  const origins = [];
  for (const peak of peaks) {
    if (origins.some(x => Math.abs(x - peak.x) < .035)) continue;
    origins.push(peak.x);
    const strength = unit((peak.brightness - 152) / 29);
    for (let row = 0; row < height; row++) {
      const d = .84 * (row + .5) / height - peak.y;
      if (d <= 0) continue;
      const axis = peak.x + (peak.x - .4) * .54 * d;
      const spread = .007 + .042 * d;
      const attenuation = strength * unit(d / .044) * Math.exp(-3.15 * d) * unit((.79 - d) * 4);
      for (let col = 0; col < width; col++) {
        const dx = ((col + .5) / width - axis) / spread;
        const core = Math.exp(-dx * dx);
        const scatter = Math.exp(-dx * dx * .14);
        paths[row * width + col] += attenuation * (.68 * core + .32 * scatter);
      }
    }
  }
  return paths;
}

// Sample the actual sky between the surface ripples. Each patch of sky
// changes transmission locally, with broader, softer changes at depth.
function windowLight(sea) {
  const w = Math.round(sea.width * .087), h = Math.round(sea.height * .076);
  const field = surface(w, h);
  const sky = surface(w, Math.round(h * .14));
  sky.imageSmoothingQuality = 'high';
  sky.drawImage(sea, 0, 0, sea.width, sea.height * .14, 0, 0, w, sky.canvas.height);
  const pixels = sky.getImageData(0, 0, w, sky.canvas.height).data;
  const paths = skylightPaths(pixels, w, h);
  const energy = new Float32Array(w);
  const light = new Float32Array(w);
  const transmission = new Float32Array(w);
  const slope = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    for (let i = x * 4; i < pixels.length; i += w * 4) {
      energy[x] += unit((pixels[i + 1] - 79) / 121) ** 2;
    }
    energy[x] = Math.sqrt(energy[x] / sky.canvas.height);
  }
  const projected = field.createImageData(w, h);
  const data = projected.data;
  function sample(u, values = light, row = 0) {
    const x = unit(u) * (w - 1);
    const i = Math.floor(x);
    const a = values[row * w + i];
    const b = values[row * w + Math.min(i + 1, w - 1)];
    return a + (b - a) * (x - i);
  }

  function draw(ctx, t) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const broad = noise(6 * u, t * .41 + 13);
      const ripples = noise(21 * u + .39 * sin(t * .61), t * .68);
      light[x] = (.28 + energy[x]) * (.63 * broad + .37 * ripples - .5);
      transmission[x] = .11 + .18 * noise(35 * u + .28 * sin(t * .8), t * .62);
      slope[x] = .026 * (noise(9 * u, t * .46) - .5);
    }
    for (let y = 0; y < h; y++) {
      const depth = y / h;
      const fade = (1 - depth) ** 2;
      const spread = .009 + depth * .064;
      for (let x = 0; x < w; x++) {
        const u = .4 + (x / w - .4) / (1 + .39 * depth);
        const diffuse = .5 * sample(u) + .25 * (sample(u - spread) + sample(u + spread));
        // Surface motion changes the angle below a crest, keeping its
        // origin pinned to the same patch of daylight.
        const column = Math.floor(u * w);
        const direct = sample(x / (w - 1) + slope[column] * depth, paths, y);
        const value = diffuse * fade + direct * transmission[column];
        const i = 4 * (y * w + x);
        data[i] = value > 0 ? 129 : 4;
        data[i + 1] = value > 0 ? 234 : 32;
        data[i + 2] = value > 0 ? 250 : 60;
        data[i + 3] = 211 * Math.abs(value);
      }
    }
    field.putImageData(projected, 0, 0);
    ctx.drawImage(field.canvas, 0, 0, 1, .84);
  }
  return { draw, sample, clear() { light.fill(0); } };
}

// The six soft backs and bellies were isolated from the original sea plate.
// Keep their optical blur at every distance, including during a turn.
function shoals({ image, rows }) {
  const w = image.width, h = image.height / rows;
  // Offsets within a loose school, height, apparent length, plate row.
  const upper = [
    [.056,.129,.036,5], [.082,.173,.046,1], [.118,.138,.056,0],
    [.15,.092,.039,5], [.179,.163,.042,2], [.214,.113,.032,1],
    [.256,.18,.041,0], [.271,.137,.03,5], [.013,.201,.039,2],
  ];
  const lower = [
    [.024,.327,.031,5], [.081,.313,.034,3], [.104,.364,.039,4],
    [.143,.301,.021,3], [.154,.357,.022,5], [.181,.402,.027,4],
    [.232,.366,.033,1], [.268,.304,.045,0], [.293,.391,.025,3],
    [.085,.546,.021,4], [.13,.515,.03,3], [.232,.509,.022,5], [.262,.536,.025,4],
  ];
  const reef = [
    [.026,.355,.036,0], [.061,.32,.028,5], [.104,.28,.04,2],
    [.137,.34,.033,1], [.157,.432,.03,4], [.184,.405,.043,0],
    [.206,.314,.033,5], [.241,.393,.027,2], [.266,.346,.03,3],
    [.074,.163,.022,4], [.107,.194,.019,3], [.171,.183,.021,3], [.202,.149,.024,4],
  ];
  function group(ctx, t, fish, start, speed, strength) {
    const direction = Math.sign(speed);
    const drift = t * speed + .004 * sin(t * .76);
    const span = .31;
    for (const [offset, y, size, row] of fish) {
      const phase = offset * 67 + row;
      const beat = sin(t * 4.3 + phase);
      const position = offset + drift + .005 * sin(t * .79 + phase);
      const local = position - Math.floor(position / span) * span;
      const fade = unit(Math.min(local, span - local) / .054);
      const turn = sin(t * .53 + phase);
      ctx.save();
      ctx.translate(start + local, y + .011 * sin(t * .45 + phase) + .007 * sin(t * .37));
      ctx.rotate(direction * (.09 * turn + .026 * beat));
      ctx.scale(-direction * size * (.97 + .08 * turn + .022 * beat), size);
      ctx.globalAlpha = strength * fade * (.86 + .14 * cos(t * .71 + phase));
      ctx.drawImage(image, 0, row * h, w, h, -.5, -.5, 1, 1);
      ctx.restore();
    }
  }
  return function draw(ctx, t) {
    group(ctx, t, upper, 0, -.013, .98);
    group(ctx, t, lower, 0, .009, .58);
    group(ctx, t, reef, .49, -.011, .83);
  };
}

export function createSeascape(scene, sea) {
  const { width, height } = scene;
  const offshore = surface(width * .55, height * .55);
  offshore.scale(offshore.canvas.width, offshore.canvas.height);
  const drawSurface = movingSurface(sea, offshore.canvas.width, offshore.canvas.height);
  const daylight = windowLight(sea);
  const drawFish = shoals(scene.shoal);
  const enabled = { light: true, fish: true, bubbles: true };
  let time = 0, lastFrame = -1, frozen = false;

  function seaBubbles(t) {
    for (let i = 0; i < 2; i++) {
      const age = (t + i * 7.6) % 15;
      if (age > 7) continue;
      const x = (i ? .124 : .674) + .008 * sin(age * .94);
      const y = .52 - age * .053;
      offshore.globalAlpha = sin(age * Math.PI / 7) * .46;
      bloom(offshore, x, y, .0037, .0063, '#a9f0ffac');
      bloom(offshore, x + .0024, y + .014, .0023, .0036, '#8dcbd894');
    }
    offshore.globalAlpha = 1;
  }

  function update(dt, still) {
    if (!still) time += dt;
    const frame = Math.floor(time * 30);
    if (frame === lastFrame && still === frozen) return false;
    frozen = still;
    lastFrame = frame;
    offshore.clearRect(0, 0, 1, 1);
    if (enabled.light) drawSurface(offshore, time);
    if (enabled.fish) drawFish(offshore, time);
    if (!still && enabled.bubbles) seaBubbles(time + 1.8);
    if (enabled.light) daylight.draw(offshore, time);
    else daylight.clear();
    return true;
  }

  function toggle(key) {
    enabled[key] = !enabled[key];
    lastFrame = -1;
  }
  return { offshore: offshore.canvas, daylight, update, toggle };
}
