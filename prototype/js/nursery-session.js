import { nurseryDirection, sensoryPrompt } from './runtime/game/nursery-memory.js';
import { startNextRun } from './runtime/game/engine-v3.js';
import { compileNurseryConfig } from './runtime/game/nursery.js';

async function firstImpression(config, draft, trace, signal) {
  const { requestModel } = await import('./runtime/llm/providers.js');
  const prompt = sensoryPrompt(draft, trace);
  const response = await requestModel(config, 'gm', {
    system: nurseryDirection + ' 仅返回 JSON 对象，字段为 word、evidence（键名数组）和 trigger。',
    user: JSON.stringify(prompt),
  }, AbortSignal.any([signal, AbortSignal.timeout(12000)]));
  return JSON.parse(response.raw.trim().replace(/^\x60{3}(?:json)?\s*|\x60{3}$/gi, ''));
}

// The folio and the live chamber outlive the tank. Release every temporary
// camera/opacity override together, including on a save-slot change.
async function playShot(signal, compose) {
  const animations = [];
  function cue(element, frames, delay, duration, easing = 'ease-in-out') {
    if (element) animations.push(element.animate(frames, { delay, duration, easing, fill: 'both' }));
  }
  const clear = () => animations.forEach(animation => animation.cancel());
  signal.addEventListener('abort', clear, { once: true });
  try {
    compose(cue);
    await Promise.all(animations.map(animation => animation.finished)).catch(() => {});
  } finally {
    signal.removeEventListener('abort', clear);
    clear();
  }
}

// Move the whole photographic plate about the resting bell. The surface,
// glass, sand and brass then travel with the camera, not with the animal.
function tankCamera(host, scene) {
  const plate = host.querySelector('.nursery__plate');
  const frame = host.getBoundingClientRect();
  const near = plate.querySelector('.nursery__near').getBoundingClientRect();
  const { cx, cy } = scene.anchors.orbCenter;
  const x = (near.left + near.width * cx - frame.left) / frame.width;
  const y = (near.top + near.height * cy - frame.top) / frame.height;
  plate.style.transformOrigin = `${x * 100}% ${y * 100}%`;
  function frameAt(u, v, zoom) {
    return `translate(${(u - x) * 100}%, ${(v - y) * 100}%) scale(${zoom})`;
  }
  return { plate, frame, frameAt };
}

function enterTank(host, scene, summary, stillWater, signal) {
  const { plate, frameAt } = tankCamera(host, scene);
  const room = host.querySelector('.nursery');
  const orb = host.querySelector('.nursery__orb');
  // In 如初 the last exposure already contains a small gel at the window.
  // Match it before pulling back far enough to see the desk and tank rim.
  const match = summary && stillWater;
  const lead = summary ? 420 : 0;
  const travel = summary ? 1550 : 1040;
  if (!summary) host.style.background = 'var(--abyss)';
  return playShot(signal, cue => {
    if (summary) {
      cue(summary.querySelector('.run-folio'), [
        { opacity: 1, translate: '0 0' }, { opacity: 0, translate: '22px 0' },
      ], 0, 460, 'ease-in');
      cue(document.getElementById('endingPlates'), [{ scale: 1 }, { scale: 1.075 }], 0, 1330);
    }
    cue(room, [{ opacity: 0 }, { opacity: 1 }], lead, summary ? 870 : 540);
    cue(plate, [
      { transform: frameAt(.5, .435, match ? 1.52 : 1.34) },
      { transform: 'translate(0%, 0%) scale(1)' },
    ], lead + 120, travel, 'cubic-bezier(.36,0,.21,1)');
    cue(orb, [{ scale: match ? .34 : .66 }, { scale: 1 }], lead + 220, travel - 90);
    for (const control of room.querySelectorAll('.nursery__wing, .nursery__actions, .nursery__return')) {
      cue(control, [{ opacity: 0 }, { opacity: 1 }], lead + travel - 250, 460);
    }
  });
}

