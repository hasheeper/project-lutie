import { knock } from './runtime/game/observation.js';
import { installChamber } from './chamber-parallax.js';
import { sceneArt } from './scene-backgrounds.js';
import { fitStage, STAGE_WIDTH as WIDTH, STAGE_HEIGHT as HEIGHT } from './stage-layout.js';

/* Boot: fit the stage, build the port, start the loop, route input. */
export function startStage(L, consoleSignals, { deferLoop = false } = {}) {
  const stage = L.$('#stage');
  const hull = L.$('#hull');
  const lamps = L.$('#lamps');
  const pane = L.$('.pane');
  const bevel = L.$('.bevel');
  const taps = L.$('.taps');
  const scene = L.$('.scene', stage);
  const still = L.$('.scene__bg', scene);
  if (!still.hasAttribute('src')) still.src = sceneArt.pool;
  const shore = L.$('.shore', stage);
  const portrait = L.$('.lutie', stage);
  const camera = scene.parentElement;
  const layers = L.$$('[data-depth]').map(el => ({ el, depth: Number(el.dataset.depth), inChamber: camera.contains(el) }));
  const chamber = installChamber(stage, L);

  let width = 0;        // stage width the canvases are sized for
  let built = 0;        // stage width the port was last drawn for
  let scale = 1;
  let settle = 0;
  let suspended = false;

  /* ── Layout ───────────────────────────────────────────── */

  /**
   * Fit the stage to the window. Scaling is immediate; redrawing the port for
   * a new width costs a few tens of milliseconds, so while the window is
   * being dragged it waits until the size has settled.
   */
  function layout(settled) {
    const w = WIDTH;
    scale = fitStage(stage);
    if (stage.dataset.route === 'title') return;
    chamber.resize();

    clearTimeout(settle);
    if (w !== built) {
      if (settled) {
        const port = L.Frame.build(hull, lamps, w, HEIGHT);
        pane.style.clipPath = `path('${port.glass}')`;
        bevel.style.clipPath = `path(evenodd, '${port.bevel}')`;
        L.Hud.attach(port);
        L.System?.attach(port);
        L.Map.fit(port);
        L.Web.fit(port);
        L.Console?.fit(port);
        built = w;
      } else {
        settle = setTimeout(() => layout(true), 140);
      }
    }
    L.Water.resize(w, HEIGHT, scale);
    L.Crystal.resize(scale);
    L.Sense.resize(w, HEIGHT, scale);
    L.Map.resize(w, HEIGHT, scale);
    L.Web.resize(w, HEIGHT, scale);
    width = w;
  }

  /* ── Pointer ──────────────────────────────────────────── */

  const aim = { x: 0, y: 0 };      // where the eye is drawn, −1‥1
  const eye = { x: 0, y: 0 };      // where it has eased to
  const roomEye = { x: 0, y: 0 };

  function toStage(e) {
    const box = stage.getBoundingClientRect();
    return { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale };
  }

  window.addEventListener('pointermove', (e) => {
    if (stage.dataset.route === 'title' || stage.dataset.routing) return;
    const p = toStage(e);
    L.pointer = p;
    aim.x = L.clamp((p.x / width) * 2 - 1, -1, 1);
    aim.y = L.clamp((p.y / HEIGHT) * 2 - 1, -1, 1);
  });

  // Parallax, measured against the pod (which is fixed to the eye): what lies
  // beyond the pane lags behind the pointer, the further the more; the
  // instruments, in front of the hull, lead it.
  L.loop.add((t, dt) => {
    if (L.reducedMotion || stage.hasAttribute('data-nursery-covered')) return;
    const k = Math.min(1, dt * 3);
    eye.x += (aim.x - eye.x) * k;
    eye.y += (aim.y - eye.y) * k;
    const gain = L.store.get('parallax');
    const observing = stage.dataset.mode === 'observe';
    const roomEase = observing ? k : 1 - Math.exp(-dt * 10);
    roomEye.x += ((observing ? aim.x * gain : 0) - roomEye.x) * roomEase;
    roomEye.y += ((observing ? aim.y * gain : 0) - roomEye.y) * roomEase;
    chamber.draw(t, dt, roomEye.x, roomEye.y);
    for (const { el, depth, inChamber } of layers) {
      if (el === portrait && chamber.active) continue;
      if (el === scene && chamber.active) {
        if (el.style.transform) el.style.transform = '';
        continue;
      }
      const x = inChamber ? roomEye.x : eye.x * gain;
      const y = inChamber ? roomEye.y : eye.y * gain;
      el.style.transform = `translate3d(${(x * depth).toFixed(2)}px, ${(y * depth * 0.6).toFixed(2)}px, 0)`;
    }
  });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', () => {
    if (motion.matches) {
      eye.x = eye.y = 0;
      roomEye.x = roomEye.y = 0;
      for (const { el } of layers) el.style.transform = '';
    }
  });

  // A knock on the glass. Not while the pane is the map: she is not behind it then, and it is the model being touched.
  // Nor while it is the concept web, where a touch draws threads. The first knock she hears is noted there: a beat.
  stage.addEventListener('pointerdown', (e) => {
    if (stage.dataset.route === 'title' || stage.dataset.routing || stage.hasAttribute('data-opening') || stage.hasAttribute('data-memory-replay')
        || stage.dataset.title === 'open' || stage.dataset.title === 'leaving') return;
    const reaction = knock(L.store.get('mode'), !!e.target.closest('.w'));
    if (!reaction) return;
    const rigTouch = L.beginRigTouch?.(e);
    if (stage.dataset.place === 'shore') {
      if (rigTouch === 'tap') L.tapRig?.(e);
      return;
    }
    if (!e.button && e.isPrimary) L.Audio?.paneContact(rigTouch === 'pat_bell' || rigTouch === 'poke_cheek');
    if (rigTouch === 'pat_bell' || rigTouch === 'poke_cheek') return;
    if (!rigTouch && !e.button && e.isPrimary) L.onNurseryGlass?.(e);
    L.Web.light(reaction.discovery);
    const p = toStage(e);
    const tap = document.createElement('div');
    tap.className = 'tap';
    tap.style.left = `${p.x}px`;
    tap.style.top = `${p.y}px`;
    tap.innerHTML = '<i></i><i></i><i></i>';
    tap.lastChild.addEventListener('animationend', () => tap.remove());
    taps.appendChild(tap);
    if (!L.beginRigTouch || rigTouch === 'tap') L.tapRig?.(e);
  });

  window.addEventListener('keydown', (e) => {
    // While the pane is the system sheet or the map, Escape closes that (system.js, map.js) and the view stays human.
    if (stage.dataset.route === 'title' || stage.dataset.routing || stage.hasAttribute('data-opening') || L.store.get('mode') !== 'observe' || stage.hasAttribute('data-memory-replay')) return;
    if ((e.key === 'v' || e.key === 'V') && !e.defaultPrevented && !e.repeat && !e.isComposing &&
        !e.metaKey && !e.ctrlKey && !e.altKey && !stage.hasAttribute('data-modal') && stage.dataset.place !== 'shore') {
      const target = e.composedPath()[0];
      if (target instanceof Element && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return;
      L.Sense.toggle();
    }
    if (e.key === 'Escape') L.store.set('view', 'human');
  });

  /* ── Start ────────────────────────────────────────────── */

  L.Water.init(L.$('.caustics'), L.$('.motes'));
  L.Sense.init(stage);
  L.Hud.init(stage);
  L.System?.init?.(stage);
  L.Map.init(stage);
  L.Web.init(stage);
  L.Console?.init(stage, consoleSignals);
  layout(true);
  window.addEventListener('resize', () => layout(false));
  if (!deferLoop) L.loop.start();
  return {
    suspend() { suspended = true; L.loop.pause(); },
    resume() {
      if (suspended) layout(true);
      suspended = false;
      L.loop.start();
    },
  };
}
