import { symbol } from './feedback-notes.js';

export function installFeedback(game, diffRun, notices) {
const L = window.Lutie;
const stage = document.querySelector('#stage');
const rack = document.querySelector('#feedbackRack');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const observers = new Set(), tickers = new Map();
const pending = [], ceremonies = [], visible = [];
const skins = new Map();
const settings = stage.querySelector('#sysEntry');
const folioEntry = stage.querySelector('#folioEntry');
const facility = stage.querySelector('#mapEntry');
const slots = Array.from({ length: 3 }, () => {
  const el = document.createElement('div');
  el.className = 'feedback-banner';
  el.hidden = true;
  rack.append(el);
  return el;
});
function skin(name) {
  if (!skins.has(name)) skins.set(name, L.Glass.build(name, L.Shapes[name]));
  return skins.get(name);
}
const prewarm = () => ['bannerShort', 'bannerMedium', 'bannerLong'].forEach(skin);
if (window.requestIdleCallback) requestIdleCallback(prewarm, { timeout: 3500 });
else setTimeout(prewarm, 1200);

let scheduled = 0, lastBanner = -Infinity, active = false, restoring = false;
const soft = 'cubic-bezier(.22,.8,.24,1)';
const measure = document.createElement('canvas').getContext('2d');
function bannerSize(line, value) {
  measure.font = '16px ' + getComputedStyle(stage).getPropertyValue('--font-label');
  const ink = measure.measureText(line).width + line.length * .56;
  const width = 104 + ink + measure.measureText(value).width;
  return ['bannerShort', 'bannerMedium', 'bannerLong'].find(key => L.Shapes[key].w >= width) || 'bannerLong';
}

function placement() {
  if (stage.dataset.mode === 'web') return 'web';
  if (stage.dataset.console === 'open') return 'console';
  return stage.dataset.place === 'shore' ? 'shore' : 'window';
}

// The window leaves a clear lane for the shortcut bubbles. Ashore the same
// register sits further out, opposite the room name and its vital readings.
function arrange() {
  if (!visible.length) return;
  const site = placement();
  const changed = rack.dataset.placement !== site;
  rack.dataset.placement = site;
  const box = stage.getBoundingClientRect(), k = stage.clientWidth / box.width;
  let right = stage.clientWidth - 48, top = 38;
  if (site === 'web') {
    const lane = stage.querySelector('.web__status').getBoundingClientRect();
    right = (lane.right - box.left) * k;
    top = (lane.bottom - box.top) * k + (lane.height ? 8 : 0);
  } else if (site === 'window') {
    right = facility.offsetLeft - 12;
    // Leave both bubble captions clear of the notification lane.
    top = Math.max(settings.offsetTop + settings.offsetHeight, folioEntry.offsetTop + folioEntry.offsetHeight) + 22;
  }
  const placed = [];
  for (const el of visible) {
    const w = el.offsetWidth, h = el.offsetHeight;
    let x = right - w, y = top;
    if (site === 'console') {
      const tab = stage.querySelector('[data-console-tab="' + el.dataset.source + '"]');
      const r = tab.getBoundingClientRect();
      x = L.clamp((r.left + r.width / 2 - box.left) * k - w / 2, 12, stage.clientWidth - w - 12);
      y = (r.bottom - box.top) * k + 13;
      for (const p of placed.toSorted((a, b) => a.y - b.y)) {
        if (x < p.x + p.w && x + w > p.x && y < p.y + h && y + h > p.y) y = p.y + h;
      }
      placed.push({ x, y, w });
    } else {
      top += h + 5;
    }
    const dx = el.offsetLeft - x, dy = el.offsetTop - y;
    if (changed || (site === 'web' && Math.abs(dx) > 2)) el.getAnimations().forEach(a => a.cancel());
    else if (el.style.left && !motion.matches && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
      el.getAnimations().forEach(a => a.cancel());
      el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 240, easing: soft });
    }
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  }
}
function release(el) {
  visible.splice(visible.indexOf(el), 1);
  el.hidden = true;
  el.style.removeProperty('left');
  el.getAnimations({ subtree: true }).forEach(a => a.cancel());
}
function show(el, note) {
  const { names, title, source } = note;
  const line = [title, names.slice(0, 2).join('、') + (names.length > 2 ? '…' : '')].filter(Boolean).join(' · ');
  const value = note.value;
  const name = bannerSize(line, value);
  if (el.dataset.skin !== name) {
    const face = document.createElement('div');
    face.className = 'event-film';
    const print = document.createElement('div');
    print.className = 'event-print';
    const shoreFrame = document.querySelector('#shoreBannerFrame').content.cloneNode(true);
    print.innerHTML = '<i class="event-bead"></i><span class="event-copy"><strong></strong><small></small></span><em></em>';
    const { body, light } = L.Glass.surface(skin(name));
    print.prepend(body, light, shoreFrame);
    face.append(print);
    el.replaceChildren(face);
    el.dataset.skin = name;
    el.style.setProperty('--skin-width', L.Shapes[name].w + 'px');
  }
  const face = el.firstChild, bead = face.querySelector('.event-bead');
  el.dataset.source = source;
  el.dataset.tone = note.tone;
  bead.innerHTML = symbol(note.icon);
  face.querySelector('strong').textContent = line;
  face.querySelector('small').textContent = note.caption;
  face.querySelector('em').textContent = value;
  el.hidden = false;
  visible.push(el);
  arrange();
  const quiet = motion.matches, site = rack.dataset.placement;
  const entrance = { window: 'translateY(-8px) scale(.94)', shore: 'translateX(13px)', console: 'translateY(-12px) scale(.6)', web: 'translateX(8px)' };
  face.style.transformOrigin = site === 'console' ? '50% 0' : '100% 0';
  face.animate(quiet ? [{ opacity: 0 }, { opacity: 1 }] : [
    { opacity: 0, transform: entrance[site] }, { opacity: 1, transform: 'none' },
  ], { duration: 360, easing: site === 'shore' ? soft : 'cubic-bezier(.2,.9,.25,1.15)' });
  bead.animate(quiet ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }],
    { duration: 210, delay: 120, fill: 'backwards', easing: soft });
  face.animate([{ opacity: 1 }, quiet ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-6px)', filter: 'blur(2px)' }],
    { duration: 240, delay: 2960, fill: 'forwards' }).onfinish = () => { release(el); arrange(); wake(); };
}
function wake() { if (!scheduled) scheduled = requestAnimationFrame(drain); }
function drain(now) {
  scheduled = 0;
  if (active) return;
  if (stage.hasAttribute('data-modal')) return;
  if (L.Passage.busy()) { wake(); return; }
  for (const draw of tickers.values()) draw();
  tickers.clear();
  if (ceremonies.length) {
    const job = ceremonies[0];
    if (!job.valid()) { ceremonies.shift(); wake(); return; }
    if (L.Theatre.phase() !== 'idle') { wake(); return; }
    ceremonies.shift();
    active = true;
    Promise.resolve().then(job.play).finally(() => { active = false; wake(); });
    return;
  }
  const free = slots.find(el => el.hidden);
  if (free && pending.length) {
    if (now - lastBanner >= 160) { show(free, pending.shift()); lastBanner = now; }
    if (pending.length) wake();
  }
}

