import { activeExpression, fleetingFace } from './runtime/game/providers.js';
import { growthProfile, growingPerformance, portraitContact } from './portrait-growth.js';

/* Reveal the human-view character after Koma Live draws its first frame. */
(function (L) {
  'use strict';

  const slot = document.querySelector('.lutie__rig[data-rig-work]');
  if (!slot) return;

  const runtimeUrl = new URL(slot.dataset.rigRuntime || 'vendor/koma-live/player.js', document.baseURI).href;
  const lutieEl = slot.closest('.lutie');
  const stage = slot.closest('.stage');
  const dialog = document.querySelector('#dialog');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controlsSelector = '.w, #dialog, #choices, button, input, select, textarea, [contenteditable="true"]';
  let touchRegion;
  let canPlay;
  let moods;
  let pointerId = null;
  let cursor = null;
  let speaking = false;
  let readings = null;
  let growth = growthProfile();

  function paintAge() {
    if (!live) return;
    const stack = live.stackElement;
    stack.style.opacity = growth.alpha < 1 ? String(growth.alpha) : '';
    stack.style.filter = growth.alpha < 1 ? `saturate(${1 - (1 - growth.alpha) * .45})` : '';
  }
  let pendingExpression = null;
  let pendingReaction = null;
  let pendingGlassTouch = null;
  let pendingThinking = null;
  let settingExpression = false;
  let thinkingActive = false;
  const subscriptions = [];
  const normalizeMood = (name) => typeof name === 'string' && (!moods || moods.has(name)) ? name : 'calm';
  const THINK_MODES = new Set(['calm', 'excited', 'sad']);
  L.resolveThinkingMode = (opts = {}) => {
    if (THINK_MODES.has(opts.think)) return opts.think;
    const mood = normalizeMood(opts.mood ?? L.store.get('mood'));
    if (opts.closing) {
      return ['teary', 'blank', 'overload'].includes(mood) ? 'sad' : 'calm';
    }
    const press = readings?.press ?? 0;
    const pressCap = readings?.pressCap ?? 100;
    const hyd = readings?.hyd ?? 100;
    const hydCap = readings?.hydCap ?? 100;
    if (['teary', 'blank', 'overload'].includes(mood) || press >= pressCap * 0.95 || hyd <= Math.min(20, hydCap * 0.25)) return 'sad';
    if (['happy', 'sparkle', 'yummy', 'squeeze'].includes(mood)) return 'excited';
    return 'calm';
  };
  L.setThinking = (mode) => {
    const next = typeof mode === 'string' && THINK_MODES.has(mode) ? mode : false;
    thinkingActive = !!next;
    if (live) live.trigger('think', { mode: next || null });
    else pendingThinking = next;
    syncGlassInput();
  };
  L.greetRig = (opts = {}) => {
    if (pointerId !== null || !canInteract() || (opts.style === 'glass' && !canUseGlass())) return false;
    if (!opts.style && !canPlay(L.store.get('mood'), readings)) return false;
    lastGreetAt = performance.now();
    live.trigger('greet', opts);
    L.Hud?.pulseWhisperDock?.();
    return true;
  };
  L.setGlassTouch = (active, opts) => {
    const payload = typeof active === 'object' && active !== null
      ? { active: active.active !== false, ...active }
      : { active: Boolean(active), ...(opts || {}) };
    if (!atWindow()) payload.active = false;
    if (live) live.trigger('glass_touch', payload);
    else pendingGlassTouch = payload;
    if (payload.active) L.Audio?.paneContact(true);
  };
  L.setExpression = (name, opts) => {
    const face = activeExpression(name);
    const accent = fleetingFace(face) ? face : opts?.accent;
    const key = normalizeMood(face && face !== accent ? face : L.store.get('mood'));
    const { glassTouch, pulse, ...rest } = opts || {};
    const payload = { ...rest, name: key, accent };
    clearHoverWatch();
    if (pointerId !== null) clearPointer();
    if (!payload.keepThinking) {
      thinkingActive = false;
      pendingThinking = null;
    }
    if (!(payload.holdMs > 0)) {
      // Send the face and its choreography to the rig in a single pose update.
      settingExpression = true;
      try { L.store.set('mood', key); } finally { settingExpression = false; }
    }
    if (!isVisible()) payload.quietBody = true;
    if (live) {
      live.trigger('expr', payload);
      if (pulse && !payload.quietBody && !payload.flash && payload.glow !== 'pulse') live.trigger('pulse');
    } else if (payload.holdMs > 0) pendingReaction = { payload, until: performance.now() + payload.holdMs };
    else {
      pendingExpression = payload;
      pendingReaction = null;
    }
    L.setGlassTouch(glassTouch ?? false);
    syncGlassInput();
  };
  L.replyGesture = (body) => {
    if (!isVisible() || motion.matches) return;
    if (body === 'nod' || body === 'agree' || body === 'shake') live?.trigger(body);
  };
  L.setSpeaking = (active) => {
    if (speaking === Boolean(active)) return;
    speaking = Boolean(active);
    live?.trigger('speak', { active: speaking });
  };
  L.syncVitals = (v) => {
    readings = v;
    growth = growthProfile(stage.dataset.engine === 'v3' ? v.slice : undefined);
    paintAge();
    live?.trigger('vitals', v);
    syncGlassInput();
  };

  let live = null;
  let disposed = false;
  let pauseTimer = 0;
  let feedTimer = 0;
  let greetTimer = 0;
  let idleGreetCheck = 0;
  let hoverAudioTimer = 0;
  let hoverWhisperTimer = 0;
  let hoverAnchor = null;
  let lastHoverTouchAt = -Infinity;
  let wasGreetVisible = false;
  let lastGreetAt = -Infinity;
  let lastActivityAt = performance.now();
  const GREET_COOLDOWN_MS = 35000;
  const IDLE_GREET_MS = 22000;
  const HOVER_COOLDOWN_MS = 25000;

  function atWindow() {
    return !L.Shore?.place?.() && stage.dataset.place !== 'shore';
  }

  function canUseGlass() {
    return atWindow() && canInteract() && (readings?.cycle ?? 1) < 8 && !L.reducedMotion;
  }

  function canHoverGlass() {
    return canUseGlass() && canPlay(L.store.get('mood'), readings);
  }

  function syncGlassInput() {
    if (!live) return;
    if (!canHoverGlass()) clearHoverWatch();
    live.trigger('fx', { glassAvailable: atWindow(), hoverGlass: canUseGlass() });
  }

  function clearHoverWatch() {
    clearTimeout(hoverAudioTimer);
    clearTimeout(hoverWhisperTimer);
    hoverAnchor = null;
  }

  function trackHoverGlass(pt, holding) {
    if (holding || !pt || !canHoverGlass()) {
      clearHoverWatch();
      return;
    }
    const inZone = pt.x >= 380 && pt.x <= 1316 && pt.y >= 460 && pt.y <= 1460;
    if (!inZone || performance.now() - lastHoverTouchAt < HOVER_COOLDOWN_MS) {
      clearHoverWatch();
      return;
    }
    if (hoverAnchor && Math.hypot(pt.x - hoverAnchor.x, pt.y - hoverAnchor.y) <= 44) return;
    clearHoverWatch();
    hoverAnchor = { x: pt.x, y: pt.y };
    const cycle = readings?.cycle ?? 1;
    const delayMs = cycle <= 2 ? 4050 : cycle >= 7 ? 4250 : 3350;
    hoverAudioTimer = setTimeout(() => {
      if (!hoverAnchor || !canHoverGlass()) return;
      lastHoverTouchAt = performance.now();
      L.Audio?.paneContact(true);
      L.Hud?.pulseWhisperDock?.();
      hoverWhisperTimer = setTimeout(() => {
        if (hoverAnchor && canHoverGlass()) L.onHoverGlassTouch?.();
      }, 1250);
    }, delayMs);
  }

  function canInteract() {
    if (disposed || !live || !canFollow() || thinkingActive) return false;
    if (stage.hasAttribute('data-opening') || stage.dataset.title === 'open' || stage.dataset.title === 'leaving') return false;
    if (stage.hasAttribute('data-ceremony') || stage.hasAttribute('data-memory-replay')) return false;
    if (L.Theatre && L.Theatre.phase() !== 'idle') return false;
    if (dialog?.dataset.whisper && dialog.dataset.whisper !== 'idle') return false;
    return true;
  }

  function scheduleGreet(delayMs = 600) {
    clearTimeout(greetTimer);
    if (!canInteract() || performance.now() - lastGreetAt < GREET_COOLDOWN_MS) return;
    greetTimer = setTimeout(() => {
      if (performance.now() - lastGreetAt >= GREET_COOLDOWN_MS) L.greetRig();
    }, delayMs);
  }

  function noteActivity() {
    lastActivityAt = performance.now();
    clearTimeout(greetTimer);
  }

  subscriptions.push(L.store.on('mood', (mood) => {
    if (settingExpression) return;
    pendingExpression = pendingReaction = pendingGlassTouch = null;
    if (isVisible()) live?.setState(normalizeMood(mood));
    else live?.trigger('expr', { name: normalizeMood(mood), quietBody: true });
    syncGlassInput();
  }, true));

  function isVisible() {
    const view = L.store.get('view');
    const mode = L.store.get('mode');
    return stage.dataset.route !== 'title' && !document.hidden && !lutieEl.hidden && view === 'human' && (mode === 'observe' || mode === 'system' || mode === 'folio');
  }

  function clientToLogical(clientX, clientY) {
    if (!live) return null;
    const rect = live.stackElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const { width, height } = live.puppet.spec.canvas;
    return {
      x: ((clientX - rect.left) / rect.width) * width,
      y: ((clientY - rect.top) / rect.height) * height,
    };
  }

  function contactAt(pt) {
    return stage.dataset.engine === 'v3' ? portraitContact(live.puppet, pt, touchRegion)
      : { ...pt, kind: touchRegion(pt.x, pt.y) };
  }

  function clearPointer() {
    pointerId = null;
    live?.setPointer({ inside: false, nx: 0, ny: 0, down: false });
  }

  function forgetPointer() {
    cursor = null;
    clearPointer();
  }

  function canFollow() {
    return isVisible() && !motion.matches && L.store.get('mode') === 'observe' && !stage.hasAttribute('data-modal');
  }

  function follow(position, holding = false) {
    if (!live || !position || !canFollow()) return;
    const {clientX, clientY} = position;
    const port = stage.getBoundingClientRect();
    if (clientX < port.left || clientX > port.right || clientY < port.top || clientY > port.bottom) {
      forgetPointer();
      return;
    }
    const pt = clientToLogical(clientX, clientY);
    if (!pt) return;
    const {width, height} = live.puppet.spec.canvas;
    const onPortrait = pt.x >= 0 && pt.y >= 0 && pt.x <= width && pt.y <= height;
    // The whole visible port can hold her attention. Only the portrait accepts physical contact.
    const contact = holding && onPortrait ? contactAt(pt) : pt;
    live.setPointer({ x: contact.x, y: contact.y, inside: true, down: holding && onPortrait });
    trackHoverGlass(contact, holding && onPortrait);
  }

  function syncGaze() {
    if (canFollow()) follow(cursor);
    else { clearHoverWatch(); clearPointer(); }
  }

  function syncPlayback(immediateHide) {
    if (disposed || !live) return;
    clearTimeout(pauseTimer);
    syncGaze();
    syncGlassInput();
    if (isVisible() && !motion.matches) {
      live.play();
      const greetable = canInteract();
      if (greetable && !wasGreetVisible) scheduleGreet(650);
      wasGreetVisible = greetable;
    } else {
      wasGreetVisible = false;
      clearTimeout(greetTimer);
      clearHoverWatch();
      if (immediateHide || document.hidden || motion.matches) {
        live.pause();
      } else {
        // Wait for the CSS fade/reveal transition to complete before freezing frames.
        pauseTimer = setTimeout(() => {
          if (!disposed && live && !isVisible()) live.pause();
        }, 1300);
      }
    }
  }

  function onPointerMove(e) {
    if (disposed || !e.isPrimary || (pointerId !== null && e.pointerId !== pointerId)) return;
    if (e.pointerType === 'touch' && e.pointerId !== pointerId) return;
    noteActivity();
    if (e.pointerType !== 'touch') cursor = {clientX:e.clientX, clientY:e.clientY};
    if (!e.buttons) pointerId = null;
    const holding = pointerId !== null && !e.target.closest?.(controlsSelector);
    follow(e, holding);
  }

  function onPointerUp(e) {
    if (pointerId !== e.pointerId) return;
    pointerId = null;
    if (e.pointerType === 'touch' || e.type === 'pointercancel') forgetPointer();
    else onPointerMove(e);
  }

  function beginRigTouch(e) {
    if (!live || disposed || !canFollow() ||
        !e.isPrimary || e.button !== 0 || e.target.closest?.(controlsSelector)) return null;
    const pt = clientToLogical(e.clientX, e.clientY);
    if (!pt) return null;
    const { width, height } = live.puppet.spec.canvas;
    const onPortrait = pt.x >= 0 && pt.x <= width && pt.y >= 0 && pt.y <= height;
    const contact = onPortrait ? contactAt(pt) : null;
    if (!contact?.kind) {
      // A knock on the empty observation pane is a temporary reaction, separate from a portrait tap.
      if (atWindow() && canInteract() && !speaking && !stage.matches('[data-presence],.is-passing'))
        L.setExpression('curious', { holdMs: 4000 });
      return null;
    }
    const { kind } = contact;
    if (!canInteract()) return 'tap';
    if (kind === 'pat_bell' || kind === 'poke_cheek') {
      pointerId = e.pointerId;
      follow(e, true);
      live.trigger(kind, contact);
    } else if (kind === 'tap') {
      pointerId = e.pointerId;
      follow(e, true);
    }
    return kind;
  }

  function onVisibilityChange() {
    syncPlayback(document.hidden);
  }

  function onMotionChange() {
    live?.trigger('fx', { still: motion.matches });
    syncPlayback(true);
  }

  const modal = new MutationObserver(() => { syncGaze(); syncGlassInput(); });
  modal.observe(stage, { attributes:true, attributeFilter:['data-modal'] });
  if (dialog) modal.observe(dialog, { attributes:true, attributeFilter:['data-whisper'] });
  const route = new MutationObserver(() => syncPlayback(true));
  route.observe(stage, { attributes:true, attributeFilter:['data-route', 'data-title', 'data-opening'] });
  const lutieVis = new MutationObserver(() => syncPlayback(true));
  lutieVis.observe(lutieEl, { attributes:true, attributeFilter:['hidden'] });
  window.addEventListener('pointermove', onPointerMove, { passive:true, capture:true });
  window.addEventListener('pointerdown', noteActivity, { passive:true, capture:true });
  window.addEventListener('keydown', noteActivity, { passive:true, capture:true });
  window.addEventListener('blur', forgetPointer);
  document.addEventListener('pointerleave', forgetPointer);

  function pulseRig(delay) {
    if (disposed || !live || !isVisible() || motion.matches) return;
    if (delay === 0) {
      live.trigger('pulse');
      return;
    }
    clearTimeout(feedTimer);
    feedTimer = setTimeout(() => {
      if (!disposed && live && isVisible() && !motion.matches) live.trigger('pulse');
    }, delay);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearTimeout(pauseTimer);
    clearTimeout(feedTimer);
    clearTimeout(greetTimer);
    clearHoverWatch();
    clearInterval(idleGreetCheck);
    for (const unsubscribe of subscriptions) unsubscribe();
    window.removeEventListener('pointermove', onPointerMove, true);
    window.removeEventListener('pointerdown', noteActivity, true);
    window.removeEventListener('keydown', noteActivity, true);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    if (L.beginRigTouch === beginRigTouch) delete L.beginRigTouch;
    window.removeEventListener('blur', forgetPointer);
    document.removeEventListener('pointerleave', forgetPointer);
    modal.disconnect();
    route.disconnect();
    lutieVis.disconnect();
    motion.removeEventListener('change', onMotionChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (L.pulseRig === pulseRig) delete L.pulseRig;
    if (L.tapRig === tapRig) delete L.tapRig;
    if (L.syncRigPlayback === syncPlayback) delete L.syncRigPlayback;
    lutieEl.classList.remove('lutie--live');
    try {
      live?.destroy();
    } catch (_) {
      // The renderer may already have lost its context.
    }
    live = null;
    slot.replaceChildren();
  }

  function tapRig(event) {
    if (disposed || !live || !canFollow()) return;
    try {
      const pt = event && Number.isFinite(event.clientX) ? clientToLogical(event.clientX, event.clientY) : null;
      live.trigger('tap', pt ? { x: pt.x, y: pt.y, ripple: false } : { ripple: false });
    } catch (error) {
      console.warn('Koma Live', error);
      live.pause();
    }
  }

  window.addEventListener('pagehide', (e) => { if (!e.persisted) dispose(); });

  L.rigReady = (async () => {
    const workUrl = new URL(slot.dataset.rigWork, document.baseURI);
    const [{ mountPerformance }, controls] = await Promise.all([
      import(/* @vite-ignore */ runtimeUrl),
      import(/* @vite-ignore */ new URL('./motion/lutie-live.js', workUrl).href),
    ]);
    moods = new Set(controls.meta.states);
    touchRegion = controls.touchRegion;
    canPlay = controls.canPlay;
    const loaded = await mountPerformance(slot, {
      work: workUrl,
      performance: growingPerformance(controls, () => growth, () => L.Audio?.dew()),
      viewport: { fit: 'contain', anchor: [0.5, 0.5], paddingPx: 0 },
      initialState: normalizeMood(L.store.get('mood')),
      autoplay: false,
      pointerTracking: false,
      maxDpr: 1.5,
      layerResolutionScale: 0.75,
      errorPolicy: 'pause',
      onError: (error) => {
        // Keep the current stage and subscriptions. A later pose or scene can resume it.
        console.warn('Koma Live', error);
      },
    });
    if (disposed) {
      loaded.destroy();
      return;
    }

    live = loaded;
    paintAge();
    // Hand ambient room glow, motes, bubbles & glass ripples to the native observation chamber.
    loaded.trigger('fx', { ambient: false, tapRipple: false, hostPointer: true, still: L.reducedMotion });
    syncGlassInput();
    if (readings) loaded.trigger('vitals', readings);
    // Loading may outlast a line. Restore its held posture without replaying a past accent.
    const current = pendingExpression || { name: L.store.get('mood') };
    loaded.trigger('expr', { ...current, name: normalizeMood(current.name), quietBody: true });
    if (pendingReaction) {
      const holdMs = pendingReaction.until - performance.now();
      const { payload } = pendingReaction;
      if (holdMs > 0) loaded.trigger('expr', { ...payload, name: normalizeMood(payload.name), holdMs, quietBody: true });
    }
    loaded.trigger('speak', { active: speaking });
    if (pendingGlassTouch) loaded.trigger('glass_touch', pendingGlassTouch);
    if (pendingThinking) loaded.trigger('think', { mode: pendingThinking });
    pendingExpression = pendingReaction = pendingGlassTouch = pendingThinking = null;
    if (disposed) return;

    // mountPerformance has rendered its first pose with autoplay off.
    lutieEl.classList.add('lutie--live');

    L.tapRig = tapRig;
    L.beginRigTouch = beginRigTouch;
    subscriptions.push(L.store.on('view', () => syncPlayback(false), true));
    subscriptions.push(L.store.on('mode', () => syncPlayback(false), true));
    if (L.Shore) subscriptions.push(L.Shore.on(() => { forgetPointer(); syncPlayback(true); }));
    if (L.Theatre?.on) {
      L.Theatre.on((phase) => {
        syncGlassInput();
        if (phase === 'idle') scheduleGreet(900);
        else { clearTimeout(greetTimer); clearHoverWatch(); }
      });
    }
    idleGreetCheck = setInterval(() => {
      const now = performance.now();
      if (now - lastActivityAt >= IDLE_GREET_MS && now - lastGreetAt >= GREET_COOLDOWN_MS) L.greetRig();
    }, 4000);

    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    motion.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    L.pulseRig = pulseRig;
    L.syncRigPlayback = syncPlayback;

    syncPlayback(true);
  })().catch((error) => {
    console.warn('Koma Live', error);
    dispose();
  });
})(window.Lutie);
