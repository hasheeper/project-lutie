import { game } from './runtime/browser/run.js';
import { changeVitals, finishWebStep, forecast as predict, previewSlice, selectAir } from './runtime/game/state.js';

(function (L) {
  'use strict';

  const FLOOR = 25;
  const LADDER = [25, 40, 55, 70, 85, 100];
  const LOW = 20;
  const STAGES = ['LARVA', 'MIMICRY', 'SAPIENT', 'SAPIENT', 'SAPIENT', 'SAPIENT', 'SAPIENT', 'RETURN'];
  const AIRS = [
    { key: 'still', name: '静水恒温', note: '池内回复最强 · 岸上极干 · 压力 −30' },
    { key: 'mist', name: '漫雾同居', note: '全屋加湿 · 岸上消耗减半 · 压力 +10' },
    { key: 'tide', name: '以太潮汐', note: '连线灵感 +1 · 星蕾充能 ×2 · 压力 +25' },
  ];

  function get() {
    const run = game.get();
    return { ...run.vitals, slice: run.slice, slices: 42, cycle: run.cycle,
      base: run.vitals.basePress, air: run.air };
  }

  // Last rendered readings and the easing targets. Only the game owns their values.
  let state = get();
  const shown = { hyd: state.hyd, hydCap: state.hydCap, press: state.press, pressCap: state.pressCap };
  const EASE = [['hyd', 2.8], ['press', 2.8], ['hydCap', 1.5], ['pressCap', 1.5]];   // the water leaves before the gate closes

  /* The lens glass.js gives a body lifts what is behind it by a twelfth, which is
     right for a drop over dark water and wrong for a cell with print in it over
     bright reef. For glass that carries words, turn that down instead: `root`'s
     glass bodies keep their refraction and lose the lift. */
  L.deepen = function (root, level = 0.76) {
    L.$$('.glass__body', root).forEach((body) => {
      const lens = body.style.backdropFilter || body.style.webkitBackdropFilter;
      if (!lens) return;
      const deep = lens.replace(/brightness\([^)]*\)/, `brightness(${level})`);
      body.style.backdropFilter = deep;
      body.style.webkitBackdropFilter = deep;
    });
  };

  const f2 = (n) => Math.round(n * 100) / 100;

  let stage = null;
  let lobes = null;
  let vein = null;
  let plan = null;            // where this slice will leave both readings, while it has not begun
  let dirty = true;
  const etch = {};
  const ring = {};
  const read = {};
  const watchers = [];

  /* ── The vein's scale ─────────────────────────────────── */

  const RAIL = 3;             // the rail stands this far off the channel's wall
  const OUT = -1;             // on the vein's outer side, toward the vesicle's skin; the figures are on the other

  /** The vein as liquid.js fills it: from the tip of the tail up. */
  function track() {
    const line = L.Shapes.vein.parts[0].spine.slice().reverse();
    const cum = [0];
    for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const length = cum[cum.length - 1];

    function point(s) {
      s = L.clamp(s, 0, length);
      let i = 1;
      while (i < cum.length - 1 && cum[i] < s) i++;
      const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return {
        x: L.lerp(line[i - 1][0], line[i][0], t),
        y: L.lerp(line[i - 1][1], line[i][1], t),
        r: L.lerp(line[i - 1][2], line[i][2], t),
      };
    }

    return {
      length,
      /** How far up the vein the water stands at a reading of `v` (as liquid.js has it). */
      level: (v) => (0.05 + (0.9 * v) / 100) * length,
      /** The point `s` px up the vein, its radius there, and the way across it into the vesicle. */
      at(s) {
        const p = point(s);
        const a = point(s - 4);
        const b = point(s + 4);
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        p.nx = (b.y - a.y) / l;
        p.ny = -(b.x - a.x) / l;
        return p;
      },
    };
  }

  function buildVein() {
    vein = track();
    const svg = L.$('#veinEtch');
    svg.innerHTML =
      '<path class="vein__lost"/><path class="vein__rail"/><path class="vein__ghost"/><path class="vein__ticks"/>' +
      '<path class="vein__frost"/><path class="vein__next"/><path class="vein__jaw"/>';
    etch.svg = svg;
    for (const name of ['lost', 'rail', 'ghost', 'ticks', 'frost', 'next', 'jaw']) etch[name] = L.$(`.vein__${name}`, svg);
  }

  /** A mark across the vein at `s`, from `a` to `b` px off its wall; `side` 1 is into the vesicle, -1 out of it. */
  function rung(s, side, a, b) {
    const p = vein.at(s);
    return (
      `M${f2(p.x + side * p.nx * (p.r + a))} ${f2(p.y + side * p.ny * (p.r + a))}` +
      `L${f2(p.x + side * p.nx * (p.r + b))} ${f2(p.y + side * p.ny * (p.r + b))}`
    );
  }

  function rail(from, to) {
    if (to - from < 0.5) return '';
    const steps = Math.max(2, Math.ceil((to - from) / 6));
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const p = vein.at(L.lerp(from, to, i / steps));
      d += `${i ? 'L' : 'M'}${f2(p.x + OUT * p.nx * (p.r + RAIL))} ${f2(p.y + OUT * p.ny * (p.r + RAIL))}`;
    }
    return d;
  }

  function drawVein() {
    const cap = shown.hydCap;
    const zero = vein.level(0);
    const gate = vein.level(cap);
    const full = vein.level(100);

    etch.rail.setAttribute('d', rail(zero, gate));
    etch.lost.setAttribute('d', rail(gate, full));

    let kept = rung(zero, OUT, RAIL, RAIL + 5);
    let gone = '';
    for (const step of LADDER) {
      const d = rung(vein.level(step), OUT, RAIL, RAIL + 3.2);
      if (step <= cap + 0.5) kept += d;
      else gone += d;
    }
    etch.ticks.setAttribute('d', kept);
    etch.ghost.setAttribute('d', gone);

    // Dry glass past the gate: fine strokes across the channel, a little aslant.
    let frost = '';
    for (let s = gate + 4; s < full; s += 4.6) {
      const p = vein.at(s);
      const h = Math.max(1.5, p.r - 3);
      const tx = -p.ny * 1.8;
      const ty = p.nx * 1.8;
      frost += `M${f2(p.x + p.nx * h + tx)} ${f2(p.y + p.ny * h + ty)}L${f2(p.x - p.nx * h - tx)} ${f2(p.y - p.ny * h - ty)}`;
    }
    etch.frost.setAttribute('d', frost);

    // The gate: across the channel, and out past the rail.
    const j = vein.at(gate);
    etch.jaw.setAttribute(
      'd',
      `M${f2(j.x + j.nx * (j.r + 2.5))} ${f2(j.y + j.ny * (j.r + 2.5))}L${f2(j.x + OUT * j.nx * (j.r + RAIL + 6))} ${f2(j.y + OUT * j.ny * (j.r + RAIL + 6))}`
    );

    // Where this slice will leave the water: a mint mark on the vein's inner side.
    etch.next.setAttribute('d', plan ? rung(vein.level(plan.hydAt), 1, 1.5, 6) : '');
  }

  /* ── The pressure ring ────────────────────────────────── */

  /* An organ of the vesicle, no bigger than the drop drawn above it: the
     track is as long as her limit, its first stretch is what the nodes she
     keeps cost her at rest, and the bright stretch is the rest of the load. */
  const RING = { cx: 10, cy: 10, r: 7.4, from: 135, sweep: 270 };

  function polar(r, v) {
    const a = ((RING.from + (RING.sweep * v) / 100) * Math.PI) / 180;
    return [RING.cx + r * Math.cos(a), RING.cy + r * Math.sin(a)];
  }

  function arc(r, from, to) {
    if (to - from < 0.05) return '';
    const [x0, y0] = polar(r, from);
    const [x1, y1] = polar(r, to);
    const large = ((to - from) * RING.sweep) / 100 > 180 ? 1 : 0;
    return `M${f2(x0)} ${f2(y0)}A${r} ${r} 0 ${large} 1 ${f2(x1)} ${f2(y1)}`;
  }

  function buildRing() {
    const svg = L.$('#pressRing');
    svg.innerHTML =
      '<path class="ring__lost"/><path class="ring__cap"/><path class="ring__base"/><path class="ring__value"/><path class="ring__jaw"/>' +
      `<circle class="ring__core" cx="${RING.cx}" cy="${RING.cy}" r="1.6"/>`;
    ring.svg = svg;
    for (const name of ['lost', 'cap', 'base', 'value', 'jaw', 'core']) ring[name] = L.$(`.ring__${name}`, svg);
  }

  function drawRing() {
    const cap = shown.pressCap;
    const now = Math.min(shown.press, cap);
    const base = Math.min(state.base, now);
    ring.cap.setAttribute('d', arc(RING.r, 0, cap));
    ring.lost.setAttribute('d', arc(RING.r, cap, 100));
    ring.base.setAttribute('d', arc(RING.r, 0, base));
    ring.value.setAttribute('d', arc(RING.r, base, now));
    const [x0, y0] = polar(RING.r - 2.6, cap);
    const [x1, y1] = polar(RING.r + 2.6, cap);
    ring.jaw.setAttribute('d', `M${f2(x0)} ${f2(y0)}L${f2(x1)} ${f2(y1)}`);
    ring.core.style.opacity = f2(0.3 + 0.7 * (cap ? now / cap : 0));
  }

  /* ── Readings ─────────────────────────────────────────── */

  function buildReadings() {
    read.hyd = L.$('.w-env__temp');
    read.press = L.$('.w-env__press');
    read.hydNow = L.$('#hydNow');
    read.hydCap = L.$('#hydCap');
    read.pressNow = L.$('#pressNow');
    read.pressCap = L.$('#pressCap');
    read.note = L.$('#airNote');
  }

  /** Where the slice about to be entered will leave her, with the condition as it is now. */
  function forecast() {
    const room = L.Rooms?.chosen()?.key || 'office';
    return predict(game.get(), room);
  }

  /** What follows from the readings without words: the mark on the vein, a figure that falters, a figure that burns. */
  function paintState() {
    plan = stage.dataset.scene === 'idle' ? forecast() : null;
    read.hyd.classList.toggle('is-low', state.hyd <= LOW);
    read.press.classList.toggle('is-over', state.press >= state.pressCap);
    dirty = true;
  }

  /** The one line there is for words: said under the cell of conditions, and then gone. */
  function announce(text, ms = 3600) {
    clearTimeout(announce.timer);
    read.note.textContent = text;
    read.note.classList.add('is-told');
    announce.timer = setTimeout(() => read.note.classList.remove('is-told'), ms);
  }

  /* ── The three conditions ─────────────────────────────── */

  function buildAir() {
    const host = L.$('#air');
    lobes = L.Lobes.build('lobesAir', 'Chamber condition', AIRS.map((a) => a.name), AIRS.findIndex(a => a.key === state.air), (i) => setAir(i, true));
    L.$$('button', lobes.el).forEach((b) => b.setAttribute('data-human', ''));
    host.appendChild(lobes.el);
    L.Glass.mountAll(host);
    L.deepen(host);
  }

  /* The life-cycle vesicle in the lower corner keeps the year (hud.js drew it once).
     Only its print is changed: the store's own `cycle` is the game's, and is left alone. */
  function paintCycle() {
    const cycle = state.cycle;
    const num = L.$('.w-cycle__head .num');
    const name = L.$('#cycleStage');
    const line = L.$('#cycleTrack');
    if (num) num.textContent = String(cycle).padStart(2, '0');
    if (name) name.textContent = STAGES[cycle - 1];
    if (line) {
      line.style.setProperty('--lived', cycle - 1);
      L.$$('li', line).forEach((li, i) => {
        li.classList.toggle('is-past', i + 1 < cycle);
        li.classList.toggle('is-now', i + 1 === cycle);
      });
    }
    stage.toggleAttribute('data-late', cycle >= 7);
    stage.dataset.cycle = String(cycle);
  }

  /* ── The air of the chamber ───────────────────────────── */

  const air = { canvas: null, ctx: null, W: 0, H: 0, mist: 0, tide: 0, puffs: [], sparks: [], fog: null, glow: null, clean: true };

  /** A soft round of light, to be stretched into banks and bands. */
  function sprite(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const fall = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fall.addColorStop(0, `rgba(${rgb}, 1)`);
    fall.addColorStop(0.45, `rgba(${rgb}, 0.4)`);
    fall.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = fall;
    g.fillRect(0, 0, 128, 128);
    return c;
  }

  function sizeAir() {
    air.W = Math.max(1, Math.round(stage.offsetWidth / 2));
    air.H = Math.max(1, Math.round(stage.offsetHeight / 2));
    air.canvas.width = air.W;
    air.canvas.height = air.H;
    air.clean = true;
  }

  function buildAtmosphere() {
    air.canvas = L.$('.airs');
    air.ctx = air.canvas.getContext('2d');
    air.fog = sprite('206, 234, 238');
    air.glow = sprite('255, 201, 120');
    // Mist lies low over the pool and keeps to the sides higher up, so it never stands in front of her face.
    for (let i = 0; i < 11; i++) {
      const low = i < 8;
      air.puffs.push({
        x: L.rand(-0.15, 1.15),
        y: low ? L.rand(0.64, 1.02) : L.rand(0.08, 0.3),
        r: low ? L.rand(0.2, 0.36) : L.rand(0.14, 0.22),
        v: L.rand(0.006, 0.02),
        a: low ? L.rand(0.1, 0.2) : L.rand(0.04, 0.08),
        f: L.rand(0.2, 0.5),
        p: L.rand(0, 6.28),
      });
    }
    for (let i = 0; i < 30; i++) {
      air.sparks.push({ x: Math.random(), y: Math.random(), v: L.rand(0.012, 0.03), r: L.rand(1.5, 3.6), a: L.rand(0.5, 0.9), f: L.rand(0.6, 1.4), p: L.rand(0, 6.28) });
    }
    sizeAir();
    let settle = 0;
    window.addEventListener('resize', () => {
      clearTimeout(settle);
      settle = setTimeout(sizeAir, 220);
    });
  }

  function drawAir(t, dt) {
    const want = state.air;
    const k = 1 - Math.exp(-dt * 0.9);
    air.mist += ((want === 'mist' ? 1 : want === 'tide' ? 0.14 : 0) - air.mist) * k;
    air.tide += ((want === 'tide' ? 1 : 0) - air.tide) * k;
    if (document.hidden) return;

    const { ctx, W, H } = air;
    if (air.mist < 0.004 && air.tide < 0.004) {
      if (!air.clean) {
        ctx.clearRect(0, 0, W, H);
        air.clean = true;
      }
      return;
    }
    air.clean = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // Banks of mist, all drifting one way.
    for (const p of air.puffs) {
      p.x += p.v * dt;
      if (p.x - p.r > 1) p.x = -p.r;
      ctx.globalAlpha = p.a * air.mist * (0.72 + 0.28 * Math.sin(t * p.f + p.p));
      ctx.drawImage(air.fog, (p.x - p.r) * W, p.y * H - p.r * W * 0.42, p.r * 2 * W, p.r * W * 0.84);
    }

    if (air.tide > 0.004) {
      // The tide comes through in slow leaning bands.
      for (let i = 0; i < 3; i++) {
        const phase = (t / 13 + i / 3) % 1;
        ctx.globalAlpha = 0.2 * air.tide * Math.sin(Math.PI * phase);
        ctx.setTransform(1, 0, -0.32, 1, (phase * 1.7 - 0.35) * W + 0.16 * H, 0);
        ctx.drawImage(air.glow, -0.16 * W, -0.2 * H, 0.32 * W, 1.4 * H);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // And ether is carried up in it.
      for (const s of air.sparks) {
        s.y -= s.v * dt;
        if (s.y < -0.04) {
          s.y = 1.04;
          s.x = Math.random();
        }
        const x = (s.x + Math.sin(t * s.f + s.p) * 0.012) * W;
        ctx.globalAlpha = air.tide * s.a * (0.5 + 0.5 * Math.sin(t * s.f * 2.3 + s.p));
        ctx.drawImage(air.glow, x - s.r, s.y * H - s.r, s.r * 2, s.r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ── Drawing ──────────────────────────────────────────── */

  function draw() {
    // The vein's water (liquid.js reads this), never past the gate.
    L.store.set('hydration', Math.round(Math.min(shown.hyd, shown.hydCap) * 10) / 1000);
    stage.style.setProperty('--wane', f2((100 - shown.hydCap) / (100 - FLOOR)));
    drawVein();
    drawRing();
    read.hydNow.textContent = Math.round(shown.hyd);
    read.hydCap.textContent = Math.round(shown.hydCap);
    read.pressNow.textContent = Math.round(shown.press);
    read.pressCap.textContent = Math.round(shown.pressCap);
  }

  function step(t, dt) {
    let moved = dirty;
    for (const [key, rate] of EASE) {
      const d = state[key] - shown[key];
      if (d === 0) continue;
      shown[key] = Math.abs(d) < 0.04 ? state[key] : shown[key] + d * (1 - Math.exp(-dt * rate));
      moved = true;
    }
    if (moved) {
      dirty = false;
      draw();
    }
    drawAir(t, dt);
  }

  function sync() {
    const previous = state;
    state = get();
    stage.dataset.air = state.air;
    lobes.set(AIRS.findIndex(a => a.key === state.air), true);
    if (state.air === 'tide' && previous.air !== state.air) L.Water.surge();
    if (state.hydCap < previous.hydCap) {
      for (const el of [stage, etch.svg, ring.svg]) {
        el.classList.remove('is-ebbing');
        void el.offsetWidth;
        el.classList.add('is-ebbing');
      }
      announce(`凝润上限 · 意识上限　−${previous.hydCap - state.hydCap}`, 5200);
    } else if (state.press >= state.pressCap && previous.press < previous.pressCap) {
      L.Hud.stir('overload', 7);
      announce('意识过载 · 蜷缩应激');
    } else if (state.hyd <= LOW && previous.hyd > LOW) announce('凝润过低 · 岸上行动锁定');
    if (state.cycle !== previous.cycle && state.cycle >= 7) L.Passage?.cue(state.cycle === 7 ? 'ebb' : 'return');
    paintCycle();
    paintState();
    L.syncVitals?.(state);
    watchers.forEach(fn => fn(state));
  }

  function setAir(i, touched) {
    const air = typeof i === 'string' ? AIRS.find(a => a.key === i) : AIRS[i];
    if (!air) return;
    game.update(s => selectAir(s, air.key));
    if (touched && game.get().air === air.key) announce(air.note);
    sync();
  }

  function spend(delta) {
    const before = get();
    game.update(s => changeVitals(s, delta));
    const after = get();
    return { hyd: after.hyd - before.hyd, press: after.press - before.press };
  }

  const cost = room => predict(game.get(), room.key);
  function jump(slice, values = {}) {
    game.preview();
    game.update(s => previewSlice(s, slice, values));
  }

  function endSlice() {
    const run = game.get();
    if (run.phase === 'web_step') game.update(finishWebStep);
    else if (game.isPreview) jump(Math.min(42, run.slice + 1));
    return get();
  }

  function init(stageEl) {
    stage = stageEl;
    buildVein();
    buildRing();
    buildReadings();
    buildAir();
    buildAtmosphere();
    L.deepen(L.$('#choices'));
    stage.dataset.air = state.air;

    // Water given by hand goes into the vein too, as far as the gate.
    const water = L.$('.bubble[data-action="water"]');
    if (water) water.addEventListener('click', () => {
      if (['brief', 'choose'].includes(game.get().phase)) spend({ hyd: 14 });
    });
    game.subscribe(sync);

    sync();
    L.loop.add(step);
  }

  L.Vitals = {
    init,
    AIRS,
    LOW,
    get,
    setAir,
    spend,
    cost,
    endSlice,
    jump,
    /** Repaint what depends on where the slice has got to (theatre.js). */
    refresh: sync,
    /** Be told whenever the model changes. */
    on: (fn) => watchers.push(fn),
  };
})(window.Lutie);