function clear() {
  pending.length = 0;
  tickers.clear();
  visible.slice().forEach(release);
}
L.Feedback = {
  subscribe(fn) { observers.add(fn); return () => observers.delete(fn); },
  ticker(key, draw) { tickers.set(key, draw); wake(); },
  banner(source, icon, text) {
    if (pending.some(n => n.source === source && n.title === text)) return;
    pending.push({ source, icon, title: text, caption: 'OBSERVATION', names: [], value: '', tone: 'amber' });
    wake();
  },
  clear,
  restore(replace) {
    clear();
    restoring = true;
    try { return replace(); }
    finally { restoring = false; L.Vitals.readings(game.get().vitals); }
  },
  ceremony(valid, play) { ceremonies.push({ valid, play }); wake(); },
  cue() { /* Reserved for the chamber's sound system. */ },
};
L.store.on('mode', () => requestAnimationFrame(arrange), true);
L.Shore.on(arrange);
window.addEventListener('resize', arrange);
new MutationObserver(changes => {
  if (changes.some(c => c.attributeName === 'data-web-focus')) {
    if (visible.length && placement() === 'web') arrange();
    if (changes.every(c => c.attributeName === 'data-web-focus')) return;
  }
  const paused = stage.hasAttribute('data-modal') || stage.hasAttribute('data-ceremony');
  for (const el of visible) {
    for (const a of el.getAnimations({ subtree: true })) {
      if (paused && a.playState === 'running') a.pause();
      else if (!paused && a.playState === 'paused') a.play();
    }
  }
  if (!paused) wake();
}).observe(stage, { attributes: true, attributeFilter: ['data-modal', 'data-ceremony', 'data-web-focus'] });
game.subscribe((next, prev, changes) => {
  if (restoring) return;
  if (visible.length && next.web.lastDecay !== prev.web.lastDecay) requestAnimationFrame(arrange);
  const events = diffRun(prev, next, changes);
  if ((next.slice !== prev.slice && !events.some(e => e.type === 'sliceAdvanced')) || (next.phase === 'brief' && prev.phase !== 'brief' && next.slice === prev.slice)) clear();
  if (next.vitals !== prev.vitals) {
    const animate = events.some(e => e.type === 'vitals');
    if (animate || next.vitals.hyd !== prev.vitals.hyd || next.vitals.press !== prev.vitals.press)
      L.Feedback.ticker('vitals', () => L.Vitals.readings(next.vitals, animate));
  }
  if (!events.length) return;
  pending.push(...notices(events, next, prev));
  for (const fn of observers) fn(events, next, prev);
  wake();
});
}