function enterChamber(host, scene, stage, rig, signal) {
  const { plate, frame, frameAt } = tankCamera(host, scene);
  const to = rig.getBoundingClientRect();
  const x = (to.left + to.width * .5 - frame.left) / frame.width;
  const y = (to.top + to.height * .31 - frame.top) / frame.height;
  return playShot(signal, cue => {
    // Follow her push through the water, then match the two bells while
    // the live rig is visible but the instruments are still dark.
    for (const mark of plate.querySelectorAll('.nursery__imprint')) {
      cue(mark, [{ opacity: getComputedStyle(mark).opacity }, { opacity: 0 }], 60, 560);
    }
    cue(plate, [
      { transform: 'translate(0%, 0%) scale(1)' },
      { transform: frameAt(x, y, 2.22) },
    ], 250, 1770, 'cubic-bezier(.42,0,.22,1)');
    cue(host, [{ opacity: 1 }, { opacity: 0 }], 1150, 930);
    cue(rig, [
      { transformOrigin: '50% 31%', scale: .9 },
      { transformOrigin: '50% 31%', scale: 1 },
    ], 1240, 1210, 'ease-out');
    for (const layer of stage.querySelectorAll(':scope > .imprint, :scope > .hud')) {
      cue(layer, [{ opacity: 0 }, { opacity: 1 }], 1990, 570);
    }
  });
}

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
    let initialized;
    let attempted = false;
    let flow;
    let scene;
    const reduced = () => L.reducedMotion || stage.hasAttribute('data-reduced-motion');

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
      host.inert = true;
      host.querySelector('.nursery__pending')?.remove();
      await new Promise(requestAnimationFrame);
      if (signal.aborted) return;
      const rig = stage.querySelector('.lutie__rig');
      if (rig && !expected.tank.skipped && !reduced()) {
        flow.depart();
        await enterChamber(host, scene, stage, rig, signal);
      } else {
        await playShot(signal, cue => cue(host, [{ opacity: 1 }, { opacity: 0 }], 0, reduced() ? 140 : 480));
      }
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

    async function commit({ draft, coreIds, trace }) {
      if (signal.aborted || leaving) return;
      const shaped = draft.version === 2;
      if (!game.hosted && shaped && game.config.mode === 'online') {
        initialized ??= firstImpression(game.config, draft, trace, signal).catch(() => undefined);
      }
      const proposal = initialized && await initialized;
      if (signal.aborted || leaving) return;
      const config = compileNurseryConfig(draft, trace, proposal);
      expected = { index: view.runIndex + 1, tank: config.tank, ids: coreIds };
      session.accepts = accepted;
      if (accepted()) return leave();
      if (epoch !== game.sessionEpoch || head !== game.checkpointId) return false;
      if (game.hosted) {
        if (shaped && !attempted) {
          attempted = true;
          const { decorId, version, ...settings } = draft;
          const launch = game.prepareCommand('openNursery', {
            ...settings, trace, decorSlot: view.nurseryDecorIds.indexOf(decorId),
            coreSlots: coreIds.map(id => view.cabinet.findIndex(core => core.id === id)),
          });
          try {
            await launch(signal);
            return accepted() ? leave() : false;
          } catch {
            if (accepted()) return leave();
            if (signal.aborted || epoch !== game.sessionEpoch || head !== game.checkpointId) return false;
          }
        }
        // The fallback shares the original head. A late GM commit invalidates it.
        send ??= game.prepareCommand('nextRun', { coreIds, nursery: draft, ...(shaped && { trace }) });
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
      scene = assets[0];
      const { mountNurseryFlow } = assets[1];
      const arriving = mode === 'ngplus' && !reduced();
      host.inert = arriving;
      flow = mountNurseryFlow(stage, scene, L, {
        container: host, mode, view, signal, arriving,
        onBack() { close(); onBack(); },
        onComplete: mode === 'dormant' ? leave : commit,
      });
      window.addEventListener('resize', flow.resize, { signal });
      if (arriving) {
        const summary = stage.querySelector('#runSummary[open]');
        await enterTank(host, scene, summary, view.finale?.ending?.stage.stageId === 'STILL_WATER', signal);
        if (signal.aborted) return;
        host.inert = false;
        flow.arrive();
      }
      // The folio owns its own inert list. Release it underneath an opaque
      // tank, then take ownership of the unlocked chamber controls.
      onReady?.();
      for (const element of stage.children) {
        if (element === host || element.inert) continue;
        covered.push(element);
        element.inert = true;
      }
      stage.setAttribute('data-nursery-covered', '');
      if (!reduced() && mode === 'dormant') {
        host.animate([{ filter: 'brightness(.8)' }, { filter: 'brightness(1)' }], { duration: 480, easing: 'ease-out' });
      }
    }

    void mount();
  }

  return { open, prepare, close };
}
