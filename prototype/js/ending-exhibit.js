import { endingLocation, finaleCards } from './runtime/game/endings.js';
import { replayBeats } from './memory-record.js';
import { cameraKey, placeNames, openingArt } from './scene-backgrounds.js';
import { spectrumColour } from './spectrum-ink.js';

export const stageNames = { STILL_WATER:'如初', LETTING_GO:'道别', PRIVATE_GARDEN:'留灯',
  NORLENS:'托付', FOG_SEA:'放归', REVERSAL:'定格' };
export const captionFor=id=>finaleCards[id]?.caption ?? ({
  REVERSAL:'中途按停退潮与倒计时，把彼此留在永不结束的循环里',
  NORLENS:'中途公开申报，将她的存在正式托付给诺伦斯研究所与更大的世界',
})[id];
export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const stamp = run => '第 ' + run + ' 次观察';
export const coreCanvas = id => '<canvas width="128" height="128" aria-hidden="true" data-specimen="'+esc(id)+'"></canvas>';

/* ── ConsoleOptics 2× Retina Optical Specimen Well Baker & Live Water-Light FX ── */
const plateCache = new Map();
const domeCache = new Map();
const liveWells = new Set();
let wellRaf = 0;

function wellPlateBitmap(size, active) {
  const key = `${size}:${active ? 1 : 0}`;
  if (plateCache.has(key)) return plateCache.get(key);
  const Optics = window.Lutie?.ConsoleOptics;
  if (!Optics?.bakePlate) return null;
  const cx = size / 2;
  const r = size / 2 - 1;
  const outer = new Path2D();
  outer.arc(cx, cx, r, 0, Math.PI * 2);

  const canvas = Optics.bakePlate({
    w: size,
    h: size,
    ratio: 2,
    outer,
    tint: active
      ? ['rgba(24, 84, 114, 0.56)', 'rgba(9, 36, 54, 0.60)', 'rgba(6, 26, 40, 0.72)']
      : ['rgba(16, 58, 82, 0.48)', 'rgba(7, 28, 44, 0.56)', 'rgba(4, 20, 34, 0.68)'],
    edgeAbsorb: active ? 0.52 : 0.62,
    edgeWidth: Math.round(size * 0.16),
    innerEdgeLight: active ? 0.30 : 0.14,
    sheenAlpha: active ? 0.20 : 0.12,
    shadow: active ? [18, 2, 11, 0.60] : [14, 2, 8, 0.50],
    rimWidth: active ? 1.45 : 1.12,
    scatterWidth: active ? 6.4 : 4.0,
    scatterStrength: active ? 1.15 : 0.55,
    uniformBevel: {
      inset: Math.max(4, Math.round(size * 0.068)),
      thickness: 0.9,
      alphaTop: active ? 0.58 : 0.34,
      alphaMid: active ? 0.22 : 0.11,
      alphaBot: active ? 0.42 : 0.22,
    },
    hotspots: [
      {
        x: size * 0.24, y: size * 0.10, r: size * 0.58,
        width: active ? 1.85 : 1.42, alpha: active ? 0.96 : 0.76, glow: active ? 0.34 : 0.14,
      },
      {
        x: size * 0.78, y: size * 0.88, r: size * 0.42,
        color: '176, 238, 255', width: 1.15, alpha: active ? 0.60 : 0.34, glow: active ? 0.16 : 0.05,
      },
    ],
    drawInterior(ctx) {
      const wellR = size * 0.388;
      // Deep recessed liquid cavity with subtle directional occlusion
      const wellG = ctx.createRadialGradient(
        cx + size * 0.05, cx + size * 0.07, wellR * 0.08,
        cx, cx, wellR
      );
      wellG.addColorStop(0, 'rgba(6, 28, 42, 0.38)');
      wellG.addColorStop(0.72, 'rgba(3, 18, 30, 0.64)');
      wellG.addColorStop(1, 'rgba(1, 11, 20, 0.82)');
      ctx.beginPath();
      ctx.arc(cx, cx, wellR, 0, Math.PI * 2);
      ctx.fillStyle = wellG;
      ctx.fill();

      // Inner recessed optical rim lip (catching key light on lower-right inner bevel)
      const lipG = ctx.createLinearGradient(cx - wellR, cx - wellR, cx + wellR, cx + wellR);
      lipG.addColorStop(0, 'rgba(2, 12, 22, 0.72)');
      lipG.addColorStop(0.45, 'rgba(72, 146, 174, 0.16)');
      lipG.addColorStop(1, active ? 'rgba(208, 246, 255, 0.56)' : 'rgba(176, 230, 246, 0.32)');
      ctx.strokeStyle = lipG;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Delicate deep-sea calibration micro-ticks etched into the thick glass shoulder (large size only)
      if (size >= 100) {
        const tickR0 = size * 0.422;
        const tickR1 = size * 0.448;
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2;
          // Keep clean quiet gaps near cardinal axes for refined instrument look
          const arcFade = Math.abs(Math.sin(a * 2));
          if (arcFade < 0.28) continue;
          const major = i % 3 === 0;
          const rOut = major ? tickR1 + 1.4 : tickR1;
          ctx.strokeStyle = `rgba(194, 238, 250, ${((major ? 0.26 : 0.14) * arcFade * (active ? 1.3 : 1)).toFixed(3)})`;
          ctx.lineWidth = major ? 0.9 : 0.65;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * tickR0, cx + Math.sin(a) * tickR0);
          ctx.lineTo(cx + Math.cos(a) * rOut, cx + Math.sin(a) * rOut);
          ctx.stroke();
        }
        ctx.restore();
      }
    },
  });
  plateCache.set(key, canvas);
  return canvas;
}

