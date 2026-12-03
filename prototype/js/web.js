import * as catalog from './runtime/game/catalog.js';
import { associationFor } from './runtime/game/connections.js';
import { addLink, contextFor, finishWebStep, lightNode, revealWeb } from './runtime/game/state.js';
import { game, provider } from './runtime/browser/run.js';

/* The Yuma chart projects the saved graph onto the observation window.
   Positions, ongoing gestures, and reveal animations belong to the renderer. */
(function (L) {
  'use strict';

  const { TIERS, NODES } = catalog;
  L.WebData = catalog;

  const TAU = Math.PI * 2;
  const SPAN = { w: 1640, h: 668 };       // the composition, in world px: fits cleanly inside console backplane bevel
  const WORLD = { w: 4800, h: 2600 };     // how far the uncharted field runs (covers 40-node panorama + pan)
  const HOME_Y = 548;                     // clears symmetric wave-crest + YUMA/LUTIE cleanly on fixed 16:9 stage
  const SHARP = 1.5;                      // the most canvas pixels drawn for one of the stage's
  const GLOW = 0.25;                      // the soft buffer's resolution, as a share of the canvas's
  const RANK_SIZE = { mind: 28, major: 20.5, minor: 14 };     // restrained 3-tier astronomical star magnitudes
  const LOOP_PARENTS = new Set(catalog.THEMES.flatMap((th) => th.loopNodeIds));
  const RING = 1.8;                       // its inner ring, as a multiple of that
  const ORBIT = 2.7;                      // and its outer one
  const TRACE = 5.6;                      // a trace: a ring this wide round a core
  const TWIG = 2.6;                       // a stray hung off a trace: a bead
  const LATENT = 3.2;                     // an uncharted point: a grey ring
  const REACH = 46;                       // how near a concept the end of a thread must come to take hold of it
  const RGB = {
    perception: [140, 208, 255],
    knowledge: [255, 202, 124],
    mind: [236, 244, 255],
  };
  const GREY = [178, 206, 222];
  const KEY = unit([-0.5, -0.72, 0.48]);  // the key light, as glass.js has it: above, left, in front
  const HALF = unit([KEY[0], KEY[1], KEY[2] + 1]);

  // The springs and pushes the net settles by.
  const PHYS = {
    anchor: 3.0,          // a concept toward its place in the composition
    hang: 16,             // a trace toward its rest distance from what it hangs from
    orbit: 3.2,           // gentle tangential guidance keeping a cluster's crown evenly fanned
    link: 1.6,            // two linked concepts toward each other
    weave: 4,             // an emerged mind's traces toward the traces they were tied to
    push: 1100,           // anything overlapping anything
    home: 1.6,            // a latent point toward where it was put
    damp: 5.2,
  };

  function unit(v) {
    const l = Math.hypot(...v);
    return v.map((c) => c / l);
  }
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const ease = (v) => 1 - Math.pow(1 - L.clamp(v, 0, 1), 3);
  const smooth = (lo, hi, v) => {
    const k = L.clamp((v - lo) / (hi - lo), 0, 1);
    return k * k * (3 - 2 * k);
  };
  const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const around = (a) => ((a % TAU) + TAU) % TAU;
  const pad2 = (n) => String(n).padStart(2, '0');

  /** A small seeded generator, so the net is the same every time. */
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let q = Math.imul(a ^ (a >>> 15), 1 | a);
      q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q;
      return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
    };
  }

  let stage = null;
  let webEl = null;
  let canvas = null;
  let ctx = null;
  let soft = null;               // the glow buffer, and its context
  let gtx = null;
  let softBlur = false;          // whether a canvas filter can soften it
  let softer = null;             // the buffer, softened, at the same small size
  let stx = null;
  let printEl = null;
  let countEls = {};
  let recentEl = null;
  let entry = null;
  let width = 1536;
  let ratio = 1;
  let t = 0;
  let awake = 0;                 // seconds left to keep drawing after the web closes
  let hovered = null;
  let finishButton;
  let drag = null;               // a thread being drawn (world coordinates)
  let retract = null;            // one let go of: it runs back into its concept
  let buds = [];
  let decay = null;              // the last settled loss and its positions on this chart
  let decayNote;
  let field = [];                // latent points: { x, y, hx, hy, vx, vy, r, ring, a, p, seed }
  let dust = [];                 // specks: { x, y, r, a, p, seed }
  let orbits = [];
  let chartKey = '';
  let extent = 1;
  let shownZ = 0;                // the zoom the touch targets were last sized for

  /* ── The camera ───────────────────────────────────────── */

  const cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, vx: 0, vy: 0, fit: 1 };
  const lean = { x: 0, y: 0, ax: 0, ay: 0 };
  let pan = null;                // { sx, sy, x, y, moved, last }
  let focused = null;            // the concept the camera has glided to

  /** Stage px for a world point at depth `p` (1 is the net; the field lies further off and moves less). */
  function toScreen(x, y, p = 1) {
    return {
      x: width / 2 + (x - (cam.x + lean.x) * p) * cam.z,
      y: HOME_Y + (y - (cam.y + lean.y) * p) * cam.z,
    };
  }

  function toWorld(sx, sy) {
    return { x: cam.x + lean.x + (sx - width / 2) / cam.z, y: cam.y + lean.y + (sy - HOME_Y) / cam.z };
  }

  const zRange = () => [cam.fit * 0.82, Math.max(1.65, cam.fit * 2.5)];

  function clampCam() {
    const k = cam.tz / cam.fit;
    const bx = (640 + 340 * (k - 1)) * extent;
    const by = (330 + 240 * (k - 1)) * extent;
    cam.tx = L.clamp(cam.tx, -bx, bx);
    cam.ty = L.clamp(cam.ty, -by, by);
  }

  /* ── Concepts and traces ──────────────────────────────── */

  const chartOrder = [...NODES.filter(n => n.originalAnchor), ...NODES.filter(n => !n.originalAnchor)];
  const nodes = chartOrder.map((d, i) => ({
    ...d,
    i,
    lit: false,
    n: 0,
    seed: 1.7 + i * 2.39,
    ax: (d.at[0] - 0.5) * SPAN.w,          // its place in the composition
    ay: (d.at[1] - 0.5) * SPAN.h,
    x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0,
    m: 6,
    litAt: null,             // when it was lit: it condenses for a moment after
    sats: [],
    el: null,
  }));
  nodes.forEach((n) => { n.x = n.ax; n.y = n.ay; });
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const restOf = (a, b) => Math.hypot(a.ax - b.ax, a.ay - b.ay) * 0.8;
  const links = [];
  let weave = [];

  const linked = (a, b) => links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  const neighbours = (n) => links.filter((l) => l.a === n || l.b === n).map((l) => (l.a === n ? l.b : l.a));
  // Lit, and done waiting to be seen: a concept lit while the web was closed stays a slot until it condenses.
  const shown = (n) => n.lit && n.litAt !== null && t >= n.litAt;

  // Mind crystals receive a gentle zoom-compensated boost in macro panorama so
  // they hold clear sovereignty (~54px inner ring) without ballooning in close-up.
  const mindBoost = () => L.lerp(1.24, 1.0, smooth(0.42, 0.78, cam.z));
  const baseRadiusOf = (n) => RANK_SIZE[n.rank || (n.tier === 'mind' ? 'mind' : LOOP_PARENTS.has(n.id) ? 'major' : 'minor')];
  const radiusOf = (n) => (n.tier === 'mind' ? RANK_SIZE.mind * mindBoost() : baseRadiusOf(n));

  function refreshRanks() {
    const deg = new Map();
    for (const l of links) {
      deg.set(l.a.id, (deg.get(l.a.id) || 0) + 1);
      deg.set(l.b.id, (deg.get(l.b.id) || 0) + 1);
    }
    for (const n of nodes) {
      const rank = n.tier === 'mind' ? 'mind' : (LOOP_PARENTS.has(n.id) || (deg.get(n.id) || 0) >= 3 ? 'major' : 'minor');
      if (n.rank !== rank) {
        n.rank = rank;
        if (n.el) n.el.dataset.rank = rank;
        shownZ = 0;
      }
    }
  }

  /** How far a concept keeps everything else off: its rings, or its slot's. */
  const keep = (n) => (n.lit ? (n.tier === 'mind' ? 32 : baseRadiusOf(n)) * ORBIT + 8 : n.tier === 'mind' ? 56 : 30);

  let sats = [];
  let bodies = [...nodes];
  const hangOf = s => s.to >= 0 ? s.of.sats[s.to] : s.of;

  function grow(n, traces, latent) {
    const rnd = random(1009 + n.i * 7919);
    // What it is known to hold, and the facets not yet met, mixed round it.
    const words = traces.map((w) => [...w, false]);
    latent.forEach((w, i, all) => {
      words.splice(Math.round(((i + 0.5) * (words.length + 1)) / all.length), 0, [...w, true]);
    });
    const N = words.length;
    const turn = rnd() * TAU;
    const minorScale = n.tier !== 'mind' && !LOOP_PARENTS.has(n.id) ? 0.82 : 1;
    const sats = words.map(([word, zh, asleep], k) => {
      const ang = turn + (k / N) * TAU + (rnd() - 0.5) * 0.8;
      const rest = (80 + rnd() * 54) * minorScale;
      // A trace keeps room for its word beside it as well as for itself.
      return { word, zh, asleep, wokeAt: null, ang, baseAng: around(ang), relAng: 0, rest, r: TRACE + (rnd() - 0.5) * 0.6, seed: rnd() * 10, to: -1, of: n, k, m: 1, cr: TRACE + 20 };
    });
    sats.forEach((s, k) => {
      if (k === 0 || rnd() > 0.38) return;
      let best = -1;
      let bd = Infinity;
      for (let j = 0; j < k; j++) {
        const o = sats[j];
        const d = Math.hypot(Math.cos(s.ang) * s.rest - Math.cos(o.ang) * o.rest, Math.sin(s.ang) * s.rest - Math.sin(o.ang) * o.rest);
        if (d < bd && o.rest < s.rest) { bd = d; best = j; }
      }
      if (best >= 0 && bd < 84) {
        s.to = best;
        s.rest = Math.max(46, bd);
        s.relAng = L.clamp(turnOf(s.ang - sats[best].ang), -0.58, 0.58);
      }
    });
    const strays = N ? 2 + Math.floor(rnd() * 2.2) : 0;
    for (let e = 0; e < strays; e++) {
      const host = Math.floor(rnd() * sats.length);
      const h = sats[host];
      const relAng = (rnd() - 0.5) * 0.9;
      sats.push({ word: null, ang: h.ang + relAng, baseAng: around(h.ang + relAng), relAng, rest: 30 + rnd() * 26, r: TWIG + (rnd() - 0.5) * 0.4, seed: rnd() * 10, to: host, of: n, k: sats.length, m: 0.6, cr: TWIG + 9 });
    }
    // Where each starts: out along its angle from what it hangs from.
    sats.forEach((s) => {
      const d = s.to >= 0 ? Math.hypot(sats[s.to].x - n.x, sats[s.to].y - n.y) + s.rest : s.rest;
      s.x = n.x + Math.cos(s.ang) * d;
      s.y = n.y + Math.sin(s.ang) * d;
      s.vx = 0; s.vy = 0; s.fx = 0; s.fy = 0;
      s.bornAt = -10;
    });
    return sats;
  }

  /**
   * Fan each star's primary satellites evenly across the open angular sectors
   * outside its Chinese label and live link ports, so a cluster never goes bald
   * on one side after re-layout or link addition.
   */
  function spreadSatellites(snap = false) {
    for (const n of nodes) {
      if (!n.onChart || !n.sats.length) continue;
      const roots = n.sats.filter((s) => s.to < 0);
      if (!roots.length) continue;
      const intervals = [];
      const addBlocked = (centre, half) => {
        const a0 = around(centre - half);
        const a1 = a0 + half * 2;
        if (a1 <= TAU) intervals.push([a0, a1]);
        else {
          intervals.push([a0, TAU], [0, a1 - TAU]);
        }
      };
      if (n.lit) addBlocked(Math.PI / 2, 0.5);
      for (const l of links) {
        if (l.a !== n && l.b !== n) continue;
        const o = l.a === n ? l.b : l.a;
        const ang = Math.atan2(o.ay - n.ay, o.ax - n.ax);
        addBlocked(ang, 0.24);
      }
      intervals.sort((a, b) => a[0] - b[0]);
      const merged = [];
      for (const iv of intervals) {
        if (!merged.length || iv[0] > merged[merged.length - 1][1]) merged.push([iv[0], iv[1]]);
        else merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], iv[1]);
      }
      let open = [];
      if (!merged.length) {
        open.push({ start: 0, span: TAU });
      } else {
        for (let i = 0; i < merged.length - 1; i++) {
          const span = merged[i + 1][0] - merged[i][1];
          if (span > 0.01) open.push({ start: merged[i][1], span });
        }
        const wrap = TAU - merged[merged.length - 1][1] + merged[0][0];
        if (wrap > 0.01) open.push({ start: merged[merged.length - 1][1], span: wrap });
      }
      const wide = open.filter((a) => a.span >= 0.26);
      if (wide.length) open = wide;
      const totalSpan = open.reduce((sum, a) => sum + a.span, 0);
      if (totalSpan < 0.4) open = [{ start: Math.PI / 2 + 0.5, span: TAU - 1.0 }];

      // Largest-remainder allocation across open arcs proportional to span.
      const total = open.reduce((sum, a) => sum + a.span, 0);
      const raw = open.map((a) => (a.span / total) * roots.length);
      const counts = raw.map((v) => Math.floor(v));
      let rem = roots.length - counts.reduce((s, c) => s + c, 0);
      const order = raw.map((v, i) => [v - counts[i], i]).sort((a, b) => b[0] - a[0]);
      for (let k = 0; k < rem; k++) counts[order[k][1]]++;

      const targets = [];
      open.forEach((arc, idx) => {
        const c = counts[idx];
        if (!c) return;
        const step = arc.span / c;
        for (let k = 0; k < c; k++) targets.push(around(arc.start + (k + 0.5) * step));
      });
      targets.sort((a, b) => a - b);
      const ordered = [...roots].sort((a, b) => a.baseAng - b.baseAng);
      ordered.forEach((s, i) => {
        const wobble = Math.sin(s.seed * 2.1) * 0.09;
        s.ang = around(targets[i] + wobble);
      });
      if (snap) {
        n.sats.forEach((s) => {
          if (s.to < 0) {
            s.x = n.x + Math.cos(s.ang) * s.rest;
            s.y = n.y + Math.sin(s.ang) * s.rest;
          } else {
            const p = n.sats[s.to];
            const pa = Math.atan2(p.y - n.y, p.x - n.x);
            const ca = pa + (s.relAng || 0);
            s.x = p.x + Math.cos(ca) * s.rest;
            s.y = p.y + Math.sin(ca) * s.rest;
          }
          s.vx = 0;
          s.vy = 0;
        });
      }
    }
  }

  // Catalogue fragments and saved satellites go through the same original
  // cluster renderer. A recorded word replaces its catalogue fragment.
  function syncSatellites(web) {
    for (const seed of web.seedSats) {
      if (!seed.promoted || !web.pendingReveal.includes(seed.targetKnowledgeId)) continue;
      const target = byId[seed.targetKnowledgeId], host = byId[seed.hostId];
      const origin = host.sats.find(s => s.id === seed.id) ?? host;
      if (!target.birth) target.birth = { x: origin.x, y: origin.y, kind: 'seed' };
    }
    for (const n of nodes) {
      if (!n.onChart || n.extinguished) { n.sats = []; n.clusterKey = null; continue; }
      const ambient = web.ambientSats.filter(s => s.hostId === n.id);
      const seeds = web.seedSats.filter(s => s.hostId === n.id && !s.promoted);
      const key = JSON.stringify([ambient.map(s => [s.id, s.lost]), seeds.map(s => s.id)]);
      if (key === n.clusterKey) continue;
      const recorded = new Set([...ambient, ...seeds].map(s => s.zh));
      const traces = n.traces.filter(([, zh]) => !recorded.has(zh));
      const latent = (n.latent || []).filter(([, zh]) => !recorded.has(zh));
      const saved = new Map();
      for (const sat of ambient) if (!sat.lost) {
        traces.push([sat.en, sat.zh]);
        saved.set(sat.en + '/' + sat.zh, sat);
      }
      for (const seed of seeds) {
        traces.push([seed.targetKnowledgeId, seed.zh]);
        saved.set(seed.targetKnowledgeId + '/' + seed.zh, seed);
      }
      const previous = new Map(n.sats.map(s => [s.id, s]));
      n.sats = grow(n, traces, latent).map(s => {
        const record = !s.asleep && saved.get(s.word + '/' + s.zh);
        s.id = record?.id ?? n.id + '/' + (s.word || 'twig/' + s.k);
        s.kind = record ? (record.targetKnowledgeId ? 'seed' : 'ambient') : 'trace';
        if (s.kind === 'seed') { s.r = 6.5; s.to = -1; }
        const prior = previous.get(s.id);
        if (prior) Object.assign(s, { x: prior.x, y: prior.y, vx: prior.vx, vy: prior.vy, wokeAt: prior.wokeAt, bornAt: prior.bornAt });
        return s;
      });
      n.clusterKey = key;
    }
    sats = nodes.flatMap(n => n.sats);
    bodies = [...nodes, ...sats];
    weave = [];
    for (const mind of nodes.filter(n => n.lit && n.tier === 'mind')) {
      const parents = (web.starBuds.find(b => b.hatched && b.targetMindId === mind.id)?.loopNodeIds
        ?? catalog.RECIPES.find(r => r.to === mind.id)?.from ?? []).map(id => byId[id]).filter(n => n?.lit);
      if (!parents.length) continue;
      mind.sats.forEach((s, i) => {
        if (!s.word) return;
        let best = null, distance = 320;
        for (const neighbour of parents[i % parents.length].sats) {
          const d = Math.hypot(neighbour.x - s.x, neighbour.y - s.y);
          if (d < distance) { best = neighbour; distance = d; }
        }
        if (best) weave.push({ a: s, b: best, rest: Math.max(90, distance * .7) });
      });
    }
  }

  /**
   * What linking two concepts calls up, when they are not a recipe: the
   * latent facets it names wake, one after another, in whichever of the two
   * clusters they hang; and the words that belong to neither alone are set
   * to grow on the link itself. A pair that calls up nothing leaves the link
   * faint. `quiet` puts it all in place at once, for the links the
   * afternoon starts with.
   */
  function associate(l, as, quiet) {
    if (!as) {
      l.faint = true;
      return false;
    }
    let i = 0;
    (as.wake || []).forEach((id) => {
      [l.a, l.b].forEach((n) => n.sats.forEach((s) => {
        if (s.asleep && s.word === id && s.wokeAt === null) s.wokeAt = quiet ? -10 : t + 0.8 + 0.3 * i++;
      }));
    });
    const all = as.bridge || [];
    l.bridges = all.map(([en, zh], k) => ({
      en, zh,
      s: all.length === 1 ? 0.5 : 0.36 + (0.28 * k) / (all.length - 1),
      side: k % 2 ? -1 : 1,
      bornAt: quiet ? -10 : t + 1.5 + 0.35 * k,
      x: 0, y: 0, nx: 0, ny: 0, shown: 0,
    }));
    return true;
  }

  /* ── Physics ──────────────────────────────────────────── */

  function spring(a, b, rest, k) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.001;
    const f = k * (d - rest);
    const ux = dx / d;
    const uy = dy / d;
    a.fx += ux * f * (a.m > b.m ? b.m / a.m : 1);
    a.fy += uy * f * (a.m > b.m ? b.m / a.m : 1);
    b.fx -= ux * f;
    b.fy -= uy * f;
  }

  /** Two things that overlap are pushed apart, the lighter further. */
  function shove(a, b, R, k = PHYS.push) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return;
    const d = Math.sqrt(d2) || 0.001;
    const f = (k * (R - d)) / R;
    const ux = dx / d;
    const uy = dy / d;
    const ma = a.m === undefined ? 1e9 : a.m;
    const mb = b.m === undefined ? 1e9 : b.m;
    const sa = mb / (ma + mb);
    const sb = ma / (ma + mb);
    a.fx -= ux * f * sa * 2;
    a.fy -= uy * f * sa * 2;
    b.fx += ux * f * sb * 2;
    b.fy += uy * f * sb * 2;
  }

  /** Where a concept's name hangs, as a thing that takes room: two discs under it. */
  function names() {
    const out = [];
    nodes.forEach((n) => {
      if (!n.lit) return;
      const y = n.y + radiusOf(n) * RING + 34;
      out.push({ x: n.x - 28, y, of: n, cr: 34 }, { x: n.x + 28, y, of: n, cr: 34 });
    });
    return out;
  }

  /* The physics only ever asks what is near a point, so the net is kept in
     a coarse grid, rebuilt every step: anything within a cell of a point is
     in the 3 × 3 cells round it. A cell is wider than the widest reach of
     anything but two concepts, and those few pairs are tried directly. */
  const CELL = 128;
  const grid = new Map();
  const cellKey = (cx, cy) => ((cx + 1024) << 11) | (cy + 1024);

  function bucket() {
    grid.clear();
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (!b.of && !b.onChart) continue;
      const key = cellKey(Math.floor(b.x / CELL), Math.floor(b.y / CELL));
      let cell = grid.get(key);
      if (!cell) grid.set(key, (cell = []));
      cell.push(i);
    }
  }

  function near(x, y, fn) {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cell = grid.get(cellKey(cx + dx, cy + dy));
        if (cell) for (let k = 0; k < cell.length; k++) fn(bodies[cell[k]], cell[k]);
      }
    }
  }

  function physics(dt) {
    const drift = L.reducedMotion ? 0 : 1;
    for (const b of bodies) {
      b.fx = 0;
      b.fy = 0;
      b.rm = b.cr !== undefined ? b.cr : keep(b);      // how much room it takes
    }

    nodes.forEach((n) => {
      const ax = n.ax + drift * Math.sin(t * 0.19 + n.seed) * 7;
      const ay = n.ay + drift * Math.cos(t * 0.16 + n.seed * 1.3) * 5;
      n.fx += (ax - n.x) * PHYS.anchor * n.m;
      n.fy += (ay - n.y) * PHYS.anchor * n.m;
    });
    sats.forEach((s2) => {
      const host = hangOf(s2);
      spring(host, s2, s2.rest, PHYS.hang);
      // Gentle pure-tangential orbital guidance keeps each star's crown naturally fanned across open sectors.
      const dx = s2.x - host.x;
      const dy = s2.y - host.y;
      const d = Math.hypot(dx, dy) || 1;
      const curAng = Math.atan2(dy, dx);
      const targetAng = s2.to < 0
        ? s2.ang
        : Math.atan2(host.y - s2.of.y, host.x - s2.of.x) + (s2.relAng || 0);
      const diff = turnOf(targetAng - curAng);
      const kOrb = s2.to < 0 ? PHYS.orbit : PHYS.orbit * 0.72;
      const tf = diff * d * kOrb * s2.m;
      s2.fx += (-dy / d) * tf;
      s2.fy += (dx / d) * tf;
    });
    links.forEach((l) => spring(l.a, l.b, l.rest, PHYS.link * l.a.m));
    weave.forEach(w => { if (shown(w.a.of)) spring(w.a, w.b, w.rest, PHYS.weave); });


    // Overlaps, among everything that takes room: concepts with each other directly, the rest through the grid.
    for (let i = 0; i < nodes.length; i++) {
      if (!nodes[i].onChart) continue;
      for (let j = i + 1; j < nodes.length; j++) if (nodes[j].onChart) shove(nodes[i], nodes[j], nodes[i].rm + nodes[j].rm);
    }
    bucket();
    for (let i = nodes.length; i < bodies.length; i++) {
      const a = bodies[i];
      near(a.x, a.y, (b, j) => {
        if (j === i || (j > i && b.of)) return;          // each pair of traces once; every trace against every concept
        // Traces of one concept spread out round it; a trace and what it hangs from keep only their own room.
        const tied = hangOf(a) === b || (b.of && hangOf(b) === a);
        const kin = !tied && b.of && a.of === b.of;
        shove(a, b, kin ? 52 : a.rm + b.rm);
      });
    }

    // The names push traces away, and are moved, a little, with their own concept.
    names().forEach((d) => {
      near(d.x, d.y, (b) => {
        if (!b.of) return;
        const bx = b.fx;
        const by = b.fy;
        shove(d, b, d.cr + b.rm * 0.6, PHYS.push * 0.8);
        d.of.fx -= (b.fx - bx) * 0.15;
        d.of.fy -= (b.fy - by) * 0.15;
      });
    });

    // A link clears a way for itself: traces near its line are pushed off it, so a cluster opens where a link comes in.
    links.forEach((l) => (l.path || []).forEach((p) => {
      near(p.x, p.y, (b) => { if (b.of) shove(p, b, 18 + b.rm * 0.7, PHYS.push * 0.5); });
    }));

    // What grew on the links pushes traces away from itself and its word.
    links.forEach((l) => (l.bridges || []).forEach((br) => {
      if (br.shown <= 0) return;
      const at = { x: br.x + br.nx * 14, y: br.y + br.ny * 14 };
      near(at.x, at.y, (b) => { if (b.of) shove(at, b, 34 + b.rm * 0.5, PHYS.push * 0.6); });
    }));

    const damp = Math.exp(-PHYS.damp * dt);
    for (const n of nodes) {
      n.vx = (n.vx + (n.fx / n.m) * dt) * damp;
      n.vy = (n.vy + (n.fy / n.m) * dt) * damp;
      n._dx = n.vx * dt;
      n._dy = n.vy * dt;
      n.x += n._dx;
      n.y += n._dy;
    }
    // Co-move satellites with 82% of their host's displacement so layout glides carry
    // the full 360° crown intact with only a whisper of underwater trailing inertia.
    for (const s2 of sats) {
      s2.vx = (s2.vx + (s2.fx / s2.m) * dt) * damp;
      s2.vy = (s2.vy + (s2.fy / s2.m) * dt) * damp;
      s2.x += s2.vx * dt + (s2.of._dx || 0) * 0.82;
      s2.y += s2.vy * dt + (s2.of._dy || 0) * 0.82;
    }

    // The field gives way to the net and drifts back.
    for (const f of field) {
      let fx = (f.hx + drift * Math.sin(t * 0.13 + f.seed) * 4 - f.x) * PHYS.home;
      let fy = (f.hy + drift * Math.cos(t * 0.11 + f.seed * 1.7) * 4 - f.y) * PHYS.home;
      if (f.p > 0.97) {
        near(f.x, f.y, (b) => {
          const dx = f.x - b.x;
          const dy = f.y - b.y;
          const R = b.rm + 16;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 0.001;
            fx += (dx / d) * 260 * (R - d) / R;
            fy += (dy / d) * 260 * (R - d) / R;
          }
        });
      }
      f.vx = (f.vx + fx * dt) * damp;
      f.vy = (f.vy + fy * dt) * damp;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
  }

  /** Let the net find its shape before anyone sees it. */
  function settle(steps) {
    for (let k = 0; k < steps; k++) physics(1 / 60);
  }

  /* ── Curves ───────────────────────────────────────────── */

  const qpoint = (a, c, b, s) => ({
    x: (1 - s) * (1 - s) * a.x + 2 * (1 - s) * s * c.x + s * s * b.x,
    y: (1 - s) * (1 - s) * a.y + 2 * (1 - s) * s * c.y + s * s * b.y,
  });

  const cpoint = (a, c1, c2, b, s) => {
    const u = 1 - s;
    return {
      x: u * u * u * a.x + 3 * u * u * s * c1.x + 3 * u * s * s * c2.x + s * s * s * b.x,
      y: u * u * u * a.y + 3 * u * u * s * c1.y + 3 * u * s * s * c2.y + s * s * s * b.y,
    };
  };

  /**
   * Where each link meets its nodes, and the curve between.
   *
   * Ports. Every concept spreads the links it holds round its ring: each
   * wants to leave toward the node at its other end (turned a little, all
   * the same way, so the net has a gentle swirl), but no two may
   * leave closer than about 35°, and none from below a lit concept, where
   * its name hangs. A link leaves its port along the radius — out of the
   * node, not off its edge — and ports ease to new places as the net moves,
   * so nothing jumps.
   *
   * The curve. From each port the line runs out along the radius and turns
   * smoothly toward the other end: a cubic whose two handles lie along the
   * two radii, so how it bends follows from where its ends are rather than
   * from a rule. Then whatever still lies in its way — another concept, or a
   * name — pushes it aside, a little more each pass, until it is clear; that
   * push eases in too.
   */
  const PORT_GAP = 0.54;
  const TWIST = 0.23;            // lush ~13° water-current S-curve matching the reference aesthetic
  const UNDER = 0.62;            // ±35° clear sector under a lit concept's name (avoids harsh 8-o'clock kinks)
  let blockers = [];             // what the links keep clear of this frame: { x, y, r, of, name }
  let frameDt = 1 / 60;
  let frameNo = 0;

  // Map any theme loop edge to its theme object so loop triangles bow gracefully outward around their heart.
  const LOOP_THEME_BY_EDGE = new Map();
  for (const th of catalog.THEMES) {
    th.loopNodeIds.forEach((u, i, ring) => {
      const v = ring[(i + 1) % ring.length];
      LOOP_THEME_BY_EDGE.set(u < v ? `${u}/${v}` : `${v}/${u}`, th);
    });
  }
  function loopCentreOf(l) {
    const key = l.a.id < l.b.id ? `${l.a.id}/${l.b.id}` : `${l.b.id}/${l.a.id}`;
    const th = LOOP_THEME_BY_EDGE.get(key);
    if (!th) return null;
    const pts = th.loopNodeIds.map((id) => byId[id]).filter(Boolean);
    if (pts.length < 3) return null;
    return {
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
    };
  }

  function blocking() {
    const out = [];
    nodes.forEach((n) => {
      if (!n.onChart) return;
      out.push({ x: n.x, y: n.y, r: keep(n) + 14, of: n, name: false });
      if (n.lit) {
        const y = n.y + radiusOf(n) * RING + 30;
        out.push({ x: n.x - 26, y, r: 30, of: n, name: true }, { x: n.x + 26, y, r: 30, of: n, name: true });
      }
    });
    return out;
  }

  function ports(dt) {
    const held = new Map();
    links.forEach((l) => {
      const lc = loopCentreOf(l);
      [['A', l.a, l.b], ['B', l.b, l.a]].forEach(([end, n, o]) => {
        if (!held.has(n)) held.set(n, []);
        const dx = o.x - n.x;
        const dy = o.y - n.y;
        const dir = Math.atan2(dy, dx);
        let bias = TWIST;
        if (lc) {
          // Bow theme triangle edges gracefully outward like liquid petals cradling their StarBud / Mind crystal.
          const mx = (n.x + o.x) * 0.5 - lc.x;
          const my = (n.y + o.y) * 0.5 - lc.y;
          const outDot = mx * -dy + my * dx;
          bias = (outDot >= 0 ? 1 : -1) * 0.28;
        }
        held.get(n).push({ l, end, ang: dir + bias });
      });
    });
    held.forEach((list, n) => {
      const under = n.lit ? UNDER : 0;
      const clear = (a) => {
        const off = turnOf(a - Math.PI / 2);
        return Math.abs(off) < under ? Math.PI / 2 + (off >= 0 ? under : -under) : a;
      };
      list.forEach((e) => { e.ang = clear(e.ang); });
      for (let pass = 0; pass < 14 && list.length > 1; pass++) {
        list.sort((p, q) => around(p.ang) - around(q.ang));
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          const q = list[(i + 1) % list.length];
          const gap = around(q.ang - p.ang);
          if (gap < PORT_GAP) {
            const push = (PORT_GAP - gap) / 2;
            p.ang -= push;
            q.ang += push;
          }
        }
        list.forEach((e) => { e.ang = clear(e.ang); });
      }
      list.forEach((e) => {
        const key = `port${e.end}`;
        const cur = e.l[key];
        e.l[key] = cur === undefined ? e.ang : cur + turnOf(e.ang - cur) * Math.min(1, dt * 5);
      });
    });
  }

  function curve(l) {
    const a = l.a;
    const b = l.b;
    if (l.portA === undefined) l.portA = Math.atan2(b.y - a.y, b.x - a.x);
    if (l.portB === undefined) l.portB = Math.atan2(a.y - b.y, a.x - b.x);
    const ra = radiusOf(a) * RING;
    const rb = radiusOf(b) * RING;
    const ua = { x: Math.cos(l.portA), y: Math.sin(l.portA) };
    const ub = { x: Math.cos(l.portB), y: Math.sin(l.portB) };
    const p0 = { x: a.x + ua.x * ra, y: a.y + ua.y * ra };
    const p3 = { x: b.x + ub.x * rb, y: b.y + ub.y * rb };
    const dx = p3.x - p0.x;
    const dy = p3.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const baseReach = L.clamp(len * 0.37, 28, 280);
    // Keep normal links lush and sinuous; only shorten a handle when its port was forced
    // steeply off-axis by a label or neighbour, eliminating sharp kinked elbows.
    const devA = Math.abs(turnOf(l.portA - Math.atan2(dy, dx)));
    const devB = Math.abs(turnOf(l.portB - Math.atan2(-dy, -dx)));
    const reachA = baseReach * L.lerp(1, 0.56, smooth(0.38, 0.95, devA));
    const reachB = baseReach * L.lerp(1, 0.56, smooth(0.38, 0.95, devB));
    // Lightweight control-point bundling: long cross-island links gently bend
    // toward the central ocean strait so parallel jumps flow as a coherent current.
    const crossIsland = a.quadrant && b.quadrant && a.quadrant !== b.quadrant && len > 680;
    const bundleK = crossIsland ? 0.14 * smooth(680, 1280, len) : 0;
    const c1 = {
      x: L.lerp(p0.x + ua.x * reachA, 0, bundleK),
      y: L.lerp(p0.y + ua.y * reachA, 0, bundleK),
    };
    const c2 = {
      x: L.lerp(p3.x + ub.x * reachB, 0, bundleK),
      y: L.lerp(p3.y + ub.y * reachB, 0, bundleK),
    };

    let e1 = l.te1 || 0;
    let e2 = l.te2 || 0;
    const at = (s) => cpoint(p0, { x: c1.x + nx * e1, y: c1.y + ny * e1 }, { x: c2.x + nx * e2, y: c2.y + ny * e2 }, p3, s);
    const lean = Math.sin(l.seed * 3.1) > 0 ? 1 : -1;
    // The way round things is worked out afresh only every fourth frame (links take turns); in between it is kept.
    const fresh = l.te1 === undefined || (frameNo + Math.round(l.seed * 7)) % 4 === 0;
    if (fresh) {
      e1 = 0;
      e2 = 0;
    }
    // Only what lies near the curve's reach can be in its way.
    const pad = Math.min(len * 0.35, 160) + 100;
    const x0 = Math.min(p0.x, p3.x, c1.x, c2.x) - pad;
    const x1 = Math.max(p0.x, p3.x, c1.x, c2.x) + pad;
    const y0 = Math.min(p0.y, p3.y, c1.y, c2.y) - pad;
    const y1 = Math.max(p0.y, p3.y, c1.y, c2.y) + pad;
    const nearBy = fresh ? blockers.filter((o) => o.of !== a && o.of !== b && o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1) : [];
    for (let pass = 0; pass < 10 && fresh; pass++) {
      let pen = 0;
      let ws = 0.5;
      let sign = lean;
      for (let k = 2; k <= 26; k++) {
        const s2 = k / 28;
        const p = at(s2);
        for (const o of nearBy) {
          const d = Math.hypot(p.x - o.x, p.y - o.y);
          if (o.r - d > pen) {
            pen = o.r - d;
            ws = s2;
            const side = (p.x - o.x) * nx + (p.y - o.y) * ny;
            sign = Math.abs(side) < 0.5 ? lean : Math.sign(side);
          }
        }
      }
      if (pen <= 0) break;
      const w1 = 3 * ws * (1 - ws) * (1 - ws);
      const w2 = 3 * ws * ws * (1 - ws);
      const q = w1 * w1 + w2 * w2;
      e1 += (sign * (pen + 5) * w1) / q;
      e2 += (sign * (pen + 5) * w2) / q;
    }
    const cap = Math.min(len * 0.28, 125);
    e1 = L.clamp(e1, -cap, cap);
    e2 = L.clamp(e2, -cap, cap);
    l.te1 = e1;
    l.te2 = e2;
    if (l.e1 === undefined) {
      l.e1 = e1;
      l.e2 = e2;
    } else {
      const k = Math.min(1, frameDt * 4);
      l.e1 += (e1 - l.e1) * k;
      l.e2 += (e2 - l.e2) * k;
    }
    const C1 = { x: c1.x + nx * l.e1, y: c1.y + ny * l.e1 };
    const C2 = { x: c2.x + nx * l.e2, y: c2.y + ny * l.e2 };
    const pts = [];
    for (let k = 0; k <= 40; k++) pts.push(cpoint(p0, C1, C2, p3, k / 40));
    l.path = pts.filter((_, i) => i % 3 === 1 && i > 3 && i < 37);   // for the physics: where the line runs
    return { pts, ua, ub };
  }

  /** A short thread's one handle: a gentle bow to one side and a little sag. */
  function bow(a, b, seed, k = 0.12) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const side = Math.sin(seed * 2.3) > 0 ? 1 : -1;
    return {
      x: (a.x + b.x) / 2 - (dy / len) * k * len * side,
      y: (a.y + b.y) / 2 + (dx / len) * k * len * side + len * 0.04,
    };
  }

  /** Where, going from `from` toward `to`, the curve first comes `r` from its end: found coarsely, then halved down. */
  function cut(fn, from, to, r) {
    const o = fn(from);
    const far = (s) => {
      const p = fn(s);
      return Math.hypot(p.x - o.x, p.y - o.y) >= r;
    };
    let prev = from;
    for (let k = 1; k <= 48; k++) {
      const s = from + ((to - from) * k) / 48;
      if (far(s)) {
        let lo = prev;
        let hi = s;
        for (let j = 0; j < 16; j++) {
          const m = (lo + hi) / 2;
          if (far(m)) hi = m;
          else lo = m;
        }
        return hi;
      }
      prev = s;
    }
    return to;
  }

  /** Sample a curve between two distances from its ends, so it meets each node at its rim exactly. */
  function sample(fn, ra, rb, n = 36) {
    const s0 = ra > 0 ? cut(fn, 0, 1, ra) : 0;
    const s1 = rb > 0 ? cut(fn, 1, 0, rb) : 1;
    const pts = [];
    for (let k = 0; k <= n; k++) pts.push(fn(s0 + ((s1 - s0) * k) / n));
    return pts;
  }

  function trace(c, pts, upto = 1) {
    const last = Math.max(1, Math.round((pts.length - 1) * upto));
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k <= last; k++) c.lineTo(pts[k].x, pts[k].y);
    return last;
  }

  /* ── Drawing: small parts ─────────────────────────────── */

  /** A drop's outline: a circle kept from being a compass circle by two slow low harmonics. */
  function blob(x, y, r, seed, amp) {
    ctx.beginPath();
    const N = 44;
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * TAU;
      const f = 1 + amp * (0.05 * Math.sin(2 * a + seed + t * 0.7) + 0.028 * Math.sin(3 * a + seed * 1.7 - t * 0.45));
      const px = x + Math.cos(a) * r * f;
      const py = y + Math.sin(a) * r * f;
      if (k) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  /* Halos and cores are the same few soft discs over and over, in a handful
     of colours: each is painted once into a small sprite and stamped after
     that, its strength given by the stamp's opacity. Colours are rounded to
     steps of 8 so a sweep of colour does not paint a new sprite every frame. */
  const sprites = new Map();
  function sprite(kind, c) {
    const q = (v) => Math.round(v / 8) * 8;
    const key = `${kind}${q(c[0])},${q(c[1])},${q(c[2])}`;
    let cv = sprites.get(key);
    if (cv) return cv;
    if (sprites.size > 400) sprites.clear();
    cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const cq = [q(c[0]), q(c[1]), q(c[2])];
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (kind === 'halo') {
      grad.addColorStop(0, rgba(cq, 0.32));
      grad.addColorStop(1, rgba(cq, 0));
    } else {
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.22, rgba(cq, 0.85));
      grad.addColorStop(1, rgba(cq, 0));
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    sprites.set(key, cv);
    return cv;
  }

  function stamp(on, cv, x, y, r, a) {
    if (a <= 0.003 || r <= 0) return;
    on.globalCompositeOperation = 'lighter';
    on.globalAlpha = Math.min(1, a);
    on.drawImage(cv, x - r, y - r, r * 2, r * 2);
    on.globalAlpha = 1;
    on.globalCompositeOperation = 'source-over';
  }

  function halo(x, y, c, r, strength, on = ctx) {
    stamp(on, sprite('halo', c), x, y, r, strength * 0.5);
  }

  function core(x, y, c, r, strength) {
    stamp(ctx, sprite('core', c), x, y, r * 2.4, strength);
  }

  /**
   * A ring as glass catches light: brightest on the side toward the key
   * light, falling round to `far` of that on the side away from it, with a
   * wider, fainter pass under it so its edge is soft. Where a conic gradient
   * cannot be had it is drawn even, a little dimmer.
   */
  const KEY_ANGLE = Math.atan2(KEY[1], KEY[0]);
  const rims = new Map();       // conic gradients round the origin, by context, colour and fall-off; placed by translating
  function rimStyle(on, c, far) {
    const key = `${on === gtx ? 'g' : 'c'}${c[0] | 0},${c[1] | 0},${c[2] | 0},${far}`;
    let g = rims.get(key);
    if (g) return g;
    if (rims.size > 300) rims.clear();
    if (on.createConicGradient) {
      g = on.createConicGradient(KEY_ANGLE, 0, 0);
      g.addColorStop(0, rgba(c, 1));
      g.addColorStop(0.2, rgba(c, 0.7));
      g.addColorStop(0.5, rgba(c, far));
      g.addColorStop(0.8, rgba(c, 0.7));
      g.addColorStop(1, rgba(c, 1));
    } else {
      g = rgba(c, 0.7);
    }
    rims.set(key, g);
    return g;
  }

  function rim(x, y, r, c, alpha, w = 0.9, far = 0.22, on = ctx) {
    if (alpha <= 0.003) return;
    const style = rimStyle(on, c, far);
    on.save();
    on.translate(x, y);
    on.beginPath();
    on.arc(0, 0, r, 0, TAU);
    on.strokeStyle = style;
    on.globalAlpha = Math.min(1, alpha * 0.2);
    on.lineWidth = w * 3.4;
    on.stroke();
    on.globalAlpha = Math.min(1, alpha);
    on.lineWidth = w;
    on.stroke();
    on.restore();
  }

  function ring(x, y, r, colour, w = 0.8, from = 0, to = TAU, on = ctx) {
    on.beginPath();
    on.arc(x, y, r, from, to);
    on.strokeStyle = colour;
    on.lineWidth = w;
    on.stroke();
  }

  /**
   * A drop of liquid on the glass. Clear in the middle; the rim carries it:
   * one wet highlight toward the key light, a crescent of gathered light on
   * the far side, and between them the edge is left to the dark.
   */
  function drop(x, y, r, c, alpha, seed) {
    blob(x, y, r, seed, 1);
    const body = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r * 1.05);
    body.addColorStop(0, rgba(c, 0.05 * alpha));
    body.addColorStop(0.7, rgba(c, 0.1 * alpha));
    body.addColorStop(1, rgba(c, 0.24 * alpha));
    ctx.fillStyle = body;
    ctx.fill();

    const rim = ctx.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.7, y + r * 0.8);
    rim.addColorStop(0, `rgba(255,255,255,${Math.min(1, 0.7 * alpha).toFixed(3)})`);
    rim.addColorStop(0.45, rgba(c, 0.26 * alpha));
    rim.addColorStop(1, rgba(c, 0.04 * alpha));
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    ctx.translate(x - r * 0.42, y - r * 0.5);
    ctx.rotate(-0.72);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.26, r * 0.085, 0, 0, TAU);
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, 0.55 * alpha).toFixed(3)})`;
    ctx.fill();
    ctx.restore();
  }

  /* A crystal: an eightfold stone, turned about its axis and leaning back a
     little so the crown shows. Facets take their colour from the way they
     face, as thin film does; their edges are drawn three times, a hair
     apart, so the light parts at them. The same cut, faint and still, is the
     mark an unreached mind leaves on the glass. */
  const TILT = 0.42;

  function stone(angle) {
    const ct = Math.cos(TILT);
    const st = Math.sin(TILT);
    const v = [[0, -1.08, 0]];
    for (let k = 0; k < 8; k++) {
      const a = angle + (k * TAU) / 8;
      v.push([Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66]);
    }
    v.push([0, 1.02, 0]);
    return v.map(([x, y, z]) => [x, y * ct - z * st, y * st + z * ct]);
  }

  function facets(v) {
    const out = [];
    for (let k = 0; k < 8; k++) {
      const g0 = 1 + k;
      const g1 = 1 + ((k + 1) % 8);
      out.push([0, g0, g1], [9, g1, g0]);
    }
    return out.map((f) => {
      const [a, b, c] = f.map((i) => v[i]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) n = n.map((q) => -q);
      return { f, n: unit(n) };
    }).filter((face) => face.n[2] > 0.02);
  }

  function crystal(x, y, r, angle, alpha, ghost) {
    const v = stone(angle);
    const faces = facets(v);
    const P = (i) => [x + v[i][0] * r, y + v[i][1] * r];

    if (!ghost) {
      for (const { f, n } of faces) {
        const diffuse = Math.max(0, n[0] * KEY[0] + n[1] * KEY[1] + n[2] * KEY[2]);
        const spec = Math.pow(Math.max(0, n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]), 14);
        const hue = ((Math.atan2(n[1], n[0]) * 180) / Math.PI + 360 + angle * 50) % 360;
        ctx.beginPath();
        f.forEach((i, k) => (k ? ctx.lineTo(...P(i)) : ctx.moveTo(...P(i))));
        ctx.closePath();
        ctx.fillStyle = `hsla(${hue.toFixed(0)},86%,74%,${(alpha * (0.09 + 0.3 * diffuse)).toFixed(3)})`;
        ctx.fill();
        if (spec > 0.02) {
          ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.5 * spec).toFixed(3)})`;
          ctx.fill();
        }
      }
    }

    const edges = new Set();
    for (const { f } of faces) {
      for (let k = 0; k < 3; k++) {
        const a = f[k];
        const b = f[(k + 1) % 3];
        edges.add(a < b ? `${a}-${b}` : `${b}-${a}`);
      }
    }
    const stroke = (dx, colour) => {
      ctx.beginPath();
      edges.forEach((e) => {
        const [a, b] = e.split('-').map(Number);
        const pa = P(a);
        const pb = P(b);
        ctx.moveTo(pa[0] + dx, pa[1]);
        ctx.lineTo(pb[0] + dx, pb[1]);
      });
      ctx.strokeStyle = colour;
      ctx.stroke();
    };
    ctx.lineWidth = ghost ? 0.8 : 0.7;
    stroke(0, ghost ? `rgba(214,234,255,${alpha.toFixed(3)})` : `rgba(255,255,255,${(0.5 * alpha).toFixed(3)})`);
    if (!ghost) {
      ctx.globalCompositeOperation = 'lighter';
      stroke(0.9, `rgba(255,128,196,${(0.34 * alpha).toFixed(3)})`);
      stroke(-0.9, `rgba(120,226,255,${(0.34 * alpha).toFixed(3)})`);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* ── Drawing: lines ───────────────────────────────────── */

  /**
   * A short thread: one smooth stroke whose light falls away from where it
   * starts to where it ends. Used inside a cluster.
   */
  function strand(a, b, ra, rb, ca, cb, w, a0, a1, seed, upto = 1) {
    const mid = bow(a, b, seed, 0.1);
    const pts = sample((u) => qpoint(a, mid, b, u), ra, rb, 16);
    const last = trace(ctx, pts, upto);
    const p0 = pts[0];
    const p1 = pts[last];
    const g = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
    g.addColorStop(0, rgba(ca, a0));
    g.addColorStop(1, rgba(cb, a1));
    ctx.strokeStyle = g;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  /** A colour from hue (degrees), saturation and lightness (0‥1), as rgb. */
  function hsl(h, sat, lig) {
    const a = sat * Math.min(lig, 1 - lig);
    const f = (k0) => {
      const k = (k0 + h / 30) % 12;
      return (lig - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
    };
    return [f(0), f(8), f(4)];
  }

  /**
   * A long link between concepts, as a chart draws it, in one of three weights:
   *
   *   mind     a link into an emerged mind: the heaviest, its colour turning
   *            to the light of the crystal as it nears it, with the strongest
   *            glow and a signal that runs often
   *   plain    an association: the colour of one end turning into the other
   *   faint    unresolved: a fine line, dim, with no glow and no signal
   *
   * Each is a little heavier where it meets its nodes than in the middle,
   * with a hair of white light down it and its glow on the soft buffer. It
   * leaves each node along the radius, from a short bright socket at the
   * ring. No waver, no strands: the living, fibrous line is Lutie's.
   */
  function link(l, alpha, upto, opts = {}) {
    const pa = l.a;
    const pb = l.b;
    const kind = l.faint ? 'faint' : pa.tier === 'mind' || pb.tier === 'mind' ? 'mind' : 'plain';
    const dense = opts.dense || 0;
    const highlight = !!opts.highlight;
    const budEdge = !!opts.budEdge;
    const quiet = dense > 0 && kind === 'plain' && !highlight && !budEdge;
    const calmMind = dense > 0 && kind === 'mind' && !highlight;
    const lineScale = quiet
      ? L.lerp(1, 0.5, dense)
      : calmMind
        ? L.lerp(1, 0.68, dense)
        : (budEdge && dense > 0 && !highlight ? 0.85 : 1);
    const glowScale = quiet
      ? L.lerp(1, 0.14, dense)
      : calmMind
        ? L.lerp(1, 0.28, dense)
        : (budEdge && dense > 0 && !highlight ? 0.58 : 1);
    const coreScale = quiet
      ? L.lerp(1, 0.22, dense)
      : calmMind
        ? L.lerp(1, 0.34, dense)
        : 1;
    const { pts, ua, ub } = curve(l);
    const ca = RGB[pa.tier];
    const cb = RGB[pb.tier];
    const n = pts.length - 1;
    const last = Math.max(1, Math.round(n * upto));
    const zs = 1 / Math.sqrt(cam.z);
    const spanLen = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    // Industrial distance attenuation + mid-span fade for long cross-island links when unfocused.
    const longK = !highlight && kind !== 'mind' ? smooth(680, 1320, spanLen) : 0;
    const distScale = L.lerp(1, 0.62, longK);
    const mindAtB = pb.tier === 'mind';
    const colourAt = (s2) => {
      const base = mix(ca, cb, s2);
      if (kind !== 'mind') return base;
      const near = mindAtB ? s2 : 1 - s2;
      return mix(base, hsl((s2 * 220 + t * 24 + l.seed * 40) % 360, 0.8, 0.8), 0.15 + 0.45 * near);
    };

    // Its glow.
    if (kind !== 'faint' && glowScale * distScale * alpha > 0.02) {
      trace(gtx, pts, upto);
      const g = gtx.createLinearGradient(pts[0].x, pts[0].y, pts[last].x, pts[last].y);
      const ga = (kind === 'mind' ? 0.4 : 0.38) * alpha * glowScale * L.lerp(1, 0.38, longK);
      g.addColorStop(0, rgba(colourAt(0), ga));
      g.addColorStop(0.5, rgba(colourAt(0.5), ga * L.lerp(1, 0.28, longK)));
      g.addColorStop(1, rgba(colourAt(1), ga));
      gtx.strokeStyle = g;
      gtx.lineWidth = (kind === 'mind' ? (calmMind ? L.lerp(7.5, 5.5, dense) : 7.5) : quiet ? 4 : 6) * zs;
      gtx.stroke();
    }

    // The line: one stroke along it, coloured end to end, with mid-span fade on long cross-atlas jumps.
    const W = { mind: [1.12, 0.72, 0.86], plain: [0.95, 0.7, 0.8], faint: [0.6, 0, 0.24] }[kind];
    const effAlpha = alpha * lineScale * distScale;
    ctx.lineCap = 'round';
    const along = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[last].x, pts[last].y);
    if (longK > 0.02) {
      const midA = L.lerp(1, 0.24, longK);
      const shA = L.lerp(1, 0.72, longK);
      [
        [0, 1],
        [0.2, shA],
        [0.5, midA],
        [0.8, shA],
        [1, 1],
      ].forEach(([k, a]) => along.addColorStop(k, rgba(colourAt(k * upto), a)));
    } else {
      (kind === 'mind' ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]).forEach((k) => along.addColorStop(k, rgba(colourAt(k * upto), 1)));
    }
    ctx.strokeStyle = along;
    ctx.globalAlpha = Math.min(1, W[2] * effAlpha);
    trace(ctx, pts, upto);
    const widthScale = quiet ? L.lerp(1, 0.82, dense) : calmMind ? L.lerp(1, 0.86, dense) : 1;
    ctx.lineWidth = W[0] * widthScale * zs;
    ctx.stroke();
    if (W[1] > 0 && (!quiet || dense < 0.75)) {
      const tip = Math.round(n * 0.14);
      const tipK = quiet || calmMind ? 0.35 : 0.7;
      ctx.lineWidth = (W[0] * widthScale + W[1] * tipK) * zs;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i <= Math.min(tip, last); i++) ctx.lineTo(pts[i].x, pts[i].y);
      if (upto >= 1) {
        ctx.moveTo(pts[n - tip].x, pts[n - tip].y);
        for (let i = n - tip + 1; i <= n; i++) ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (kind !== 'faint' && coreScale * effAlpha > 0.04) {
      trace(ctx, pts, upto);
      ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, (kind === 'mind' ? 0.34 : 0.3) * effAlpha * coreScale).toFixed(3)})`;
      ctx.lineWidth = 0.45 * zs;
      ctx.stroke();
    }

    // A signal: a short spark every few seconds (more often into a mind); in dense panoramas reserve gentle sparks for mind spines and highlighted threads.
    const struck = t - l.pulse < 1.3;
    const allowSpark = kind === 'mind' || highlight || struck || dense < 0.35;
    if (upto >= 1 && !L.reducedMotion && kind !== 'faint' && allowSpark) {
      const rate = kind === 'mind' ? (calmMind ? 0.2 : 0.28) : 0.16;
      const at = struck ? (t - l.pulse) / 1.2 : ((t * rate + l.seed * 0.37) % 1.6) - 0.3;
      if (at > 0 && at < 1) {
        const head = Math.round(at * n);
        const tail = Math.max(0, head - Math.round(n * (kind === 'mind' ? 0.15 : 0.12)));
        const h = pts[head];
        const tl = pts[tail];
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        for (let i = tail + 1; i <= head; i++) ctx.lineTo(pts[i].x, pts[i].y);
        const spark = ctx.createLinearGradient(tl.x, tl.y, h.x, h.y);
        const softSpark = calmMind ? L.lerp(1, 0.58, dense) : 1;
        const k = Math.sin(at * Math.PI) * (struck ? 1 : 0.72) * softSpark;
        spark.addColorStop(0, 'rgba(255,255,255,0)');
        spark.addColorStop(1, `rgba(255,255,255,${Math.min(1, 0.85 * k * alpha).toFixed(3)})`);
        ctx.strokeStyle = spark;
        ctx.lineWidth = (kind === 'mind' ? (calmMind ? 1.45 : 1.8) : 1.6) * zs;
        ctx.globalCompositeOperation = 'lighter';
        ctx.stroke();
        halo(h.x, h.y, colourAt(at), kind === 'mind' ? (calmMind ? 8 : 10) : 9, k * alpha * 1.15);
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // What grew on it: each word a small lozenge on a short stem off the line,
    // in the colour of both its ends — bright as it forms, then quieter.
    // In dense panoramas, background lozenges recede until hovered or zoomed in.
    const bridged = mix(mix(ca, cb, 0.5), [240, 250, 255], 0.25);
    const bridgeClose = smooth(0.68, 0.86, cam.z);
    (l.bridges || []).forEach((br) => {
      br.shown = 0;
      if (upto < 1) return;
      const age = t - br.bornAt;
      const vis = dense <= 0.01 ? 1 : Math.max(bridgeClose, highlight ? 1 : 0, age < 4.5 ? 1 - smooth(3.0, 4.5, age) : 0);
      if (vis <= 0.02) return;
      const i = Math.round(br.s * n);
      const p = pts[i];
      const fore = pts[Math.min(n, i + 1)];
      const back = pts[Math.max(0, i - 1)];
      const tx = fore.x - back.x;
      const ty = fore.y - back.y;
      const tl = Math.hypot(tx, ty) || 1;
      const nx0 = -ty / tl;
      const ny0 = tx / tl;
      // Direct bridge stems outward away from any loop heart, StarBud, or nearby Mind crystal.
      let side = br.side;
      let repel = loopCentreOf(l);
      if (!repel) {
        let bestD = 240;
        for (const bud of buds) {
          if (bud.hatched) continue;
          const bc = budCentre(bud);
          if (!bc) continue;
          const d = Math.hypot(p.x - bc.x, p.y - bc.y);
          if (d < bestD) { bestD = d; repel = bc; }
        }
        for (const m of nodes) {
          if (m.tier !== 'mind' || !shown(m)) continue;
          const d = Math.hypot(p.x - m.x, p.y - m.y);
          if (d < bestD) { bestD = d; repel = m; }
        }
      }
      if (repel) {
        const dot = (p.x - repel.x) * nx0 + (p.y - repel.y) * ny0;
        side = dot >= 0 ? 1 : -1;
      }
      const nx = nx0 * side;
      const ny = ny0 * side;
      if (age < 0) {
        const run = 1 + age;
        if (run > 0 && !L.reducedMotion) {
          const e = ease(run);
          const qa = pts[Math.round(i * e)];
          const qb = pts[n - Math.round((n - i) * e)];
          core(qa.x, qa.y, ca, 1.8, alpha * 0.9);
          core(qb.x, qb.y, cb, 1.8, alpha * 0.9);
        }
        return;
      }
      const grown = ease(age / 0.7);
      const fresh = 1 - smooth(1.5, 3.5, age);
      const glow = alpha * grown * vis * (0.55 + 0.45 * fresh);
      const stem = 16 * grown;
      const x = p.x + nx * stem;
      const y = p.y + ny * stem;
      const r = TRACE * (0.4 + 0.6 * grown);
      Object.assign(br, { x, y, nx, ny, r, shown: grown * vis });

      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(x - nx * r, y - ny * r);
      ctx.strokeStyle = rgba(bridged, 0.45 * glow);
      ctx.lineWidth = 0.7;
      ctx.stroke();
      if (age < 1.3) ring(x, y, r * (1.2 + age * 2.6), rgba(bridged, 0.36 * (1 - age / 1.3)), 1);
      // A lozenge, not a ring: it belongs to the link, not to either cluster. Lit on the key light's side.
      const lozenge = (c2, hh) => {
        c2.beginPath();
        c2.moveTo(x, y - hh);
        c2.lineTo(x + hh * 0.78, y);
        c2.lineTo(x, y + hh);
        c2.lineTo(x - hh * 0.78, y);
        c2.closePath();
      };
      const hh = r;
      halo(x, y, bridged, r * 3, glow);
      lozenge(ctx, hh);
      ctx.fillStyle = rgba(bridged, 0.1 * glow);
      ctx.fill();
      const lit = ctx.createLinearGradient(x - hh, y - hh, x + hh, y + hh);
      lit.addColorStop(0, rgba([255, 255, 255], 0.95 * glow));
      lit.addColorStop(0.5, rgba(bridged, 0.6 * glow));
      lit.addColorStop(1, rgba(bridged, 0.18 * glow));
      ctx.strokeStyle = lit;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (fresh > 0) {
        lozenge(gtx, hh);
        gtx.strokeStyle = rgba(bridged, 0.45 * glow * fresh);
        gtx.lineWidth = 1.6;
        gtx.stroke();
      }
      core(x, y, bridged, r * 0.24, glow * 0.9);
    });

    // Where it leaves each node: a short bright socket along the radius, at the ring.
    const sockets = upto < 1 ? [[pa, ua]] : [[pa, ua], [pb, ub]];
    sockets.forEach(([node, u]) => {
      const r = radiusOf(node) * RING;
      const c = mix(RGB[node.tier], [255, 255, 255], 0.5);
      ctx.beginPath();
      ctx.moveTo(node.x + u.x * (r - 2), node.y + u.y * (r - 2));
      ctx.lineTo(node.x + u.x * (r + 5), node.y + u.y * (r + 5));
      ctx.strokeStyle = rgba(c, (kind === 'faint' ? 0.3 : 0.95) * effAlpha);
      ctx.lineWidth = (kind === 'faint' ? 1 : kind === 'mind' ? (calmMind ? 1.8 : 2.1) : quiet ? 1.5 : 2) * zs;
      ctx.stroke();
      if (kind !== 'faint' && (!quiet || dense < 0.5)) halo(node.x + u.x * r, node.y + u.y * r, RGB[node.tier], 8, Math.min(1, effAlpha * (calmMind ? 0.55 : 1)));
    });
  }

  /**
   * A thread of liquid drawn out of a concept. Free, it thins from the drop
   * to a bead at its end; once it has taken hold of another concept it is a
   * bridge, thick at both ends and narrowing to a waist between, as a drop
   * does just before it divides. `through` bends it through a point.
   */
  function filament(a, ca, b, cb, wa, wb, bridge, alpha, through) {
    const c = through
      ? { x: 2 * through.x - (a.x + b.x) / 2, y: 2 * through.y - (a.y + b.y) / 2 }
      : bow(a, b, 1.3, 0.1);
    const left = [];
    const right = [];
    const N = 28;
    for (let k = 0; k <= N; k++) {
      const s = k / N;
      const p = qpoint(a, c, b, s);
      const p2 = qpoint(a, c, b, Math.min(1, s + 0.01));
      const p1 = qpoint(a, c, b, Math.max(0, s - 0.01));
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const l = Math.hypot(dx, dy) || 1;
      const w = bridge
        ? 0.7 + (wa - 0.7) * Math.pow(1 - s, 3) + (wb - 0.7) * Math.pow(s, 3)
        : 0.7 + (wa - 0.7) * Math.pow(1 - s, 2.4);
      left.push([p.x - (dy / l) * w, p.y + (dx / l) * w]);
      right.push([p.x + (dy / l) * w, p.y - (dx / l) * w]);
    }
    ctx.beginPath();
    left.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let k = right.length - 1; k >= 0; k--) ctx.lineTo(...right[k]);
    ctx.closePath();
    const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    grad.addColorStop(0, rgba(ca, 0.32 * alpha));
    grad.addColorStop(1, rgba(cb, 0.32 * alpha));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = `rgba(236,248,255,${(0.32 * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    return c;
  }

  function bead(x, y, c, alpha) {
    drop(x, y, 4.6, c, alpha * 1.3, 0.4);
    core(x, y, c, 1.4, alpha * 0.8);
  }

  /* ── Drawing: the field ───────────────────────────────── */

  const REGION_META = [
    { id: 'water', title: 'I · 水域本能', tint: [110, 194, 245] },
    { id: 'human', title: 'II · 人间烟火', tint: [242, 192, 118] },
    { id: 'world', title: 'III · 外界与时间', tint: [176, 206, 232] },
    { id: 'boundary', title: 'IV · 边界与自我', tint: [168, 188, 242] },
  ];

  /** Subtle deep-sea nebula halos and dynamically positioned astronomical headers for the 4 cognitive islands. */
  function drawRegions() {
    const atlas = smooth(1.2, 1.55, extent);
    if (atlas <= 0.01) return;
    const z = cam.z;
    const labelFade = atlas * (1 - smooth(0.85, 1.25, z) * 0.45);
    const liveNodes = nodes.filter(n => n.onChart && shown(n));
    ctx.save();
    for (const region of REGION_META) {
      const members = liveNodes.filter(n => n.quadrant === region.id);
      if (members.length < 2) continue;
      let cx = 0;
      let cy = 0;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const m of members) {
        cx += m.x;
        cy += m.y;
        if (m.y < minY) minY = m.y;
        if (m.y > maxY) maxY = m.y;
      }
      cx /= members.length;
      cy /= members.length;
      let rad = 180;
      for (const m of members) rad = Math.max(rad, Math.hypot(m.x - cx, m.y - cy) + 130);
      const sc = toScreen(cx, cy);
      const sr = rad * z;
      const neb = ctx.createRadialGradient(sc.x, sc.y, 0, sc.x, sc.y, sr);
      neb.addColorStop(0, rgba(region.tint, 0.048 * atlas));
      neb.addColorStop(0.55, rgba(region.tint, 0.02 * atlas));
      neb.addColorStop(1, rgba(region.tint, 0));
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, sr, 0, TAU);
      ctx.fill();

      // Anchor each region's quiet title just outside its live cluster edge (away from HUDs & nodes).
      const topScreen = toScreen(cx, minY);
      const botScreen = toScreen(cx, maxY);
      const isBottomArc = cy > 260 && Math.abs(cx) < 420;
      let hx = sc.x;
      let hy = isBottomArc ? topScreen.y - 44 : topScreen.y - 46;
      if (hy < 138) hy = isBottomArc ? topScreen.y - 34 : Math.min(840, botScreen.y + 52);
      // Avoid top-left / top-right corner HUD vesicles
      if (hx < 370 && hy < 225) hy = Math.max(hy, 230);
      if (hx > width - 340 && hy < 165) hy = 170;
      // Nudge away if any live node sits too close
      for (let tries = 0; tries < 3; tries++) {
        const hit = liveNodes.find(m => {
          const mp = toScreen(m.x, m.y);
          return Math.abs(mp.x - hx) < 62 && Math.abs(mp.y - hy) < 42;
        });
        if (!hit) break;
        const mp = toScreen(hit.x, hit.y);
        hy += hy <= mp.y ? -26 : 26;
      }
      ctx.font = `400 10px ${WORD_FONT}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = '3.2px';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba(mix(region.tint, [215, 238, 250], 0.55), 0.34 * labelFade);
      ctx.fillText(region.title, hx, hy);
      const tw = ctx.measureText(region.title).width;
      const rule = ctx.createLinearGradient(hx - tw * 0.72, hy + 10, hx + tw * 0.72, hy + 10);
      rule.addColorStop(0, rgba(region.tint, 0));
      rule.addColorStop(0.5, rgba(region.tint, 0.18 * labelFade));
      rule.addColorStop(1, rgba(region.tint, 0));
      ctx.strokeStyle = rule;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(hx - tw * 0.72, hy + 10);
      ctx.lineTo(hx + tw * 0.72, hy + 10);
      ctx.stroke();
    }
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();
  }

  /**
   * What is not yet charted, drawn in stage px, each point at its own depth:
   * two long arcs fading in and out, small grey rings, and specks. All of it
   * fainter and smaller than anything lit.
   */
  function drawField() {
    drawRegions();
    const z = cam.z;
    const W = width;
    const vis = (p) => p.x > -60 && p.x < W + 60 && p.y > -60 && p.y < 1084;

    ctx.lineWidth = 0.7;
    orbits.forEach((o) => {
      const c = toScreen(o.x * extent, o.y * extent, o.p);
      const N = 12;
      for (let k = 0; k < N; k++) {
        const a = o.a0 + ((o.a1 - o.a0) * k) / N;
        const b = o.a0 + ((o.a1 - o.a0) * (k + 1)) / N;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, o.rx * extent * z, o.ry * extent * z, o.rot, a, b + 0.002);
        ctx.strokeStyle = rgba(GREY, o.a * Math.sin(((k + 0.5) / N) * Math.PI));
        ctx.stroke();
      }
    });

    // Specks, three shades of them, each shade one fill; a speck moves from shade to shade as it twinkles.
    const shades = [new Path2D(), new Path2D(), new Path2D()];
    const sr = Math.sqrt(z);
    dust.forEach((d) => {
      const p = toScreen(d.x, d.y, d.p);
      if (!vis(p)) return;
      const tw = L.reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(t * 0.8 + d.seed * 3);
      const k = Math.min(2, Math.floor(d.a * tw * 10));
      shades[k].moveTo(p.x + d.r * sr, p.y);
      shades[k].arc(p.x, p.y, d.r * sr, 0, TAU);
    });
    shades.forEach((path, k) => {
      ctx.fillStyle = rgba(GREY, 0.08 + k * 0.08);
      ctx.fill(path);
    });

    // The small grey rings, near and far, one stroke each; the few specks among them, one fill.
    const nearRings = new Path2D();
    const farRings = new Path2D();
    const specks = new Path2D();
    field.forEach((f) => {
      const p = toScreen(f.x, f.y, f.p);
      if (!vis(p)) return;
      if (f.ring) {
        const path = f.p > 0.97 ? nearRings : farRings;
        path.moveTo(p.x + f.r * z, p.y);
        path.arc(p.x, p.y, f.r * z, 0, TAU);
      } else {
        specks.moveTo(p.x + 1.2 * sr, p.y);
        specks.arc(p.x, p.y, 1.2 * sr, 0, TAU);
      }
    });
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = rgba(GREY, 0.27);
    ctx.stroke(nearRings);
    ctx.strokeStyle = rgba(GREY, 0.15);
    ctx.stroke(farRings);
    ctx.fillStyle = rgba(GREY, 0.3);
    ctx.fill(specks);
  }

  /* ── Drawing: clusters ────────────────────────────────── */

  /** How lit a trace is now: with its concept, or opening out of a mind after it sets; −1 while its concept is not lit. */
  function satShown(s) {
    if (!shown(s.of)) return -1;
    if (s.asleep) return s.wokeAt === null || t < s.wokeAt ? -1 : ease((t - s.wokeAt) / 0.6);
    return ease((t - Math.max(s.bornAt, s.of.litAt + 0.15)) / 0.6);
  }

  function drawCluster(n, alpha, dense = 0) {
    const c = RGB[n.tier];
    const lit = shown(n);
    const open = Math.max(n.reveal || 0, smooth(Math.max(cam.fit * 1.15, 0.82), Math.max(cam.fit * 1.45, 1.05), cam.z));
    const baseQuiet = L.lerp(0.72, 0.54, dense);
    const quiet = baseQuiet + (1 - baseQuiet) * open;      // a cluster not looked at is a little quieter
    alpha *= quiet;
    const rIn = lit ? radiusOf(n) * RING : n.tier === 'mind' ? 32 : 11;

    // The threads, gathered by kind into four strokes; a thread still growing is drawn on its own.
    const paths = { spoke: new Path2D(), twig: new Path2D(), greySpoke: new Path2D(), greyTwig: new Path2D() };
    n.sats.forEach((s) => {
      const k = satShown(s);
      if (k === 0) return;
      const host = hangOf(s);
      const fromR = s.to >= 0 ? host.r + 0.5 : rIn + 0.5;
      const spoke = s.to < 0;
      if (k > 0 && k < 1) {
        strand(host, s, fromR, s.r + 0.5, c, c, spoke ? 1 : 0.7, (spoke ? 0.55 : 0.36) * alpha, (spoke ? 0.24 : 0.16) * alpha, s.seed, k);
        return;
      }
      // A quadratic leaves along the line to its handle and arrives along the line from it: that is where to trim it.
      const mid = bow(host, s, s.seed, 0.1);
      const ux = mid.x - host.x;
      const uy = mid.y - host.y;
      const ul = Math.hypot(ux, uy) || 1;
      const vx = s.x - mid.x;
      const vy = s.y - mid.y;
      const vl = Math.hypot(vx, vy) || 1;
      const path = paths[(k < 0 ? 'grey' : '') + (k < 0 ? (spoke ? 'Spoke' : 'Twig') : spoke ? 'spoke' : 'twig')];
      path.moveTo(host.x + (ux / ul) * fromR, host.y + (uy / ul) * fromR);
      path.quadraticCurveTo(mid.x, mid.y, s.x - (vx / vl) * (s.r + 0.5), s.y - (vy / vl) * (s.r + 0.5));
    });
    const strokeOf = (path, colour, a, w) => {
      ctx.strokeStyle = rgba(colour, a);
      ctx.lineWidth = w;
      ctx.stroke(path);
    };
    strokeOf(paths.greySpoke, GREY, 0.15 * alpha, 0.7);
    strokeOf(paths.greyTwig, GREY, 0.11 * alpha, 0.7);
    strokeOf(paths.spoke, c, 0.4 * alpha, 1);
    strokeOf(paths.twig, c, 0.26 * alpha, 0.7);
    mark('cluster threads');

    n.sats.forEach((s) => {
      const k = satShown(s);
      if (k === 0) return;
      const twig = !s.word;
      if (k < 0) {
        if (twig) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, 1.3, 0, TAU);
          ctx.fillStyle = rgba(GREY, 0.3 * alpha);
          ctx.fill();
        } else {
          rim(s.x, s.y, s.r, GREY, 0.32 * alpha, 0.8, 0.3);
        }
        return;
      }
      const r = s.r * (0.4 + 0.6 * k);
      if (s.kind === 'seed') {
        rim(s.x, s.y, r, RGB.knowledge, alpha * k, 1.3, .5);
        rim(s.x, s.y, r + 3, RGB.knowledge, alpha * k * .48, .8, .4);
        return;
      }
      if (s.asleep && t - s.wokeAt < 1.3) ring(s.x, s.y, r * (1.2 + (t - s.wokeAt) * 2.6), rgba(c, 0.36 * (1 - (t - s.wokeAt) / 1.3)), 1);
      if (twig) {
        core(s.x, s.y, c, r * 0.5, alpha * k * (0.45 + 0.4 * open));
        return;
      }
      halo(s.x, s.y, c, r * 3.4, alpha * k * L.lerp(0.8, 0.45, dense * (1 - open)));
      rim(s.x, s.y, r, c, 0.9 * alpha * k, 0.9, 0.25);
      if (dense < 0.5 || open > 0.2) ring(s.x, s.y, r, rgba(c, 0.45 * alpha * k), 1.6, 0, TAU, gtx);
      core(s.x, s.y, c, r * 0.3, alpha * k * 0.85);
    });
    mark('cluster beads');
  }

  /**
   * The small words, in layers, and never on top of one another.
   *
   *   on links   the words that grew between two concepts are what the
   *              player has just won, so they are always shown, and placed
   *              first
   *   in a cluster  a concept's own words come out only when it is looked
   *              at (hovered, or glided to), or when the camera has come in
   *              close; from the whole web they would be noise
   *
   * Each word is tried first on the side away from what it hangs from, then
   * a little round either way, then further; the first place that touches
   * no node, no name and no word already set is where it goes. A word with
   * no room is left out until there is. Drawn in stage px so it keeps its
   * size as the camera comes closer (it grows only a little).
   */
  const WORD_FONT = '"PingFang SC", "Avenir Next", "Helvetica Neue", sans-serif';
  const TRIES = [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.3, -2.3, Math.PI];
  const widths = new Map();      // measured word widths, by word and size

  function drawWords(dim, anchor) {
    const show = smooth(cam.fit * 0.86, cam.fit * 1.0, cam.z);
    if (show <= 0.01) return;
    const close = smooth(Math.max(cam.fit * 1.15, 0.82), Math.max(cam.fit * 1.45, 1.05), cam.z);
    const z = cam.z;
    const size = 10.5 * Math.min(1.25, Math.sqrt(z / Math.max(cam.fit, 0.72)));
    ctx.font = `400 ${size.toFixed(1)}px ${WORD_FONT}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';

    // What already takes room on the screen: every node, and the name under every lit concept.
    const taken = [];
    const disc = (p, r) => taken.push({ x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r });
    nodes.forEach((n) => {
      const p = toScreen(n.x, n.y);
      if (!n.onChart) return;
      const nr = radiusOf(n);
      disc(p, (shown(n) ? nr * RING : 14) * z + 2);
      if (n.lit) {
        const below = nr * RING * z;
        const hw = z < 0.65 ? (n.rank === 'minor' ? 34 : 44) : 66;
        const hh = z < 0.65 && n.tier !== 'mind' ? 22 : 34;
        taken.push({ x0: p.x - hw, y0: p.y + below, x1: p.x + hw, y1: p.y + below + hh });
      }
    });
    sats.forEach((s2) => {
      if (satShown(s2) > 0) disc(toScreen(s2.x, s2.y), s2.r * z + 2);
    });
    links.forEach((l) => (l.bridges || []).forEach((br) => {
      if (br.shown > 0) disc(toScreen(br.x, br.y), br.r * 1.3 * z + 2);
    }));
    // Keep words completely clear of active unhatched StarBud crystals.
    buds.forEach((bud) => {
      if (bud.hatched || !bud.loopNodeIds.every((id) => byId[id]?.lit)) return;
      const bc = budCentre(bud);
      if (bc) disc(toScreen(bc.x, bc.y), 32 * mindBoost() * z + 8);
    });
    const free = (b) => !taken.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);

    const put = (text, at, dx, dy, r, c, alpha) => {
      if (alpha <= 0.04) return;
      const wkey = `${text}@${size.toFixed(1)}`;
      let w = widths.get(wkey);
      if (w === undefined) {
        w = ctx.measureText(text).width + 2;
        widths.set(wkey, w);
      }
      const h = size + 2;
      const base = Math.atan2(dy, dx);
      for (const turn of TRIES) {
        const ux = Math.cos(base + turn);
        const uy = Math.sin(base + turn);
        const cx = at.x + ux * (r + 4 + w / 2 * Math.abs(ux));
        const cy = at.y + uy * (r + 4 + h / 2 * Math.abs(uy));
        const box = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 };
        if (!free(box)) continue;
        taken.push(box);
        ctx.strokeStyle = `rgba(2, 12, 22, ${(0.75 * Math.min(1, alpha)).toFixed(3)})`;
        ctx.strokeText(text, cx, cy);         // dark edge scales with alpha so dimmed words never leave charcoal smudges
        ctx.fillStyle = rgba(c, alpha);
        ctx.fillText(text, cx, cy);
        return;
      }
    };

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;

    const denseGraph = links.length > 12;
    const bridgeClose = smooth(0.68, 0.86, z);
    links.forEach((l) => {
      const hi = !!anchor && (l.a === anchor || l.b === anchor);
      (l.bridges || []).forEach((br) => {
        if (br.shown <= 0) return;
        const fresh = t - br.bornAt < 4.5 ? 1 - smooth(3.0, 4.5, t - br.bornAt) : 0;
        const vis = denseGraph ? Math.max(bridgeClose, hi ? 1 : 0, fresh) : show;
        if (vis <= 0.02) return;
        const c = mix(mix(RGB[l.a.tier], RGB[l.b.tier], 0.5), [244, 252, 255], 0.6);
        const a = 0.86 * br.shown * vis * Math.max(dim(l.a), dim(l.b));
        put(br.zh, toScreen(br.x, br.y), br.nx, br.ny, br.r * 1.3 * z, c, a);
      });
    });

    // Clusters most looked at first, so theirs get the room; while inspecting one concept, keep distant background trace words tucked away.
    nodes
      .filter((n) => shown(n) && Math.max(n.reveal || 0, anchor && n !== anchor ? 0 : close) > 0.02)
      .sort((a, b) => (b.reveal || 0) - (a.reveal || 0))
      .forEach((n) => {
        const open = Math.max(n.reveal || 0, anchor && n !== anchor ? 0 : close);
        n.sats.forEach((s2) => {
          if (!s2.zh) return;
          const k = satShown(s2);
          if (k <= 0) return;
          const host = hangOf(s2);
          const c = mix(RGB[n.tier], [236, 248, 255], 0.55);
          put(s2.zh, toScreen(s2.x, s2.y), s2.x - host.x, s2.y - host.y, s2.r * z, c, 0.7 * k * open * show * dim(n));
        });
      });

    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }

  /** A concept not yet lit: a hollow mark in its rings, grey; a mind's slot is the stone's outline. */
  function slot(n, alpha) {
    const p = n;
    if (n.extinguished) {
      const radius = n.tier === 'mind' ? 17 : 11;
      ring(n.x, n.y, radius, rgba([158, 160, 162], .50 * alpha), 1);
      ring(n.x, n.y, radius + 8, rgba([158, 160, 162], .16 * alpha), .8, .2, 4.6);
      return;
    }
    if (n.tier === 'mind') {
      crystal(p.x, p.y, 17, 0.4 + n.seed, (n.sealed ? 0.16 : 0.32) * alpha, true);
      rim(p.x, p.y, 32, GREY, (n.sealed ? 0.18 : 0.32) * alpha, 0.8, 0.25);
      rim(p.x, p.y, 50, GREY, (n.sealed ? 0.1 : 0.16) * alpha, 0.7, 0.08);
      return;
    }
    rim(p.x, p.y, 11, GREY, 0.4 * alpha, 0.8, 0.25);
    rim(p.x, p.y, 27, GREY, 0.14 * alpha, 0.7, 0.08);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.4, 0, TAU);
    ctx.fillStyle = rgba(GREY, 0.42 * alpha);
    ctx.fill();
  }

  /**
   * A lit concept: the drop and its core, held in two rings — an inner one,
   * thin and unbroken, and an outer one fainter, with two small beads going
   * round them. For a moment after it is lit it condenses: it swells into
   * place and a ring runs out through the water.
   */
  function concept(n, alpha, focus, dense = 0) {
    const p = n;
    const c = RGB[n.tier];
    const age = t - n.litAt;
    const swell = n.tier === 'mind' && age < 0.7 ? 1 + 0.14 * Math.sin((age / 0.7) * Math.PI) : 1;
    const scale = (0.35 + 0.65 * ease(age / 0.55)) * swell;
    const r = radiusOf(n) * scale;
    const minor = n.rank === 'minor';
    const breath = n.tier === 'perception' && !L.reducedMotion ? 0.86 + 0.14 * Math.sin(t * 1.9 + n.seed) : 1;
    const lift = focus ? 1.35 : 1;
    const calm = dense > 0 && n.tier !== 'mind' && !focus ? L.lerp(1, minor ? 0.66 : 0.82, dense) : 1;
    const spin = L.reducedMotion ? 0 : t * 0.16 + n.seed;

    if (age < 1.6) {
      const k = age / 1.6;
      ring(p.x, p.y, r * (1.2 + k * 3.2), n.tier === 'mind' ? `rgba(236,244,255,${(0.34 * (1 - k)).toFixed(3)})` : rgba(c, 0.32 * (1 - k)), 1);
    }

    halo(p.x, p.y, c, r * (n.tier === 'mind' ? 3.6 : minor ? 2.7 : 3.1), alpha * breath * lift * calm);
    // The inner ring a lit rim; minor stars shed their outer orbit in dense panoramas so 3 tiers read effortlessly.
    rim(p.x, p.y, r * RING, c, (minor ? 0.56 : 0.68) * alpha * lift, minor ? 0.8 : 0.92, 0.2);
    rim(p.x, p.y, r * RING, c, (minor ? 0.36 : 0.52) * alpha * lift * calm, (minor ? 1.9 : 2.4) / Math.sqrt(cam.z), 0.15, gtx);
    const orbitVis = minor && !focus ? 1 - smooth(0.25, 0.55, dense) : 1;
    if (orbitVis > 0.02) {
      rim(p.x, p.y, r * ORBIT, c, 0.26 * alpha * calm * orbitVis, 0.7, 0.02);
    }
    const beads = minor && !focus && dense > 0.4 ? 1 : 2;
    for (let k = 0; k < beads; k++) {
      const a = spin * (k ? -0.7 : 1) + k * 2.4;
      const rr = k ? r * ORBIT : r * RING;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, k ? 1.3 : (minor ? 1.25 : 1.6), 0, TAU);
      ctx.fillStyle = rgba(c, (minor ? 0.68 : 0.82) * alpha);
      ctx.fill();
    }

    if (n.tier === 'mind') {
      // A thin film of colour round its inner ring, sliding slowly, and a faint cross through it, as the reticle of the scope it is seen in.
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 6; k++) {
        const a0 = (k / 6) * TAU + (L.reducedMotion ? 0 : t * 0.12);
        ring(p.x, p.y, r * 1.38, `hsla(${((t * 16 + k * 60) % 360).toFixed(0)},90%,74%,${(0.3 * alpha).toFixed(3)})`, 1.1, a0, a0 + TAU / 9);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.moveTo(p.x - r * 4.2, p.y);
      ctx.lineTo(p.x - r * ORBIT - 4, p.y);
      ctx.moveTo(p.x + r * ORBIT + 4, p.y);
      ctx.lineTo(p.x + r * 4.2, p.y);
      ctx.moveTo(p.x, p.y - r * 4.2);
      ctx.lineTo(p.x, p.y - r * ORBIT - 4);
      const fade = ctx.createLinearGradient(p.x - r * 4.2, p.y, p.x + r * 4.2, p.y);
      fade.addColorStop(0, 'rgba(236,244,255,0)');
      fade.addColorStop(0.3, `rgba(236,244,255,${(0.22 * alpha).toFixed(3)})`);
      fade.addColorStop(0.7, `rgba(236,244,255,${(0.22 * alpha).toFixed(3)})`);
      fade.addColorStop(1, 'rgba(236,244,255,0)');
      ctx.strokeStyle = fade;
      ctx.lineWidth = 0.7;
      ctx.stroke();

      blob(p.x, p.y, r * 1.22, n.seed, 0.5);
      ctx.fillStyle = `rgba(200,224,255,${(0.04 * alpha).toFixed(3)})`;
      ctx.fill();
      const stoneSpin = L.reducedMotion ? 0 : t * 0.22 + 2.6 * (1 - ease(age / 1.8));
      crystal(p.x, p.y, r * 0.95, n.seed + stoneSpin, alpha, false);
      core(p.x, p.y, [255, 255, 255], r * 0.16, alpha * 0.8 * lift);
      if (age > 0.1 && age < 0.7) {
        const k = Math.sin(((age - 0.1) / 0.6) * Math.PI);
        const gx = p.x - r * 0.38;
        const gy = p.y - r * 0.5;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255,255,255,${(0.8 * k).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(gx - r * 0.9 * k, gy);
        ctx.lineTo(gx + r * 0.9 * k, gy);
        ctx.moveTo(gx, gy - r * 0.6 * k);
        ctx.lineTo(gx, gy + r * 0.6 * k);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
      return;
    }

    drop(p.x, p.y, r, c, alpha, n.seed);
    if (n.tier === 'knowledge') {
      // A symbol fixed inside it: a small cut mark that turns, slowly, and does not breathe.
      const a0 = L.reducedMotion ? 0.3 : t * 0.12 + n.seed;
      ctx.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = a0 + (k * TAU) / 6;
        const px = p.x + Math.cos(a) * r * 0.5;
        const py = p.y + Math.sin(a) * r * 0.5;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.strokeStyle = `rgba(255,236,204,${(0.5 * alpha).toFixed(3)})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      core(p.x, p.y, c, r * 0.24, alpha * lift);
    } else {
      core(p.x, p.y, c, r * 0.34 * breath, alpha * breath * lift);
    }
  }

  function budCentre(bud) {
    const points = bud.loopNodeIds.map(id => byId[id]).filter(Boolean);
    if (!points.length) return null;
    return { x: points.reduce((x, p) => x + p.x, 0) / points.length,
      y: points.reduce((y, p) => y + p.y, 0) / points.length };
  }

  function drawBuds() {
    const mb = mindBoost();
    for (const bud of buds) {
      if (bud.hatched || !bud.loopNodeIds.every(id => byId[id]?.lit)) continue;
      const at = budCentre(bud);
      if (!at) continue;
      const pulse = L.reducedMotion ? 1 : 1 + .12 * Math.sin(2 * t);
      const c = [216, 187, 248];
      const ready = bud.charge >= bud.required;
      halo(at.x, at.y, c, (ready ? 64 : 44) * pulse * mb, ready ? .95 : .58);
      crystal(at.x, at.y, (ready ? 19 : 12) * pulse * mb, .4, .98, false);
      rim(at.x, at.y, 23 * mb, c, .52);
      if (bud.charge) ring(at.x, at.y, 23 * mb, rgba(RGB.knowledge, .95), 2,
        -Math.PI / 2, -Math.PI / 2 + TAU * bud.charge / bud.required);
    }
  }

  function nudge(from) {
    bodies.forEach((b) => {
      if (b === from || b.of === from) return;
      const dx = b.x - from.x;
      const dy = b.y - from.y;
      const d = Math.hypot(dx, dy) || 1;
      const v = 260 / (1 + d / 160);
      b.vx += (dx / d) * v;
      b.vy += (dy / d) * v;
    });
  }

  const BEAT = { run: .45, swell: 1.15, set: 1.65, done: 2.9 };

  function drawBirth(n) {
    if (!n.birth || n.litAt === null) return;
    const age = t - n.litAt, origin = n.birth;
    if (L.reducedMotion) { n.birth = null; return; }
    if (origin.kind === 'mind') {
      const k = age + BEAT.set;
      if (k < 0) return;
      const [pa, pb] = origin.parents.map(id => byId[id]);
      const ps = n, ca = RGB[pa.tier], cb = RGB[pb.tier];
      if (k < BEAT.set + 0.25) {
        const fade = 1 - smooth(BEAT.set - 0.1, BEAT.set + 0.25, k);
        const swell = smooth(BEAT.swell, BEAT.set, k);
        const c = filament(pa, ca, pb, cb, 6, 6, true, fade, ps);
        if (k > BEAT.run) {
          const s = ease((k - BEAT.run) / (BEAT.swell - BEAT.run)) * 0.5;
          [[s, ca], [1 - s, cb]].forEach(([q, col]) => {
            const p = qpoint(pa, c, pb, q);
            core(p.x, p.y, col, 2.2, fade * (1 - swell * 0.6));
          });
        }
        if (swell > 0) {
          const r = radiusOf(n) * 0.85 * swell;
          drop(ps.x, ps.y, r, [222, 236, 255], fade, n.seed);
          core(ps.x, ps.y, [255, 255, 255], r * 0.3, fade);
        }
      }

      if (age >= 0 && !origin.pushed) { nudge(n); origin.pushed = true; }
      if (k >= BEAT.done) n.birth = null;
      return;
    }
    if (age < -1.1) return;
    if (age > .45) { n.birth = null; return; }
    const k = smooth(-1.1, 0, age);
    const x = L.lerp(origin.x, n.x, k), y = L.lerp(origin.y, n.y, k);
    rim(x, y, 6 + 15 * k, RGB.knowledge, 1 - smooth(0, .45, age), 1.8);
    halo(x, y, RGB.knowledge, 16 + 30 * k, .8);
  }

  function showRecent(node) {
    recentEl.innerHTML = `<i class="web__gem"></i><b>${node.zh}</b><small>${node.en.toUpperCase()}</small>`;
    recentEl.classList.add('is-on');
  }

  /* ── State ────────────────────────────────────────────── */

  // Keep the detached bodies out of the live physics graph. Their last offsets
  // follow the host until the player opens WEB. A saved event can reconstruct
  // the same cluster from the host and its persisted satellites after a reload.
  function syncDecay(web) {
    const event = web.lastDecay;
    if (!event) {
      decay = null;
      delete webEl.dataset.decaySlice;
      delete webEl.dataset.decayState;
      decayNote.hidden = true;
      return;
    }
    if (decay?.slice === event.slice) return;
    const stars = web.extinguishedThisSlice.map(id => byId[id]);
    const detached = new Set(event.lostAmbientIds);
    const old = new Map(sats.map(s => [s.id, s]));
    const leaves = web.ambientSats.filter(s => detached.has(s.id)).map((sat, i) => {
      const host = byId[sat.hostId], body = old.get(sat.id);
      const angle = host.seed + 2.4 * i;
      return { host, angle, dx: body ? body.x - host.x : 56 * Math.cos(angle),
        dy: body ? body.y - host.y : 56 * Math.sin(angle) };
    });
    const threads = event.brokenLinks.map(({from, to}, i) => {
      const a = byId[from], b = byId[to];
      return curve(linked(a, b) || { a, b, seed: 7 + i * 1.3 }).pts;
    });
    decay = { slice: event.slice, stars, leaves, threads, started: null, seen: event.revealed };
    webEl.dataset.decaySlice = String(event.slice);
    webEl.dataset.decayState = event.revealed ? 'seen' : 'pending';
    const lost = stars.map(n => n.zh).join('、');
    const details = [leaves.length && (leaves.length + ' 颗伴星飘散'), lost && (lost + '熄灭')].filter(Boolean);
    decayNote.hidden = !details.length;
    decayNote.textContent = details.length ? '切面 ' + pad2(event.slice) + '　' + details.join(' · ') : '';
  }

  function startDecay() {
    if (!decay || decay.seen || decay.started !== null) return;
    decay.started = performance.now() / 1000;
    webEl.dataset.decayState = 'playing';
  }

  function drawDecay() {
    if (!decay || decay.started === null || decay.seen) return;
    const age = t - decay.started;
    // Give the chart time to come into view before the first shield peels off.
    const k = L.clamp((age - .65) / (L.reducedMotion ? 1.35 : 3.35), 0, 1);
    const fading = 1 - smooth(.23, .93, k);
    const amber = [227, 192, 146];
    for (const points of decay.threads) {
      const last = points.length - 1;
      const end = Math.round(last * .5 * (1 - smooth(.32, .9, k)));
      ctx.beginPath();
      for (const step of [1, -1]) {
        const start = step === 1 ? 0 : last;
        ctx.moveTo(points[start].x, points[start].y);
        for (let i = 1; i <= end; i++) {
          const p = points[start + step * i];
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.strokeStyle = rgba(amber, .7 * fading);
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }
    decay.stars.forEach((n, i) => {
      const life = 1 - smooth(.24 + i * .04, .85 + i * .04, k);
      const r = radiusOf(n) * (.52 + life * .48), c = RGB[n.tier];
      halo(n.x, n.y, c, r * 3, life);
      rim(n.x, n.y, r * RING, c, life * .7);
      if (n.tier === 'mind') crystal(n.x, n.y, r, .4, life, false);
      else drop(n.x, n.y, r, c, life, n.seed);
      core(n.x, n.y, c, r * .42, life);
    });
    for (const leaf of decay.leaves) {
      const {host, angle} = leaf;
      const drift = L.reducedMotion ? 0 : k;
      const x = host.x + leaf.dx + Math.sin(angle + drift * 4) * 38 * drift;
      const y = host.y + leaf.dy + (65 + 18 * Math.cos(angle)) * drift * drift;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + drift * 2.1);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-1, -5, 6, 0);
      ctx.quadraticCurveTo(1, 4, -6, 0);
      ctx.fillStyle = rgba(amber, .88 * (1 - smooth(.35, .95, k)));
      ctx.fill();
      ctx.restore();
    }
    if (k === 1) {
      decay.seen = true;
      webEl.dataset.decayState = 'seen';
    }
  }

  function focalMindsOf(web) {
    // Hatched minds stay locked as focal anchors even during late S33–42 decay so the dying chart never jumps.
    const hatched = web.starBuds.filter(b => b.hatched).map(b => b.targetMindId);
    const litMinds = web.litNodes.filter(id => byId[id]?.tier === 'mind');
    const activeBuds = web.starBuds
      .filter(b => !b.hatched && b.loopNodeIds.every(id => web.litNodes.includes(id)))
      .map(b => b.targetMindId);
    const focal = [...new Set([...hatched, ...litMinds, ...activeBuds])].slice(0, 2);
    return focal.length ? focal : ['boundary'];
  }

  function arrange(web, visible) {
    const ids = [...web.litNodes, ...web.extinguishedNodes];
    const focalMinds = focalMindsOf(web);
    const key = focalMinds.join(',') + '|' + ids.join('/');
    if (key === chartKey) return;
    const positions = catalog.chartAnchors(ids, web.links, { focalMinds });
    const baseCount = NODES.filter(n => n.originalAnchor).length;
    const scale = positions.size <= baseCount ? 1 : Math.max(1, Math.sqrt(positions.size / 12));
    const ySpread = 1 + 0.16 * smooth(baseCount, 36, positions.size);
    const ratio = extent / scale;
    extent = scale;
    cam.fit *= ratio; cam.tz *= ratio; cam.z *= ratio;
    for (const n of nodes) {
      const at = positions.get(n.id);
      const wasPresent = n.onChart;
      n.onChart = !!at;
      if (!at) continue;
      n.ax = (at[0] - .5) * SPAN.w * scale;
      n.ay = (at[1] - .5) * SPAN.h * ySpread * scale;
      if (!chartKey || !wasPresent || !visible) {
        for (const sat of n.sats) { sat.x += n.ax - n.x; sat.y += n.ay - n.y; }
        n.x = n.ax; n.y = n.ay; n.vx = n.vy = 0;
      }
    }
    for (const l of links) l.rest = restOf(l.a, l.b);
    chartKey = key;
  }

  function syncRun(state, previous) {
    finishButton.hidden = state.phase !== 'web_step';
    finishButton.textContent = state.slice === 42 ? '结束本季 · 查看本轮汇总' : '结束本季 · 进入下一切面';
    if (previous && previous.web === state.web) return;
    const web = state.web;
    const visible = L.store.get('mode') === 'web';
    arrange(web, visible && !!previous);
    syncDecay(web);
    buds = web.starBuds;
    for (const n of nodes) {
      const index = web.litNodes.indexOf(n.id);
      const lit = index !== -1;
      if (lit && !n.lit) n.litAt = web.pendingReveal.includes(n.id) ? (visible ? t : null) : -10;
      if (!lit) { n.litAt = null; n.birth = null; }
      if (lit && !n.lit && n.tier === 'mind' && web.pendingReveal.includes(n.id)) {
        const bud = buds.find(b => b.hatched && b.targetMindId === n.id);
        if (bud) {
          const parents = catalog.RECIPES.find(r => r.to === n.id)?.from ?? bud.loopNodeIds;
          n.birth = { kind: 'mind', parents, pushed: false };
          if (visible) n.litAt = L.reducedMotion ? t : t + 2.35;
        }
      }
      n.extinguished = web.extinguishedNodes.includes(n.id);
      n.lit = lit;
      n.n = index + 1;
      label(n);
      n.el.dataset.quadrant = n.quadrant;
      n.el.tabIndex = lit ? 0 : -1;
    }
    syncSatellites(web);
    const liveLinks = web.links.filter(edge => !edge.broken);
    const key = (a, b) => [a,b].sort().join('/');
    const retained = new Set(liveLinks.map(edge => key(edge.from, edge.to)));
    for (let i = links.length - 1; i >= 0; --i) {
      if (!retained.has(key(links[i].a.id, links[i].b.id))) links.splice(i, 1);
    }
    for (const edge of liveLinks) {
      const a = byId[edge.from], b = byId[edge.to];
      if (!a?.lit || !b?.lit || linked(a, b)) continue;
      const association = associationFor(a.id, b.id);
      const info = edge.bridgeZh ? { ...association, bridge: [[edge.bridgeEn || '', edge.bridgeZh]] } : association;
      attachConnection(a, b, info, !previous || !visible);
    }
    refreshRanks();
    spreadSatellites(!previous || !visible);
    const recent = web.litNodes.map(id => byId[id]).filter(n => n?.tier === 'mind').at(-1);
    if (recent) showRecent(recent);
    else { recentEl.classList.remove('is-on'); recentEl.textContent = '—'; }
    entry.classList.toggle('has-news', !visible && (web.pendingReveal.length > 0 || !!(web.lastDecay && !web.lastDecay.revealed)));
    tally();
  }

  function light(id) {
    const before = game.get();
    game.update(state => lightNode(state, id));
    return before !== game.get();
  }

  /** What is printed under a concept: its name and its number, and nothing for one not yet lit. */
  function label(n) {
    n.el.dataset.state = n.lit ? 'lit' : n.extinguished ? 'extinguished' : n.sealed ? 'sealed' : 'slot';
    const name = n.el.querySelector('.web__zh');
    const cap = n.el.querySelector('.web__cap');
    if (n.lit) {
      name.textContent = n.zh;
      cap.textContent = `${pad2(n.n)} / ${TIERS[n.tier].en}`;
      n.el.setAttribute('aria-label', `${n.zh} ${n.en}, ${TIERS[n.tier].zh}`);
    } else {
      name.textContent = '';
      cap.textContent = '';
      n.el.setAttribute('aria-label', n.extinguished ? n.zh + '，已熄灭' : `${n.sealed ? '封存' : '未点亮'}的${TIERS[n.tier].zh}节点`);
    }
  }

  /** The counts at the foot: every lit node of each tier, its traces with it. */
  function tally() {
    Object.keys(TIERS).forEach((tier) => {
      const sum = nodes.filter(n => n.lit && n.tier === tier).length;
      countEls[tier].textContent = pad2(sum);
    });
  }

  function attachConnection(from, to, association, quiet) {
    const link = {
      a: from, b: to, born: quiet ? -10 : t, seed: 7 + links.length * 1.3,
      pulse: quiet ? -10 : t + 0.2, rest: restOf(from, to),
    };
    links.push(link);
    if (association || (from.tier !== 'mind' && to.tier !== 'mind')) associate(link, association, quiet);
  }

  /** Resolve the bridge asynchronously, then commit it to the current run. */
  async function resolve(from, to) {
    if (!to || to === from || !shown(from) || !shown(to)) {
      retract = { from, x: drag?.qx ?? from.x, y: drag?.qy ?? from.y, t0: t };
      drag = null;
      return;
    }
    drag = null;
    const existing = linked(from, to);
    if (existing) { existing.pulse = t; return; }
    const before = game.get();
    if (before.inspiration <= 0) {
      retract = { from, x: to.x, y: to.y, t0: t };
      L.WebInspector?.notify('本季连线灵感已用尽');
      return;
    }
    try {
      const bridge = await provider.resolveLinkBridge(from.id, to.id, contextFor(before, from.id));
      if (game.get() !== before) return;
      game.update(state => addLink(state, from.id, to.id, bridge));
    } catch {
      retract = { from, x: to.x, y: to.y, t0: t };
    }
  }

  /* ── Frame ────────────────────────────────────────────── */

  /* For tuning only: L.Web.bench(frames) runs the web's frame that many times
     back to back, with the canvas flushed after each, and says how long each
     part took on average, in ms. Nothing is measured unless it is asked for. */
  const perf = { on: false, at: 0, acc: {} };
  function mark(name) {
    if (!perf.on) return;
    const now = performance.now();
    perf.acc[name] = (perf.acc[name] || 0) + now - perf.at;
    perf.at = now;
  }

  function bench(frames = 120) {
    if (L.store.get('mode') !== 'web') return 'open the web first';
    perf.on = true;
    perf.acc = {};
    let clock = t;
    const start = performance.now();
    for (let i = 0; i < frames; i++) {
      clock += 1 / 60;
      perf.at = performance.now();
      frame(clock, 1 / 60);
      ctx.getImageData(0, 0, 1, 1);
      mark('flush');
    }
    const total = performance.now() - start;
    perf.on = false;
    const out = { frame: +(total / frames).toFixed(2) };
    Object.entries(perf.acc).forEach(([k, v]) => { out[k] = +(v / frames).toFixed(2); });
    return out;
  }

  function frame(now, dt) {
    t = now;
    const open = L.store.get('mode') === 'web';
    if (!open && awake <= 0) return;
    if (!open) awake -= dt;

    // The net settles a little more.
    physics(Math.min(dt, 1 / 30));
    mark('physics');

    // The camera: eased toward where it is asked to be; carried on after a drag; leaning after the pointer at rest.
    if (!pan) {
      cam.tx += cam.vx * dt;
      cam.ty += cam.vy * dt;
      const fall = Math.exp(-4.5 * dt);
      cam.vx *= fall;
      cam.vy *= fall;
      clampCam();
    }
    if (focused) {
      cam.tx = focused.x;
      cam.ty = focused.y;
      clampCam();
    }
    const k = Math.min(1, dt * (pan ? 30 : 6));
    cam.x += (cam.tx - cam.x) * k;
    cam.y += (cam.ty - cam.y) * k;
    cam.z += (cam.tz - cam.z) * Math.min(1, dt * 7);
    if (!L.reducedMotion && !pan && !drag && L.pointer) {
      lean.ax = (L.pointer.x / width - 0.5) * 18;
      lean.ay = (L.pointer.y / 1024 - 0.5) * 12;
    }
    lean.x += (lean.ax - lean.x) * Math.min(1, dt * 2);
    lean.y += (lean.ay - lean.y) * Math.min(1, dt * 2);

    // The print follows the drops, at the camera's scale; a name waits for its concept to condense.
    const z = cam.z;
    const resize = Math.abs(z - shownZ) > 0.004;
    if (resize) {
      const labelScale = L.clamp(0.72 + 0.28 * smooth(0.42, 0.78, z), 0.72, 1.04);
      webEl.style.setProperty('--label-scale', labelScale.toFixed(3));
    }
    const macro = z < 0.68 && extent > 1.25;
    if (macro !== webEl.classList.contains('is-macro')) webEl.classList.toggle('is-macro', macro);
    nodes.forEach((n) => {
      const s = toScreen(n.x, n.y);
      n.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
      if (resize) {
        const box = radiusOf(n) * RING * 2 * z;
        n.el.style.width = n.el.style.height = `${box.toFixed(1)}px`;
      }
      const pending = n.lit && !shown(n);
      if (pending !== n.el.classList.contains('is-pending')) n.el.classList.toggle('is-pending', pending);
    });
    if (resize) shownZ = z;
    if (drag && drag.keys) drag.target = hovered && shown(hovered) && hovered !== drag.from ? hovered : null;

    const R = ratio;
    const cx = cam.x + lean.x;
    const cy = cam.y + lean.y;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    gtx.setTransform(1, 0, 0, 1, 0, 0);
    gtx.clearRect(0, 0, soft.width, soft.height);
    gtx.setTransform(R * GLOW * z, 0, 0, R * GLOW * z, R * GLOW * (width / 2 - cx * z), R * GLOW * (HOME_Y - cy * z));
    gtx.lineCap = 'round';

    // How far each cluster has opened: the one looked at, or glided to, shows its words.
    nodes.forEach((n) => {
      const want = n === hovered || n === focused ? 1 : 0;
      n.reveal = (n.reveal || 0) + (want - (n.reveal || 0)) * Math.min(1, dt * 5);
    });

    // What is in focus: the concept under the pointer (or focused in the card) and those it is linked to; the rest steps back.
    const anchor = !drag ? ((hovered && shown(hovered) && hovered) || (focused && shown(focused) && focused) || null) : null;
    const focus = anchor ? new Set([anchor, ...neighbours(anchor)]) : null;
    const dense = smooth(12, 26, links.length);
    const dimLevel = L.lerp(0.45, 0.36, dense);
    const dim = (n) => (focus && !focus.has(n) ? dimLevel : 1);
    nodes.forEach((n) => {
      const off = dim(n) < 1;
      if (off !== n.el.classList.contains('is-dim')) n.el.classList.toggle('is-dim', off);
      const isFoc = !!(focus && focus.has(n));
      if (isFoc !== n.el.classList.contains('is-focus')) n.el.classList.toggle('is-focus', isFoc);
    });

    // Active unhatched StarBud loop edges stay elevated in dense views.
    const budEdges = new Set();
    for (const bud of buds) {
      if (bud.hatched) continue;
      bud.loopNodeIds.forEach((u, i, ring) => {
        const v = ring[(i + 1) % ring.length];
        budEdges.add(u < v ? `${u}/${v}` : `${v}/${u}`);
      });
    }

    // The field, in stage px.
    ctx.setTransform(R, 0, 0, R, 0, 0);
    mark('camera+print');
    drawField();
    mark('field');

    // The net, in world px.
    ctx.setTransform(R * z, 0, 0, R * z, R * (width / 2 - cx * z), R * (HOME_Y - cy * z));
    ctx.lineCap = 'round';

    nodes.forEach((n) => drawCluster(n, dim(n), dense));
    mark('clusters');

    blockers = blocking();
    frameDt = dt;
    frameNo++;
    ports(dt);
    links.forEach((l) => {
      const upto = ease((t - l.born) / 0.8);
      const hi = !!anchor && (l.a === anchor || l.b === anchor);
      const ek = l.a.id < l.b.id ? `${l.a.id}/${l.b.id}` : `${l.b.id}/${l.a.id}`;
      const on = focus ? (hi ? 1.3 : L.lerp(0.35, 0.22, dense)) : 1;
      link(l, on, upto, { dense, highlight: hi, budEdge: budEdges.has(ek) });
    });

    nodes.forEach((n) => {
      if (n.onChart && !shown(n)) slot(n, n === hovered ? 1.8 : 1);
    });

    if (drag) {
      const k3 = Math.min(1, dt * 16);
      drag.qx += (drag.px - drag.qx) * k3;
      drag.qy += (drag.py - drag.qy) * k3;
      const ca = RGB[drag.from.tier];
      if (drag.target) {
        filament(drag.from, ca, drag.target, RGB[drag.target.tier], 5.5, 5.5, true, 1);
      } else {
        const end = { x: drag.qx, y: drag.qy };
        filament(drag.from, ca, end, ca, 5.5, 4, false, 1);
        bead(end.x, end.y, ca, 1);
      }
    }

    if (retract) {
      const k4 = ease((t - retract.t0) / 0.32);
      const pa = retract.from;
      const end = { x: L.lerp(retract.x, pa.x, k4), y: L.lerp(retract.y, pa.y, k4) };
      const c = RGB[pa.tier];
      filament(pa, c, end, c, 5.5 * (1 - k4), 4 * (1 - k4), false, 1 - k4);
      if (k4 >= 1) retract = null;
    }

    nodes.forEach((n) => {
      if (!shown(n)) return;
      concept(
        n,
        dim(n) * (drag && drag.target === n ? 1.25 : 1),
        n === hovered || n === focused || (drag && (drag.from === n || drag.target === n)),
        dense,
      );
    });

    drawBuds();
    nodes.forEach(drawBirth);
    drawDecay();
    mark('links+concepts');
    // The soft light: everything that glows, drawn again at a quarter of the resolution, softened, and added back.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    // Softened while it is small, then laid back at full size, so the blur costs a sixteenth of the pane.
    let glowing = soft;
    if (softBlur) {
      stx.setTransform(1, 0, 0, 1, 0, 0);
      stx.clearRect(0, 0, softer.width, softer.height);
      stx.filter = `blur(${(0.75 * R).toFixed(2)}px)`;
      stx.drawImage(soft, 0, 0);
      stx.filter = 'none';
      glowing = softer;
    }
    ctx.globalAlpha = 0.7;
    ctx.drawImage(glowing, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    // The traces' words, crisp, over everything.
    ctx.setTransform(R, 0, 0, R, 0, 0);
    mark('glow');
    drawWords(dim, anchor);
    mark('words');


  }

  /* ── The field, laid out once ─────────────────────────── */

  /**
   * Scatter the latent points over a field wider than the pane by throwing
   * darts — none too near another, a cluster, or a name — each at a depth of
   * its own: the further off, the fainter, and the less it moves when the
   * camera does. Two long arcs run through the whole.
   */
  function layField() {
    const rnd = random(4271);
    const nameZones = names();
    field = [];
    const clear = (x, y) => {
      for (const n of nodes) if (n.onChart && Math.hypot(x - n.x, y - n.y) < keep(n) + (n.sealed ? 20 : 36)) return false;
      for (const d of nameZones) if (Math.hypot(x - d.x, y - d.y) < d.cr + 8) return false;
      for (const s of sats) if (Math.hypot(x - s.x, y - s.y) < s.cr + 12) return false;
      for (const f of field) if (Math.hypot(x - f.hx, y - f.hy) < 54) return false;
      return true;
    };
    for (let tries = 0; tries < 15000 && field.length < 340; tries++) {
      const x = (rnd() - 0.5) * WORLD.w;
      const y = (rnd() - 0.5) * WORLD.h;
      if (!clear(x, y)) continue;
      const near = rnd() < 0.62;
      const p = near ? 1 : 0.78 + rnd() * 0.16;
      const ring = rnd() < 0.7;
      field.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, r: ring ? LATENT * (near ? 1 : 0.85) : 1.2, ring, a: near ? 0.22 + rnd() * 0.08 : 0.12 + rnd() * 0.08, p, seed: rnd() * 10 });
    }

    dust = [];
    for (let k = 0; k < 560; k++) {
      const x = (rnd() - 0.5) * WORLD.w * 1.1;
      const y = (rnd() - 0.5) * WORLD.h * 1.1;
      dust.push({ x, y, r: 0.55 + rnd() * 0.5, a: 0.1 + rnd() * 0.2, p: 0.55 + rnd() * 0.3, seed: rnd() * 10 });
    }

    orbits = [
      { x: 0, y: -20, rx: 820, ry: 260, rot: -0.1, a0: 3.5, a1: 6.0, a: 0.12, p: 0.92, seed: 3 },
      { x: -40, y: 20, rx: 560, ry: 380, rot: 0.12, a0: 0.5, a1: 2.6, a: 0.1, p: 0.88, seed: 5 },
    ];
  }

  /* ── Touch ────────────────────────────────────────────── */

  function toStage(e) {
    const r = stage.getBoundingClientRect();
    const k = width / r.width;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  }

  const pointerWorld = (e) => {
    const s = toStage(e);
    return toWorld(s.x, s.y);
  };

  /** The lit concept nearest a world point, if the point is near enough to take hold of it. */
  function nearest(p, except) {
    let best = null;
    let d = REACH / Math.min(1, cam.z);
    nodes.forEach((n) => {
      if (!shown(n) || n === except) return;
      const dn = Math.hypot(n.x - p.x, n.y - p.y) - radiusOf(n);
      if (dn < d) {
        d = dn;
        best = n;
      }
    });
    return best;
  }

  /** Glide the camera to a concept and a little closer; or, given nothing, back to the whole. */
  function focusOn(n) {
    focused = n;
    L.WebInspector?.focus(n?.id ?? null);
    cam.vx = cam.vy = 0;
    if (n) {
      cam.tz = Math.max(cam.tz, Math.max(0.86, cam.fit * 1.4));
    } else {
      cam.tx = 0;
      cam.ty = 0;
      cam.tz = cam.fit;
    }
    clampCam();
  }

  function onDown(e) {
    if (L.store.get('mode') !== 'web' || e.button) return;
    if (e.target.closest('.w, .lobes, .entry, .console-tabs-crest, .console-wing')) return;
    const el = e.target.closest('.web__node');
    const n = el ? nodes[Number(el.dataset.i)] : null;
    if (n && shown(n)) {
      e.preventDefault();
      const p = pointerWorld(e);
      drag = { from: n, px: p.x, py: p.y, qx: n.x, qy: n.y, sx: e.clientX, sy: e.clientY, held: true, moved: false, target: null };
      retract = null;
      return;
    }
    // Anywhere else in the water: the camera is taken hold of.
    e.preventDefault();
    const s = toStage(e);
    pan = { sx: s.x, sy: s.y, x: cam.tx, y: cam.ty, moved: false, last: [s.x, s.y, performance.now()] };
    cam.vx = cam.vy = 0;
    stage.classList.add('is-panning');
  }

  function onMove(e) {
    if (pan) {
      const s = toStage(e);
      if (Math.hypot(s.x - pan.sx, s.y - pan.sy) > 4) {
        pan.moved = true;
        if (focused) { focused = null; L.WebInspector.focus(null); }
      }
      cam.tx = pan.x - (s.x - pan.sx) / cam.z;
      cam.ty = pan.y - (s.y - pan.sy) / cam.z;
      clampCam();
      const now = performance.now();
      const [lx, ly, lt] = pan.last;
      const gap = Math.max(1, now - lt) / 1000;
      cam.vx = L.lerp(cam.vx, -(s.x - lx) / cam.z / gap, 0.4);
      cam.vy = L.lerp(cam.vy, -(s.y - ly) / cam.z / gap, 0.4);
      pan.last = [s.x, s.y, now];
      return;
    }
    if (!drag) return;
    const p = pointerWorld(e);
    drag.px = p.x;
    drag.py = p.y;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    drag.target = nearest(p, drag.from);
    if (drag.target) {
      drag.px = drag.target.x;
      drag.py = drag.target.y;
    }
  }

  function onUp() {
    if (pan) {
      stage.classList.remove('is-panning');
      if (!pan.moved) {
        cam.vx = cam.vy = 0;
        focusOn(null);          // a touch on the water lets the view go back to the whole
      } else if (performance.now() - pan.last[2] > 90) {
        cam.vx = cam.vy = 0;    // it was held still before it was let go: no glide
      }
      pan = null;
      return;
    }
    if (!drag || !drag.held) return;
    if (!drag.moved) {
      // A touch rather than a pull: the camera glides to the concept.
      const n = drag.from;
      drag = null;
      focusOn(focused === n ? null : n);
      return;
    }
    resolve(drag.from, drag.target);
  }

  function onWheel(e) {
    if (L.store.get('mode') !== 'web') return;
    if (e.target.closest('.w, .lobes, .entry')) return;
    e.preventDefault();
    const s = toStage(e);
    const before = toWorld(s.x, s.y);
    const [lo, hi] = zRange();
    const nz = L.clamp(cam.tz * Math.exp(-e.deltaY * 0.0016), lo, hi);
    // Keep the point under the pointer where it is.
    cam.tz = nz;
    cam.tx = before.x - lean.x - (s.x - width / 2) / nz;
    cam.ty = before.y - lean.y - (s.y - HOME_Y) / nz;
    if (focused) { focused = null; L.WebInspector.focus(null); }
    clampCam();
  }

  /** From the keyboard: Enter on one concept takes up a thread, Enter on another ties it there. */
  function onKey(e) {
    if (e.detail !== 0) return;          // a real click; the pointer handlers have it
    const n = nodes[Number(e.currentTarget.dataset.i)];
    if (L.store.get('mode') !== 'web') return;
    if (drag) {
      resolve(drag.from, n);
      return;
    }
    if (!shown(n)) return;
    focusOn(n);
    drag = { from: n, px: n.x, py: n.y, qx: n.x, qy: n.y, sx: 0, sy: 0, held: false, moved: true, target: null, keys: true };
  }

  /* ── Building ─────────────────────────────────────────── */

  function build(viewsEl) {
    const icon = {
      perception: '<i class="web__dot"></i>',
      knowledge: '<i class="web__dot"></i>',
      mind: '<i class="web__gem"></i>',
    };
    webEl.innerHTML =
      '<p class="web__title">CONCEPT WEB</p>' +
      '<canvas class="web__canvas" aria-hidden="true"></canvas>' +
      '<div class="web__print" role="group" aria-label="Concept web"></div>' +
      '<footer class="web__foot">' +
        Object.entries(TIERS).map(([id, tier]) =>
          `<span class="web__count" data-tier="${id}">${icon[id]}<b data-count="${id}">00</b><em>${tier.en}</em></span>`).join('') +
        '<span class="web__rule" aria-hidden="true"></span>' +
        '<span class="web__last"><em>RECENT EMERGENCE</em><span class="web__recent">—</span></span>' +
      '</footer>';

    canvas = L.$('.web__canvas', webEl);
    ctx = canvas.getContext('2d');
    soft = document.createElement('canvas');
    gtx = soft.getContext('2d');
    softBlur = 'filter' in ctx;
    softer = document.createElement('canvas');
    stx = softer.getContext('2d');
    printEl = L.$('.web__print', webEl);
    recentEl = L.$('.web__recent', webEl);
    Object.keys(TIERS).forEach((id) => { countEls[id] = L.$(`[data-count="${id}"]`, webEl); });

    nodes.forEach((n) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'web__node';
      el.dataset.i = n.i;
      el.dataset.concept = n.id;
      el.dataset.tier = n.tier;
      el.innerHTML = '<span class="web__label"><b class="web__zh"></b><span class="web__cap"></span></span>';
      el.addEventListener('pointerenter', () => { hovered = n; });
      el.addEventListener('pointerleave', () => { if (hovered === n) hovered = null; });
      el.addEventListener('focus', () => { hovered = n; });
      el.addEventListener('blur', () => { if (hovered === n) hovered = null; });
      el.addEventListener('click', onKey);
      n.el = el;
      label(n);
      printEl.append(el);
    });
    finishButton = document.createElement('button');
    finishButton.type = 'button';
    finishButton.className = 'w web__finish';
    finishButton.textContent = '结束本季 · 进入下一切面';
    webEl.appendChild(finishButton);
    decayNote = document.createElement('p');
    decayNote.className = 'web__decay';
    decayNote.setAttribute('role', 'status');
    webEl.append(decayNote);
    finishButton.addEventListener('click', () => {
      if (game.get().phase !== 'web_step') return;
      game.update(finishWebStep);
      close();
    });
    syncRun(game.get());
    game.subscribe(syncRun);

    // The two readings, under the title. Hers does not answer yet.
    const choice = L.Lobes.build('lobes2', 'Concept web view', ['YUMA', 'LUTIE'], 0);
    const [, hers] = L.$$('button', choice.el);
    hers.disabled = true;
    hers.setAttribute('aria-disabled', 'true');
    viewsEl.append(choice.el);
    L.Glass.mountAll(viewsEl);

    // Let the net find its shape, then lay the field round it.
    settle(100);
    layField();
  }

  /* ── Opening and closing ──────────────────────────────── */

  function open() {
    if (L.store.get('mode') === 'web') return;
    L.store.set('view', 'human');          // these are a human's notes
    L.store.set('mode', 'web');
  }

  function close() {
    if (L.store.get('mode') === 'web') L.store.set('mode', 'observe');
  }

  function init(stageEl) {
    stage = stageEl;
    webEl = L.$('#web', stage);
    entry = L.$('#webEntry', stage);
    const entryLabel = L.$('#webEntryLabel', stage);

    build(L.$('#webViews', stage));
    L.WebInspector.init(webEl);

    L.store.on('mode', (mode, prev) => {
      const on = mode === 'web';
      webEl.setAttribute('aria-hidden', String(!on));
      if (entry) {
        entry.setAttribute('aria-expanded', String(on));
        entry.setAttribute('aria-label', on ? '关闭认知概念网' : '认知概念网');
      }
      if (on) {
        awake = 1.2;
        startDecay();
        game.update(revealWeb);
        entry.classList.remove('has-news');
        // Each opening starts from the whole web.
        focused = null;
        cam.tx = cam.x = 0;
        cam.ty = cam.y = 0;
        cam.tz = cam.fit;
        cam.z = cam.fit * 0.92;
        cam.vx = cam.vy = 0;
        // Concepts lit while the web was closed condense now, one after another, once it has come up.
        let k = 0;
        nodes.forEach((n) => {
          if (n.lit && n.litAt === null) n.litAt = L.reducedMotion ? t : t + (n.birth?.kind === 'mind' ? 2.35 : 1.2) + .35 * k++;
        });
      } else if (prev === 'web') {
        awake = 1.2;
        drag = null;
        retract = null;
        hovered = null;
        pan = null;
        stage.classList.remove('is-panning');
        L.WebInspector?.focus(null);
      }
    });

    entry.addEventListener('click', () => {
      entry.classList.remove('is-popped');
      void entry.offsetWidth;
      entry.classList.add('is-popped');
      if (L.store.get('mode') === 'web') close();
      else open();
    });

    stage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    stage.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || L.store.get('mode') !== 'web') return;
      // Escape lets go of a thread, then of a close look, before it closes the web.
      if (drag) resolve(drag.from, null);
      else if (focused || Math.abs(cam.tz - cam.fit) > 0.02 || Math.hypot(cam.tx, cam.ty) > 4) focusOn(null);
      else close();
    });

    L.loop.add(frame);
  }

  function resize(w, h, scale) {
    width = w;
    const dense = (window.devicePixelRatio || 1) * scale;
    ratio = L.clamp(Math.round(dense * 20) / 20, 1, SHARP);
    canvas.style.width = `${w}px`;
    canvas.style.height = '1024px';
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(1024 * ratio);
    soft.width = Math.round(canvas.width * GLOW);
    soft.height = Math.round(canvas.height * GLOW);
    softer.width = soft.width;
    softer.height = soft.height;
    // The whole composition fits between the corner vesicles.
    const fit = L.clamp((w - 260) / 1600, 0.7, 1) / extent;
    const k = fit / cam.fit;
    cam.fit = fit;
    cam.tz *= k;
    cam.z *= k;
    shownZ = 0;
    const centre = `${Math.round(w / 2)}px`;
    L.$('.web__title', webEl).style.left = centre;
    L.$('.web__foot', webEl).style.left = centre;
    L.$('#webViews', stage).style.left = centre;
  }

  /** The net is behind the port's glass, and is cut where the glass is: `port` is what frame.js built. */
  function fit(port) {
    canvas.style.clipPath = `path('${port.glass}')`;
    printEl.style.clipPath = `path('${port.glass}')`;
  }

  L.Web = {
    init, resize, fit, open, close, light, bench,
    focus: id => focusOn(byId[id] || null),
    stats: () => ({ nodes: nodes.filter(n => n.lit).length, satellites: sats.filter(s => s.kind === 'seed' || s.kind === 'ambient').length,
      links: links.length, buds: buds.filter(b => !b.hatched && b.loopNodeIds.every(id => byId[id]?.lit)).length, zoom: cam.z / cam.fit,
      decay: decay && { slice: decay.slice, nodes: decay.stars.length, leaves: decay.leaves.length,
        links: decay.threads.length, playing: decay.started !== null && !decay.seen } }),
    get autoRecord() { return game.autoRecord; },
    setAutoRecord: enabled => game.setAutoRecord(enabled),
  };
})(window.Lutie);
