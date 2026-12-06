import { feedbackPreviews, reviewFeedback } from './feedback-preview.js';
import { previewSummary, previewWeb } from './runtime/game/web-preview.js';
import { applyChoice, attachScript, commitAction, contextFor, enterWebStep, previewSlice,
  setBeat, settleSlice, startNewRun, withWeb } from './runtime/game/state.js';
import { game, provider } from './runtime/browser/run.js';

// Preview controls share the renderer with play and keep their state in memory.
(function (L) {
  'use strict';

  const stage = L.$('#stage');
  L.Vitals.init(stage);
  L.Shore.init(stage);
  L.Theatre.init(stage);
  L.Rooms.init(stage);

  let pending = 0;

  /** A part of the play, which is watched from the chamber: the map is put away first. */
  const scene = (to) => (animate) => {
    L.Map.close();
    L.Theatre.jump(to);
    if (animate) L.Passage.cue(to === 'settle' ? 'journal' : 'act');
  };

  const roomScene = (key, slice, readings) => animate => {
    L.Vitals.jump(slice, readings);
    L.Map.close();
    L.Shore.go(key, !animate, () => L.Theatre.jump('act', key));
  };

  const STATES = [
    {
      key: 'calm',
      name: '常态',
      lit: (now) => now.slice <= 32 && !now.place,
      run(animate) {
        L.Shore.leave(!animate, () => {
          L.Map.close();
          L.Theatre.jump('idle');
          L.Vitals.jump(18, { hyd: 86, press: 32, air: 'still' });
        });
      },
    },
    {
      // The first slice of the ebb, and then the next one a moment later, so the limits are seen to go.
      key: 'c07',
      name: 'C07 萎缩',
      lit: (now) => now.slice > 32 && now.cycle === 7,
      run(animate) {
        L.Shore.leave(!animate, () => {
          L.Map.close();
          L.Theatre.jump('idle');
          L.Vitals.jump(33, { hyd: 80, press: 44, air: 'mist' });
          pending = setTimeout(() => L.Vitals.endSlice(), 1600);
        });
      },
    },
    {
      key: 'c08',
      name: 'C08 终局',
      lit: (now) => now.cycle === 8,
      run(animate) {
        L.Shore.leave(!animate, () => {
          L.Map.close();
          L.Theatre.jump('idle');
          L.Vitals.jump(42, { hyd: 19, press: 16, air: 'still' });
        });
      },
    },
    {
      key: 'shore',
      name: '客厅',
      group: true,
      lit: (now) => now.place === 'living',
      run: roomScene('living', 18, { hyd: 72, press: 34, air: 'mist' }),
    },
    {
      key: 'dining',
      name: '餐厨',
      lit: (now) => now.place === 'dining',
      run: roomScene('dining', 18, { hyd: 68, press: 36, air: 'mist' }),
    },
    {
      key: 'support',
      name: '培育',
      lit: (now) => now.place === 'support',
      run: roomScene('support', 22, { hyd: 64, press: 52, air: 'tide' }),
    },
    { key: 'prelude', name: '前奏', group: true, lit: (now) => now.scene === 'prelude', run: scene('prelude') },
    { key: 'theatre', name: '剧场', lit: (now) => now.scene === 'act', run: scene('act') },
    { key: 'choice', name: '抉择', lit: (now) => now.scene === 'choice', run: scene('choice') },
    { key: 'settle', name: '结算', lit: (now) => now.scene === 'settle', run: scene('settle') },
    {
      // In the row it opens and closes; from the address it is only ever asked for once, and opens.
      key: 'map',
      name: 'MAP 选房',
      group: true,
      lit: (now) => now.map,
      run() {
        if (L.store.get('mode') === 'map') {
          L.Map.close();
        } else {
          L.Shore.leave(true);
          L.Map.open();
        }
      },
    },
  ];

  const strip = L.$('#demo');
  strip.innerHTML =
    '<span class="label">DEMO</span>' +
    STATES.map((s) => `${s.group ? '<i></i>' : ''}<button type="button" data-state="${s.key}" aria-pressed="false">${s.name}</button>`).join('') +
    '<i></i><button type="button" data-state="next">下一切面</button>';
  const buttons = L.$$('button[data-state]', strip);

  const state = () => ({ ...L.Vitals.get(), place: L.Shore.place(), scene: L.Theatre.phase(), map: L.store.get('mode') === 'map' });

  /** Light every state the picture is in. */
  function mark() {
    const now = state();
    buttons.forEach((b) => {
      const found = STATES.find((s) => s.key === b.dataset.state);
      b.setAttribute('aria-pressed', String(!!found && found.lit(now)));
    });
  }

  /** Put the picture into one of the states above. */
  function preview(key, animate = false) {
    if (key === 'whisper-shore' || key === 'whisper-window') {
      clearTimeout(pending);
      game.preview();
      L.Passage.clear();
      L.Console.close();
      L.Vitals.jump(13, { hyd: 74, press: 32 });
      if (key === 'whisper-shore') L.Shore.go('living', true);
      else L.Shore.leave(true);
      return true;
    }
    if (feedbackPreviews.includes(key)) {
      clearTimeout(pending);
      reviewFeedback(key);
      return true;
    }
    if (key === 'season' || key === 'season-c07') {
      clearTimeout(pending);
      game.preview();
      L.Passage.clear();
      L.Shore.leave(true);
      const base = previewSlice(startNewRun(), key === 'season-c07' ? 32 : 1);
      const waiting = game.update(() => base);
      const turn = commitAction(base, 'pool');
      provider.generateSlice(contextFor(turn)).then(script => {
        if (game.get() !== waiting) return;
        const acted = applyChoice(setBeat(attachScript(turn, script), 2), 0);
        game.update(() => enterWebStep(settleSlice(acted)));
      });
      return true;
    }
    if (key === 'summary') {
      clearTimeout(pending);
      game.preview();
      L.Passage.clear();
      L.Shore.leave(true);
      L.Map.close();
      L.Web.close();
      const first = game.update(startNewRun);
      previewSummary().then(run => {
        if (game.get() === first) game.update(() => run);
      });
      return true;
    }
    if (key === 'decay' || key === 'decay-web') {
      clearTimeout(pending);
      game.preview();
      L.Passage.clear();
      L.Shore.leave(true);
      L.Web.close();
      const peak = previewWeb(startNewRun(), 'stress');
      game.update(() => peak);
      if (key === 'decay') L.Map.open();
      else {
        // Leave pudding unshielded in this review copy so its loss and the
        // following season's dialogue can be observed on consecutive turns.
        const exposed = withWeb(peak, { ...peak.web,
          ambientSats: peak.web.ambientSats.filter(s => s.hostId !== 'pudding') });
        const turn = commitAction(previewSlice(exposed, 33), 'pool');
        provider.generateSlice(contextFor(turn)).then(script => {
          if (game.get() !== peak) return;
          const acted = applyChoice(setBeat(attachScript(turn, script), 2), 0);
          game.update(() => enterWebStep(settleSlice(acted)));
        });
      }
      return true;
    }
    const instituteVisits = { 'institute-3': 12, 'institute-5': 23, 'institute-7': 33 };
    if (Object.hasOwn(instituteVisits, key) || key === 'outing-low') {
      clearTimeout(pending);
      game.preview();
      L.Passage.clear();
      L.Shore.leave(true);
      game.update(() => previewSlice(startNewRun(), instituteVisits[key] || 1,
        key === 'outing-low' ? { hyd: 20 } : {}));
      L.Map.open();
      return true;
    }

    if (['web-stress', 'web-loop', 'web-ready'].includes(key)) {
      clearTimeout(pending);
      L.Passage.clear();
      game.preview();
      game.update(s => previewWeb(s, key.slice(4)));
      L.Web.open();
      const id = query.get('node');
      if (id && game.get().web.litNodes.includes(id)) L.Web.focus(id);
      return true;
    }
    const found = STATES.find((s) => s.key === key);
    if (!found) return false;
    game.preview();
    clearTimeout(pending);
    L.Passage.clear();
    found.run(animate);
    mark();
    return true;
  }

  /** End the slice where it stands and begin the next. In cycles 07–08 the limits ebb. */
  function nextSlice(animate = false) {
    game.preview();
    clearTimeout(pending);
    if (!animate) L.Passage.clear();
    const advance = () => L.Vitals.endSlice();
    if (L.Shore.place()) L.Shore.leave(!animate, advance);
    else advance();
    return L.Vitals.get();
  }

  strip.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    button.blur();
    if (button.dataset.state === 'next') nextSlice(true);
    else preview(button.dataset.state, true);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === '`') strip.hidden = !strip.hidden;
  });

  L.Vitals.on(mark);
  L.Shore.on(mark);
  L.Theatre.on(mark);
  L.store.on('mode', mark, true);

  window.LutieDemo = {
    states: [...STATES.map(s => s.key), 'whisper-window', 'whisper-shore', ...feedbackPreviews, 'web-stress', 'web-loop', 'web-ready', 'institute-3', 'institute-5', 'institute-7', 'outing-low', 'decay', 'decay-web', 'summary'],
    web: (mode = 'stress') => preview('web-' + mode),
    preview,
    nextSlice,
    expr: (name, opts) => L.setExpression?.(name, opts),
    glassTouch: (on, opts) => L.setGlassTouch?.(on, opts),
    speak: (on) => L.setSpeaking?.(on),
    /** Turn the play's page, or take one of the drops of its choice. */
    next: () => L.Theatre.next(),
    pick: (k) => L.Theatre.pick(k),
    /** still | mist | tide */
    air: (key) => L.Vitals.setAir(key),
    /** Go to a slice, 1…42, optionally with readings: slice(36, { hyd: 30, press: 20 }). */
    slice: (n, values) => L.Vitals.jump(n, values),
    /** Add to or take from the readings: spend({ hyd: -20, press: 15 }). */
    spend(delta) { game.preview(); return L.Vitals.spend(delta); },
    /** Choose a room on the map, 0…3 in rooms.js' order, and go in. */
    room: (i) => L.Rooms.choose(i),
    enter: () => L.Rooms.enter(),
    /** Go ashore ('living' | 'support') or back to the window (no argument). */
    shore: (key, instant) => (key ? L.Shore.go(key, instant) : L.Shore.leave(instant)),
    /** Put a drawn room into the shore background slot: setArt('living', url). */
    setArt: (key, url) => L.Shore.setArt(key, url),
    state,
  };

  const query = new URLSearchParams(window.location.search);
  strip.hidden = query.get('demo') === '0' || (!query.has('preview') && !query.has('slice') && query.get('demo') !== '1');
  if (query.has('preview') || query.has('slice') || query.has('air')) game.preview();
  const slice = Number(query.get('slice'));
  if (slice) {
    const readings = {};
    for (const key of ['hyd', 'press']) {
      const raw = query.get(key)?.trim();
      if (raw && Number.isSafeInteger(Number(raw))) readings[key] = Number(raw);
    }
    L.Vitals.jump(slice, readings);
  }
  (query.get('preview') || '').split(',').filter(Boolean).forEach(key => preview(key));
  if (query.get('air')) L.Vitals.setAir(query.get('air'));
  mark();
})(window.Lutie);
