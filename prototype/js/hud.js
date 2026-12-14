import { care, clampLight, lightFeedback } from './runtime/game/care.js';
import { hydBand } from './runtime/game/readings.js';

/* HUD behaviour. Each instrument is a small function that binds one widget to the store. */
(function (L) {
  'use strict';

  /* ── Speech ───────────────────────────────────────────── */

  const LINES = {
    idle: ['……水里的光，暖暖的。', '……你在，玻璃那边。', '……泡泡，往上走了。', '……今天的水，软软的。', '……听得到。你的，心跳。'],
    tap: ['……咚。是你吗？', '……玻璃，响了一下。'],
    water: ['……水在动。痒痒的。', '……流过去了。凉凉的。'],
    dim: ['……暗暗的。安静。'],
    soft: ['……刚刚好。舒服。'],
    bright: ['……亮了。像，早上。'],
    overload: ['……太亮了。头，嗡嗡的。'],
    feed: ['……软软的。甜的？', '……果冻。喜欢。'],
    // After the concept web has been looked at and nothing has emerged yet: what she says leans toward the link waiting there.
    web: ['……碰到玻璃，会痛一下。', '……玻璃那边，是你。这边，是……？'],
    // A mind has emerged (web.js); she says this when the web is closed. The line is named for it.
    boundary: ['……玻璃，是“边”。这边，是我。'],
  };
  const LINE_CUES = {
    idle: [
      { name: 'happy', body: 'open', holdMs: 2800 },
      { name: 'curious', body: 'peek', holdMs: 3600, glassTouch: { active: true, holdMs: 3800, press: 0.86 } },
      { name: 'sparkle', body: 'peek', holdMs: 2800, pulse: true },
      { name: 'squeeze', body: 'nestle', holdMs: 2600 },
      { name: 'happy', body: 'open', holdMs: 2800 },
    ],
    water: [
      { name: 'happy', body: 'sway', holdMs: 3200 },
      { name: 'squeeze', body: 'open', holdMs: 3200 },
    ],
    dim: [{ name: 'drowsy', body: 'sleep', holdMs: 3200 }],
    soft: [{ name: 'happy', body: 'open', holdMs: 2600 }],
    bright: [{ name: 'sparkle', body: 'open', holdMs: 3000, pulse: true }],
    overload: [{ name: 'overload', body: 'flinch', holdMs: 3200 }],
    feed: [
      { name: 'yummy', body: 'peek', holdMs: 3800, pulse: true },
      { name: 'yummy', body: 'bounce', holdMs: 3800, pulse: true },
    ],
    web: [
      { name: 'puzzled', body: 'flinch', holdMs: 3400 },
      { name: 'puzzled', body: 'pause', holdMs: 3800, glassTouch: { active: true, holdMs: 3800, press: 0.80 } },
    ],
    boundary: [
      { name: 'sparkle', body: 'open', holdMs: 4200, glassTouch: { active: true, holdMs: 4400, press: 0.96 }, pulse: true },
    ],
  };
  const cursor = {};
  const SEASON_LINES = {
    'cold-front': ['……外面，变冷了吗？', 'curious'],
    'warm-current': ['水，暖暖地流进来了。', 'happy'],
    'ether-surge': ['……亮亮的。在动。', 'sparkle'],
    'deep-pressure': ['……下面，好重。', 'puzzled'],
    fog: ['……玻璃那边，白白的。', 'curious'],
    supply: ['……听见了。门那边。', 'curious'],
    rain: ['……滴答。又一滴。', 'happy'],
    'calm-sea': ['……水，安静了。', 'calm'],
    dry: ['……干干的。想回水里。', 'drowsy'],
    year: ['……又过了，好久。', 'calm'],
    silent: ['……', 'hollow'],
  };

  function seasonReaction(run, newYear) {
    const key = !run.web.litNodes.length ? 'silent' : hydBand(run.vitals) === 'critical' ? 'dry' : newYear ? 'year' : run.seasonBrief.id;
    const [, face] = SEASON_LINES[key] || SEASON_LINES['calm-sea'];
    if (L.setExpression) L.setExpression(face, { quietBody: L.reducedMotion });
    else stir(face, 4);
    pulseWhisperDock();
  }

  function cueReaction(kind) {
    if (L.Theatre && L.Theatre.phase() !== 'idle') return;
    const cues = LINE_CUES[kind];
    if (!cues?.length) return;
    cursor[kind] = ((cursor[kind] === undefined ? -1 : cursor[kind]) + 1) % cues.length;
    const cue = cues[cursor[kind]];
    if (cue && L.setExpression) L.setExpression(cue.name, cue);
  }

  const PAUSE = { '…': 80, '，': 140, '、': 110, '。': 170, '？': 170, '！': 170 };

  let dialogEl = null;
  let lineEl = null;
  let dockEl = null;
  let typing = 0;
  let jellyTimer = 0;
  let pulseTimer = 0;

  function setDialogDock(open, { instant = false } = {}) {
    if (!dialogEl) return;
    const next = open ? 'open' : 'collapsed';
    const wasCollapsed = dialogEl.dataset.dock === 'collapsed';
    dialogEl.dataset.dock = next;
    clearTimeout(jellyTimer);
    dialogEl.classList.remove('is-jelly-in');
    if (open && wasCollapsed && !instant && !L.reducedMotion) {
      void dialogEl.offsetWidth;
      dialogEl.classList.add('is-jelly-in');
      jellyTimer = setTimeout(() => dialogEl.classList.remove('is-jelly-in'), 460);
    }
  }

  function pulseWhisperDock() {
    if (!dockEl || dockEl.hidden || L.reducedMotion) return;
    clearTimeout(pulseTimer);
    dockEl.classList.remove('is-pulsing');
    void dockEl.offsetWidth;
    dockEl.classList.add('is-pulsing');
    pulseTimer = setTimeout(() => dockEl.classList.remove('is-pulsing'), 1400);
  }

  let typeTimer;
  let streaming = false;
  function appendStream(chunk) {
    if (!lineEl || typeof chunk !== 'string' || !chunk || (L.Theatre && L.Theatre.phase() !== 'idle')) return;
    if (!streaming) {
      stopSpeech(); streaming=true; lineEl.replaceChildren(); dialogEl.classList.remove('is-idle');
    }
    lineEl.append(document.createTextNode(chunk)); L.setSpeaking?.(true);
    L.Audio?.speak('lutie', chunk, L.store.get('mood'));
  }
  function finishStream() {
    if (!streaming) return;
    stopSpeech(); dialogEl.classList.add('is-idle');
  }
  function stopSpeech() {
    streaming=false;
    typing++;
    clearTimeout(typeTimer);
    if (L.Theatre?.phase() === 'idle') L.setSpeaking?.(false);
  }
  function say(kind, opts) {
    if (kind !== 'whisper' && kind !== 'season' && dialogEl.dataset.whisper && dialogEl.dataset.whisper !== 'idle') return;
    streaming=false;
    clearTimeout(typeTimer);
    const set = LINES[kind] || LINES.idle;
    cursor[kind] = ((cursor[kind] === undefined ? -1 : cursor[kind]) + 1) % set.length;
    const idx = cursor[kind];
    const text = opts?.text ?? set[idx];
    const chars = Array.from(text);
    const run = ++typing;
    const isIdle = !L.Theatre || L.Theatre.phase() === 'idle';
    if (isIdle && !opts?.quietMood) {
      const cues = LINE_CUES[kind];
      const cue = cues && cues[idx % cues.length];
      if (cue && L.setExpression) L.setExpression(cue.name, cue);
    }

    dialogEl.classList.remove('is-idle');

    const frag = document.createDocumentFragment();
    const immediate = L.reducedMotion;
    const spans = chars.map((ch) => {
      const span = document.createElement('span');
      span.className = immediate ? 'ch is-on' : 'ch';
      span.textContent = ch;
      frag.appendChild(span);
      return span;
    });
    lineEl.replaceChildren(frag);

    if (immediate) {
      if (isIdle) L.setSpeaking?.(false);
      dialogEl.classList.add('is-idle');
      opts?.onComplete?.();
      return;
    }

    let i = 0;
    const pace = L.store.get('pace') || 1;
    (function next() {
      if (run !== typing) return;
      const liveIdle = !L.Theatre || L.Theatre.phase() === 'idle';
      if (i >= spans.length) {
        if (liveIdle) L.setSpeaking?.(false);
        dialogEl.classList.add('is-idle');
        opts?.onComplete?.();
        return;
      }
      spans[i].classList.add('is-on');
      const ch = chars[i++];
      if (liveIdle) {
        L.setSpeaking?.(!Object.hasOwn(PAUSE, ch));
        L.Audio?.speak('lutie', ch, L.store.get('mood'));
      }
      typeTimer = setTimeout(next, (PAUSE[ch] || 46) * pace);
    })();
  }

  function initDialog(stage) {
    dialogEl = L.$('#dialog');
    lineEl = L.$('#line');
    dockEl = L.$('#whisperDock', stage);
    lineEl.textContent = '';
    dialogEl.dataset.dock = 'collapsed';
    dialogEl.classList.add('is-idle');
    dialogEl.addEventListener('click', () => {
      if (stage.hasAttribute('data-opening')) return;
      if (!L.Theatre || L.Theatre.phase() === 'idle') L.openWhisper?.();
    });
  }

  /* ── Mood ─────────────────────────────────────────────── */

  let moodTimer = 0;

  /** Mood follows the light, except for a short while after something catches her attention. */
  function stir(mood, seconds) {
    clearTimeout(moodTimer);
    if (L.Theatre && L.Theatre.phase() !== 'idle') return;
    L.store.set('mood', mood);
    moodTimer = setTimeout(() => {
      if ((!L.Theatre || L.Theatre.phase() === 'idle') && L.store.get('mood') === mood)
        L.store.set('mood', lightFeedback(L.store.get('light')).mood);
    }, seconds * 1000);
  }

  /* ── Ether light dial ─────────────────────────────────── */

  const DIAL = { cx: 56, cy: 56, r: 42, from: 135, sweep: 270 };

  function initDial() {
    const dial = L.$('#dial');
    const value = L.$('#dialValue');
    const knob = L.$('#dialKnob');
    const stage = L.$('#stage');

    L.store.on('light', (v) => {
      const a = ((DIAL.from + DIAL.sweep * v) * Math.PI) / 180;
      value.setAttribute('stroke-dasharray', `${(75 * v).toFixed(2)} 100`);
      knob.setAttribute('cx', (DIAL.cx + DIAL.r * Math.cos(a)).toFixed(2));
      knob.setAttribute('cy', (DIAL.cy + DIAL.r * Math.sin(a)).toFixed(2));
      dial.setAttribute('aria-valuenow', Math.round(v * 100));
      stage.style.setProperty('--light', v.toFixed(3));
    });

    function fromPointer(e) {
      const box = dial.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const rel = ((Math.atan2(dy, dx) * 180) / Math.PI - DIAL.from + 720) % 360;
      // The gap at the bottom of the arc belongs to whichever end is nearer.
      const v = rel <= DIAL.sweep ? rel / DIAL.sweep : rel > (360 + DIAL.sweep) / 2 ? 0 : 1;
      L.store.set('light', clampLight(v));
    }

    function settle() {
      const { mood, line } = lightFeedback(L.store.get('light'));
      clearTimeout(moodTimer);
      if (!L.Theatre || L.Theatre.phase() === 'idle') L.store.set('mood', mood);
      cueReaction(line);
    }

    dial.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.dial__hit, .dial__knob')) return;
      dial.focus({ preventScroll: true });
      dial.setPointerCapture(e.pointerId);
      fromPointer(e);
    });
    dial.addEventListener('pointermove', (e) => {
      if (dial.hasPointerCapture(e.pointerId)) fromPointer(e);
    });
    dial.addEventListener('pointerup', e => { if (dial.hasPointerCapture(e.pointerId)) settle(); });
    dial.addEventListener('keydown', (e) => {
      const step = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key];
      if (!step) return;
      e.preventDefault();
      L.store.set('light', clampLight(L.store.get('light') + step));
      settle();
    });

    return { settle };
  }

  /* ── Humidity scale and the subject's label ───────────
     Both are printed on the pane, so both are built from the port's outline:
     the scale is a stretch of the port's left edge moved a little way into the
     glass, with ticks square to it, and its spine carries on down the curve
     and turns to become the rule under her name.                              */

  const RULER = { from: 262, to: 620, inset: 22, ticks: 40, rule: 700, run: 236 };
  const ruler = { walk: null, marker: null, value: null };

  function placeHumidity(h) {
    if (!ruler.walk) return;
    const p = ruler.walk.at(ruler.walk.length * (1 - h));
    ruler.marker.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    ruler.value.textContent = Math.round(h * 100);
  }

  /** Redraw everything that follows the port. Called whenever the port is rebuilt. */
  function attach(port) {
    const G = L.geometry;
    const fix = G.fix;
    const W = port.width;
    const H = port.height;
    const scale = port.flank(RULER.from, RULER.to, RULER.inset);
    const tail = port.flank(RULER.to, RULER.rule - 50, RULER.inset);
    ruler.walk = G.walker(scale, false);

    const ticks = ['', ''];
    for (let i = 0; i <= RULER.ticks; i++) {
      const p = ruler.walk.at((ruler.walk.length * i) / RULER.ticks);
      const major = i % 5 === 0;
      const len = major ? 11 : 5;
      ticks[major ? 1 : 0] += `M${fix(p.x)} ${fix(p.y)}L${fix(p.x - p.nx * len)} ${fix(p.y - p.ny * len)}`;
    }

    // Leave the curve along its own tangent and land level, where the rule starts.
    const end = tail[tail.length - 1];
    const prev = tail[tail.length - 2];
    const tl = Math.hypot(end.x - prev.x, end.y - prev.y);
    const tx = (end.x - prev.x) / tl;
    const ty = (end.y - prev.y) / tl;
    const ruleX = end.x + 46;
    const spine =
      G.toPath(scale.concat(tail.slice(1)), false) +
      `C${fix(end.x + tx * 24)} ${fix(end.y + ty * 24)} ${fix(ruleX - 22)} ${RULER.rule} ${fix(ruleX)} ${RULER.rule}` +
      `H${fix(ruleX + RULER.run)}`;

    const svg = L.$('#etch');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <defs>
        <linearGradient id="etch-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${fix(W * 0.36)}" y2="${fix(H * 0.42)}">
          <stop offset="0" stop-color="#e6fbff" stop-opacity=".34"/>
          <stop offset=".6" stop-color="#e6fbff" stop-opacity=".08"/>
          <stop offset="1" stop-color="#e6fbff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="etch-pool" gradientUnits="userSpaceOnUse" x1="${W}" y1="${H}" x2="${fix(W * 0.66)}" y2="${fix(H * 0.6)}">
          <stop offset="0" stop-color="#b6fff0" stop-opacity=".24"/>
          <stop offset="1" stop-color="#b6fff0" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="etch-rule" gradientUnits="userSpaceOnUse" x1="${fix(ruleX + 30)}" y1="0" x2="${fix(ruleX + RULER.run)}" y2="0">
          <stop offset="0" stop-color="#c4eefc" stop-opacity=".5"/>
          <stop offset="1" stop-color="#c4eefc" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path class="etch__dome" d="${G.toPath(port.inner(16))}" stroke="url(#etch-sky)"/>
      <path class="etch__dome" d="${G.toPath(port.inner(16))}" stroke="url(#etch-pool)"/>
      <g class="ruler" data-human>
        <path class="ruler__spine" d="${spine}" stroke="url(#etch-rule)"/>
        <path class="ruler__ticks" d="${ticks[0]}"/>
        <path class="ruler__ticks ruler__ticks--major" d="${ticks[1]}"/>
        <circle class="ruler__end" cx="${fix(scale[0].x)}" cy="${fix(scale[0].y)}" r="1.8"/>
        <g class="ruler__marker" id="rulerMarker">
          <circle r="3"/>
          <path d="M15 0h14"/>
          <text x="35" y="4.2" id="rulerValue">78</text>
          <text class="ruler__unit" x="35" y="15.5">% RH</text>
        </g>
      </g>`;

    ruler.marker = L.$('#rulerMarker');
    ruler.value = L.$('#rulerValue');
    placeHumidity(L.store.get('humidity'));
    // Glide only after it has been put in place once.
    requestAnimationFrame(() => ruler.marker.classList.add('is-live'));

    const plate = L.$('#plate');
    plate.style.left = `${fix(ruleX - 18)}px`;
    plate.style.top = `${RULER.rule - 56}px`;
  }

  /* ── Care bubbles ─────────────────────────────────────── */

  function initBubbles(dial) {
    function apply(action) {
      const reaction = care(action, L.store.get('light'));
      switch (reaction.kind) {
        case 'light':
          L.store.set('light', reaction.light);
          dial.settle();
          return;
        case 'water':
          L.Water.surge();
          L.Web.light(reaction.discovery);
          stir(reaction.mood, reaction.seconds);
          cueReaction(reaction.line);
          break;
        case 'feed': {
          const jelly = document.createElement('i');
          jelly.className = 'jelly';
          jelly.addEventListener('animationend', () => jelly.remove());
          L.$('.offerings').appendChild(jelly);
          stir(reaction.mood, reaction.seconds);
          setTimeout(() => cueReaction(reaction.line), reaction.lineDelay);
          break;
        }
      }
      L.pulseRig?.(reaction.pulseDelay);
    }

    L.$$('.w-actions .bubble[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.classList.remove('is-popped');
        void btn.offsetWidth;                 // restart the wobble
        btn.classList.add('is-popped');
        apply(btn.dataset.action);
      });
    });
    L.Hud.care = apply;
  }

  /* ── Slow drift of the readings ───────────────────────── */

  function initDrift() {
    const temp = L.$('#temp');
    L.store.on('temp', (v) => {
      temp.textContent = v.toFixed(1);
    });
    setInterval(() => {
      const t = L.store.get('temp') + (Math.random() < 0.5 ? -0.1 : 0.1);
      L.store.set('temp', Math.round(L.clamp(t, 19.7, 20.3) * 10) / 10);
      const h = L.store.get('humidity') + (Math.random() < 0.5 ? -0.01 : 0.01);
      L.store.set('humidity', Math.round(L.clamp(h, 0.74, 0.82) * 100) / 100);
    }, 5200);
  }

  /* ── Boot ─────────────────────────────────────────────── */

  function init(stage) {
    if (!L.Crystal.init(L.$('#crystal'), L.$('#viewSwitch'))) L.Gem.build(L.$('#gem'));
    L.Glass.mountAll(stage);
    initDialog(stage);
    const dial = initDial();
    L.Liquid.init(L.$('#veinLiquid'));
    initBubbles(dial);
    initDrift();
    L.store.on('humidity', placeHumidity);

    L.store.on('mood', (mood) => {
      stage.dataset.mood = mood;
    });
    // What the pane is being used for; modes.css has what follows from it.
    L.store.on('mode', (mode) => {
      stage.dataset.mode = mode;
    });
    L.$('#viewSwitch').addEventListener('click', L.Sense.toggle);
  }

  L.Hud = { init, attach, say, appendStream, finishStream, stopSpeech, stir, seasonReaction, setDialogDock, pulseWhisperDock };
})(window.Lutie);
