import { game } from './runtime/browser/run.js';
import { ROOMS as ROOM_ACCESS, canVisit, capOf, chooseAction, forecast } from './runtime/game/state.js';
import { createInstituteDesk, createOutingPanel } from './outing-panel.js';

/* Where to meet her this quarter.

   Said on the map (map.js) in the map's own words, and with nothing new set
   down inside the model:

     · a zone is chosen by touching it — its floor in the model, or its name.
       The chosen zone's name brightens, a bead of air comes to rest where its
       leader leaves its rule, the small bubble on its mark stays formed, and
       its outline stays faintly lit in the model. One a quarter;
     · on the port's rim, beside the cell the views are chosen in, one drop
       says where that is and what it will cost her, and goes in: the map
       closes and the slice is played there (theatre.js). 01 and 02 are met
       through the window; 03 and 04 are ashore, with nothing between
       (shore.js). The other side opens a route through the lock;
     · what has been brought home lies where it was put down: a small figure
       of light for each of the five ways she can take a thing in (touch ◆,
       light ○, taste △, sound ≈, ether ✦). A thing is named only while its
       zone is looked at or chosen, and its name keeps clear of everything
       else that is printed there;
     · in cycles 07–08 the place draws in. Each zone needs a limit to be
       reached at all; as the limit ebbs (vitals.js) the way out goes first,
       then the living quarters, life support, the observatory, until only
       the pool is left. A zone that has gone is shaded and loses its colour,
       and its name is struck through.

   The workbench supplies the projection. The game state supplies access
   and the forecast printed beside the chosen room.                          */
