import { fragility, hydBand, hydLabels, magnitude, pressBand, pressLabels } from './runtime/game/readings.js';

import { AIRS, briefReading, pad, stageOf } from './season-brief.js';

export function installVitals(L, game, { changeVitals, forecast: predict, previewSlice, changeAir, selectAir }) {

  const FLOOR = 25;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function get() {
    const run = game.get();
    return { ...run.vitals, slice: run.slice, slices: 42, cycle: run.cycle,
      base: run.vitals.basePress, air: run.air };
  }

  // Last rendered readings and the easing targets. Only the game owns their values.
  let state = get();
  const shown = { hyd: state.hyd, hydCap: state.hydCap, press: state.press, pressCap: state.pressCap };
  const EASE = [['hyd', 8], ['press', 8], ['hydCap', 1.5], ['pressCap', 1.5]];   // the water leaves before the gate closes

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
  let intent = null;
  let dirty = true;
  const read = {};
  const watchers = [];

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
    const { w, h, origin } = L.Shapes.vein;
    const cell = svg.closest('.w-env');
    cell.style.setProperty('--vein-x', origin[0] + 'px');
    cell.style.setProperty('--vein-y', origin[1] + 'px');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.innerHTML = '<path class="vein__jaw"/>';
    read.jaw = svg.firstElementChild;
  }

  function drawGate() {
    const p = vein.at(vein.level(shown.hydCap)), r = p.r + 1.5;
    read.jaw.setAttribute('d', `M${f2(p.x+p.nx*r)} ${f2(p.y+p.ny*r)}l${f2(-2*p.nx*r)} ${f2(-2*p.ny*r)}`);
    read.jaw.style.opacity = shown.hydCap < 99.5 ? '1' : '.25';
  }

  function buildReadings() {
    read.face = L.$('#vitalFace');
    read.face.style.clipPath = `path(evenodd, '${L.Glass.outline('env')}')`;
    let timer;
    const close = () => { clearTimeout(timer); read.face.setAttribute('aria-pressed', 'false'); };
    read.face.addEventListener('click', () => {
      const open = read.face.getAttribute('aria-pressed') !== 'true';
      close();
      if (open) {
        read.face.setAttribute('aria-pressed', 'true');
        timer = setTimeout(close, 1600);
      }
    });
    read.face.addEventListener('blur', close);
    read.face.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    read.hyd = L.$('.vital-hyd__band');
    L.$('.vital-hyd__label').insertAdjacentHTML('afterbegin', L.Icons.ui('drop'));
    read.press = L.$('.vital-inspection--press');
    const [cx, cy, radius] = L.Shapes.env.parts[0].spine.at(-1);
    const cell = read.cell = read.face.closest('.w-env');
    read.ghost = L.$('.dial__forecast', cell);
    if (new URLSearchParams(location.search).get('numbers') === '1') {
      read.debug = document.createElement('span');
      read.debug.className = 'vital-debug';
      read.debug.setAttribute('aria-hidden', 'true');
      cell.append(read.debug);
    }
    cell.style.setProperty('--dial-x', cx + 'px');
    cell.style.setProperty('--dial-y', cy + 'px');
    cell.style.setProperty('--dial-size', (radius * 1.76) + 'px');

    read.note = L.$('#airNote');
  }

  function paintPreview() {
    if (!read.cell) return;
    const mode = L.store.get('mode');
    const run = game.get();
    let target = null;
    if (intent?.anchor && (!intent.anchor.isConnected || intent.anchor.disabled)) intent = null;
    const hovered = intent?.resolve ? intent.resolve(intent.anchor) : intent;
    if (mode === 'map' && ['choose', 'brief'].includes(run.phase)) {
      target = hovered && hovered.source !== 'choice' ? hovered : L.ConsoleMap?.selectedForecast(run);
    } else if (mode === 'observe' && stage.dataset.scene === 'choice' && hovered?.source === 'choice') {
      target = hovered;
    } else intent = null;
    if (stage.hasAttribute('data-modal') || stage.hasAttribute('data-ceremony') || document.hidden) target = null;
    L.Liquid.preview(target && target.hydAt !== state.hyd ? target.hydAt : null);
    const visible = target != null && target.pressAt !== state.press;
    read.cell.toggleAttribute('data-press-preview', visible);
    read.cell.toggleAttribute('data-preview-overload', visible && target.pressAt >= state.pressCap);
    if (target) {
      read.cell.dataset.preview = target.source || 'room';
      read.ghost.setAttribute('r', 12 + 16 * target.pressAt / state.pressCap);
    } else delete read.cell.dataset.preview;
    L.Shore?.preview?.(target);
  }

  function preview(target) {
    intent = target;
    paintPreview();
  }

  function paintState() {
    const hyd = hydBand(state), press = pressBand(state), cell = read.cell;
    cell.dataset.hyd = hyd;
    cell.dataset.press = press;
    cell.dataset.fragility = fragility(state.hydCap);
    read.hyd.textContent = hydLabels[hyd];
    read.press.textContent = '心绪 · ' + pressLabels[press];
    read.face.setAttribute('aria-label', '检视液囊，凝润' + read.hyd.textContent + '，' + read.press.textContent);
    L.$('.dial__ember', cell).setAttribute('r', 1.4 + 4.2 * Math.sqrt(state.base / 100));
    L.Liquid.band(hyd);
    if (read.debug) read.debug.textContent = `HYD   ${state.hyd}/${state.hydCap}  ${hyd}\nPRESS ${state.press}/${state.pressCap}  ${press}`;
    paintPreview();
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

  let lastSlice = 0, lastBrief = null;
  const seasonGlyphs = { fog: 'mist', rain: 'drop', supply: 'facility', 'ether-surge': 'tide' };
  function buildClock() {
    const trigger = L.$('#briefTrigger');
    const outline = L.Glass.outline('cycle');
    trigger.style.clipPath = `path(evenodd, '${outline}')`;
    L.$('#cycleShell').setAttribute('d', outline);
    trigger.addEventListener('click', () => L.Console.open('map'));
    const stops = L.$('#cycleStops');
    for (let i = 0; i < 8; i++) {
      const mark = document.createElementNS(stops.namespaceURI, 'rect');
      mark.setAttribute('transform', `rotate(${-70 + 140 * i / 7} 44 43)`);
      stops.append(mark);
    }
    L.store.on('view', paintCycle, true);
    L.store.on('mode', paintCycle, true);
  }

  function paintCycle() {
    const cycle = state.cycle, run = game.get();
    const trigger = L.$('#briefTrigger');
    const readable = L.store.get('view') === 'human' && !['system','folio'].includes(L.store.get('mode'));
    read.face.disabled = !readable;
    if (!readable) read.face.setAttribute('aria-pressed', 'false');
    trigger.disabled = !readable || !['brief', 'choose', 'web_step'].includes(run.phase);
    if (lastSlice === state.slice && lastBrief === run.seasonBrief) return;
    lastSlice = state.slice;
    lastBrief = run.seasonBrief;
    L.$('#cycleYear').textContent = pad(cycle);
    L.$('#cycleStage').textContent = stageOf(cycle);
    L.$$('#cycleStops rect').forEach((stop, i) => {
      stop.classList.toggle('is-past', i + 1 < cycle);
      stop.classList.toggle('is-now', i + 1 === cycle);
    });
    trigger.dataset.season = lastBrief.id;
    const name = L.$('#briefName');
    name.textContent = lastBrief.title;
    name.style.setProperty('--season-characters', String([...lastBrief.title].length || 1));
    const reading = briefReading(lastBrief);
    L.$('#briefGlyph').innerHTML = L.Icons.ui(seasonGlyphs[lastBrief.id] || 'still');
    L.$('#briefModifier').textContent = reading.label;
    trigger.setAttribute('aria-label', `第 ${cycle} 年，${stageOf(cycle)} · ${lastBrief.title}，打开当季简报`);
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
    if (document.hidden || stage.dataset.route === 'title' || stage.dataset.place === 'shore' ||
        stage.dataset.view === 'sense' || L.store.get('mode') !== 'observe') return;
    const want = state.air;
    const k = 1 - Math.exp(-dt * 0.9);
    air.mist += ((want === 'mist' ? 1 : want === 'tide' ? 0.14 : 0) - air.mist) * k;
    air.tide += ((want === 'tide' ? 1 : 0) - air.tide) * k;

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

  // Each changing column carries the old glyph on the reverse side of the roll.
  function rollDigits(el, before, after) {
    before = String(before);
    after = String(after);
    const delta = Number(after) - Number(before);
    el.textContent = after;
    if (!motion.matches && delta) {
      const digits = Math.max(before.length, after.length);
      const old = before.padStart(digits), next = after.padStart(digits);
      el.replaceChildren();
      for (let i = 0; i < digits; i++) {
        const column = document.createElement('span'), strip = document.createElement('span');
        column.className = 'vital-column';
        if (next[i] === ' ') column.classList.add('is-retiring');
        strip.textContent = next[i].trim();
        column.append(strip);
        el.append(column);
        if (next[i] === old[i]) continue;
        strip.dataset.old = old[i];
        const direction = delta > 0 ? 1 : -1;
        strip.style.setProperty('--former-y', (-100 * direction) + '%');
        strip.animate([{ transform: 'translateY(' + (100 * direction) + '%)' }, { transform: 'none' }],
          { duration: 420, easing: 'cubic-bezier(.22,.8,.24,1)' });
      }
    }
  }

  let lastVitals;
  function readings(v, animate = false) {
    if (animate && lastVitals && !motion.matches) {
      const delta = v.hyd - lastVitals.hyd;
      if (delta) L.Liquid.surge(Math.sign(delta), magnitude(delta, v.hydCap));
      if (v.press !== lastVitals.press) L.$('.dial__organ').animate(
        [{ opacity: .65 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
    }
    lastVitals = v;
  }

  function draw() {
    // The vein's water (liquid.js reads this), never past the gate.
    L.store.set('hydration', Math.round(Math.min(shown.hyd, shown.hydCap) * 10) / 1000);
    stage.style.setProperty('--wane', f2((100 - shown.hydCap) / (100 - FLOOR)));
    L.Liquid.capacity(shown.hydCap);
    L.$('.dial__ring').setAttribute('stroke-dasharray', `${shown.pressCap} 100`);
    drawGate();
  }

  function step(t, dt) {
    let moved = dirty;
    for (const [key, rate] of EASE) {
      if (L.Passage?.busy()) break;
      const d = state[key] - shown[key];
      if (d === 0) continue;
      shown[key] = motion.matches || Math.abs(d) < 0.04 ? state[key] : shown[key] + d * (1 - Math.exp(-dt * rate));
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
    if (state.press >= state.pressCap && previous.press < previous.pressCap) {
      L.Hud.stir('overload', 7);
      announce('意识过载 · 蜷缩应激');
    }
    paintCycle();
    paintState();
    L.syncVitals?.(state);
    watchers.forEach(fn => fn(state));
  }

  function setAir(i, touched) {
    const air = typeof i === 'string' ? AIRS.find(a => a.key === i) : AIRS[i];
    if (air && changeAir) { if (air.key !== game.get().air) void changeAir(air.key); return; }
    if (!air || !game.update) return;
    game.update(s => selectAir(s, air.key));
    if (touched && game.get().air === air.key) announce(air.note);
    sync();
  }

  function spend(delta) {
    if (!changeVitals) return { hyd: 0, press: 0 };
    const before = get();
    game.update(s => changeVitals(s, delta));
    const after = get();
    return { hyd: after.hyd - before.hyd, press: after.press - before.press };
  }

  const cost = room => predict(game.get(), room.key);
  function jump(slice, values = {}) {
    game.preview();
    L.Feedback.restore(() => game.update(s => previewSlice(s, slice, values)));
  }

  function endSlice() {
    const run = game.get();
    if (run.phase === 'web_step') return L.Theatre.finish();
    else if (game.isPreview) jump(Math.min(42, run.slice + 1));
    return get();
  }

  function init(stageEl) {
    stage = stageEl;
    buildVein();
    buildReadings();
    readings(state);
    buildClock();
    buildAir();
    buildAtmosphere();
    L.deepen(L.$('.w-env'));
    L.deepen(L.$('.w-cycle'));
    L.deepen(L.$('#choices'));
    stage.dataset.air = state.air;

    // Water given by hand goes into the vein too, as far as the gate.
    const water = L.$('.bubble[data-action="water"]');
    if (water) water.addEventListener('click', () => {
      if (['brief', 'choose'].includes(game.get().phase)) spend({ hyd: 14 });
    });
    const refreshPreview = () => preview(null);
    L.store.on('mode', refreshPreview);
    new MutationObserver(paintPreview).observe(stage, { attributes: true, attributeFilter: ['data-modal','data-ceremony'] });
    const visibility = () => {
      stage.toggleAttribute('data-paused', document.hidden);
      if (document.hidden) intent = null;
      paintPreview();
    };
    document.addEventListener('visibilitychange', visibility);
    L.Feedback?.subscribe?.((events, next) => {
      if (!events.some(e => e.type === 'capShrink')) return;
      if (!motion.matches) {
        read.cell.animate([{scale:'1'}, {scale:'.985',offset:.55}, {scale:'1'}], {duration:1200});
        read.jaw.animate([{opacity: .36}, {opacity:1,offset:.4}, {opacity:.65}], {duration:1200});
      }
      L.setExpression?.('drowsy', { holdMs: 1800 });
      L.Feedback.banner('map', 'drop', '她的容器又收窄了一些');
    });
    game.subscribe(sync);

    sync();
    L.loop.add(step);
  }

  L.Vitals = {
    init,
    AIRS,
    readings,
    rollDigits,
    preview,
    paintPreview,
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
}
