import { pad } from './season-brief.js';

const VIDEO_WEBM = new URL('../../references/game-hud/title/title-loop.webm', import.meta.url).href;
const VIDEO_MP4 = new URL('../../references/game-hud/title/title-loop.mp4', import.meta.url).href;
const POSTER_URL = new URL('../../references/game-hud/title/title-poster.webp', import.meta.url).href;
const LOGO_URL = new URL('../../references/game-hud/title/title-logo.png', import.meta.url).href;

const STAR_PIP = '<svg class="title-btn__pip" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.4 Q6.6 5.4 11.6 6 Q6.6 6.6 6 11.6 Q5.4 6.6 0.4 6 Q5.4 5.4 6 0.4 Z"/></svg>';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function installTitle(L, game, { enabled = true } = {}) {
  const stage = L.$('#stage');
  const root = L.$('#titleScreen', stage);
  if (!root) return { open() {}, close() {}, isOpen: () => false };

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let mounted = false;
  let video = null;
  let nav = null;
  let openState = false;
  let leaving = false;
  let returnToTitleFromSystem = false;
  let rafId = 0;
  let targetX = 0, targetY = 0, curX = 0, curY = 0;

  function ensureMounted() {
    if (mounted) return;
    mounted = true;
    root.innerHTML = `
      <div class="title__media" aria-hidden="true">
        <video class="title__video" muted autoplay loop playsinline preload="auto" poster="${POSTER_URL}">
          <source src="${VIDEO_WEBM}" type="video/webm">
          <source src="${VIDEO_MP4}" type="video/mp4">
        </video>
      </div>
      <div class="title__veil" aria-hidden="true"></div>
      <div class="title__motes" aria-hidden="true">
        <i style="--x:9%;--s:6px;--d:16s;--o:-3s;--dx:16px;--a:.34"></i>
        <i style="--x:21%;--s:4px;--d:19s;--o:-9s;--dx:-12px;--a:.28"></i>
        <i style="--x:34%;--s:8px;--d:15s;--o:-6s;--dx:12px;--a:.38"></i>
        <i style="--x:15%;--s:5px;--d:22s;--o:-14s;--dx:18px;--a:.26"></i>
        <i style="--x:40%;--s:4.5px;--d:17s;--o:-2s;--dx:-10px;--a:.30"></i>
        <i class="is-speck" style="--x:12%;--s:3px;--d:18s;--o:-5s;--dx:24px;--a:.32"></i>
        <i class="is-speck" style="--x:28%;--s:2.5px;--d:21s;--o:-11s;--dx:-18px;--a:.28"></i>
        <i class="is-speck" style="--x:37%;--s:3px;--d:16s;--o:-8s;--dx:14px;--a:.26"></i>
      </div>
      <div class="title__content">
        <h1 class="title__brand">
          <img class="title__logo" src="${LOGO_URL}" alt="Lutie · 光与水的孩子" draggable="false">
        </h1>
        <nav class="title__nav" aria-label="主菜单"></nav>
      </div>
      <p class="title__foot"><i></i><span>LUTIE OBSERVATORY · V3</span><span>OFFLINE MODE</span></p>
    `;
    video = root.querySelector('.title__video');
    nav = root.querySelector('.title__nav');
    nav.addEventListener('click', event => {
      const btn = event.target.closest('[data-title-action]');
      if (!btn) return;
      handleAction(btn.dataset.titleAction);
    });
  }

  function hasExistingProgress() {
    const run = game.get();
    return game.records.hasAuto || game.records.slots.length > 0 || run.history.length > 0 || run.runIndex > 1;
  }

  function renderNav() {
    if (!nav) return;
    const run = game.get();
    const saved = hasExistingProgress();
    const caption = saved
      ? `第 ${run.runIndex} 次观察 · CYCLE ${pad(run.cycle)} · ${run.seasonBrief?.title ?? ''}`
      : `CYCLE ${pad(run.cycle)} · 深湾生态观察舱`;
    root.querySelector('.title__foot span:last-child').textContent = game.records.config.mode === 'online' ? 'ONLINE AI' : 'OFFLINE MODE';
    const rows = [
      {
        action: 'enter',
        primary: true,
        zh: saved ? '继续观测' : '开始观测',
        en: saved ? 'CONTINUE' : 'BEGIN OBSERVATION',
        meta: caption,
      },
      ...(saved ? [{ action:'load', zh:'读取存档', en:'LOAD OBSERVATION' }, {
        action: 'new',
        primary: false,
        zh: '新的观测',
        en: 'NEW OBSERVATION',
      }] : []),
      {
        action: 'system',
        primary: false,
        zh: '观察舱设置',
        en: 'SYSTEM SETTINGS',
      },
    ];
    nav.innerHTML = rows.map(row => `
      <button type="button" class="title-btn${row.primary ? ' title-btn--primary' : ''}" data-title-action="${row.action}">
        <span class="title-btn__main">${STAR_PIP}<span>${esc(row.zh)}</span></span>
        <span class="title-btn__en" lang="en">${esc(row.en)}</span>
        ${row.meta ? `<span class="title-btn__meta">${esc(row.meta)}</span>` : ''}
      </button>
    `).join('');
  }

  function syncPlayback() {
    if (!video) return;
    if (!openState || document.hidden || motion.matches || L.reducedMotion) {
      video.pause();
      return;
    }
    video.playbackRate = 0.88;
    const playPromise = video.play();
    if (playPromise?.catch) playPromise.catch(() => {});
  }

  function stepParallax() {
    if (!openState || leaving || motion.matches || L.reducedMotion) {
      rafId = 0;
      return;
    }
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    root.style.setProperty('--tx', curX.toFixed(2) + 'px');
    root.style.setProperty('--ty', curY.toFixed(2) + 'px');
    rafId = requestAnimationFrame(stepParallax);
  }

  function startParallax() {
    if (rafId || !openState || motion.matches || L.reducedMotion) return;
    rafId = requestAnimationFrame(stepParallax);
  }

  function stopParallax() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    targetX = targetY = curX = curY = 0;
    root.style.setProperty('--tx', '0px');
    root.style.setProperty('--ty', '0px');
  }

  function open({ focusFirst = true } = {}) {
    if (openState && !leaving) return;
    ensureMounted();
    leaving = false;
    openState = true;
    returnToTitleFromSystem = false;
    renderNav();
    root.classList.remove('is-leaving');
    root.hidden = false;
    stage.dataset.title = 'open';
    syncPlayback();
    startParallax();
    if (focusFirst) nav.querySelector('button')?.focus({ preventScroll: true });
  }

  function close({ instant = false, onDone } = {}) {
    if (!openState) {
      onDone?.();
      return;
    }
    openState = false;
    stopParallax();
    if (instant || motion.matches || L.reducedMotion) {
      leaving = false;
      video?.pause();
      root.classList.remove('is-leaving');
      root.hidden = true;
      stage.dataset.title = 'dismissed';
      onDone?.();
      return;
    }
    leaving = true;
    stage.dataset.title = 'leaving';
    root.classList.add('is-leaving');
    setTimeout(() => {
      if (openState) return;
      leaving = false;
      video?.pause();
      root.classList.remove('is-leaving');
      root.hidden = true;
      stage.dataset.title = 'dismissed';
      onDone?.();
    }, 740);
  }

  async function handleAction(action) {
    if (!openState || leaving) return;
    if (action === 'enter') {
      if (!game.records.hasAuto && game.records.slots.length) {
        const latest = game.records.slots.toSorted((a,b)=>b.savedAt-a.savedAt)[0];
        if (!game.records.load(latest.id)) return;
      }
      close();
    } else if (action === 'new') {
      const ok = await L.Confirm.restart('返回标题', game.demoStart);
      if (!ok || !openState) return;
      if (!game.records.newObservation()) return;
      close();
    } else if (action === 'system' || action === 'load') {
      returnToTitleFromSystem = true;
      close({
        instant: true,
        onDone() {
          L.System?.open(action === 'load' ? 2 : 0);
        },
      });
    }
  }

  root.addEventListener('pointermove', event => {
    if (!openState || leaving || motion.matches || L.reducedMotion) return;
    const rect = root.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    targetX = Math.max(-1, Math.min(1, nx)) * -7;
    targetY = Math.max(-1, Math.min(1, ny)) * -4.5;
  });

  root.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
  });

  // Keyboard navigation inside the title menu and suppression of background chamber hotkeys
  window.addEventListener('keydown', event => {
    if (!openState || leaving || !nav || stage.dataset.modal || stage.hasAttribute('data-presence')) return;
    const buttons = [...nav.querySelectorAll('button')];
    if (!buttons.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopImmediatePropagation();
      const idx = buttons.indexOf(document.activeElement);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = idx < 0 ? 0 : (idx + step + buttons.length) % buttons.length;
      buttons[next].focus({ preventScroll: true });
      return;
    }
    if (['t', 'T', 'v', 'V'].includes(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // If the player opened System Settings from the title screen and closes it, glide back to Title
  L.store.on('mode', mode => {
    if (returnToTitleFromSystem && mode === 'observe') {
      returnToTitleFromSystem = false;
      open();
    }
  });

  // Keep reset from System Panel entering the chamber cleanly instead of bouncing back to Title
  game.subscribe((next, prev) => {
    if (returnToTitleFromSystem && next.slice !== prev.slice) returnToTitleFromSystem = false;
    if (openState) renderNav();
  });

  document.addEventListener('visibilitychange', syncPlayback);
  motion.addEventListener('change', () => {
    if (motion.matches) stopParallax();
    else startParallax();
    syncPlayback();
  });

  if (enabled) open({ focusFirst: false });

  const api = { open, close, enterLoaded() { returnToTitleFromSystem = false; }, isOpen: () => openState };
  L.Title = api;
  return api;
}
