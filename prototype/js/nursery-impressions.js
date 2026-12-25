import { bloom, surface } from './nursery-stage.js';
import './blob.js';
import './shapes.js';
import './glass.js';

// Painterly anime water-pearl bubble: delicate translucent aqua refraction,
// soft edge contour matching the painted glass, and a short wet crescent
// glint without muddy grey fill or harsh sterile UI rings.
function memoryBubble(L) {
  const shape = L.Shapes.bubbleLight;
  const optics = {
    ...shape.optics, shadow: [0, 0, 1], contact: null, dark: .05, line: .095,
    rim: .17, sheen: .08, iris: .11, haze: .045,
  };
  const field = L.Blob.field(shape, 0, 1);
  const { data, width, height } = L.Glass.shade(field, optics);
  const ctx = surface(width, height);
  ctx.putImageData(new ImageData(data, width, height), 0, 0);
  ctx.translate(width / 2, height / 2);
  ctx.scale(width / 2, height / 2);
  // Subtle watery interior tint ties the bubble into the painted tank water.
  const body = ctx.createRadialGradient(-.18, -.22, .05, 0, 0, .92);
  body.addColorStop(0, '#c2eef216');
  body.addColorStop(.62, '#3a8ea312');
  body.addColorStop(.92, '#78c9d428');
  body.addColorStop(1, '#78c9d400');
  ctx.fillStyle = body;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.rotate(-.58);
  bloom(ctx, -.05, -.72, .28, .095, '#d6f7fa7a');
  bloom(ctx, -.09, -.73, .14, .048, '#f7ffffc8');
  bloom(ctx, .18, -.71, .038, .03, '#f7ffff9e');
  bloom(ctx, .09, .72, .32, .095, '#8ee6e248');
  return ctx.canvas;
}

// Positions are relative to the clear water, leaving a lane for the first swim.
// The youngest bubbles come forward. Older ones settle near the curved wall.
const positions = {
  bed:     { u: .104, v: .675, diameter: .086, step: 0 },
  decor:   { u: .211, v: .341, diameter: .105, step: 1 },
  sample:  { u: .84,  v: .581, diameter: .091, step: 2 },
  tuning:  { u: .791, v: .197, diameter: .083, step: 3 },
  gesture: { u: .328, v: .151, diameter: .078, step: 4 },
};

function copy(source) {
  const ctx = surface(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  return ctx.canvas;
}

export function createImpressions(scene, parent, L, dormant) {
  const { width, height, anchors: { tankGlass, waterSurface, sandBed } } = scene;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  parent.append(layer);
  const bubbles = new Map();
  let film;
  function create(key) {
    const place = positions[key];
    const x = tankGlass.x0 + place.u * (tankGlass.x1 - tankGlass.x0);
    const y = waterSurface.y1 + place.v * (sandBed.y0 - waterSurface.y1);
    const node = document.createElement('div');
    node.className = 'nursery__imprint';
    node.dataset.impression = key;
    node.style.left = x * 100 + '%';
    node.style.top = y * 100 + '%';
    node.style.width = place.diameter * height / width * 100 + '%';
    film ??= memoryBubble(L);
    const mark = document.createElement('div');
    mark.className = key === 'decor' ? 'nursery__glyph nursery__seal' : 'nursery__glyph';
    node.append(copy(film), mark);
    layer.append(node);
    const bubble = { key, node, mark, film, place, x, y, age: dormant ? 1 : 0, depth: dormant ? 1 : 0 };
    bubbles.set(key, bubble);
    return bubble;
  }

  function update(choices, step) {
    for (const [key, bubble] of bubbles) {
      if (!choices[key]) {
        bubble.node.remove();
        bubbles.delete(key);
      }
    }
    for (const [key, choice] of Object.entries(choices)) {
      // A choice changes what is inside the film. Only a newly occupied
      // slot rises into view, even when the player switches mid-arrival.
      const bubble = bubbles.get(key) ?? create(key);
      if (bubble.icon !== choice.icon) {
        bubble.icon = choice.icon;
        bubble.mark.innerHTML = choice.icon;
      }
      bubble.id = choice.id;
      bubble.node.style.color = choice.colour;
      bubble.near = !dormant && step === bubble.place.step;
      if (key === 'tuning') {
        bubble.node.querySelector('.ico path:nth-child(2)').style.rotate = (choice.flow - .5) * 110 - 37 + 'deg';
      }
    }
  }

  function draw(current, body, dt, still) {
    const { current: tide, flow, lumen } = current.state;
    const lean = Math.tanh(body.x * 12);
    for (const bubble of bubbles.values()) {
      const { node, place, near, key } = bubble;
      const target = near ? 0 : 1;
      bubble.depth += (target - bubble.depth) * (still ? 1 : 1 - Math.exp(-dt * 3.8));
      bubble.age = still ? 1 : Math.min(1, bubble.age + dt / .82);
      const phase = place.u * 19 + place.v * 13;
      const wave = still ? 0 : Math.sin(tide * .87 + phase);
      const lift = still ? 0 : Math.cos(tide * .68 - phase);
      const rise = (1 - bubble.age) ** 2;
      let dx = (.002 + .005 * flow) * wave + current.view.x * 1.4;
      let dy = .009 * lift + current.view.y * 1.4 + .024 * rise;
      // The escaping jet pushes older impressions out toward the glass.
      if (key === 'tuning') dx += bubble.depth * (.015 + .054 * Math.max(0, lean));
      if (key === 'sample') dx += bubble.depth * (.013 + .031 * Math.max(0, lean));
      if (key === 'decor') {
        dx -= bubble.depth * (.013 + .057 * Math.max(0, -lean));
        dy -= bubble.depth * .022;
      }
      if (key === 'gesture' && (bubble.id === 'palm' || bubble.id === 'lamp')) dx += .14;
      const size = 1 - .29 * bubble.depth - .14 * rise;
      const x = dx * width / (place.diameter * height) - .5;
      const y = dy / place.diameter - .5;
      node.style.transform = 'translate3d(' + x * 100 + '%,' + y * 100 + '%,0) scale(' + size + ')';
      node.style.opacity = (.96 - .32 * bubble.depth) * (.88 + .12 * lumen) * (1 - rise * .64);
      // Soften the shell slightly as older bubbles drift toward the curved wall
      // while keeping the water pearl cohesive with the painted scene.
      node.firstChild.style.opacity = String(.9 - .34 * bubble.depth);
      node.firstChild.style.transform = 'rotate(' + wave * 4 + 'deg) scale(' + (1 + lift * .018) + ',' + (1 - lift * .018) + ')';
      if (key === 'decor') {
        bubble.sourceX = bubble.x + dx;
        bubble.sourceY = bubble.y + dy;
      }
    }
  }
  return { update, draw, get decor() { return bubbles.get('decor'); } };
}
