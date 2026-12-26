import { hydBand, pressBand, phrase } from './runtime/game/readings.js';
import { symbol } from './feedback-notes.js';

const L = window.Lutie;
const stage = document.querySelector('#stage'), layer = document.querySelector('#actionConfirm');
const sheet = layer.querySelector('.confirm-sheet');
const keys = [...sheet.querySelectorAll('.confirm-key')];
const tools = [...sheet.querySelectorAll('.confirm-tools button')];
const primary = sheet.querySelector('.confirm-key--accept');
const metrics = layer.querySelector('dl');
const previewBox = layer.querySelector('.confirm-preview');
const chipsBox = layer.querySelector('.confirm-chips');
const alertBox = layer.querySelector('.confirm-alert');
const stampEl = layer.querySelector('.confirm-stamp');
const plates = new Map();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let current = null;

const CAPTION_BY_EN = {
  'HABITAT ENTRY': '区域相处',
  'FIELD DEPARTURE': '推门外出',
  'SEASON CLOSURE': '本季观测收尾',
  'NEW OBSERVATION': '重新开始观测',
  'FINAL LOOKBACK': '临行回望',
  'EMERGENCE': '正在成形的念头',
  'REUNION': '星线重逢',
};

// Anchor each shoulder to its edge so a short question keeps the same bevel as a report.
function mountPlate() {
  const w = sheet.offsetWidth, h = sheet.offsetHeight;
  const key = `${w}x${h}`;
  if (plates.get(key)?.parentElement === sheet) return;
  const d = `M 67 10 C 172 4 ${w-198} 7 ${w-103} 11
    C ${w-51} 13 ${w-21} 27 ${w-12} 55 Q ${w-3} 82 ${w-9} ${h*.45}
    C ${w-14} ${h*.65} ${w-25} ${h-49} ${w-50} ${h-29}
    Q ${w-74} ${h-10} ${w-125} ${h-10} C ${w-259} ${h-8} 149 ${h-4} 65 ${h-13}
    Q 16 ${h-18} 12 ${h-55} C 7 ${h*.57} 9 86 17 53 Q 25 19 67 10 Z`;
  if (!plates.has(key)) {
    const plate = L.ConsoleOptics.bakePlate({
      w, h, ratio: 2, outer: d,
      tint: ['rgba(20,58,72,.97)','rgba(9,37,50,.99)','rgba(6,28,40,.98)'],
      drawInterior(ctx, outer) {
        const wall = ctx.createLinearGradient(28, 12, w - 44, h - 20);
        wall.addColorStop(0, 'rgba(196,240,248,.22)');
        wall.addColorStop(.24, 'rgba(196,240,248,.04)');
        wall.addColorStop(.56, 'transparent');
        wall.addColorStop(1, 'rgba(2,16,24,.44)');
        ctx.strokeStyle = wall;
        ctx.lineWidth = 14;
        ctx.stroke(outer);
      },
      uniformBevel: { inset: 7, thickness: .9, alphaTop: .36, alphaMid: .10, alphaBot: .22 },
      edgeAbsorb: .50, edgeWidth: 18, innerEdgeLight: .14, sheenAlpha: .08,
      shadow: [18, 2, 8, .42], rimWidth: 1.15, scatterWidth: 3.4, scatterStrength: .66,
      hotspots: [
        { x: 86, y: 11, r: 146, width: 1.75, alpha: .92, glow: .32 },
        { x: w - 72, y: Math.max(40, h - 22), r: 78, width: 1.15, alpha: .44, color: '192,234,242' },
      ],
    });
    plate.className = 'optics-canvas';
    plate.setAttribute('aria-hidden', 'true');
    plates.set(key, plate);
  }
  sheet.querySelector(':scope > .optics-canvas')?.remove();
  sheet.prepend(plates.get(key));
  sheet.querySelector('.confirm-rim path').setAttribute('d', d);
}
new ResizeObserver(() => {
  if (!layer.hidden && layer.dataset.placement === 'center') mountPlate();
}).observe(sheet);

