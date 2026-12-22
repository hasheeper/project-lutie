// Dimensions are stage pixels, including the space outside the ink. A wrapped
// answer gains straight side length, never a stretched corner or a wider rim.
const profiles = {
  reply:  { x: 3,  y: 4.5, radius: 38, dip: 4.6, gap: 4.6 },
  dialog: { x: 15, y: 8, bottom: 13, radius: 42, dip: 8.5, gap: 5.6 },
  gauge:  { x: 6,  y: 8, radius: 50, dip: 7, gap: 5 },
  sheet:  { x: 5,  y: 6, radius: 41, dip: 5, gap: 5.5 },
  key:    { x: 1,  y: 2, radius: 21, dip: 1.6, gap: 3.4 },
};
const cornerHandle = .63;
const brush = document.createElement('canvas');

// The shoulders stay fixed as we move inward. Pressure changes the breadth
// of the stroke across each shoulder, the long centre and the upright ends.
function contour(w, h, profile, inset, pressure = 0) {
  const { x, y, bottom, radius: r, dip } = profile;
  const left = x + inset + pressure * .42;
  const right = w - left;
  const top = y + inset + pressure;
  const base = h - bottom - inset - pressure;
  const start = x + r, end = w - start;
  const upper = y + r, lower = h - bottom - r;
  const span = (end - start) / 2;
  const bow = Math.min(dip, span * .046, h * .054);
  const path = new Path2D();

  function sweep(from, to, edge, depth) {
    const mid = from + (to - from) * .46;
    const reach = (to - from) * .2;
    path.bezierCurveTo(from + reach, edge, mid - reach, edge + depth, mid, edge + depth);
    path.bezierCurveTo(mid + reach, edge + depth, to - reach, edge, to, edge);
  }

  const shoulder = (r - inset - pressure) * cornerHandle;
  path.moveTo(start, top);
  sweep(start, end, top, bow - pressure * .28);
  path.bezierCurveTo(end + shoulder, top, right, upper - shoulder, right, upper);
  path.lineTo(right, lower);
  path.bezierCurveTo(right, lower + shoulder, end + shoulder, base, end, base);
  sweep(end, start, base, -bow * .68 + pressure * .28);
  path.bezierCurveTo(start - shoulder, base, left, lower + shoulder, left, lower);
  path.lineTo(left, upper);
  path.bezierCurveTo(left, upper - shoulder, start - shoulder, top, start, top);
  path.closePath();
  return path;
}

