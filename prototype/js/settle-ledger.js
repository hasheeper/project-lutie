import { finishMetric, metricRow, vitalMetrics } from './confirm.js';
import { symbol } from './feedback-notes.js';
import { ledgerGains } from './settlement-record.js';
import { snapshotPrint } from './snapshot-print.js';

const L = window.Lutie;
const stage = document.querySelector('#stage');
const sheet = document.querySelector('#notes');
const body = sheet.querySelector('#notesBody');
const enter = sheet.querySelector('#ledgerEnter');
const footer = sheet.querySelector('footer');
const reader = sheet.querySelector('#ledgerRead');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let flight = null;
const plates = new Map();
const outline = 'M 46 14 C 139 6 298 4 386 12 Q 438 16 448 56 C 458 108 454 228 451 294 C 448 376 435 464 416 493 Q 397 521 352 525 C 259 534 140 534 66 524 Q 26 518 20 483 C 11 422 10 305 10 221 L 13 80 Q 13 24 46 14 Z';
sheet.style.setProperty('--ledger-outline', `path("${outline}")`);

function drawRelief(ctx, outer, warm) {
  const light = warm ? '243,229,206' : '188,236,244';
  const shade = warm ? '26,19,14' : '2,19,27';
  const wall = ctx.createLinearGradient(26, 12, 415, 500);
  wall.addColorStop(0, `rgba(${light},.24)`);
  wall.addColorStop(.24, `rgba(${light},.045)`);
  wall.addColorStop(.52, 'transparent');
  wall.addColorStop(1, `rgba(${shade},.46)`);
  ctx.strokeStyle = wall;
  ctx.lineWidth = 14; // Clipping leaves 7px of glass thickness inside the cut.
  ctx.stroke(outer);

  // The sill sweeps up the right flank, under both actions. Only the far lip catches light.
  const sill = new Path2D('M 35 460 Q 36 446 61 444 C 138 436 233 445 316 442 C 368 440 395 432 413 423 Q 426 416 422 437 C 419 468 404 492 386 502 Q 370 512 338 514 C 232 519 136 519 71 510 Q 41 507 37 489 Q 33 475 35 460 Z');
  const floor = ctx.createLinearGradient(212, 439, 222, 516);
  floor.addColorStop(0, `rgba(${shade},.32)`);
  floor.addColorStop(.45, `rgba(${shade},.15)`);
  floor.addColorStop(1, `rgba(${light},.045)`);
  ctx.fillStyle = floor;
  ctx.fill(sill);
  const lip = ctx.createLinearGradient(172, 440, 183, 512);
  lip.addColorStop(0, `rgba(${shade},.52)`);
  lip.addColorStop(.45, `rgba(${shade},.10)`);
  lip.addColorStop(1, `rgba(${light},.27)`);
  ctx.strokeStyle = lip;
  ctx.lineWidth = 1.3;
  ctx.stroke(sill);
}

function bake() {
  const warm = ['living', 'dining', 'bedroom'].includes(stage.dataset.room);
  if (plates.has(warm)) {
    const cached = plates.get(warm);
    if (cached.parentNode !== sheet) {
      sheet.querySelector(':scope > canvas')?.remove();
      sheet.prepend(cached);
    }
    return;
  }
  const plate = L.ConsoleOptics.bakePlate({
    w: 464, h: 540, ratio: 2, outer: outline,
    tint: warm ? ['rgba(44,51,48,.72)', 'rgba(29,39,39,.82)', 'rgba(26,34,34,.77)']
               : ['rgba(17,48,59,.70)', 'rgba(9,36,47,.81)', 'rgba(8,31,41,.75)'],
    drawInterior: (ctx, outer) => drawRelief(ctx, outer, warm),
    uniformBevel: { inset: 7, thickness: .85, alphaTop: .28, alphaMid: .07, alphaBot: .16 },
    edgeAbsorb: .46, edgeWidth: 14, innerEdgeLight: .09, sheenAlpha: .045,
    shadow: [18, 4, 8, .34], rimWidth: 1.1, scatterWidth: 2.7, scatterStrength: .53,
    hotspots: [
      { x: 60, y: 20, r: 119, width: 1.75, alpha: .92, glow: .21, color: warm ? '249,239,217' : '230,250,255' },
      { x: 400, y: 508, r: 66, width: 1.15, alpha: .46, color: warm ? '240,225,196' : '192,231,238' },
    ],
  });
  plate.className = 'optics-canvas';
  plate.setAttribute('aria-hidden', 'true');
  plates.set(warm, plate);
  sheet.querySelector(':scope > canvas')?.remove();
  sheet.prepend(plate);
}
if (window.requestIdleCallback) requestIdleCallback(bake, { timeout: 3000 });
enter.querySelector('span').insertAdjacentHTML('beforeend', L.Icons.ui('next'));
reader.insertAdjacentHTML('afterbegin', L.Icons.ui('archive'));

function gainChip(group) {
  const names = group.names.filter(Boolean);
  const expandable = group.tide || names.length > 1;
  const chip = document.createElement(expandable ? 'button' : 'span');
  chip.className = 'ledger-gain';
  chip.dataset.icon = group.icon;
  const mark = document.createElement('i');
  mark.className = 'ledger-gain__mark';
  mark.innerHTML = symbol(group.icon);
  chip.append(mark);
  const label = !expandable && names.length === 1 ? group.title + ' · ' + names[0] : group.title;
  chip.append(document.createTextNode(label));
  if (expandable) {
    const count = document.createElement('b');
    count.textContent = '⌄';
    count.setAttribute('aria-hidden', 'true');
    chip.append(count);
    chip.type = 'button';
    chip.setAttribute('aria-expanded', 'false');
    chip.addEventListener('click', event => {
      event.stopPropagation();
      const strip = chip.parentElement;
      const open = chip.getAttribute('aria-expanded') !== 'true';
      strip.querySelector('.ledger-gain-list')?.remove();
      strip.querySelectorAll('button').forEach(el => el.setAttribute('aria-expanded', 'false'));
      if (!open) return;
      chip.setAttribute('aria-expanded', 'true');
      const list = document.createElement('p');
      list.className = 'ledger-gain-list';
      list.textContent = names.join(group.tide ? '\n' : '、');
      strip.append(list);
      list.scrollIntoView({ block: 'nearest' });
    });
  }
  chip.title = [group.title, names.join('、')].filter(Boolean).join(' · ');
  chip.setAttribute('aria-label', chip.title);
  return chip;
}

