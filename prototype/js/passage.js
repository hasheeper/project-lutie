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
  let pendingChange = null;
  let glint = null;
  let committing = false;
  let after = '';

  function clear() {
    travel?.cancel();
    glint?.cancel();
    travel = glint = pendingChange = null;
    after = '';
    delete passage.dataset.travel;
    stage.classList.remove('is-passing');
  }

  function cue(kind) {
    if (motion.matches || !wash.animate) return;
    if (travel) {
      if (kind === 'ebb' || kind === 'return') after = kind;
      return;
    }
    glint?.cancel();
    wash.dataset.cue = kind;
    const late = kind === 'ebb' || kind === 'return';
    glint = wash.animate([
      { opacity: 0, transform: 'translateY(-1.5%)' },
      { opacity: 1, offset: .28 },
      { opacity: 0, transform: 'translateY(2%)' },
    ], { duration: late ? 930 : 480, easing: 'ease-in-out' });
  }

  function cross(kind, change, { instant = false, room = '', origin } = {}) {
    clear();
    if (instant || motion.matches || !veil.animate) {
      change();
      return;
    }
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
    const cover = veil.animate([{ opacity: 0, transform: entry }, { opacity: 1, transform: middle }],
      { duration: kind === 'slice' ? 170 : 260, easing: 'ease-in', fill: 'both' });
    travel = cover;
    pendingChange = change;
    cover.onfinish = () => {
      if (travel !== cover) return;
      pendingChange = null;
      committing = true;
      try {
        change();
      } catch (error) {
        clear();
        throw error;
      } finally {
        committing = false;
      }
      if (travel !== cover) return;
      cover.cancel();
      const reveal = veil.animate([{ opacity: 1, transform: middle }, { opacity: 0, transform: exit }],
        { duration: 380, easing: 'ease-out', fill: 'both' });
      travel = reveal;
      reveal.onfinish = () => {
        if (travel !== reveal) return;
        const next = after;
        clear();
        if (next) cue(next);
      };
    };
  }

  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    const change = pendingChange;
    clear();
    change?.();
  });

  // A manual mode change supersedes a pending map entry. A map closed by its
  // own midpoint callback belongs to that same crossing.
  L.store.on('mode', () => {
    if (committing) return;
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
