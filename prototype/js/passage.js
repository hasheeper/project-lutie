/* The veil changes places at full opacity. Smaller changes in the same shot
   use a separate wash so speech and the journal remain interactive. */
(function (L) {
  'use strict';

  const stage = L.$('#stage');
  const passage = L.$('.passage', stage);
  const veil = L.$('.passage__veil', passage);
  const wash = L.$('.passage__wash', passage);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let travel = null;
  let glint = null;
  let after = '';

  function clear() {
    travel?.animation?.cancel();
    glint?.cancel();
    travel = glint = null;
    after = '';
    delete passage.dataset.travel;
    stage.classList.remove('is-passing');
  }

  function cue(kind) {
    if ((motion.matches && kind !== 'season') || !wash.animate) return;
    if (travel) {
      if (kind === 'ebb' || kind === 'return') after = kind;
      return;
    }
    glint?.cancel();
    wash.dataset.cue = kind;
    const late = kind === 'ebb' || kind === 'return';
    if (kind === 'season') {
      glint = wash.animate(motion.matches ? [{ opacity: 0 }, { opacity: .28 }, { opacity: 0 }] : [
        { opacity: 0, transform: 'translateY(10%)' }, { opacity: .88, offset: .48 },
        { opacity: 0, transform: 'translateY(-12%)' },
      ], { duration: motion.matches ? 360 : 1100, easing: 'ease-in-out' });
      return;
    }
    glint = wash.animate([
      { opacity: 0, transform: 'translateY(-1.5%)' },
      { opacity: 1, offset: .28 },
      { opacity: 0, transform: 'translateY(2%)' },
    ], { duration: late ? 930 : 480, easing: 'ease-in-out' });
  }

  async function cross(kind, change, { instant = false, room = '', origin, ready } = {}) {
    clear();
    const animate = !instant && !motion.matches && !!veil.animate;
    if (!animate && !ready) {
      change();
      return;
    }
    const trip = { animate, animation: null, committing: false };
    travel = trip;
    passage.dataset.travel = kind;
    passage.dataset.tone = room;
    const rect = origin?.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    const x = rect?.width ? (rect.left + rect.width / 2 - box.left) / box.width : .5;
    const y = rect?.height ? (rect.top + rect.height / 2 - box.top) / box.height : .54;
    passage.style.setProperty('--from-x', (100 * x) + '%');
    passage.style.setProperty('--from-y', (100 * y) + '%');
    stage.classList.add('is-passing');

    const entry = { map: 'scale(1)', dive: 'translateY(-3%)', room: 'translateX(-3%)' }[kind] || 'translateY(3%)';
    const middle = kind === 'map' ? 'scale(1.14)' : 'translateY(0)';
    const exit = { map: 'scale(1.32)', dive: 'translateY(3%)', room: 'translateX(3%)' }[kind] || 'translateY(-3%)';
    try {
      if (trip.animate) {
        trip.animation = veil.animate([{ opacity: 0, transform: entry }, { opacity: 1, transform: middle }],
          { duration: kind === 'slice' ? 170 : 260, easing: 'ease-in', fill: 'both' });
        await trip.animation.finished;
      }
      // Keep the map (or its opaque veil) in place until the destination can be painted.
      if (ready) await ready;
      if (travel !== trip) return;
      trip.committing = true;
      try {
        change();
      } finally {
        trip.committing = false;
      }
      if (travel !== trip || !trip.animate) return;
      trip.animation.cancel();
      trip.animation = veil.animate([{ opacity: 1, transform: middle }, { opacity: 0, transform: exit }],
        { duration: 380, easing: 'ease-out', fill: 'both' });
      await trip.animation.finished;
    } catch (error) {
      if (travel === trip || error.name !== 'AbortError') throw error;
    } finally {
      if (travel === trip) {
        const next = after;
        clear();
        if (next) cue(next);
      }
    }
  }

  motion.addEventListener('change', () => {
    if (motion.matches && travel) {
      travel.animate = false;
      travel.animation?.finish();
    }
  });

  // A manual mode change supersedes a pending map entry. A map closed by its
  // own midpoint callback belongs to that same crossing.
  L.store.on('mode', () => {
    if (travel?.committing) return;
    clear();
    cue('focus');
  }, true);
  for (const event of ['click', 'pointerdown']) {
    stage.addEventListener(event, e => {
      if (travel) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }
  L.Passage = { cross, cue, clear, busy: () => !!travel };
})(window.Lutie);
