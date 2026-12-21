import { hydBand, pressBand, phrase } from './runtime/game/readings.js';
import { symbol } from './feedback-notes.js';

const L = window.Lutie;
const stage = document.querySelector('#stage'), layer = document.querySelector('#actionConfirm');
const sheet = layer.querySelector('.confirm-sheet');
const buttons = [...layer.querySelectorAll('button')], metrics = layer.querySelector('dl');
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

// The same closed curve cuts the surface, its bevel, and the passing highlight.
function mountPlate(h) {
  const d = 'M 67 10 C 172 4 386 7 481 11 C 533 13 563 27 572 55 Q 581 82 575 ' + (h*.45) +
    ' C 570 ' + (h*.65) + ' 559 ' + (h-49) + ' 534 ' + (h-29) +
    ' Q 510 ' + (h-10) + ' 459 ' + (h-10) + ' C 325 ' + (h-8) + ' 149 ' + (h-4) + ' 65 ' + (h-13) +
    ' Q 16 ' + (h-18) + ' 12 ' + (h-55) + ' C 7 ' + (h*.57) + ' 9 86 17 53 Q 25 19 67 10 Z';
  if (!plates.has(h)) {
    const plate = L.ConsoleOptics.bakePlate({
      w: 584, h, ratio: 2, outer: d,
      tint: ['rgba(20,58,72,.90)','rgba(9,37,50,.93)','rgba(6,28,40,.93)'],
      drawInterior(ctx, outer) {
        const wall = ctx.createLinearGradient(28, 12, 540, h - 20);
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
        { x: 512, y: Math.max(40, h - 22), r: 78, width: 1.15, alpha: .44, color: '192,234,242' },
      ],
    });
    plate.className = 'optics-canvas';
    plate.setAttribute('aria-hidden', 'true');
    plates.set(h, plate);
  }
  sheet.querySelector(':scope > .optics-canvas')?.remove();
  sheet.prepend(plates.get(h));
  sheet.querySelector('.confirm-rim path').setAttribute('d', d);
}
new ResizeObserver(() => {
  if (!layer.hidden && layer.dataset.placement === 'center' && plates.get(sheet.offsetHeight)?.parentElement !== sheet) mountPlate(sheet.offsetHeight);
}).observe(sheet);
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
function choose({
  title, en = '', caption, stamp, note, icon = 'cognition', actions, dismissible = true, signal,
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

  const resolvedCaption = caption || CAPTION_BY_EN[en] || en;
  const resolvedStamp = stamp || (resolvedCaption !== en ? en : '');
  const tag = layer.querySelector('.confirm-caption');
  tag.textContent = resolvedCaption;
  tag.lang = resolvedCaption === en ? 'en' : 'zh-CN';
  stampEl.textContent = resolvedStamp;
  stampEl.hidden = !resolvedStamp;

  const hasPreview = (onWing || stage.dataset.mode === 'web') && renderPreview(artKey, badge);
  if (!hasPreview) { previewBox.replaceChildren(); previewBox.hidden = true; }
  sheet.dataset.preview = hasPreview ? 'on' : 'off';

  layer.querySelector('h2').textContent = title;
  layer.querySelector('#confirmNote').textContent = note;
  layer.querySelector('.confirm-seal').innerHTML = hasPreview
    ? ''
    : L.Icons.reticle(L.Icons.ui(icon), { seed: en || title, tone: warning ? 'amber' : 'mint' });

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

  layer.toggleAttribute('data-multiple',actions.length >= 3);
  layer.toggleAttribute('data-four-actions',actions.length === 4);
  buttons.filter(b => b.hasAttribute('data-extra-action')).forEach((button,index)=>{
    button.hidden = index >= actions.length - 2;
  });
  const visible = buttons.filter(b => !b.hidden);
  for (const [i, action] of actions.entries()) {
    const button = visible[i], copy = button.querySelector('span');
    button.disabled = false;
    button.dataset.answer = action.id;
    copy.textContent = action.label;
    if (button === visible.at(-1)) copy.insertAdjacentHTML('beforeend', L.Icons.ui('next'));
  }
  const cancel = () => finish(null);
  const result = new Promise(resolve => {
    current = { resolve, previous, siblings, parentModal: stage.dataset.modal, closing: false, visible, dismissible, signal, cancel };
  });
  signal?.addEventListener('abort',cancel,{once:true});
  stage.dataset.modal = 'confirm';
  siblings.forEach(el => { el.inert = true; });
  layer.hidden = false;
  if (layer.dataset.placement === 'center') mountPlate(sheet.offsetHeight);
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
  visible.at(-1).focus({ preventScroll: true });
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
  } else answer((visible.includes(document.activeElement) ? document.activeElement : visible.at(-1)).dataset.answer);
}, true);
function restart(cancel, demoStart = false) {
  return ask({ title: '重新开始一轮？', en: 'NEW OBSERVATION', caption: '重新开始观测', icon: 'archive',
    note: demoStart ? '回到第二年搬入观察舱的那天，重新记录本轮。' : '从本轮的起点重新开始，本轮的进度与快照会被新记录替换。',
    accept: '重新开始', cancel, warning: true });
}
function lookback(cancel) {
  return ask({ title: '在亲水台提箱回望？', en: 'FINAL LOOKBACK', caption: '临行回望', icon: 'door',
    note: '这是最后一个切面。提起水箱，陪她在池边再看一眼。', accept: '提箱回望', cancel });
}
L.Confirm = { ask, choose, restart, lookback };