(function (L) {
  'use strict';

  /* Indices match the workbench. Both living-quarter visits share its fourth floor. */
  const ROOMS = [
    { key: 'pool', where: '01 水域与亲水台' },
    { key: 'office', where: '02 错层观察室' },
    { key: 'support', where: '03 维生与培育区', ashore: true },
    { key: 'living', where: '04 人类生活区 · 客厅', ashore: true },
  ];
  const DINING = { key: 'dining', where: '04 人类生活区 · 餐厨', ashore: true };
  const WALL = 2.4;             // how tall a zone is taken to be when it is shaded, m
  const zoneOf = room => room === 'dining' ? 3 : ROOMS.findIndex(r => r.key === room);
  const GLYPH = {
    touch: '<path d="M0 -6L6 0L0 6L-6 0Z"/>',
    light: '<circle r="4.6"/><circle class="token__dot" r="1.2"/>',
    taste: '<path d="M0 -5.8L5.8 4.4L-5.8 4.4Z"/>',
    sound: '<path d="M-6 -1.6q3 -3.8 6 0t6 0M-6 3.4q3 -3.8 6 0t6 0"/>',
    ether: '<path class="token__fill" d="M0 -7q1 6 7 7q-6 1 -7 7q-1 -6 -7 -7q6 -1 7 -7Z"/>',
  };
  /* Where a name may stand, as the elbow of its hairline from the mark: nearest first. */
  const SPOTS = [[20, -24], [-20, -24], [20, 30], [-20, 30], [38, -52], [-38, -52], [38, 56], [-38, 56], [64, -6], [-64, -6]];

  let stage = null;
  let root = null;              // what this file prints in the model's box
  let model = null;
  let floors = [0, 0, 0, 0];
  let chosen = -1;
  let livingRoom = 'living';
  let livingChoices;
  let season;
  let looked = -1;
  let slice = 0;
  let shut = ROOMS.map(() => false);
  let names = [];               // per zone, what map.js printed for it: its name, its leader, the bubble on its mark
  let leaders = [];
  let pips = [];
  let veils = [];
  let tokens = [];
  let displayedItems;
  let selectedItem = null;
  let outingPanel, instituteDesk;
  let bead = null;
  let go = null;
  let door = null;
  let lookback;
  let cap = null;
  let fixed = [];               // the zones' names as rectangles: they do not move
  let inside = [];              // what map.js names inside the zones: { el, zone, wide }
  const watchers = [];

  const notify = () => { watchers.forEach((fn) => fn()); };

  const fix = (v) => v.toFixed(1);
  const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
  const hits = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

  /* ── What can be reached ──────────────────────────────── */

  function reach() {
    return ROOMS.map(room => !canVisit(game.get(), room.key));
  }

  /** The room to begin from when none has been chosen: the observatory while it can be reached, else the pool. */
  const suggest = () => (shut[1] ? 0 : 1);

  /** The room chosen for this quarter's slice, or null (theatre.js). */
  function picked() {
    if (chosen < 0 || shut[chosen]) return null;
    const room = chosen === 3 && livingRoom === 'dining' ? DINING : ROOMS[chosen];
    return { index: chosen, ...room };
  }

  function stir(el) {
    if (!el) return;
    el.classList.remove('is-stirred');
    void el.offsetWidth;
    el.classList.add('is-stirred');
  }

  /** Choose a zone (−1 for none). One that cannot be reached only stirs. */
  function choose(i, itemId = null) {
    if (i >= 0 && (!ROOMS[i] || shut[i])) {
      stir(names[i]);
      return false;
    }
    chosen = i;
    selectedItem = itemId;
    outingPanel?.close();
    paint();
    if (model) place(model);
    L.Vitals.refresh();           // the forecast on the vein is for the room chosen
    return true;
  }

  /** Go in: the map closes, and the slice is played there — at the window, or through the lock and ashore. */
  function enter() {
    const room = picked();
    if (!room || L.Passage.busy() || !['brief','choose'].includes(game.get().phase)) return;
    const item = selectedItem;
    L.Shore.fromMap(room.ashore ? room.key : '', bead, () => {
      L.Map.close();
      L.Theatre.arm(room.key, item);
    });
  }

  /* ── Print ────────────────────────────────────────────── */

  function showItems(items) {
    if (displayedItems === items) return;
    displayedItems = items;
    for (const old of tokens) { old.mark.remove(); old.lead.remove(); old.label.remove(); }
    tokens = [];
    const lines = root.querySelector('.rooms__lines');
    for (const item of items) {
      const zone = zoneOf(item.room);
      if (zone < 0 || !GLYPH[item.kind]) continue;
      const mark = document.createElement('button');
      mark.type = 'button';
      mark.className = 'token token--' + item.kind;
      mark.dataset.item = item.id;
      mark.setAttribute('aria-label', '带入本季 · ' + item.name);
      mark.innerHTML = `<svg viewBox="-9 -9 18 18" aria-hidden="true">${GLYPH[item.kind]}</svg>`;
      const label = document.createElement('span');
      label.className = 'token__name token__name--' + item.kind;
      label.textContent = item.name;
      const lead = document.createElementNS('http://www.w3.org/2000/svg','path');
      lead.setAttribute('class','token__lead');
      lines.append(lead);
      root.append(mark,label);
      mark.addEventListener('click', () => {
        if (zone === 3) livingRoom = item.room;
        choose(zone, item.id);
      });
      const updateLabel = () => { paint(); place(model); };
      mark.addEventListener('focus', updateLabel);
      mark.addEventListener('blur', updateLabel);
      tokens.push({...item, zone, mark, label, lead, wide:label.offsetWidth, spot:0});
    }
    if (!items.some(item => item.id === selectedItem)) selectedItem = null;
  }

  function build() {
    const plan = L.$('.map__plan');
    const print = L.$('.map__print', plan);
    const { w, h } = L.Map.BOX;

    root = document.createElement('div');
    root.className = 'rooms';
    root.innerHTML =
      ROOMS.map((_, i) => `<div class="rooms__shade" data-zone="${i}"></div><div class="rooms__grey" data-zone="${i}"></div>`).join('') +
      `<svg class="rooms__lines" viewBox="0 0 ${w} ${h}" aria-hidden="true">` +
      ROOMS.map((_, i) => `<polygon class="rooms__edge" data-zone="${i}"/>`).join('') +
      '</svg>' +
      '<i class="rooms__bead"></i>';
    plan.appendChild(root);

    names = ROOMS.map((_, i) => L.$(`.callout[data-zone="${i}"]`, print));
    for (const name of names) {
      name.setAttribute('role', 'button');
      name.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          name.click();
        }
      });
    }
    leaders = ROOMS.map((_, i) => L.$(`.leader[data-zone="${i}"]`, print));
    pips = ROOMS.map((_, i) => L.$(`.map__pip[data-zone="${i}"]`, print));
    veils = ROOMS.map((_, i) => L.$$(`[data-zone="${i}"]`, root));
    bead = L.$('.rooms__bead', root);

    // What the names of things keep clear of, measured once: the zones' names do not move, and neither does what is written in them.
    fixed = names.map((el) => {
      const end = el.classList.contains('callout--end');
      return [el.offsetLeft - (end ? el.offsetWidth : 0) - 12, el.offsetTop - el.offsetHeight - 18, el.offsetWidth + 24, el.offsetHeight + 54];
    });
    inside = L.$$('.map__note', print).map((el) => ({ el, zone: Number(el.dataset.zone), wide: el.offsetWidth }));

    // On the rim, either side of the cell the views are chosen in: the way out, and the drop that goes in.
    const rim = document.createElement('div');
    rim.className = 'rooms-rim';
    rim.innerHTML =
      '<button class="w rooms__door" type="button">' +
      '<span class="rooms__door-name">推门外出<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9L9 3M4.4 3H9V7.6"/></svg></span>' +
      '<span class="rooms__door-sub"></span></button>' +
      '<button type="button" class="w rooms__lookback" hidden>在亲水台提箱回望</button>' +
      '<div class="rooms__living" role="group" aria-label="生活区房间" hidden>' +
      '<button type="button" data-room="living">客厅</button><button type="button" data-room="dining">餐厨</button></div>' +
      '<button class="w room-go glass" type="button" data-glass="roomGo"><span class="room-go__text"></span><span class="room-go__hint"></span></button>';
    L.$('#mapViews').parentElement.appendChild(rim);
    L.Glass.mountAll(rim);
    go = L.$('.room-go', rim);
    door = L.$('.rooms__door', rim);
    lookback = L.$('.rooms__lookback', rim);
    lookback.addEventListener('click', () => {
      const run = game.get();
      if (L.Passage.busy() || run.slice !== 42 || run.caseRecalled || !['brief','choose'].includes(run.phase)) return;
      choose(0);
      L.Shore.fromMap('', lookback, () => {
        L.Map.close();
        L.Theatre.armLookback();
      });
    });
    livingChoices = L.$('.rooms__living', rim);
    for (const button of livingChoices.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        livingRoom = button.dataset.room;
        choose(3);
      });
    }
    L.deepen(go, 0.8);

    go.addEventListener('click', () => {
      go.blur();
      enter();
    });
    outingPanel = createOutingPanel(rim, door, game.get, (dest, mode) => {
      if (L.Passage.busy()) return;
      L.Shore.fromMap('', door, () => {
        L.Map.close();
        L.Theatre.armOuting(dest,mode);
      });
    });

    // One line under the map's title, and only once the place has begun to draw in: how much of it is still hers.
    cap = document.createElement('p');
    cap.className = 'rooms__cap';
    const head = L.$('.map__head');
    head.appendChild(cap);
    instituteDesk = createInstituteDesk(head, () => { if (choose(0)) enter(); });
  }

  /** Which is chosen, which have gone, and what the drop on the rim says. */
  function paint() {
    const run = game.get();
    const target = picked() || ROOMS[suggest()];
    const estimate = forecast(run, target.key);
    season.querySelector('b').textContent = run.seasonBrief.title;
    season.querySelector('.season__slice').textContent = `切面 ${String(run.slice).padStart(2, '0')} / 42`;
    season.querySelector('.season__summary').textContent = run.seasonBrief.summary;
    season.querySelector('.season__forecast').textContent = `${target.where.slice(3)}预估　凝润 ${signed(estimate.hyd)}　压力 ${signed(estimate.press)}`;
    if (!root) return;
    showItems(run.items);
    ROOMS.forEach((_, i) => {
      names[i].setAttribute('aria-pressed', String(i === chosen));
      names[i].setAttribute('aria-disabled', String(shut[i]));
      const need = ROOM_ACCESS[ROOMS[i].key].need;
      const reason = run.vitals.hydCap < need ? `区域已封锁 · 凝润上限至少 ${need}` : '凝润偏低，请先回池休养';
      names[i].title = shut[i] ? reason : '';
      for (const el of [names[i], leaders[i], pips[i]]) {
        el.classList.toggle('is-chosen', i === chosen);
        el.classList.toggle('is-shut', shut[i]);
      }
      veils[i].forEach((el) => el.classList.toggle('is-shut', shut[i]));
    });
    L.Map.keep(chosen);
    bead.classList.toggle('is-on', chosen >= 0);
    tokens.forEach((t) => {
      const far = shut[t.zone];
      const shown = !far && (t.zone === looked || t.zone === chosen || t.mark === document.activeElement);
      t.mark.classList.toggle('is-far', far);
      t.mark.setAttribute('aria-pressed', String(t.id === selectedItem));
      t.mark.disabled = far || !['brief','choose'].includes(run.phase);
      t.label.classList.toggle('is-shown', shown);
      t.lead.classList.toggle('is-shown', shown);
    });

    const room = picked();
    const selecting = ['brief', 'choose'].includes(run.phase);
    go.classList.toggle('is-shown', !!room && selecting);
    go.disabled = !room || !selecting;
    livingChoices.hidden = chosen !== 3 || !selecting;
    for (const button of livingChoices.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.room === livingRoom));
    }
    if (room && selecting) {
      const item = run.items.find(i => i.id === selectedItem);
      L.$('.room-go__text', go).textContent = item ? `携${item.name}进入${room.where.slice(3)}` : `进入 ${room.where}`;
      go.title = L.$('.room-go__text', go).textContent;
      L.$('.room-go__hint', go).textContent = `凝润 ${signed(estimate.hyd)} · 压力 ${signed(estimate.press)}`;
    }

    outingPanel.render(run);
    instituteDesk(run);

    lookback.hidden = run.slice !== 42 || !!run.caseRecalled || !selecting;
    const open = ROOMS.filter((_, i) => !shut[i]).map((r) => r.where.slice(0, 2));
    const nextCap = capOf(run.slice + 1);
    const nextClosed = ROOMS.find(r => ROOM_ACCESS[r.key].need > nextCap && ROOM_ACCESS[r.key].need <= run.vitals.hydCap);
    const nextDoorCloses = run.vitals.hydCap === 100 && nextCap < 100;
    cap.textContent = [
      open.length === 1 ? '仅余 01 水池' : '可活动 ' + open.join(' · '),
      `凝润 / 压力上限 ${run.vitals.hydCap} / ${run.vitals.pressCap}`,
      nextDoorCloses ? '下季舱门封闭' : nextClosed ? `下季封锁 ${nextClosed.where.split(' · ')[0]}` : '',
    ].filter(Boolean).join('　·　');
    cap.classList.toggle('is-drawn-in', nextDoorCloses || run.cycle >= 7 || open.length < ROOMS.length);
    stage.toggleAttribute('data-drawn-in', run.cycle >= 7 || open.length < ROOMS.length);
    notify();
  }

  /* ── Placing ──────────────────────────────────────────── */

  /** The outline of a set of points on the canvas (Andrew's monotone chain). */
  function hull(points) {
    const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = (list) => {
      const out = [];
      for (const q of list) {
        while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
        out.push(q);
      }
      out.pop();
      return out;
    };
    return half(p).concat(half(p.reverse()));
  }

  function place(m) {
    if (!root) return;
    const { w, h } = L.Map.BOX;

    // A zone that has gone is shaded as a whole: its floor, and the height of what stands on it.
    ROOMS.forEach((_, i) => {
      if (!shut[i]) return;
      const [x0, z0, x1, z1] = m.rooms[i].bounds;
      const corners = [];
      for (const y of [floors[i], floors[i] + WALL]) {
        for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) corners.push(m.project(x, y, z));
      }
      const outline = hull(corners);
      const clip = `polygon(${outline.map((p) => `${fix(p[0])}px ${fix(p[1])}px`).join(',')})`;
      const [shade, grey, edge] = veils[i];
      shade.style.clipPath = clip;
      grey.style.clipPath = clip;
      edge.setAttribute('points', outline.map((p) => `${fix(p[0])},${fix(p[1])}`).join(' '));
    });

    // The bead rests where the chosen zone's leader leaves its rule.
    if (chosen >= 0) {
      const [x, y] = L.Map.ZONES[chosen].from;
      bead.style.translate = `${x}px ${y}px`;
    }

    // The things: a mark each, always; a name only for those in the zone looked at or chosen.
    const points = tokens.map((t) => m.project(t.at[0], floors[t.zone] + t.at[1], t.at[2]));
    const taken = fixed.slice();
    points.forEach((p) => taken.push([p[0] - 11, p[1] - 11, 22, 22]));
    for (const note of inside) {
      if (note.zone !== looked) continue;
      const x = parseFloat(note.el.style.left);
      const y = parseFloat(note.el.style.top);
      taken.push([x - note.wide / 2 - 4, y - 13, note.wide + 8, 26]);
    }
    if (chosen >= 0) taken.push([parseFloat(pips[chosen].style.left) - 4, parseFloat(pips[chosen].style.top) - 4, 48, 48]);

    tokens.forEach((t, i) => {
      const [x, y] = points[i];
      t.mark.style.left = `${fix(x)}px`;
      t.mark.style.top = `${fix(y)}px`;
      if (!t.label.classList.contains('is-shown')) return;
      // Its name keeps the place it has while that place is free, and otherwise takes the nearest that is.
      const box = (spot) => {
        const ex = x + spot[0];
        const ey = y + spot[1];
        return spot[0] > 0 ? [ex, ey - 22, t.wide + 8, 26] : [ex - t.wide - 8, ey - 22, t.wide + 8, 26];
      };
      const free = (spot) => {
        const r = box(spot);
        return r[0] > 16 && r[1] > 16 && r[0] + r[2] < w - 16 && r[1] + r[3] < h - 16 && !taken.some((other) => hits(r, other));
      };
      if (!free(SPOTS[t.spot])) {
        const next = SPOTS.findIndex(free);
        if (next >= 0) t.spot = next;
      }
      const spot = SPOTS[t.spot];
      const ex = x + spot[0];
      const ey = y + spot[1];
      const right = spot[0] > 0;
      t.label.style.left = `${fix(right ? ex + 4 : ex - t.wide - 4)}px`;
      t.label.style.top = `${fix(ey - 20)}px`;
      t.lead.setAttribute('d', `M${fix(x + (right ? 5 : -5))} ${fix(y + (spot[1] < 0 ? -5 : 5))}L${fix(ex)} ${fix(ey)}H${fix(right ? ex + t.wide + 6 : ex - t.wide - 6)}`);
      taken.push(box(spot));
    });
  }

  /* ── Following the slice ──────────────────────────────── */

  /** Her limits or the quarter have changed: what can be reached may have. */
  function update(now) {
    shut = reach();
    const turned = now.slice !== slice;
    if (turned) { livingRoom = 'living'; selectedItem = null; }
    slice = now.slice;
    // A new quarter is chosen afresh; a room that has gone cannot stay chosen.
    if (turned || (chosen >= 0 && shut[chosen])) chosen = L.store.get('mode') === 'map' ? suggest() : -1;
    paint();
    if (model && root) place(model);
  }

  function init(stageEl) {
    stage = stageEl;
    season = document.createElement('section');
    season.className = 'season-brief';
    season.setAttribute('aria-label', '当季外部简报');
    season.innerHTML = '<header><b></b><span class="season__slice"></span></header><p class="season__summary"></p><p class="season__forecast"></p>';
    L.$('#airNote').after(season);
    slice = L.Vitals.get().slice;
    shut = reach();

    L.Map.onPlace((m) => {
      if (!root) {
        model = m;
        floors = [m.metrics.water, m.metrics.office, 0, 0];
        build();
        paint();
      }
      place(m);
    });
    L.Map.onLook((zone) => {
      looked = zone;
      if (!root) return;
      paint();
      place(model);
    });
    // A touch on a zone chooses it (and, as before, brings it closer).
    L.Map.onTouch((zone) => {
      if (root) choose(zone);
    });
    L.Vitals.on(update);
    // The map opens on a suggestion, so the way in is never further than one touch.
    L.store.on('mode', (mode) => {
      if (mode === 'map') {
        if (chosen < 0) chosen = suggest();
        if (game.get().phase === 'brief') game.update(chooseAction);
      } else outingPanel?.close();
      L.Vitals.refresh();         // which comes back here (update), and repaints
    }, true);
    paint();
  }

  /** Switch Zone 04 between living room and dining room. */
  function setLiving(roomKey) {
    if (roomKey !== 'living' && roomKey !== 'dining') return;
    livingRoom = roomKey;
    choose(3, selectedItem);
  }

  /** Toggle or choose a carried sensorial relic placed in a room. */
  function selectItem(itemId) {
    if (!itemId || selectedItem === itemId) {
      selectedItem = null;
      paint();
      return;
    }
    const item = game.get().items.find((i) => i.id === itemId);
    if (!item) return;
    const z = zoneOf(item.room);
    if (z === 3) livingRoom = item.room;
    choose(z, item.id);
  }

  /** Depart through the lock on an outing (solo or carry). */
  function departOuting(dest, mode) {
    if (L.Passage.busy()) return;
    L.Shore.fromMap('', door || null, () => {
      L.Map.close();
      L.Theatre.armOuting(dest, mode);
    });
  }

  /** Slice 42 special lookback action at the waterfront deck. */
  function triggerLookback() {
    const run = game.get();
    if (L.Passage.busy() || run.slice !== 42 || run.caseRecalled || !['brief', 'choose'].includes(run.phase)) return;
    choose(0);
    L.Shore.fromMap('', lookback || null, () => {
      L.Map.close();
      L.Theatre.armLookback();
    });
  }

  /** Receive institute visitors at the waterfront deck. */
  function receiveInstitute() {
    if (choose(0)) enter();
  }

  L.Rooms = {
    init,
    ROOMS,
    zoneOf,
    chosen: picked,
    choose,
    enter,
    setLiving,
    selectedItem: () => selectedItem,
    selectItem,
    departOuting,
    lookback: triggerLookback,
    receiveInstitute,
    onChange: (fn) => { watchers.push(fn); },
    /** Which rooms cannot be reached now, in ROOMS' order. */
    shut: () => shut.slice(),
  };
})(window.Lutie);