function showDiary(open) {
  const diary = body.querySelector('#ledgerDiary');
  const summary = body.querySelector('.ledger-summary');
  diary.hidden = !open;
  summary.hidden = open;
  reader.setAttribute('aria-expanded', String(open));
  reader.querySelector('span').textContent = open ? '返回结算' : '翻阅手记';
  body.scrollTop = 0;
}
reader.addEventListener('click', event => {
  event.stopPropagation();
  showDiary(reader.getAttribute('aria-expanded') !== 'true');
});

export function renderLedger(run, lines, instant, later, done, recordedGains) {
  bake();
  sheet.classList.remove('is-filed');
  const steps = [];
  const memory = run.snapshots.findLast(s => s.slice === run.slice);
  const summary = document.createElement('div');
  summary.className = 'ledger-summary';
  const diary = document.createElement('div');
  diary.id = 'ledgerDiary';
  diary.className = 'notes__diary';
  for (const text of lines) {
    const p = document.createElement('p');
    p.textContent = text;
    diary.append(p);
  }
  diary.addEventListener('click', event => event.stopPropagation());
  body.replaceChildren(summary, diary);
  showDiary(false);
  reader.hidden = !memory || !lines.some(Boolean);
  if (memory) {
    const photo = snapshotPrint(memory, { bySentence: true });
    summary.append(photo);
    steps.push(photo);
  } else {
    // Old saves without a snapshot still open with the actual journal entry.
    diary.hidden = false;
    summary.prepend(diary);
    steps.push(...diary.children);
  }
  const metrics = document.createElement('dl');
  metrics.className = 'confirm-metrics ledger-metrics';
  metrics.setAttribute('aria-label', '本切面变化');
  const values = vitalMetrics(run.turn.before, run.vitals.hyd, run.vitals.press, run.vitals);
  const waves = new Map();
  for (const value of values) {
    const row = metricRow(value, !instant && !reduced.matches);
    metrics.append(row);
    waves.set(row, () => finishMetric(row, value));
    steps.push(row);
  }
  summary.append(metrics);
  const gains = recordedGains ?? ledgerGains(run);
  if (gains.length) {
    const strip = document.createElement('div');
    strip.className = 'ledger-gains';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', '本季收获与记录');
    strip.append(...gains.map(gainChip));
    summary.append(strip);
    steps.push(strip);
  }
  body.scrollTop = 0;
  footer.getAnimations().forEach(a => a.cancel());
  steps.push(footer);
  if (instant || reduced.matches) { done(); return; }
  steps.forEach((el, i) => {
    const delay = 70 + i * 130;
    el.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
      { delay, duration: 340, easing: 'ease-out', fill: 'backwards' });
    if (waves.has(el)) later(waves.get(el), delay);
  });
  later(done, 410 + (steps.length - 1) * 130);
}

export function skipLedgerFlight() {
  if (!flight) return false;
  for (const a of flight) a.finish();
  return true;
}

export async function flyLedger() {
  if (reduced.matches) return;
  if (reader.getAttribute('aria-expanded') === 'true') showDiary(false);
  const sources = [...body.querySelectorAll('.ledger-gain__mark')];
  if (!sources.length) return;
  const box = stage.getBoundingClientRect(), scale = box.width / stage.clientWidth;
  const port = document.querySelector('#webEntry .bubble__icon').getBoundingClientRect();
  const tx = (port.left + port.width / 2 - box.left) / scale, ty = (port.top + port.height / 2 - box.top) / scale;
  const motes = [];
  sheet.classList.add('is-filed');
  stage.dataset.ledgerFlight = '';
  const bounds = body.getBoundingClientRect();
  flight = sources.filter(el => {
    const r = el.getBoundingClientRect();
    return r.bottom > bounds.top && r.top < bounds.bottom;
  }).map((el, i) => {
    const pos = el.getBoundingClientRect();
    const x = (pos.left + pos.width / 2 - box.left) / scale, y = (pos.top + pos.height / 2 - box.top) / scale;
    const mote = document.createElement('i');
    mote.className = 'ledger-flight-mark';
    mote.setAttribute('aria-hidden', 'true');
    mote.style.color = getComputedStyle(el).color;
    mote.style.left = x + 'px';
    mote.style.top = y + 'px';
    mote.innerHTML = el.innerHTML;
    stage.append(mote);
    motes.push(mote);
    const dx = tx - x, dy = ty - y;
    return mote.animate([{ opacity: 1, transform: 'none' },
      { opacity: .95, offset: .5, transform: 'translate(' + dx*.48 + 'px,' + (dy*.5-62) + 'px) scale(.76)' },
      { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.2)' }],
      { delay: Math.min(i,4)*36, duration: 480, easing: 'cubic-bezier(.42,0,.26,1)', fill: 'both' });
  });
  try { await Promise.allSettled(flight.map(a => a.finished)); }
  finally { motes.forEach(m => m.remove()); flight = null; delete stage.dataset.ledgerFlight; }
}