function wellDomeBitmap(size) {
  if (domeCache.has(size)) return domeCache.get(size);
  const ratio = 2;
  const canvas = document.createElement('canvas');
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);

  const cx = size / 2;
  const wellR = size * 0.382;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cx, wellR, 0, Math.PI * 2);
  ctx.clip();

  // Curved upper-left convex glass dome specular crescent
  const domeG = ctx.createRadialGradient(
    cx - wellR * 0.42, cx - wellR * 0.48, wellR * 0.04,
    cx - wellR * 0.25, cx - wellR * 0.30, wellR * 1.05
  );
  domeG.addColorStop(0, 'rgba(232, 252, 255, 0.24)');
  domeG.addColorStop(0.32, 'rgba(182, 238, 252, 0.09)');
  domeG.addColorStop(0.62, 'rgba(140, 218, 242, 0)');
  ctx.fillStyle = domeG;
  ctx.fillRect(0, 0, size, size);

  // Sharp curved Fresnel meniscus glint on upper-left arc
  ctx.strokeStyle = 'rgba(238, 254, 255, 0.46)';
  ctx.lineWidth = size >= 100 ? 1.35 : 1.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cx, wellR - 2.2, Math.PI * 1.08, Math.PI * 1.44);
  ctx.stroke();

  // Soft opposite lower-right caustic rim reflection
  ctx.strokeStyle = 'rgba(170, 234, 252, 0.24)';
  ctx.lineWidth = size >= 100 ? 1.0 : 0.8;
  ctx.beginPath();
  ctx.arc(cx, cx, wellR - 2.2, Math.PI * 0.14, Math.PI * 0.42);
  ctx.stroke();
  ctx.restore();

  domeCache.set(size, canvas);
  return canvas;
}

function stampBitmap(target, source) {
  if (!target || !source) return;
  target.width = source.width;
  target.height = source.height;
  const ctx = target.getContext('2d');
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(source, 0, 0);
}

function seedMotes(seedStr, count) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967295; };
  return Array.from({ length: count }, () => ({
    x: (rnd() - 0.5) * 1.25,
    phase: rnd(),
    speed: 0.055 + rnd() * 0.055,
    sway: 0.08 + rnd() * 0.14,
    swayFreq: 1.2 + rnd() * 1.6,
    r: 0.75 + rnd() * 1.15,
    alpha: 0.30 + rnd() * 0.42,
  }));
}

