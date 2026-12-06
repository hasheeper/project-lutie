import { hydBand, hydLabels, pressBand, pressLabels } from './runtime/game/readings.js';
import { sceneArt } from './scene-backgrounds.js';

/* Ashore: the other place a slice can be played in.

   At the window she is in the pool and Yuma is behind a port, and everything
   on the screen is made of that (the hull, the pane, the vesicles). In a room
   ashore they are in the same air, and none of it is drawn (shore.css). This
   file is the lock between the two, and the little there is to read ashore.

     L.Shore.go('living' | 'dining' | 'support')   through the lock, into that room
     L.Shore.leave()                    and back to the window
     L.Shore.setArt('living', url)      put a drawn room in the stand-in's place

   A room is asked for by rooms.js (the map's choice) and theatre.js (the
   play), never by the hand directly. `instant` skips the lock's dark, for
   the prototype's switch.                                                    */
(function (L) {
  'use strict';

  const ROOMS = {
    office: '02 错层观察室',
    living: '04 人类生活区 · 客厅',
    dining: '04 人类生活区 · 餐厨',
    support: '03 维生与培育区',
  };
  /* Drawn rooms, by key: a path or address. */
  const ART = {
    office: sceneArt.office,
    living: '../references/game-hud/shore-living.png',
    dining: '../references/game-hud/shore-dining.png',
    support: '../references/game-hud/shore-support.png',
  };
  let stage = null;
  let artEl = null;
  let slotEl = null;
  let damp = null;
  let place = '';               // '' at the window, else the room's key
  let preparedArt;
  const watchers = [];

  function showArt(art) {
    stage.toggleAttribute('data-art', !!art);
    artEl.style.backgroundImage = art ? `url("${art}")` : '';
  }

  /** Apply the room at the midpoint of a crossing, or immediately for direct previews. */
  function set(key) {
    place = key;
    // 02 is filmed from the empty terminal. Its plate is shared by the scene and the replay.
    stage.querySelector('.lutie').hidden = key === 'office';
    stage.dataset.place = key ? 'shore' : 'window';
    if (key) stage.dataset.room = key;
    else delete stage.dataset.room;
    const art = ART[key];
    showArt(preparedArt?.failed && preparedArt.src === art ? '' : art);
    slotEl.textContent = key ? `室内背景占位 · ${ROOMS[key]} · 待换手绘` : '';
    if (key) L.store.set('view', 'human');        // her way of sensing is something the port's crystal shows; there is none here
    L.$('.damp__room', damp).textContent = ROOMS[key] || '';
    paint(L.Vitals.get());
    watchers.forEach((fn) => fn(place));
  }

  function prepare(key) {
    const art = ART[key];
    if (!art) return Promise.resolve();
    if (preparedArt?.src === art && !preparedArt.failed) return preparedArt.ready;
    const image = new Image();
    image.src = art;
    const entry = { src: art, image, failed: false };
    entry.ready = image.decode().catch(() => {
      entry.failed = true;
      if (place === key && ART[key] === art && preparedArt === entry) showArt('');
    });
    preparedArt = entry;
    return entry.ready;
  }

  function travel(key, then, { instant = false, map = false, origin } = {}) {
    if (key && !Object.hasOwn(ROOMS, key)) return;
    if (!map && key === place && !L.Passage.busy()) {
      then?.();
      return;
    }
    const kind = map ? 'map' : !key ? 'dive' : place ? 'room' : 'surface';
    L.Passage.cross(kind, () => {
      if (place !== key) set(key);
      then?.();
    }, { instant, room: key, origin, ready: instant ? undefined : prepare(key) });
  }

  /* ── What she has left ────────────────────────────────── */

  function build() {
    damp = L.$('#damp');
    damp.innerHTML =
      '<span class="damp__room"></span>' +
      '<span class="damp__read"><span>凝润</span><span class="damp__line" aria-hidden="true"><i class="damp__all"></i><i class="damp__cap"></i><i class="damp__now"></i><i class="damp__ghost"></i></span></span>' +
      '<span class="damp__read damp__read--press"><i class="damp__ember" aria-hidden="true"></i><span class="damp__mind"></span></span>';
  }
  function paint(now) {
    if (!damp) return;
    const hyd = hydBand(now), press = pressBand(now);
    damp.dataset.hyd = hyd;
    damp.dataset.press = press;
    L.$('.damp__read',damp).setAttribute('aria-label','凝润 · '+hydLabels[hyd]);
    L.$('.damp__mind',damp).textContent = '心绪 · '+pressLabels[press];
    stage.style.setProperty('--damp', now.hyd / 100);
    stage.style.setProperty('--cap', now.hydCap / 100);
  }
  function preview(target) {
    if (!damp) return;
    damp.toggleAttribute('data-preview', !!target);
    if (target) {
      damp.style.setProperty('--ghost', target.hydAt / 100);
      damp.style.setProperty('--ghost-press', target.pressAt / L.Vitals.get().pressCap);
    }
  }

  function init(stageEl) {
    stage = stageEl;
    artEl = L.$('.shore__art', stage);
    slotEl = L.$('.shore__slot', stage);
    build();
    L.Vitals.readings(L.Vitals.get());
    set('');
    L.Vitals.on(paint);
    // The pane's other uses belong to the window. Asked for from a room ashore, the slice is put down first.
    L.store.on('mode', (mode) => {
      if (mode !== 'observe' && place) set('');
      if (mode === 'observe') L.Theatre?.restorePlace();
    }, true);
  }

  function restore(key) {
    const room = Object.hasOwn(ROOMS, key) ? key : '';
    if (place !== room) set(room);
  }

  L.Shore = {
    init, preview, prepare,
    register(key, name, art) { ROOMS[key] = name; ART[key] = art; },
    restore,
    go: (key, instant, then) => { if (key) travel(key, then, { instant }); },
    leave: (instant, then) => travel('', then, { instant }),
    fromMap: (key, origin, then) => travel(key, then, { map: true, origin }),
    ROOMS,
    /** '' at the window, else the key of the room she is in. */
    place: () => place,
    /** Put a drawn room in the stand-in's place: setArt('living', 'img/living.png'). An empty address takes it out again. */
    setArt(key, url) {
      if (!(key in ART)) return;
      ART[key] = url || '';
      if (place === key) set(key);
    },
    /** Be told whenever the place changes. */
    on(fn) {
      watchers.push(fn);
      return () => {
        const index = watchers.indexOf(fn);
        if (index >= 0) watchers.splice(index, 1);
      };
    },
  };
})(window.Lutie);
