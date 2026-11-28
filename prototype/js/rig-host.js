/* Reveal the human-view character after Koma Live draws its first frame. */
(function (L) {
  'use strict';

  const slot = document.querySelector('.lutie__rig[data-rig-work]');
  if (!slot) return;

  const runtimeUrl = new URL(slot.dataset.rigRuntime || 'vendor/koma-live/player.js', document.baseURI).href;
  const lutieEl = slot.closest('.lutie');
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

  function dispose() {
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
    if (disposed || !live || L.store.get('view') !== 'human' || L.store.get('mode') !== 'observe') return;
    try {
      const pt = event && Number.isFinite(event.clientX) ? clientToLogical(event.clientX, event.clientY) : null;
      live.trigger('tap', pt ? { x: pt.x, y: pt.y, ripple: false } : { ripple: false });
    } catch (error) {
      console.warn('Koma Live', error);
      dispose();
    }
  }

  window.addEventListener('pagehide', (e) => { if (!e.persisted) dispose(); });

  (async () => {
    const { mountPerformance } = await import(/* @vite-ignore */ runtimeUrl);
    const workUrl = new URL(slot.dataset.rigWork, document.baseURI);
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
        dispose();
      },
    });
    if (disposed) {
      loaded.destroy();
      return;
    }

    live = loaded;
    // Hand ambient room glow, motes, bubbles & glass ripples to the native observation chamber.
    loaded.trigger('fx', { ambient: false, tapRipple: false });
    loaded.setState(moodToState(L.store.get('mood')));
    if (disposed) return;

    // mountPerformance has rendered its first pose with autoplay off.
    lutieEl.classList.add('lutie--live');
    if (L.reducedMotion) return;

    L.tapRig = tapRig;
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
    dispose();
  });
})(window.Lutie);
