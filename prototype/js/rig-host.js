/* Decoupled Koma Live display adapter for the human-view portrait.
   Declaratively enabled via `data-rig-work` on `img.lutie__sprite`; removing
   the attribute or encountering any runtime/WebGL failure falls back cleanly
   to the static PNG. Keeps the original <img> in DOM for sense.js silhouettes. */
(function (L) {
  'use strict';

  const image = document.querySelector('img.lutie__sprite');
  const workPath = image?.dataset.rigWork;
  if (!image || !workPath || L.reducedMotion) return;

  const runtimeUrl = new URL(image.dataset.rigRuntime || 'vendor/koma-live/player.js', document.baseURI).href;
  const lutieEl = image.closest('.lutie');
  const MOOD_STATE = {
    calm: 'drift',
    curious: 'bloom',
    overload: 'bloom',
    drowsy: 'deep',
  };

  let live = null;
  let disposed = false;
  let pauseTimer = 0;
  let feedTimer = 0;

  const slot = document.createElement('div');
  slot.className = 'lutie__rig';
  slot.setAttribute('role', 'img');
  slot.setAttribute('aria-label', image.alt || '露缇');
  slot.style.visibility = 'hidden';

  function moodToState(mood) {
    return MOOD_STATE[mood] || 'drift';
  }

  function isVisible() {
    const view = L.store.get('view');
    const mode = L.store.get('mode');
    return !document.hidden && view === 'human' && (mode === 'observe' || mode === 'system');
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

  function clearPointer() {
    live?.setPointer({ inside: false, nx: 0, ny: 0 });
  }

  function syncPlayback(immediateHide) {
    if (disposed || !live) return;
    clearTimeout(pauseTimer);
    if (isVisible()) {
      live.play();
    } else {
      clearPointer();
      if (immediateHide || document.hidden) {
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
    if (disposed || !live || !isVisible()) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    if (pt) live.setPointer({ x: pt.x, y: pt.y, inside: true });
  }

  function onVisibilityChange() {
    syncPlayback(document.hidden);
  }

  function onCareClick(e) {
    if (disposed || !live || !isVisible()) return;
    const action = e.currentTarget?.dataset.action;
    if (action === 'water') {
      live.trigger('pulse');
    } else if (action === 'feed') {
      clearTimeout(feedTimer);
      feedTimer = setTimeout(() => {
        if (!disposed && live && isVisible()) live.trigger('pulse');
      }, 2100);
    }
  }

  const careButtons = Array.from(document.querySelectorAll('.w-actions .bubble[data-action="water"], .w-actions .bubble[data-action="feed"]'));

  function restore() {
    if (disposed) return;
    disposed = true;
    clearTimeout(pauseTimer);
    clearTimeout(feedTimer);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('blur', clearPointer);
    document.removeEventListener('pointerleave', clearPointer);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    careButtons.forEach((btn) => btn.removeEventListener('click', onCareClick));
    if (L.tapRig === tapRig) delete L.tapRig;
    try {
      live?.destroy();
    } catch (_) {
      // Ignore teardown errors during fallback.
    }
    live = null;
    slot.remove();
    lutieEl?.classList.remove('lutie--live');
    image.style.display = '';
  }

  function tapRig(event) {
    if (disposed || !live || L.store.get('view') !== 'human' || L.store.get('mode') !== 'observe') return;
    try {
      const pt = event && Number.isFinite(event.clientX) ? clientToLogical(event.clientX, event.clientY) : null;
      live.trigger('tap', pt ? { x: pt.x, y: pt.y, ripple: false } : { ripple: false });
    } catch (error) {
      console.warn('Koma Live', error);
      restore();
    }
  }

  L.tapRig = tapRig;
  window.addEventListener('pagehide', (e) => { if (!e.persisted) restore(); }, { once: true });

  (async () => {
    // Attach slot invisibly first so ResizeObserver measures exact CSS layout before first frame.
    image.after(slot);
    const { mountPerformance } = await import(/* @vite-ignore */ runtimeUrl);
    const workUrl = new URL(workPath, document.baseURI);
    const loaded = await mountPerformance(slot, {
      work: workUrl,
      viewport: { fit: 'contain', anchor: [0.5, 0.5], paddingPx: 0 },
      initialState: moodToState(L.store.get('mood')),
      autoplay: false,
      pointerTracking: false,
      maxDpr: 2,
      errorPolicy: 'pause',
      onError: (error) => {
        console.warn('Koma Live', error);
        restore();
      },
    });
    if (disposed) {
      loaded.destroy();
      return;
    }

    live = loaded;
    // Hand ambient room glow, motes, bubbles & glass ripples to the native observation chamber.
    live.trigger('fx', { ambient: false, tapRipple: false });
    live.setState(moodToState(L.store.get('mood')));

    // Atomic visual swap: keep <img> in DOM (display:none) so sense.js can still read naturalWidth.
    slot.style.visibility = '';
    image.style.display = 'none';
    lutieEl?.classList.add('lutie--live');

    L.store.on('mood', (mood) => {
      if (disposed || !live) return;
      live.setState(moodToState(mood));
    }, true);
    L.store.on('view', () => syncPlayback(false), true);
    L.store.on('mode', () => syncPlayback(false), true);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', clearPointer);
    document.addEventListener('pointerleave', clearPointer);
    document.addEventListener('visibilitychange', onVisibilityChange);
    careButtons.forEach((btn) => btn.addEventListener('click', onCareClick));

    syncPlayback(true);
  })().catch((error) => {
    console.warn('Koma Live', error);
    restore();
  });
})(window.Lutie);
