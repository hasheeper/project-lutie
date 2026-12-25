import { renderBrandLogo } from './brand-logo.js';

const VIDEO_WEBM = new URL('../../references/game-hud/title/title-loop.webm', import.meta.url).href;
const VIDEO_MP4 = new URL('../../references/game-hud/title/title-loop.mp4', import.meta.url).href;
const POSTER_URL = new URL('../../references/game-hud/title/title-poster.webp', import.meta.url).href;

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
  let returnToTitleOverlay = null;
  let hasPlayedIntro = false;
  let logoTimer = 0;
  let rippleTimer = 0;
  let lastRippleAt = 0;
  let rafId = 0;
  let lastFrameAt = 0;
  let driftTime = 0;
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
    root.classList.remove('is-primed', 'is-menu-focus');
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
    L.Audio?.titleDew(0.26);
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
      <div class="title__depth-far" aria-hidden="true">
        <i style="--x:14%;--y:24%;--s:240px;--d:26s;--o:-4s;--a:.22"></i>
        <i style="--x:34%;--y:64%;--s:300px;--d:32s;--o:-13s;--a:.18"></i>
        <i style="--x:6%;--y:78%;--s:220px;--d:28s;--o:-9s;--a:.16"></i>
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
      <div class="title__bokeh-near" aria-hidden="true">
        <i style="--x:4%;--y:12%;--s:92px;--d:20s;--o:-3s;--dx:26px;--dy:-52px;--a:.24"></i>
        <i style="--x:44%;--y:8%;--s:64px;--d:18s;--o:-11s;--dx:-18px;--dy:-42px;--a:.18"></i>
        <i class="is-warm" style="--x:93%;--y:16%;--s:108px;--d:24s;--o:-6s;--dx:-22px;--dy:-48px;--a:.20"></i>
        <i style="--x:6%;--y:86%;--s:116px;--d:22s;--o:-15s;--dx:30px;--dy:-64px;--a:.22"></i>
        <i style="--x:47%;--y:88%;--s:78px;--d:19s;--o:-8s;--dx:-16px;--dy:-54px;--a:.20"></i>
        <i class="is-warm" style="--x:94%;--y:84%;--s:86px;--d:21s;--o:-14s;--dx:-20px;--dy:-50px;--a:.18"></i>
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
    const syncMenuFocus = on => root.classList.toggle('is-menu-focus', !!on && openState && !leaving);
    nav.addEventListener('pointerover', event => {
      const btn = event.target.closest('[data-title-action]');
      if (btn) syncMenuFocus(true);
      if (btn?.dataset.titleAction === 'enter') syncPrimed(true);
    });
    nav.addEventListener('pointerout', event => {
      const btn = event.target.closest('[data-title-action]');
      if (btn?.dataset.titleAction === 'enter' && !btn.contains(event.relatedTarget)) syncPrimed(false);
      if (!nav.contains(event.relatedTarget)) syncMenuFocus(false);
    });
    nav.addEventListener('focusin', event => {
      const btn = event.target.closest('[data-title-action]');
      syncMenuFocus(Boolean(btn));
      syncPrimed(btn?.dataset.titleAction === 'enter');
    });
    nav.addEventListener('focusout', event => {
      if (!nav.contains(event.relatedTarget)) {
        syncPrimed(false);
        syncMenuFocus(false);
      }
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
    const metaParts = saved
      ? [
          run.runIndex > 1 ? `第 ${run.runIndex} 周目` : '',
          `第 ${run.cycle} 年`,
          run.seasonBrief?.title ?? '',
        ].filter(Boolean)
      : [];
    root.querySelector('.title__foot span:last-child').textContent = game.records.hosted ? 'KOMA STAGE' : game.records.config.mode === 'online' ? 'ONLINE AI' : 'OFFLINE MODE';
    const rows = [
      {
        action: 'enter',
        primary: true,
        zh: saved ? '继续观测' : '开始观测',
        metaParts,
      },
      ...(game.records.capabilities?.manualSaves === false ? [] : [{ action: 'load', zh: '读取存档' }]),
      ...(saved ? [{ action: 'new', zh: game.records.hosted ? '新开一局' : '新的观测' }] : []),
      { action: 'system', zh: '观察舱设置' },
    ];
    nav.innerHTML = rows.map((row, i) => `
      <button type="button" class="title-btn${row.primary ? ' title-btn--primary' : ''}${row.metaParts?.length ? ' has-meta' : ''}" data-title-action="${row.action}" style="--btn-i:${i}">
        <span class="title-btn__main">${STAR_PIP}<span>${esc(row.zh)}</span></span>
        ${row.metaParts?.length ? `<span class="title-btn__meta">${row.metaParts.map(p => `<span>${esc(p)}</span>`).join('<i class="title-btn__sep" aria-hidden="true">·</i>')}</span>` : ''}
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

  function stepParallax(now) {
    if (!openState || root.inert || leaving || motion.matches || L.reducedMotion) {
      rafId = 0;
      lastFrameAt = 0;
      return;
    }
    if (lastFrameAt) driftTime += Math.min(0.05, (now - lastFrameAt) * 0.001);
    lastFrameAt = now;
    const t = driftTime;
    curX += (targetX - curX) * 0.055;
    curY += (targetY - curY) * 0.055;
    // Gentle underwater gimbal breathing + multi-harmonic Lissajous drift
    const driftX = Math.sin(t * 0.28) * 11 + Math.sin(t * 0.13 + 1.1) * 4.5;
    const driftY = Math.cos(t * 0.22) * 6.5 + Math.sin(t * 0.11 + 0.4) * 3;
    const camScale = 1.036 + Math.sin(t * 0.17) * 0.013;
    const camRot = Math.sin(t * 0.15 + 0.7) * 0.34;
    root.style.setProperty('--cam-x', (curX + driftX).toFixed(2) + 'px');
    root.style.setProperty('--cam-y', (curY + driftY).toFixed(2) + 'px');
    root.style.setProperty('--cam-scale', camScale.toFixed(4));
    root.style.setProperty('--cam-rot', camRot.toFixed(3) + 'deg');
    root.style.setProperty('--fg-x', (curX * 0.85 + driftX * 0.55).toFixed(2) + 'px');
    root.style.setProperty('--fg-y', (curY * 0.85 + driftY * 0.55).toFixed(2) + 'px');
    root.style.setProperty('--tx', (curX * 0.65).toFixed(2) + 'px');
    root.style.setProperty('--ty', (curY * 0.65).toFixed(2) + 'px');
    rafId = requestAnimationFrame(stepParallax);
  }

  function startParallax() {
    if (rafId || !openState || root.inert || motion.matches || L.reducedMotion) return;
    lastFrameAt = 0;
    rafId = requestAnimationFrame(stepParallax);
  }

  function pauseParallax() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameAt = 0;
  }

  function stopParallax() {
    pauseParallax();
    targetX = targetY = curX = curY = 0;
    root.style.setProperty('--cam-x', '0px');
    root.style.setProperty('--cam-y', '0px');
    root.style.setProperty('--cam-scale', '1.024');
    root.style.setProperty('--cam-rot', '0deg');
    root.style.setProperty('--fg-x', '0px');
    root.style.setProperty('--fg-y', '0px');
    root.style.setProperty('--tx', '0px');
    root.style.setProperty('--ty', '0px');
  }

  function show({ focusFirst = true } = {}) {
    if (openState && !leaving) return;
    const returningFromSheet = ['system','folio'].includes(stage.dataset.title);
    ensureMounted();
    leaving = false;
    openState = true;
    returnToTitleOverlay = null;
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

  function leaveOverlay() {
    if (!returnToTitleOverlay) return;
    returnToTitleOverlay = null;
    openState = true;
    root.inert = false;
    L.store.set('mode','observe');
  }

  async function openOverlay(kind, tab) {
    if (!openState || leaving || (kind === 'folio' && game.records.capabilities?.manualSaves === false)) return;
    returnToTitleOverlay = kind;
    openState = false;
    root.inert = true;
    stage.dataset.title = kind;
    try {
      const [ui] = await Promise.all([
        ensureSystem(),
        new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0))),
      ]);
      if (kind === 'folio') ui.openFolio(tab ?? 'load', {fromTitle:true});
      else ui.open(tab ?? 'audio');
    } catch (error) {
      show({focusFirst:false});
      reportError(error);
    }
  }

  async function askOpeningChoice() {
    let seen = false;
    if (game.records.hosted) seen = game.records.prologueSeen;
    else try { seen = localStorage.getItem('lutie.prologue.v1') === '1'; } catch { seen = false; }
    if (!seen) return false;
    const skip = await L.Confirm.ask({
      title: '是否跳过开场序章？',
      en: 'PROLOGUE',
      caption: '开场介绍',
      icon: 'archive',
      note: '你已经看过开场介绍。可以直接进入观察舱，也可以再看一遍。',
      accept: '跳过，直接进舱',
      cancel: '重看开场序章',
    });
    return !skip;
  }

  async function handleAction(action) {
    if (!openState || leaving || busyAction) return;
    busyAction = true;
    try {
      if (action === 'enter') {
        if (game.records.hosted) await game.records.command('continue');
        else if (!game.records.hasAuto && game.records.slots.length) {
          const latest = game.records.slots.toSorted((a,b)=>b.savedAt-a.savedAt)[0];
          if (!game.records.load(latest.id)) return;
        }
        const fresh = game.get().history.length === 0 && game.get().phase === 'brief';
        const replayOpening = fresh ? await askOpeningChoice() : false;
        await enterPlay({ replayOpening });
      } else if (action === 'new') {
        if (game.records.get().finale?.ending) {
          await enterPlay({ nursery: true });
          return;
        }
        const ok = game.records.hosted
          ? await L.Confirm.ask({title:'新开一局？',en:'NEW OBSERVATION',icon:'archive',
            note:'当前开局会保留，之后可从工作台切回。',accept:'新开一局',cancel:'返回标题'})
          : await L.Confirm.restart('返回标题', game.demoStart);
        if (ok && openState && await game.records.newObservation()) {
          const replayOpening = await askOpeningChoice();
          await enterPlay({ replayOpening });
        }
      } else if (action === 'load' || action === 'system') {
        await openOverlay(action === 'load' ? 'folio' : 'system');
      }
    } catch (error) {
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
    targetX = Math.max(-1, Math.min(1, nx)) * -15;
    targetY = Math.max(-1, Math.min(1, ny)) * -9.5;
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
      L.Audio?.titleHover(0.24);
      return;
    }
    if (['t', 'T', 'v', 'V'].includes(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // If the player opened System Settings from the title screen and closes it, glide back to Title
  L.store.on('mode', mode => {
    if (returnToTitleOverlay && mode === 'observe') {
      const action = returnToTitleOverlay === 'system' ? 'system' : 'load';
      show({focusFirst:false});
      nav.querySelector('[data-title-action="' + action + '"]').focus({preventScroll:true});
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

  const api = { open: showTitle, close: enterPlay, show, leave, dismiss, openOverlay, leaveOverlay,
    inMenu: () => openState || leaving || returnToTitleOverlay !== null, refresh: renderNav, isOpen: () => openState };
  L.Title = api;
  return api;
}
