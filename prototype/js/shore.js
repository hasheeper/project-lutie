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
    living: '04 人类生活区 · 客厅',
    dining: '04 人类生活区 · 餐厨',
    support: '03 维生与培育区',
  };
  /* Drawn rooms, by key: a path or address. */
  const ART = {
    living: '../references/game-hud/shore-living.png',
    dining: '../references/game-hud/shore-dining.png',
    support: '../references/game-hud/shore-support.png',
  };
  let stage = null;
  let artEl = null;
  let slotEl = null;
  let damp = null;
  let place = '';               // '' at the window, else the room's key
  const watchers = [];

  /** Apply the room at the midpoint of a crossing, or immediately for direct previews. */
  function set(key) {
    place = key;
    stage.dataset.place = key ? 'shore' : 'window';
    if (key) stage.dataset.room = key;
    else delete stage.dataset.room;
    const art = key && ART[key];
    stage.toggleAttribute('data-art', !!art);
    artEl.style.backgroundImage = art ? `url("${art}")` : '';
    slotEl.textContent = key ? `室内背景占位 · ${ROOMS[key]} · 待换手绘` : '';
    if (key) L.store.set('view', 'human');        // her way of sensing is something the port's crystal shows; there is none here
    L.$('.damp__room', damp).textContent = ROOMS[key] || '';
    paint(L.Vitals.get());
    watchers.forEach((fn) => fn(place));
  }

  function travel(key, then, { instant = false, map = false, origin } = {}) {
    if (key && !Object.hasOwn(ROOMS, key)) return;
    if (!map && key === place && !L.Passage.busy()) {
      then?.();
      return;
    }
    if (key && ART[key] && !instant) {
      const background = new Image();
      background.src = ART[key];
    }
    const kind = map ? 'map' : !key ? 'dive' : place ? 'room' : 'surface';
    L.Passage.cross(kind, () => {
      if (place !== key) set(key);
      then?.();
    }, { instant, room: key, origin });
  }

  /* ── What she has left ────────────────────────────────── */

  function build() {
    damp = L.$('#damp');
    damp.innerHTML =
      '<span class="damp__room"></span>' +
      '<span class="damp__read"><span>凝润</span><output class="num" data-k="hyd"></output><span data-k="hydCap"></span></span>' +
      '<span class="damp__line"><i class="damp__all"></i><i class="damp__cap"></i><i class="damp__now"></i></span>' +
      '<span class="damp__read damp__read--press"><span>压力</span><output class="num" data-k="press"></output><span data-k="pressCap"></span></span>';
  }

  function paint(now) {
    if (!damp) return;
    const put = (k, text) => {
      L.$(`[data-k="${k}"]`, damp).textContent = text;
    };
    put('hyd', Math.round(now.hyd));
    put('hydCap', `/ ${now.hydCap}`);
    put('press', Math.round(now.press));
    put('pressCap', `/ ${now.pressCap}`);
    L.$('.damp__read', damp).classList.toggle('is-warn', now.hyd <= L.Vitals.LOW);
    // The line under her and the water on the table are the same reading.
    stage.style.setProperty('--damp', (L.clamp(now.hyd, 0, 100) / 100).toFixed(3));
    stage.style.setProperty('--cap', (now.hydCap / 100).toFixed(3));
  }

  function init(stageEl) {
    stage = stageEl;
    artEl = L.$('.shore__art', stage);
    slotEl = L.$('.shore__slot', stage);
    build();
    set('');
    L.Vitals.on(paint);
    // The pane's other uses belong to the window. Asked for from a room ashore, the slice is put down first.
    L.store.on('mode', (mode) => {
      if (mode !== 'observe' && place) set('');
      if (mode === 'observe') L.Theatre?.restorePlace();
    }, true);
  }

  L.Shore = {
    init,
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
    on: (fn) => watchers.push(fn),
  };
})(window.Lutie);
