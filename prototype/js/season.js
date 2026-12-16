import { briefAtmosphere, briefReading, pad, stageOf } from './season-brief.js';

export function installSeason(game, { beforeReveal } = {}) {
const L = window.Lutie;
const stage = document.querySelector('#stage');
const layer = document.querySelector('#seasonSequence');
const counter = layer.querySelector('.season-counter');
const sheet = layer.querySelector('.season-sheet');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let endSequence = null;

function bakeSheet() {
  if (sheet.querySelector('canvas')) return;
  const plate = L.ConsoleOptics.bakePlate({
    w: 526, h: 214, ratio: 1.5,
    outer: 'M 55 8 C 141 1 367 5 447 10 C 493 13 518 28 519 60 C 520 88 502 130 485 161 C 471 189 446 201 406 203 C 302 209 145 212 61 203 C 25 200 11 185 9 155 C 6 120 9 80 13 52 C 17 26 29 12 55 8 Z',
    tint: ['rgba(12,52,71,.85)', 'rgba(8,37,52,.89)', 'rgba(6,28,42,.85)'],
    uniformBevel: { inset: 6, thickness: .85, alphaTop: .32, alphaMid: .12, alphaBot: .22 },
    edgeAbsorb: .46, edgeWidth: 18, innerEdgeLight: .12, sheenAlpha: .12,
    shadow: [14, 1, 5, .36], rimWidth: 1.2, scatterWidth: 3.8, scatterStrength: .76,
    hotspots: [{ x: 85, y: 7, r: 160, width: 1.65, alpha: .94, glow: .32 }],
  });
  plate.className = 'optics-canvas';
  sheet.prepend(plate);
}
if (window.requestIdleCallback) requestIdleCallback(bakeSheet, { timeout: 2500 });

const years = layer.querySelector('.season-counter__years');
for (let year = 0; year < 8; year++) {
  const angle = year * Math.PI / 4 - Math.PI / 2;
  const dot = document.createElementNS(years.namespaceURI, 'circle');
  dot.setAttribute('cx', 110 + 90 * Math.cos(angle));
  dot.setAttribute('cy', 110 + 90 * Math.sin(angle));
  dot.setAttribute('r', 3.4);
  years.append(dot);
}

function fillSheet(next, prev, events) {
  bakeSheet();
  const brief = next.seasonBrief, metric = briefReading(brief);
  layer.querySelector('.season-old').textContent = prev.seasonBrief.title;
  layer.querySelector('.season-new').textContent = brief.title;
  for (const [i,dot] of Array.from(years.children).entries()) {
    dot.classList.toggle('is-past', i + 1 < next.cycle);
    dot.classList.toggle('is-now', i + 1 === next.cycle);
  }
  layer.querySelector('.season-counter__cycle').textContent = 'CYCLE ' + pad(next.cycle);
  layer.querySelector('.season-counter__stage').textContent = stageOf(next.cycle);
  layer.querySelector('.season-sheet__index').textContent = 'CYCLE ' + pad(next.cycle);
  layer.querySelector('#seasonTitle').textContent = brief.title;
  // The first clause describes the weather. The following line translates its gameplay effect.
  layer.querySelector('.season-summary').textContent = briefAtmosphere(brief);
  layer.querySelector('.season-modifier').textContent = metric.label;
  layer.querySelector('.season-seal').innerHTML = L.Icons.reticle(L.Icons.ui(metric.icon), { seed: brief.id, tone: 'mint' });
  const changes = [];
  const cap = events.find(e => e.type === 'capShrink');
  if (next.cycle !== prev.cycle) changes.push('第 ' + next.cycle + ' 年');
  if (cap) changes.push('她的容器又收窄了一些');
  layer.toggleAttribute('data-frost', !!cap);
  const lost = prev.history.at(-1);
  const status = layer.querySelector('.season-condition');
  status.textContent = changes.join('　/　');
  status.hidden = changes.length === 0;
  return { cap, lostStars: lost?.slice === prev.slice && lost.lost.length > 0 };
}

async function play(next, prev, events) {
  const current = () => game.get().slice === next.slice && game.get().phase === 'brief';
  if (!current()) return;
  const { cap, lostStars } = fillSheet(next, prev, events);
  // Take over the dialogue mask before the Agent releases the HUD.
  stage.dataset.ceremony = 'season';
  layer.hidden = false;
  layer.dataset.step = 'time';
  const scrim = layer.querySelector('.season-scrim');
  scrim.style.opacity = '.82';
  const handoff = beforeReveal?.();
  if (!handoff) scrim.style.opacity = '';
  if (handoff) {
    await handoff;
    if (!current()) {
      scrim.style.opacity = '';
      layer.hidden = true;
      delete layer.dataset.step;
      delete stage.dataset.ceremony;
      return;
    }
  }
  const newYear = prev.cycle !== next.cycle;
  L.Console.close();
  L.store.set('view', 'human');
  if (L.Shore.place()) L.Shore.leave(true);
  const hud = stage.querySelector('.hud');
  const hadFocus = hud.contains(document.activeElement);
  const animations = [];
  const timers = [];
  const quiet = L.reducedMotion || reduced.matches;
  const factor = L.store.get('shortSeason') ? .18 : quiet ? .5 : 1;
  const input = new AbortController();
  const total = 3200;
  const started = performance.now();
  let reacted = false;
  function react() {
    if (!reacted && current()) {
      reacted = true;
      L.Hud.seasonReaction(game.get(), newYear);
    }
  }
  function at(ms, fn) { timers.push(setTimeout(fn, ms * factor)); }
  function animate(el, frames, start, duration, easing = 'ease-out') {
    const keys = quiet ? frames.map(({opacity, offset}) => ({ ...(offset == null ? {} : {offset}), opacity: opacity ?? 1 })) : frames;
    animations.push(el.animate(keys, { delay: start * factor, duration: duration * factor, fill: 'both', easing }));
  }
  const wasInert = hud.inert;
  hud.inert = true;
  layer.focus({ preventScroll: true });
  let done;
  const finished = new Promise(resolve => { done = resolve; });
  endSequence = done;
  try {
    for (const name of ['pointerdown', 'pointerup', 'click', 'wheel', 'keydown', 'keyup']) {
      window.addEventListener(name, event => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const advance = name === 'click' || (name === 'keydown' && ['Enter',' ','Escape'].includes(event.key));
        if (advance && !event.repeat && performance.now() - started >= 300) done();
        event.preventDefault();
        event.stopImmediatePropagation();
      }, { capture: true, passive: false, signal: input.signal });
    }
    reduced.addEventListener('change', done, { once: true, signal: input.signal });
    L.Feedback.cue('season');
    L.Passage.cue('season');
    animate(scrim, [
      { opacity: handoff ? .82 : 0 }, { opacity: 1, offset: .16 }, { opacity: .8, offset: .70 }, { opacity: 0 },
    ], 0, total);
    animate(counter, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .76 }, { opacity: 0 }], 130, 1210);
    animate(layer.querySelector('.season-old'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-72%)' }], 470, 370);
    animate(layer.querySelector('.season-new'), [{ opacity: 0, transform: 'translateY(72%)' }, { opacity: 1, transform: 'none' }], 470, 370);
    at(1120, () => { layer.dataset.step = 'brief'; });
    const a = sheet.getBoundingClientRect(), b = document.querySelector('#briefName').getBoundingClientRect();
    const k = stage.clientWidth / stage.getBoundingClientRect().width;
    const dx = (b.x + b.width / 2 - a.x - a.width / 2) * k, dy = (b.y + b.height / 2 - a.y - a.height / 2) * k;
    animate(sheet, [
      { opacity: 0, transform: 'translateY(9px) scale(.98)' }, { opacity: 1, transform: 'none', offset: .13 },
      { opacity: 1, transform: 'none', offset: .80 },
      { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.17)' },
    ], 1060, 1880);
    if (newYear) animate(document.querySelector('#cycleYear'), [{ opacity: .42 }, { opacity: 1 }], 850, 600);
    if (cap) animate(years, [{ opacity: .35 }, { opacity: 1 }], 420, 850);
    if (cap) animate(document.querySelector('#veinEtch'), [{ opacity: .45 }, { opacity: 1 }], 1150, 750);
    if (lostStars) animate(document.querySelector('#webEntry .bubble__icon'), [{ opacity: 1 }, { opacity: .18 }, { opacity: 1 }], 1770, 660);
    at(2580, () => { layer.dataset.step = 'reaction'; react(); });
    at(total, done);
    await finished;
  } finally {
    endSequence = null;
    timers.forEach(clearTimeout);
    animations.forEach(a => a.cancel());
    input.abort();
    L.Passage.clear();
    scrim.style.opacity = '';
    hud.inert = wasInert;
    layer.hidden = true;
    delete layer.dataset.step;
    delete stage.dataset.ceremony;
    react();
    if (current()) setTimeout(() => { if (current()) void L.requestProactiveWhisper?.('season'); }, 220);
    if (hadFocus && current()) document.querySelector('#mapEntry').focus({ preventScroll: true });
  }
}

game.subscribe((next, prev) => {
  if (endSequence && (next.slice !== prev.slice || next.phase !== 'brief')) endSequence();
});
L.Feedback.subscribe((events, next, prev) => {
  if (!events.some(e => e.type === 'sliceAdvanced')) return;
  L.Feedback.ceremony(
    () => game.get().slice === next.slice && game.get().phase === 'brief',
    () => play(next, prev, events),
  );
});

}