// As in the dialogue choices, size the glass to the text without scaling the type.
const keyGlass = new ResizeObserver(entries => {
  // The title menu can ask about the prologue before the chamber loads its glass.
  if (!L.Glass || layer.dataset.placement !== 'center') return;
  for (const {target, borderBoxSize} of entries) {
    const {inlineSize, blockSize} = borderBoxSize[0];
    if (!inlineSize || !blockSize) continue;
    let film = target.querySelector('.reply-film');
    if (!film) {
      film = document.createElement('i');
      film.className = 'glass reply-film';
      film.dataset.glass = 'confirmAccept';
      film.setAttribute('aria-hidden', 'true');
      target.prepend(film);
      L.Glass.mount(film);
    }
    const {w, h} = L.Shapes.confirmAccept;
    film.style.transform = `scale(${inlineSize / w}, ${blockSize / h})`;
  }
});
keys.forEach(key => keyGlass.observe(key));

const hydLevels = ['critical', 'parched', 'steady', 'brim'];
const pressLevels = ['calm', 'lively', 'strained', 'overload'];
function levelAt(kind, n, cap) {
  return kind === 'hyd' ? hydLevels.indexOf(hydBand({hyd: n, hydCap: cap}))
    : pressLevels.indexOf(pressBand({press: n, pressCap: cap}));
}
const wave = 'M-32 5 ' + 'q8 -7 16 0 t16 0 '.repeat(7);

export function metricRow({ label, icon, from, to, cap, beforeCap = cap, reading, tone, risk }, animate = false) {
  const row = document.createElement('div'), key = document.createElement('dt'), val = document.createElement('dd');
  key.innerHTML = L.Icons.ui(icon);
  key.append(label);
  const hasFluid = Number.isFinite(from) && Number.isFinite(to) && Number.isFinite(cap) && cap > 0;
  if (hasFluid) {
    const kind = icon === 'drop' ? 'hyd' : 'press';
    const after = { [kind]: to, [kind + 'Cap']: cap };
    const band = levelAt(kind, to, cap);
    row.dataset.fluid = kind;
    row.dataset.level = String(animate ? levelAt(kind, from, beforeCap) : band);
    if (tone) row.dataset.tone = tone;
    if (risk) row.dataset.risk = risk;
    val.innerHTML = `<svg class="metric-wave" viewBox="0 0 160 10" aria-hidden="true" preserveAspectRatio="none">
      <g><path class="wave-back" d="${wave}"/><path d="${wave}"/></g></svg>`;
    const words = document.createElement('span');
    words.textContent = reading || phrase[kind]({ [kind]: from }, after);
    val.append(words);
  } else {
    row.dataset.kind = 'text';
    if (tone) row.dataset.tone = tone;
    const words = document.createElement('span');
    words.textContent = reading || '';
    val.append(words);
  }
  row.append(key, val);
  return row;
}

export function finishMetric(row, value) {
  if (!Number.isFinite(value?.to) || !Number.isFinite(value?.cap) || value.cap <= 0) return;
  row.dataset.level = String(levelAt(value.icon === 'drop' ? 'hyd' : 'press', value.to, value.cap));
}
export function vitalMetrics(v, hydAt, pressAt, caps = v) {
  return [
    { label: '凝润', icon: 'drop', from: v.hyd, to: hydAt, cap: caps.hydCap, beforeCap: v.hydCap },
    { label: '心绪', icon: 'pressure', from: v.press, to: pressAt, cap: caps.pressCap, beforeCap: v.pressCap },
  ];
}
function renderPreview(artKey, badge) {
  previewBox.replaceChildren();
  const img = artKey ? L.ConsoleMap?.roomPhoto?.(artKey) : null;
  if (!img) {
    previewBox.hidden = true;
    return false;
  }
  img.draggable = false;
  previewBox.append(img);
  if (badge) {
    const tag = document.createElement('span');
    tag.className = 'confirm-preview__badge';
    tag.textContent = badge;
    previewBox.append(tag);
  }
  previewBox.hidden = false;
  return true;
}
function renderChips(chips = []) {
  chipsBox.replaceChildren();
  const valid = chips.filter(c => c && c.label);
  if (!valid.length) {
    chipsBox.hidden = true;
    return;
  }
  for (const item of valid) {
    const chip = document.createElement('span');
    chip.className = 'confirm-chip';
    if (item.accent) chip.dataset.accent = 'true';
    if (item.warn) chip.dataset.warn = 'true';
    if (item.icon) {
      const mark = document.createElement('i');
      mark.className = 'confirm-chip__mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = symbol(item.icon);
      chip.append(mark);
    }
    const text = document.createElement('span');
    text.textContent = item.label;
    chip.append(text);
    chipsBox.append(chip);
  }
  chipsBox.hidden = false;
}
function renderAlert(alertText) {
  alertBox.replaceChildren();
  if (!alertText) {
    alertBox.hidden = true;
    return;
  }
  const mark = document.createElement('i');
  mark.className = 'confirm-alert__mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = L.Icons.ui('pressure');
  const text = document.createElement('span');
  text.textContent = alertText;
  alertBox.append(mark, text);
  alertBox.hidden = false;
}

