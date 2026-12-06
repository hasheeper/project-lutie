const L = window.Lutie;
const seats = new Map();

function boxIn(element, sheet) {
  let x = 0, y = 0;
  for (let node = element; node && node !== sheet; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, w: element.offsetWidth, h: element.offsetHeight };
}

function ramp(ctx, { x, y, w, h }, stops) {
  const gradient = ctx.createLinearGradient(x + .12 * w, y + .04 * h, x + .86 * w, y + .96 * h);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}

// Clip to the cut itself so each stroke is an inward wall of exact thickness.
function cutRecess(ctx, cut, box, depth) {
  ctx.save();
  ctx.clip(cut);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ramp(ctx, box, [
    [0, 'rgba(1,12,20,.66)'], [.35, 'rgba(2,18,28,.39)'], [.62, 'rgba(44,99,117,.14)'],
    [1, 'rgba(139,200,218,.32)'],
  ]);
  ctx.lineWidth = 2 * depth;
  ctx.stroke(cut);

  ctx.strokeStyle = ramp(ctx, box, [
    [0, 'rgba(4,20,30,.59)'], [.52, 'rgba(43,101,122,.08)'], [1, 'rgba(176,229,243,.29)'],
  ]);
  ctx.lineWidth = 3.2;
  ctx.stroke(cut);
  ctx.restore();

  ctx.strokeStyle = ramp(ctx, box, [
    [0, 'rgba(173,220,232,.23)'], [.42, 'rgba(127,184,204,.11)'], [.7, 'rgba(130,189,208,.09)'],
    [1, 'rgba(210,247,255,.67)'],
  ]);
  ctx.lineWidth = 1.15;
  ctx.stroke(cut);
}

function relicSeat(ctx, lens) {
  // The reticle's printed circle is 84% of its layout diameter.
  const w = Math.round(.96 * lens.w), h = Math.round(.93 * lens.h);
  const x = lens.x + (lens.w - w) / 2, y = lens.y + (lens.h - h) / 2;
  const key = w + 'x' + h;
  if (!seats.has(key)) {
    const face = new Path2D();
    face.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, Math.PI * 2);
    seats.set(key, L.ConsoleOptics.bakePlate({
      w, h, outer: face,
      tint: ['rgba(82,142,162,.12)', 'rgba(14,43,54,.05)', 'rgba(49,99,117,.09)'],
      edgeWidth: 7, edgeAbsorb: .18, sheenAlpha: .025,
      rimWidth: .8, scatterWidth: 2.1, scatterStrength: .21,
      uniformBevel: { inset: 7, thickness: .8, alphaTop: .34, alphaMid: .07, alphaBot: .14 },
      hotspots: [{ x: .24 * w, y: .07 * h, r: .47 * w, width: 1.45, alpha: .63, glow: .04 }],
      drawInterior(faceCtx, path) {
        faceCtx.strokeStyle = ramp(faceCtx, { x: 0, y: 0, w, h }, [
          [0, 'rgba(173,231,244,.19)'], [.44, 'rgba(101,161,185,.07)'], [.75, 'rgba(2,24,37,.14)'],
          [1, 'rgba(2,17,28,.4)'],
        ]);
        faceCtx.lineWidth = 18;
        faceCtx.stroke(path);
      },
    }));
  }
  // A thin reflected crescent on the glass immediately outside the raised seat.
  const reflection = ctx.createLinearGradient(x + .46 * w, y + h, x + w, y + .65 * h);
  reflection.addColorStop(0, 'transparent');
  reflection.addColorStop(.57, 'rgba(157,225,240,.18)');
  reflection.addColorStop(1, 'transparent');
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 1, y + h / 2 + 1, w / 2 + 2, h / 2 + 2, 0, .32, 1.46);
  ctx.strokeStyle = reflection;
  ctx.lineWidth = 3.6;
  ctx.stroke();
  const glass = seats.get(key);
  ctx.drawImage(glass, x + parseFloat(glass.style.left), y + parseFloat(glass.style.top),
    parseFloat(glass.style.width), parseFloat(glass.style.height));
}

function researchSeat(ctx, lens) {
  const box = { x: lens.x - 10, y: lens.y - 10, w: lens.w + 20, h: lens.h + 20 };
  const rim = new Path2D();
  rim.ellipse(box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2, 0, 0, Math.PI * 2);
  cutRecess(ctx, rim, box, 8);
}

function readoutCut(ctx, box, width, height) {
  const left = Math.max(7, box.x - 13);
  const right = Math.min(width - 7, box.x + box.w + 11);
  const top = box.y - 3;
  const bottom = Math.min(height - 4, box.y + box.h + 8);
  const w = right - left, h = bottom - top;
  const r = Math.min(24, .32 * h);
  const cut = new Path2D();
  cut.moveTo(left + r, top + 6);
  cut.bezierCurveTo(left + .25 * w, top, left + .64 * w, top + 4, right - r, top + 1);
  cut.quadraticCurveTo(right - 4, top + 1, right - 4, top + r);
  cut.bezierCurveTo(right + 1, top + .42 * h, right - 4, bottom - r, right - 10, bottom - .58 * r);
  cut.quadraticCurveTo(right - 14, bottom - 3, right - r - 11, bottom - 4);
  cut.bezierCurveTo(left + .65 * w, bottom + 2, left + .3 * w, bottom + 1, left + r, bottom - 4);
  cut.quadraticCurveTo(left + 3, bottom - 6, left + 3, bottom - r);
  cut.bezierCurveTo(left, bottom - .42 * h, left + 1, top + .42 * h, left + 4, top + r);
  cut.quadraticCurveTo(left + 5, top + 8, left + r, top + 6);
  cut.closePath();
  cutRecess(ctx, cut, { x: left, y: top, w, h }, 6);
}

function paintSurface(canvas, width, height, lens, relic) {
  const ratio = Math.min(2, 2600 / height);
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  if (lens) {
    if (relic) relicSeat(ctx, lens);
    else researchSeat(ctx, lens);
  }
}

export function mountArchiveRelief(detail) {
  if (!detail) return null;
  const relic = detail.matches('.relic-file[data-state="recorded"]');
  const shelf = detail.matches('.shelf-detail');
  if (!relic && !shelf && !detail.matches('.archive-research')) return null;
  const sheet = detail.querySelector('.relic-file__body, .archive-sheet__body');
  const lens = detail.querySelector(relic || shelf ? '.relic-lens .console-reticle' : '.research-object__lens');
  if (!lens) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'archive-relief';
  canvas.setAttribute('aria-hidden', 'true');
  sheet.classList.add('has-archive-relief');
  sheet.prepend(canvas);

  let previous = '';
  function redraw() {
    const width = sheet.clientWidth;
    if (!width || !sheet.clientHeight) return;
    const end = boxIn(sheet.lastElementChild, sheet);
    const height = Math.max(sheet.clientHeight, end.y + end.h);
    const lensBox = boxIn(lens, sheet);
    const key = JSON.stringify([width, height, lensBox]);
    if (key === previous) return;
    previous = key;
    paintSurface(canvas, width, height, lensBox, relic || shelf);
  }
  const observer = new ResizeObserver(redraw);
  for (const element of [sheet, sheet.lastElementChild, lens]) if (element) observer.observe(element);
  redraw();
  return observer;
}