function drawWellFx(entry, t) {
  const { canvas, size, rgb, phase, motes, isMind } = entry;
  const ctx = canvas.getContext('2d');
  const ratio = 2;
  const cx = size / 2;
  const wellR = size * 0.382;
  const active = canvas.closest('[aria-pressed="true"]') !== null;

  ctx.save();
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cx, wellR, 0, Math.PI * 2);
  ctx.clip();

  const [r, g, b] = rgb;
  const breath = 0.5 + 0.5 * Math.sin(t * 1.15 + phase);
  const boost = active ? 1.32 : 1.0;

  // 1. Living spectral liquid wash undulating softly beneath the crystal core
  const ox = Math.cos(t * 0.55 + phase) * wellR * 0.12;
  const oy = Math.sin(t * 0.72 + phase) * wellR * 0.10;
  const wash = ctx.createRadialGradient(
    cx + ox, cx + oy + wellR * 0.08, wellR * 0.05,
    cx, cx, wellR * 0.98
  );
  wash.addColorStop(0, `rgba(${r},${g},${b},${(0.32 * boost + 0.08 * breath).toFixed(3)})`);
  wash.addColorStop(0.54, `rgba(${r},${g},${b},${(0.11 * boost).toFixed(3)})`);
  wash.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, size, size);

  // 2. Soft underwater caustic ribbon shimmering near lower curve of liquid well
  const cShift = Math.sin(t * 0.9 + phase * 1.7) * wellR * 0.18;
  const caustic = ctx.createRadialGradient(
    cx + cShift, cx + wellR * 0.64, 1,
    cx + cShift * 0.5, cx + wellR * 0.68, wellR * 0.62
  );
  caustic.addColorStop(0, `rgba(${Math.min(255, r + 55)},${Math.min(255, g + 45)},${Math.min(255, b + 35)},${((active ? 0.34 : 0.18) + 0.07 * breath).toFixed(3)})`);
  caustic.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = caustic;
  ctx.fillRect(0, 0, size, size);

  // 3. Mind cores carry a faint prismatic interference shimmer
  if (isMind) {
    const a = t * 0.42 + phase;
    const gx = cx + Math.cos(a) * wellR * 0.22;
    const gy = cx + Math.sin(a) * wellR * 0.22;
    const prism = ctx.createRadialGradient(gx, gy, 1, cx, cx, wellR * 0.85);
    prism.addColorStop(0, `rgba(222, 208, 255, ${(0.18 * boost).toFixed(3)})`);
    prism.addColorStop(0.6, 'rgba(154, 232, 255, 0.05)');
    prism.addColorStop(1, 'rgba(154, 232, 255, 0)');
    ctx.fillStyle = prism;
    ctx.fillRect(0, 0, size, size);
  }

  // 4. Gently rising soft-focus bokeh micro-motes inside the liquid dome
  for (const m of motes) {
    const progress = (m.phase + t * m.speed) % 1;
    const y = cx + wellR * (0.86 - progress * 1.72);
    const x = cx + wellR * (m.x * 0.68 + Math.sin(t * m.swayFreq + m.phase * 12) * m.sway);
    const edgeFade = Math.sin(progress * Math.PI);
    const a = m.alpha * edgeFade * (active ? 1.18 : 0.86);
    if (a <= 0.02) continue;
    const rad = m.r * (size >= 100 ? 1 : 0.72);
    const dot = ctx.createRadialGradient(x, y, 0, x, y, rad * 2.2);
    dot.addColorStop(0, `rgba(238, 253, 255, ${a.toFixed(3)})`);
    dot.addColorStop(0.45, `rgba(${r},${g},${b},${(a * 0.55).toFixed(3)})`);
    dot.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(x, y, rad * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Calm expanding optical resonance ripple on the active specimen well
  if (active) {
    const rippleP = (t * 0.28 + phase * 0.3) % 1;
    const rr = wellR * (0.34 + rippleP * 0.62);
    const ra = Math.sin(rippleP * Math.PI) * 0.34;
    ctx.strokeStyle = `rgba(204, 246, 255, ${ra.toFixed(3)})`;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(cx, cx, rr, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function tickWells(now) {
  wellRaf = 0;
  const reduced = window.Lutie?.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = now * 0.001;
  let anyActive = false;
  for (const entry of [...liveWells]) {
    if (!entry.canvas.isConnected) {
      liveWells.delete(entry);
      continue;
    }
    if (entry.canvas.offsetParent !== null) {
      drawWellFx(entry, reduced ? 0.6 : t);
      anyActive = true;
    }
  }
  if (!reduced && liveWells.size > 0) {
    wellRaf = requestAnimationFrame(tickWells);
  } else if (anyActive) {
    // Reduced motion: single crisp static frame already rendered
  }
}

function mountOpticalWells(root, cores) {
  const pad = window.Lutie?.ConsoleOptics?.PAD ?? 28;

  for (const host of root.querySelectorAll('.ether-well[data-well-core]')) {
    const core = cores.find(c => c.id === host.dataset.wellCore);
    if (!core) continue;
    const size = host.closest('.folio-tubes') ? 76 : 138;
    const restPlate = wellPlateBitmap(size, false);
    const litPlate = wellPlateBitmap(size, true);
    const dome = wellDomeBitmap(size);

    const restEl = host.querySelector('.ether-well__plate--rest');
    const litEl = host.querySelector('.ether-well__plate--lit');
    const domeEl = host.querySelector('.ether-well__dome');
    const fxEl = host.querySelector('.ether-well__fx');

    for (const [el, bmp] of [[restEl, restPlate], [litEl, litPlate]]) {
      if (!el || !bmp) continue;
      el.style.left = `${-pad}px`;
      el.style.top = `${-pad}px`;
      el.style.width = `${size + pad * 2}px`;
      el.style.height = `${size + pad * 2}px`;
      stampBitmap(el, bmp);
    }
    if (domeEl && dome) stampBitmap(domeEl, dome);
    if (fxEl) {
      fxEl.width = size * 2;
      fxEl.height = size * 2;
      const tone = spectrumColour(core.spectrum) ?? [140, 208, 255];
      const slotIdx = Number(host.dataset.slotIndex) || 0;
      const entry = {
        canvas: fxEl,
        size,
        rgb: tone.map(Math.round),
        phase: slotIdx * 1.45,
        motes: seedMotes(String(core.id), size >= 100 ? 7 : 4),
        isMind: Boolean(core.isMind),
      };
      liveWells.add(entry);
      drawWellFx(entry, 0.6);
    }
  }
  const reduced = window.Lutie?.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && liveWells.size > 0 && !wellRaf) {
    wellRaf = requestAnimationFrame(tickWells);
  }
}

export function printCores(root, cores) {
  for (const canvas of root.querySelectorAll('[data-specimen]')) {
    const core = cores.find(c => c.id === canvas.dataset.specimen);
    if (core) window.Lutie.Web.paintCore(canvas, {
      id: core.id,
      seed: core.id,
      isMind: core.isMind,
      spectrum: core.spectrum,
      tone: spectrumColour(core.spectrum),
    });
  }
  mountOpticalWells(root, cores);
}

export function tube(core, slotIndex = 0) {
  const tone = spectrumColour(core?.spectrum) ?? [140, 208, 255];
  const rgb = tone.map(Math.round).join(',');
  return (
    `<span class="ether-well${core?.isMind ? ' is-mind' : ''}" data-well-core="${esc(core?.id ?? '')}" data-slot-index="${slotIndex}" style="--tube-rgb:${rgb};--slot-i:${slotIndex}" aria-hidden="true">` +
      '<canvas class="ether-well__plate ether-well__plate--rest"></canvas>' +
      '<canvas class="ether-well__plate ether-well__plate--lit"></canvas>' +
      '<canvas class="ether-well__fx"></canvas>' +
      `<span class="ether-well__core">${coreCanvas(core.id)}</span>` +
      '<canvas class="ether-well__dome"></canvas>' +
    '</span>'
  );
}
export function spectrumSummary(s) {
  if (!s) return { label: '液态以太封存', p: 34, k: 33, m: 33 };
  const sum = s.p + s.k + s.m || 1;
  const p = Math.round((s.p / sum) * 100);
  const k = Math.round((s.k / sum) * 100);
  const m = Math.max(0, 100 - p - k);
  let label = '三元交融';
  if (m >= 45) label = '心智凝结';
  else if (p >= 60 && k < 25 && m < 15) label = '纯粹感官';
  else if (k >= 60 && p < 25 && m < 15) label = '理性推演';
  else if (p >= k && p >= m) label = '感官偏重';
  else if (k >= p && k >= m) label = '认知偏重';
  return { label, p, k, m };
}
export function spectrumBarHtml(s) {
  const { p, k, m } = spectrumSummary(s);
  return '<span class="core-spectrum" aria-hidden="true">' +
    (p ? '<i class="core-spectrum__p" style="flex-grow:'+p+'"></i>' : '') +
    (k ? '<i class="core-spectrum__k" style="flex-grow:'+k+'"></i>' : '') +
    (m ? '<i class="core-spectrum__m" style="flex-grow:'+m+'"></i>' : '') +
  '</span>';
}
export function titleOf(record) {
  const { title, subtitleNode } = record.stage;
  if (record.stage.isWild) return subtitleNode?.name || title || '空白';
  return title + (subtitleNode ? ' · ' + subtitleNode.name : '');
}
function locationOf(card,record,game) {
  return card.location ?? (record.runIndex === game.get().runIndex
    ? game.get().memories.find(m => m.id === card.memoryId)?.location : null);
}
export function endingCamera(record, game) {
  const theme = record.stage.visualTheme;
  if (!record.stage.location && theme === 'wild-memory') {
    const location = record.stage.keySnapshots.map(c => locationOf(c,record,game)).find(Boolean);
    if (location) return cameraKey(location);
  }
  return cameraKey(endingLocation(record.stage));
}
export function printCard(card,record,game) {
  const place = locationOf(card,record,game);
  const label = card.source === 'fallback' ? '尾声摘句' : place ? placeNames[cameraKey(place)] : '观测摘录';
  const thumb = place && window.Lutie.ConsoleMap.roomPhoto(cameraKey(place));
  const frame = thumb ? '<span class="ending-print__frame">' + thumb.outerHTML + '</span>' : '';
  return '<figure class="ending-print">' + frame +
    '<figcaption><small>'+esc(label)+'</small><blockquote>'+esc(card.quote)+'</blockquote></figcaption></figure>';
}
export function renderChronicle(chronicle, { loading = false, failed = false } = {}) {
  if (!chronicle && !loading && !failed) return '';
  const entries = chronicle?.entries ?? [];
  const head = chronicle
    ? '<header class="shelf-chronicle__head">' +
        '<span class="shelf-chronicle__kicker">前世事记</span>' +
        (chronicle.personaLabel ? '<small class="shelf-chronicle__persona">' + esc(chronicle.personaLabel) + '</small>' : '') +
      '</header>' +
      (chronicle.headline ? '<p class="shelf-chronicle__headline">' + esc(chronicle.headline) + '</p>' : '')
    : '';
  const list = entries.length
    ? '<ol class="shelf-chronicle__list">' +
        entries.map(entry =>
          '<li class="shelf-chronicle__item">' +
            '<div class="shelf-chronicle__meta">' +
              '<span class="shelf-chronicle__idx">#' + esc(entry.index) + '</span>' +
              '<span class="shelf-chronicle__tags">' +
                (entry.keywords ?? []).map(kw => '<em>' + esc(kw) + '</em>').join('') +
              '</span>' +
            '</div>' +
            '<p class="shelf-chronicle__story">' + esc(entry.story) + '</p>' +
          '</li>'
        ).join('') +
      '</ol>'
    : loading
      ? '<p class="shelf-chronicle__status">正在展开此卷详情…</p>'
      : failed
        ? '<p class="shelf-chronicle__status">暂未能读取完整卷宗，可稍后重试。</p>'
        : '';
  return `<section class="shelf-chronicle" aria-label="前世事记">${head}${list}</section>`;
}
let exposureSeq = 0;
let exposureTimer = 0;

export function exposureMoment(index, total, fork = -1, canEnd = true) {
  if (index < 0 || total <= 0) return -1;
  const mid = Math.max(1, Math.floor((fork >= 0 ? fork : total) / 2));
  const hold = total <= 4 ? 1 : total <= 8 ? 2 : 3;
  const lastStart = total <= 6 ? total - 1 : Math.max(mid + hold, total - 2);
  if (canEnd && index >= lastStart) return 2;
  if (index >= mid && index < mid + hold) return 1;
  if (index < Math.min(mid, hold)) return 0;
  return -1;
}

export function showExposure(record, game, moment) {
  const photo = document.getElementById('endingExposure');
  if (!photo) return;
  const card = moment >= 0 ? record?.stage.keySnapshots[moment] : null;
  const reduced = Boolean(window.Lutie?.reducedMotion);
  const cardKey = card ? `${record.runIndex ?? ''}:${moment}:${card.memoryId ?? card.quote}` : '';

  // Keep the same photo resting calmly across consecutive beats without restarting its entrance.
  if (card && photo.dataset.cardKey === cardKey && !photo.hidden && photo.classList.contains('is-shown') && !photo.classList.contains('is-swapping')) {
    return;
  }

  const seq = ++exposureSeq;
  clearTimeout(exposureTimer);
  exposureTimer = 0;

  if (!card) {
    if (photo.hidden || !photo.childElementCount) {
      photo.classList.remove('is-shown', 'is-swapping');
      photo.dataset.cardKey = '';
      photo.hidden = true;
      photo.replaceChildren();
      return;
    }
    photo.classList.remove('is-shown', 'is-swapping');
    if (reduced || !record) {
      photo.dataset.cardKey = '';
      photo.hidden = true;
      photo.replaceChildren();
      return;
    }
    exposureTimer = setTimeout(() => {
      if (seq !== exposureSeq) return;
      photo.dataset.cardKey = '';
      photo.hidden = true;
      photo.replaceChildren();
    }, 980);
    return;
  }

  const mountCard = () => {
    if (seq !== exposureSeq) return;
    photo.dataset.exposure = String(moment);
    photo.dataset.cardKey = cardKey;
    photo.innerHTML = printCard(card, record, game);
    photo.hidden = false;
    photo.classList.remove('is-swapping', 'is-shown');
    photo.classList.add('is-entering');
    void photo.offsetWidth;
    photo.classList.remove('is-entering');
    photo.classList.add('is-shown');
  };

  if (!reduced && !photo.hidden && photo.classList.contains('is-shown')) {
    photo.classList.add('is-swapping');
    photo.classList.remove('is-shown');
    exposureTimer = setTimeout(mountCard, 380);
    return;
  }

  mountCard();
}
export function glimmer() {
  const veil=document.createElement('div');
  veil.className='ending-glimmer';
  veil.setAttribute('aria-hidden','true');
  veil.style.backgroundImage='url("'+openingArt.infant+'")';
  document.querySelector('#stage').append(veil);
  const duration=window.Lutie.reducedMotion ? 320 : 2100;
  const fade=veil.animate([{opacity:0},{opacity:1,offset:.22},{opacity:1,offset:.62},{opacity:0}],{duration});
  const clear=()=>veil.remove();
  fade.onfinish=fade.oncancel=clear;
  return clear;
}
export function playEnding(record, game, origin, onExit, exitLabel) {
  const L = window.Lutie, room = endingCamera(record,game);
  const clips = record.beats.length ? replayBeats(record) : record.stage.fallbackBeats;
  const fork = record.decisions?.[0]?.afterBeat ?? -1;
  let clear;
  const onBeat = index => {
    showExposure(record, game, exposureMoment(index, clips.length, fork, true));
    if (record.stage.wildStyle==='C' && index===clips.length-1) clear=glimmer();
  };
  return L.Theatre.replayMemory({ending:record.stage.visualTheme, room, title:stamp(record.runIndex)+' · 尾声',
    where:titleOf(record), beats:clips, onBeat, exitLabel, onExit,
    onClear(){ clear?.(); showExposure(null,game); }},origin);
}