// Wrap between sentences first, e.g. the save summary and the effect of loading it.
function renderNote(note, onWing) {
  const copy = layer.querySelector('#confirmNote');
  if (onWing || !note) {
    copy.textContent = note;
    return;
  }
  copy.replaceChildren(...note.split(/(?<=[。！？])/u).map(sentence => {
    const span = document.createElement('span');
    span.textContent = sentence;
    return span;
  }));
}

function renderActions(actions, onWing, dismissible) {
  // The two decisions stay together. Only a dismissible cancel can become a close key.
  const alternatives = actions.slice(0, -1);
  const paired = alternatives.findLast(action => action.id !== 'settings') ?? alternatives[0];
  const extras = alternatives.filter(action => action !== paired);
  layer.toggleAttribute('data-multiple', actions.length > 2);
  const choices = [paired, actions.at(-1)];
  keys.forEach((button, index) => {
    button.disabled = false;
    button.dataset.answer = choices[index].id;
    const copy = button.querySelector('span');
    copy.textContent = choices[index].label;
    if (onWing && button === primary) copy.insertAdjacentHTML('beforeend', L.Icons.ui('next'));
  });
  tools.forEach((button, index) => {
    const action = extras[index];
    button.hidden = !action;
    if (!action) {
      delete button.dataset.answer;
      return;
    }
    button.disabled = false;
    button.dataset.answer = action.id;
    button.setAttribute('aria-label', action.label);
    button.title = action.label;
    if (action.id === 'settings') button.innerHTML = L.Icons.ui('settings');
    else if (action.id === 'cancel' && dismissible) {
      button.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use class="mc-core" href="#mcfcp"/></svg>';
    } else button.textContent = action.label;
  });
  return [...tools.slice(0, extras.length), ...keys];
}
function choose({
  title, en = '', caption, stamp, note, icon = stage.dataset.mode === 'folio' ? 'archive' : 'cognition', actions, dismissible = true, signal,
  rows = [], warning = false, artKey = '', badge = '', chips = [], alert = '',
}) {
  if (current || signal?.aborted || stage.hasAttribute('data-ceremony')) return Promise.resolve(null);
  if (!Array.isArray(actions) || ![2,3,4].includes(actions.length)) throw Error('确认窗需要两到四个选项');
  const previous = document.activeElement;
  const siblings = [...stage.children].filter(el => el !== layer && !el.inert);
  const onWing = stage.dataset.mode === 'map' && (rows.length > 0 || !!artKey);
  const ashore = stage.dataset.place === 'shore' && stage.dataset.route !== 'title';
  layer.dataset.placement = onWing ? 'wing' : ashore ? 'shore' : 'center';
  sheet.dataset.tone = warning ? 'amber' : 'mint';

  const hasPreview = (onWing || stage.dataset.mode === 'web') && renderPreview(artKey, badge);
  if (!hasPreview) { previewBox.replaceChildren(); previewBox.hidden = true; }
  sheet.dataset.preview = hasPreview ? 'on' : 'off';

  const resolvedCaption = caption || CAPTION_BY_EN[en] || en;
  const resolvedStamp = stamp || (onWing && resolvedCaption !== en ? en : '');
  const tag = layer.querySelector('.confirm-caption');
  tag.textContent = resolvedCaption;
  tag.lang = resolvedCaption === en ? 'en' : 'zh-CN';
  stampEl.textContent = resolvedStamp;
  stampEl.hidden = !resolvedStamp;
  const showContext = onWing || hasPreview || !dismissible || resolvedStamp;
  layer.querySelector('.confirm-index').hidden = !showContext || !(resolvedCaption || resolvedStamp);

  layer.querySelector('h2').textContent = title;
  renderNote(note, onWing);
  const seal = layer.querySelector('.confirm-seal');
  seal.title = showContext ? '' : resolvedCaption;
  const mark = hasPreview ? '' : L.Icons.ui(icon);
  seal.innerHTML = onWing && mark ? L.Icons.reticle(mark, { seed: en || title, tone: warning ? 'amber' : 'mint' }) : mark;

  const quiet = motion.matches;
  const wavePairs = [];
  metrics.replaceChildren(...rows.map(row => {
    const el = metricRow(row, !quiet);
    if (!quiet && Number.isFinite(row.from) && Number.isFinite(row.to) && Number.isFinite(row.cap)) {
      wavePairs.push([el, row]);
    }
    return el;
  }));
  renderChips(chips);
  renderAlert(alert);

  const visible = renderActions(actions, onWing, dismissible);
  const cancel = () => finish(null);
  const result = new Promise(resolve => {
    current = { resolve, previous, siblings, parentModal: stage.dataset.modal, closing: false, visible, dismissible, signal, cancel };
  });
  signal?.addEventListener('abort',cancel,{once:true});
  stage.dataset.modal = 'confirm';
  siblings.forEach(el => { el.inert = true; });
  layer.hidden = false;
  if (layer.dataset.placement === 'center') mountPlate();
  const print = onWing ? sheet.querySelector('.confirm-print') : sheet;
  print.animate([quiet ? { opacity: 0 } : { opacity: 0, transform: onWing ? 'translateY(5px)' : 'scale(.965)' }, { opacity: 1, transform: 'none' }],
    { duration: 260, easing: 'cubic-bezier(.22,.8,.24,1)' });
  if (!quiet && layer.dataset.placement === 'center') sheet.querySelector('.confirm-rim path').animate([
    { opacity: 0, strokeDashoffset: .2 }, { opacity: .84, offset: .35 }, { opacity: 0, strokeDashoffset: -.28 },
  ], { duration: 640, easing: 'ease-out' });
  if (wavePairs.length) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      for (const [el, row] of wavePairs) finishMetric(el, row);
    }));
  }
  primary.focus({ preventScroll: true });
  return result;
}
function ask({accept, cancel = '再想想', ...options}) {
  return choose({...options, actions:[{id:'cancel',label:cancel},{id:'accept',label:accept}]}).then(id => id === 'accept');
}
async function answer(id) {
  if (!current || current.closing) return;
  current.closing = true;
  current.visible.forEach(button => { button.disabled = true; });
  L.Feedback?.cue('confirm');
  const exit = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
  const owner = current;
  await exit.finished.catch(() => {});
  if (current === owner) finish(id);
}
function finish(id) {
  const { previous, siblings, parentModal, resolve } = current;
  current.signal?.removeEventListener('abort',current.cancel);
  layer.hidden = true;
  layer.getAnimations({ subtree: true }).forEach(a => a.cancel());
  if (parentModal) stage.dataset.modal = parentModal;
  else delete stage.dataset.modal;
  siblings.forEach(el => { el.inert = false; });
  current = null;
  if (previous?.isConnected) previous.focus({ preventScroll: true });
  resolve(id);
}
layer.addEventListener('click', event => {
  event.stopPropagation();
  const button = event.target.closest('[data-answer]');
  if (button && !button.hidden) answer(button.dataset.answer);
});
for (const event of ['pointerdown', 'pointerup', 'wheel']) layer.addEventListener(event, e => e.stopPropagation());
window.addEventListener('keydown', e => {
  if (!current || e.metaKey || e.ctrlKey || e.altKey) return;
  e.stopImmediatePropagation();
  if (!['Tab', 'Enter', ' ', 'Escape'].includes(e.key)) return;
  e.preventDefault();
  if (current.closing || e.repeat) return;
  const { visible, dismissible } = current;
  if (e.key === 'Tab') {
    const i = visible.indexOf(document.activeElement);
    visible[(i + (e.shiftKey ? -1 : 1) + visible.length) % visible.length].focus({ preventScroll: true });
  } else if (e.key === 'Escape') {
    if (dismissible) answer(null);
  } else answer((visible.includes(document.activeElement) ? document.activeElement : primary).dataset.answer);
}, true);
function restart(cancel, demoStart = false) {
  return ask({ title: '重新开始一轮？', en: 'NEW OBSERVATION', caption: '重新开始观测', icon: 'archive',
    note: demoStart ? '回到第二年搬入观察舱的那天，重新记录本轮。' : '从本轮的起点重新开始，本轮的进度与相处手记会被新记录替换。',
    accept: '重新开始', cancel, warning: true });
}
function lookback(cancel) {
  return ask({ title: '在亲水台提箱回望？', en: 'FINAL LOOKBACK', caption: '临行回望', icon: 'door',
    note: '这是最后一个切面。提起水箱，陪她在池边再看一眼。', accept: '提箱回望', cancel });
}
L.Confirm = { ask, choose, restart, lookback };