function paint(frame, w, h, palette) {
  const base = profiles[frame.getAttribute('profile')] ?? profiles.reply;
  const bottom = base.bottom ?? base.y;
  const radius = Math.min(base.radius, (h - base.y - bottom) / 2, w / 4);
  const profile = { ...base, radius, bottom };
  const canvas = frame.firstElementChild ?? document.createElement('canvas');
  // Average the subpixel strokes once here. Leaving an oversize texture for
  // the stage to shrink can skip whole portions of a hairline at 720p.
  const density = Math.min(2, window.devicePixelRatio);
  canvas.width = Math.round(w * density);
  canvas.height = Math.round(h * density);
  brush.width = canvas.width * 2;
  brush.height = canvas.height * 2;
  const ctx = brush.getContext('2d');
  ctx.scale(brush.width / w, brush.height / h);

  const light = alpha => `rgba(${palette.light}, ${alpha})`;
  const near = palette.lamp * w;
  const ink = ctx.createLinearGradient(near, 0, w - near, h * 1.65);
  ink.addColorStop(0, palette.ink + 'f2');
  ink.addColorStop(.46, palette.deep + 'e6');
  ink.addColorStop(1, palette.deep + 'cc');
  ctx.fillStyle = ink;
  ctx.fill(contour(w, h, profile, 0));

  // Split the reflected light between the two strokes. On the return stroke
  // the ink lifts completely at each end instead of closing a second box.
  function line(inset, width, gradient) {
    const band = contour(w, h, profile, inset - width / 2);
    band.addPath(contour(w, h, profile, inset - width / 2, width));
    ctx.fillStyle = gradient;
    ctx.fill(band, 'evenodd');
  }
  const rim = ctx.createLinearGradient(0, 0, w, h * 1.52);
  rim.addColorStop(0, light(.39));
  rim.addColorStop(.1, light(.85));
  rim.addColorStop(.38, light(.32));
  rim.addColorStop(.64, light(.22));
  rim.addColorStop(.9, light(.62));
  rim.addColorStop(1, light(.28));
  line(0, 1.08, rim);

  // Midpoint of the corner cubic, measured from the outside edge.
  const tip = profile.gap + (radius - profile.gap) * (.5 - .375 * cornerHandle);
  const end = (profile.x + tip) / w;
  const thread = ctx.createLinearGradient(0, 0, w, 0);
  thread.addColorStop(end, light(0));
  thread.addColorStop(end + .06, light(.26));
  thread.addColorStop(.5, light(.17));
  thread.addColorStop(.94 - end, light(.29));
  thread.addColorStop(1 - end, light(0));
  line(profile.gap, .9, thread);

  // Keep the brightest reflection on the outer rim, even on stacked replies.
  function glint(x, y, reach, inset, strength) {
    const gloss = ctx.createRadialGradient(x, y, 0, x, y, reach);
    gloss.addColorStop(0, `rgba(227, 254, 248, ${strength})`);
    gloss.addColorStop(.38, light(strength * .55));
    gloss.addColorStop(1, light(0));
    line(inset, 1.32, gloss);
  }
  glint(near, profile.y + profile.gap, Math.min(h, w * .21), profile.gap, .10);
  glint(w - near, h - bottom, Math.min(h, w * .16), 0, .52);

  // A pin of reflected light at the diagonal ends of the return stroke.
  if (radius > profiles.key.radius) {
    function pearl(x, y) {
      const wash = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.6);
      wash.addColorStop(0, light(.07));
      wash.addColorStop(1, light(0));
      ctx.fillStyle = wash;
      ctx.fill(contour(w, h, profile, 0));
      ctx.beginPath();
      ctx.arc(x, y, Math.min(1.25, radius * .04), 0, Math.PI * 2);
      ctx.fillStyle = light(.46);
      ctx.fill();
    }
    pearl(profile.x + tip, profile.y + tip);
    pearl(w - profile.x - tip, h - bottom - tip);
  }
  canvas.getContext('2d').drawImage(brush, 0, 0, canvas.width, canvas.height);
  if (!canvas.parentNode) frame.append(canvas);
}

export function installShoreInk(stage) {
  const hasShoreInk = () => {
    const chrome = stage.dataset.endingChrome;
    if (chrome === 'water') return false;
    return chrome === 'shore-warm' || chrome === 'shore-teal' || Boolean(stage.dataset.room);
  };

  const sizes = new ResizeObserver(entries => {
    if (!hasShoreInk()) return;
    const css = getComputedStyle(stage);
    const palette = {
      light: css.getPropertyValue('--room-light'),
      ink: css.getPropertyValue('--room-ink').trim(),
      deep: css.getPropertyValue('--room-deep').trim(),
      lamp: parseFloat(css.getPropertyValue('--lamp-x')) / 100,
    };
    for (const { target, contentRect } of entries) {
      const { width, height } = contentRect;
      if (width && height) paint(target, width, height, palette);
    }
  });

  // Choices are cloned, notices are recycled, and sheets can change height.
  customElements.define('shore-ink', class extends HTMLElement {
    connectedCallback() {
      this.setAttribute('aria-hidden', 'true');
      sizes.observe(this);
    }
    disconnectedCallback() {
      sizes.unobserve(this);
    }
  });

  // The prologue, endings, and replay can change rooms or ending chrome with the same sill on screen.
  new MutationObserver(changes => {
    if (!hasShoreInk()) return;
    if (changes.every(c => c.oldValue === stage.getAttribute(c.attributeName))) return;
    sizes.disconnect();
    for (const frame of stage.querySelectorAll('shore-ink')) sizes.observe(frame);
  }).observe(stage, { attributeFilter: ['data-room', 'data-ending-chrome'], attributeOldValue: true });
}
