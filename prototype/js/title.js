import { renderBrandLogo } from './brand-logo.js';

const VIDEO_WEBM = new URL('../../references/game-hud/title/title-loop.webm', import.meta.url).href;
const VIDEO_MP4 = new URL('../../references/game-hud/title/title-loop.mp4', import.meta.url).href;
const POSTER_URL = new URL('../../references/game-hud/title/title-poster.webp', import.meta.url).href;

const pad = n => String(n).padStart(2, '0');
const STAR_PIP = '<svg class="title-btn__pip" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0.4 Q6.6 5.4 11.6 6 Q6.6 6.6 6 11.6 Q5.4 6.6 0.4 6 Q5.4 5.4 6 0.4 Z"/></svg>';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function installTitle(L, game, { enterPlay, showTitle, ensureSystem, reportError }) {
  const stage = L.$('#stage');
  const root = L.$('#titleScreen', stage);
  if (!root) return { open() {}, close() {}, isOpen: () => false };

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let mounted = false;
  let video = null;
  let nav = null;
  let logo = null;
  let openState = false;
  let leaving = false;
  let busyAction = false;
  let returnToTitleFromSystem = false;
  let hasPlayedIntro = false;
  let logoTimer = 0;
  let rippleTimer = 0;
  let lastRippleAt = 0;
  let rafId = 0;
  let targetX = 0, targetY = 0, curX = 0, curY = 0;

  function setLogoState(state, settleMs = 0) {
    clearTimeout(logoTimer);
    if (!state || motion.matches || L.reducedMotion) {
      root.dataset.logoState = 'idle';
      return;
    }
    root.dataset.logoState = state;
    if (settleMs > 0) {
      logoTimer = setTimeout(() => {
        if (openState && !leaving) root.dataset.logoState = 'idle';
      }, settleMs);
    }
  }

  function clearLogoFx() {
    clearTimeout(logoTimer);
    clearTimeout(rippleTimer);
    root.classList.remove('is-primed');
    logo?.classList.remove('is-rippling');
  }

  function triggerLogoRipple() {
    if (!logo || !openState || leaving || motion.matches || L.reducedMotion) return;
    const now = performance.now();
    if (now - lastRippleAt < 750) return;
    lastRippleAt = now;
    clearTimeout(rippleTimer);
    logo.classList.remove('is-rippling');
    void logo.getBoundingClientRect();
    logo.classList.add('is-rippling');
    rippleTimer = setTimeout(() => logo?.classList.remove('is-rippling'), 1120);
    if (L.Audio?.sound?.engine.ready) L.Audio.sound.trigger('world.dew', undefined, 0.26);
  }

  function ensureMounted() {
    if (mounted) return;
    mounted = true;
    root.innerHTML = `<div class="title__frame">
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
          ${renderBrandLogo()}
        </h1>
        <nav class="title__nav" aria-label="主菜单"></nav>
      </div>
      <p class="title__foot"><i></i><span>LUTIE OBSERVATORY · V3</span><span>OFFLINE MODE</span></p>
    </div>
    `;
    video = root.querySelector('.title__video');
    nav = root.querySelector('.title__nav');
    logo = root.querySelector('.brand-logo');
    nav.addEventListener('click', event => {
      const btn = event.target.closest('[data-title-action]');
      if (!btn) return;
      void handleAction(btn.dataset.titleAction);
    });
    const syncPrimed = on => root.classList.toggle('is-primed', !!on && openState && !leaving);
    nav.addEventListener('pointerover', event => {
      if (event.target.closest('[data-title-action="enter"]')) syncPrimed(true);
    });
    nav.addEventListener('pointerout', event => {
      const btn = event.target.closest('[data-title-action="enter"]');
      if (btn && !btn.contains(event.relatedTarget)) syncPrimed(false);
    });
    nav.addEventListener('focusin', event => {
      syncPrimed(Boolean(event.target.closest('[data-title-action="enter"]')));
    });
    nav.addEventListener('focusout', event => {
      if (!nav.contains(event.relatedTarget)) syncPrimed(false);
    });
    logo?.addEventListener('click', event => {
      event.stopPropagation();
      triggerLogoRipple();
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
      ...(saved || game.records.corrupt !== null ? [{ action:'load', zh:'读取存档', en:'LOAD OBSERVATION' }] : []),
      ...(saved ? [{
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
    nav.innerHTML = rows.map((row, i) => `
      <button type="button" class="title-btn${row.primary ? ' title-btn--primary' : ''}" data-title-action="${row.action}" style="--btn-i:${i}">
        <span class="title-btn__main">${STAR_PIP}<span>${esc(row.zh)}</span></span>
        <span class="title-btn__en" lang="en">${esc(row.en)}</span>
        ${row.meta ? `<span class="title-btn__meta">${esc(row.meta)}</span>` : ''}
      </button>
    `).join('');
  }

  function syncPlayback() {
    if (!video) return;
    if (!openState || root.inert || document.hidden || motion.matches || L.reducedMotion) {
      video.pause();
      return;
    }
    // Native 60fps loop already bakes in the serene 0.88x tempo; keep 1.0 for 1:1 VSync frame lock
    video.playbackRate = 1;
    const playPromise = video.play();
    if (playPromise?.catch) playPromise.catch(() => {});
  }

  function stepParallax() {
    if (!openState || root.inert || leaving || motion.matches || L.reducedMotion) {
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
    if (rafId || !openState || root.inert || motion.matches || L.reducedMotion) return;
    rafId = requestAnimationFrame(stepParallax);
  }

  function pauseParallax() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function stopParallax() {
    pauseParallax();
    targetX = targetY = curX = curY = 0;
    root.style.setProperty('--tx', '0px');
    root.style.setProperty('--ty', '0px');
  }

  function show({ focusFirst = true } = {}) {
    if (openState && !leaving) return;
    const returningFromSheet = stage.dataset.title === 'system';
    ensureMounted();
    leaving = false;
    openState = true;
    returnToTitleFromSystem = false;
    renderNav();
    const sources = video.querySelectorAll('source');
    if (!sources[0].hasAttribute('src')) {
      sources[0].src = VIDEO_WEBM;
      sources[1].src = VIDEO_MP4;
      video.load();
    }
    root.classList.remove('is-leaving');
    clearLogoFx();
    root.hidden = false;
    root.inert = false;
    stage.dataset.title = 'open';
    if (!hasPlayedIntro) {
      hasPlayedIntro = true;
      primeIntro();
    } else if (returningFromSheet) {
      setLogoState('idle');
    } else {
      setLogoState('return', 560);
    }
    if (['map','web','archive'].includes(L.store.get('mode'))) L.store.set('mode','observe');
    syncPlayback();
    startParallax();
    if (focusFirst) nav.querySelector('button')?.focus({ preventScroll: true });
  }

  function primeIntro() {
    if (motion.matches || L.reducedMotion) {
      setLogoState('idle');
      return;
    }
    root.dataset.logoState = 'priming';
    const start = () => {
      clearTimeout(timeout);
      video.removeEventListener('loadeddata', start);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (openState && root.dataset.logoState === 'priming') setLogoState('intro', 1750);
      }));
    };
    const timeout = setTimeout(start, 250);
    if (video.readyState >= 2) start();
    else video.addEventListener('loadeddata', start, { once: true });
  }

  function leave() {
    if (!openState) return Promise.resolve();
    openState = false;
    leaving = true;
    stopParallax();
    clearLogoFx();
    stage.dataset.title = 'leaving';
    if (motion.matches || L.reducedMotion) return Promise.resolve();
    root.dataset.logoState = 'leaving';
    root.classList.add('is-leaving');
    return new Promise(resolve => setTimeout(resolve, 740));
  }

  function dismiss() {
    openState = leaving = false;
    root.hidden = true;
    root.classList.remove('is-leaving');
    delete root.dataset.logoState;
    stage.dataset.title = 'dismissed';
    if (!video) return;
    video.pause();
    for (const source of video.querySelectorAll('source')) source.removeAttribute('src');
    video.load();
  }

  function leaveSettings() {
    if (!returnToTitleFromSystem) return;
    returnToTitleFromSystem = false;
    openState = true;
    root.inert = false;
    L.System.close();
  }

  async function handleAction(action) {
    if (!openState || leaving || busyAction) return;
    busyAction = true;
    try {
      if (action === 'enter') {
        if (!game.records.hasAuto && game.records.slots.length) {
          const latest = game.records.slots.toSorted((a,b)=>b.savedAt-a.savedAt)[0];
          if (!game.records.load(latest.id)) return;
        }
        await enterPlay();
      } else if (action === 'new') {
        const ok = await L.Confirm.restart('返回标题', game.demoStart);
        if (ok && openState && game.records.newObservation()) await enterPlay();
      } else if (action === 'load') {
        const ui = await ensureSystem();
        if (openState) ui.openFolio('load', { fromTitle: true });
      } else if (action === 'system') {
        returnToTitleFromSystem = true;
        openState = false;
        root.inert = true;
        stage.dataset.title = 'system';
        const [ui] = await Promise.all([
          ensureSystem(),
          new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0))),
        ]);
        ui.open('audio');
        stage.querySelector('#sheet [aria-selected="true"]')?.focus({preventScroll:true});
      }
    } catch (error) {
      if (action === 'system' && returnToTitleFromSystem) show({ focusFirst: false });
      reportError(error);
    } finally {
      busyAction = false;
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
      show({focusFirst:false});
      nav.querySelector('[data-title-action="system"]').focus({preventScroll:true});
    }
  });

  game.subscribe(() => {
    if (openState) renderNav();
  });

  document.addEventListener('visibilitychange', syncPlayback);
  // Both menu overlays make the actual title inert. Freeze its current framing
  // for the optical fade, then continue playback from that same frame on return.
  new MutationObserver(() => {
    if (root.inert) pauseParallax();
    else startParallax();
    syncPlayback();
  }).observe(root, { attributes: true, attributeFilter: ['inert'] });
  motion.addEventListener('change', () => {
    if (motion.matches) stopParallax();
    else startParallax();
    syncPlayback();
  });

  const api = { open: showTitle, close: enterPlay, show, leave, dismiss, leaveSettings,
    inMenu: () => openState || leaving || returnToTitleFromSystem, refresh: renderNav, isOpen: () => openState };
  L.Title = api;
  return api;
}
