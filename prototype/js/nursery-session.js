import { startNextRun } from './runtime/game/engine-v3.js';
import { compileNurseryConfig } from './runtime/game/nursery.js';

// The game owns persistence and navigation. Unlocks from Cycle 01 of Run 2+
// (replacing the cradle modal) and mirrors the crafted tank on Cycle 08 lookback.
export function installNursery(L, stage, game) {
  let loading;
  let active;

  function prepare() {
    return loading ??= Promise.all([
      import('./nursery-stage.js').then(module => module.loadNursery()),
      import('./nursery-flow.js'),
    ]).catch(() => {
      loading = undefined;
      return null;
    });
  }

  function close() {
    if (!active) return;
    const { lifetime, host, covered } = active;
    active = null;
    lifetime.abort();
    host.remove();
    stage.removeAttribute('data-nursery-covered');
    delete stage.dataset.nursery;
    for (const el of covered) el.inert = false;
  }

  // A local new run invalidates its session just before publishing the new
  // view. Keep this frame through that publication, never through a slot swap.
  game.onSessionReset(() => {
    const session = active;
    if (!session?.accepts) return close();
    queueMicrotask(() => {
      if (active === session && session.accepts && !session.accepts()) close();
    });
  });

  function open(mode, { onReady, onExit, onBack } = {}) {
    if (active) return;
    const view = game.get();
    const epoch = game.sessionEpoch;
    const head = game.checkpointId;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const host = document.createElement('div');
    host.className = 'nursery-layer';
    host.tabIndex = -1;
    const covered = Array.from(stage.children).filter(el => !el.inert);
    const session = { lifetime, host, covered };
    active = session;
    stage.dataset.nursery = 'loading';
    if (mode === 'dormant') host.style.background = 'var(--abyss)';
    stage.append(host);
    covered.forEach(el => { el.inert = true; });
    host.focus({ preventScroll: true });
    for (const type of ['pointerdown', 'click', 'keydown', 'keyup']) {
      host.addEventListener(type, event => event.stopPropagation());
    }
    // Inert controls temporarily return focus to the document, including
    // during the hatch and while waiting for an acknowledgement.
    for (const type of ['keydown', 'keyup']) {
      window.addEventListener(type, event => {
        if (!host.contains(event.target)) event.stopPropagation();
      }, { capture: true, signal });
    }
    L.Hud.stopSpeech?.();

    let leaving = false;
    let send;
    let expected;
    let retryFresh = false;

    async function leave() {
      if (leaving || signal.aborted) return;
      leaving = true;
      session.accepts = undefined;
      if (mode === 'dormant') {
        close();
        onExit?.();
        return;
      }
      // Give the chamber a frame to render the new run behind the opaque tank.
      stage.removeAttribute('data-nursery-covered');
      await new Promise(requestAnimationFrame);
      if (signal.aborted) return;
      const orb = host.querySelector('.nursery__orb');
      const rig = stage.querySelector('.lutie__rig');
      const align = !L.reducedMotion && orb && rig && !expected.tank.skipped;
      if (align) {
        const from = orb.getBoundingClientRect(), to = rig.getBoundingClientRect();
        const sx = host.clientWidth / host.getBoundingClientRect().width;
        const dx = (to.left + to.width * .5 - from.left - from.width * .5) * sx;
        const dy = (to.top + to.height * .31 - from.top - from.height * .5) * sx;
        orb.animate([
          { translate: '0 0' }, { translate: dx + 'px ' + dy + 'px' },
        ], { duration: 1080, easing: 'ease-in-out', fill: 'both' });
        const hud = stage.querySelector('.hud');
        const reveal = hud?.animate([{ opacity: 0 }, { opacity: 0, offset: .68 }, { opacity: 1 }], { duration: 1080 });
        signal.addEventListener('abort', () => reveal?.cancel(), { once: true });
      }
      const fade = host.animate([
        { opacity: 1 }, { opacity: 1, offset: align ? .22 : .05 }, { opacity: 0 },
      ], { duration: L.reducedMotion ? 140 : align ? 1080 : 480, easing: 'ease-in-out', fill: 'both' });
      await fade.finished.catch(() => {});
      if (signal.aborted) return;
      close();
      stage.querySelector('#mapEntry')?.focus({ preventScroll: true });
    }

    function accepted() {
      if (!expected || signal.aborted) return false;
      const current = game.get();
      const tank = current.nurseryTank;
      if (current.runIndex !== expected.index || !tank) return false;
      if (!Object.keys(expected.tank).every(key => tank[key] === expected.tank[key])) return false;
      return current.cradle.length === expected.ids.length &&
        current.cradle.every((slot, i) => slot.coreId === expected.ids[i]);
    }

    async function commit({ draft, coreIds }) {
      if (signal.aborted || leaving) return;
      const config = compileNurseryConfig(draft);
      expected = { index: view.runIndex + 1, tank: config.tank, ids: coreIds };
      session.accepts = accepted;
      if (accepted()) return leave();
      if (epoch !== game.sessionEpoch || head !== game.checkpointId) return false;
      if (game.hosted) {
        // Repeat an ambiguous transport failure with the original request ID.
        send ??= game.prepareCommand('nextRun', { coreIds, nursery: draft });
        try {
          await send(signal, retryFresh);
        } catch (error) {
          if (accepted()) return leave();
          retryFresh = !!error.executionId;
          throw error;
        }
      } else {
        game.update(state => startNextRun(state, coreIds, config));
      }
      if (signal.aborted || leaving) return;
      if (!accepted()) return false;
      return leave();
    }

    if (game.hosted) {
      // A committed snapshot can arrive after the request timed out.
      const unsubscribe = game.subscribe(() => {
        if (accepted()) void leave();
      });
      signal.addEventListener('abort', unsubscribe, { once: true });
    }

    function showRetry(message, retry) {
      const note = document.createElement('div');
      note.className = 'nursery-layer__retry';
      note.innerHTML = '<p role="alert"></p><button type="button">重试</button>';
      note.querySelector('p').textContent = message;
      note.querySelector('button').onclick = () => {
        note.remove();
        void retry();
      };
      host.replaceChildren(note);
      note.querySelector('button').focus({ preventScroll: true });
    }

    async function mount() {
      const assets = await prepare();
      if (signal.aborted) return;
      if (!assets) {
        showRetry('生态缸未能载入。', mount);
        return;
      }
      const [scene, { mountNurseryFlow }] = assets;
      const flow = mountNurseryFlow(stage, scene, L, {
        container: host, mode, view, signal,
        onBack() { close(); onBack(); },
        onComplete: mode === 'dormant' ? leave : commit,
      });
      window.addEventListener('resize', flow.resize, { signal });
      // The folio owns its own inert list. Release it underneath an opaque
      // tank, then take ownership of the unlocked chamber controls.
      onReady?.();
      for (const element of stage.children) {
        if (element === host || element.inert) continue;
        covered.push(element);
        element.inert = true;
      }
      stage.setAttribute('data-nursery-covered', '');
      if (!L.reducedMotion) {
        host.animate([{ filter: 'brightness(.8)' }, { filter: 'brightness(1)' }], { duration: 480, easing: 'ease-out' });
      }
    }

    void mount();
  }

  return { open, prepare, close };
}
