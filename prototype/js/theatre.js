import { game, provider } from './runtime/browser/run.js';
import {
  applyChoice, attachScript, cacheScript, commitAction, commitOuting, contextFor, enterWebStep,
  finishWebStep, previewSlice, recallCase, setBeat, settleSlice,
} from './runtime/game/state.js';

/* The short first-person AVG slice, followed by a retrospective observation journal.

   During the live scene (prelude | act | choice), ALL narration and dialogue
   flow beat by beat through the single main bottom AVG dialogue box:
     · speaker: 'inner'  — Yuma's natural first-person thought / live action
     · speaker: 'yuma'   — Yuma speaking aloud (YUMA)
     · speaker: 'lutie'  — Lutie's shy, sparse reply (LUTIE, serif)
   No live "observation log" crowds the left wing.

   Only AFTER the live scene ends (settle) does Yuma's retrospective
   observation journal card appear — a short diary note written after
   bringing her back to the water, one saved quote snapshot, and the
   quarter's concept & vital tally.                                            */
(function (L) {
  'use strict';

  const PAUSE = { '…': 75, '，': 130, '、': 110, '。': 170, '？': 170, '！': 170, '—': 70 };

  /* ── State ────────────────────────────────────────────── */

  let stage = null;
  let dialogEl = null;
  let dialogSpeakerEl = null;
  let whisperEl = null;
  let dotsEl = null;
  let choicesEl = null;
  let drops = [];
  let notesEl = null;
  let whereEl = null;
  let bodyEl = null;

  let phase = 'idle';         // idle | prelude | act | choice | settle
  let play = null;
  let beats = [];             // active beat sequence (fork branch inserted after pick)
  let fork = 0;               // index of the choice beat
  let index = -1;
  let picked = -1;
  let ready = false;          // current beat finished typing and may advance
  let typing = 0;
  let heard = 0;
  let lastHeard = 0;
  let tick = 0;
  let before = null;
  let frame = null;            // Last persisted cursor rendered on the pane.
  let request = null;          // Pending content for this visit to the prelude.
  let skipMotion = false;
  const timers = new Set();
  const watchers = [];

  const pad = (n) => String(n).padStart(2, '0');
  const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }

  function clear() {
    L.setSpeaking?.(false);
    typing += 1;
    finishTyping = null;
    timers.forEach(clearTimeout);
    timers.clear();
  }

  function scene() {
    const room = L.Rooms?.chosen();
    return { key: game.get().turn?.target || room?.key || 'office',
      where: play?.where || room?.where || '02 错层观察室' };
  }

  function fill(text) {
    const now = L.Vitals.get();
    return text
      .replace('{cycle}', pad(now.cycle))
      .replace('{room}', scene().where.replace(/^\d+\s*/, ''))
      .replaceAll('{cap}', now.hydCap);
  }

  function setPhase(next) {
    phase = next;
    stage.dataset.scene = next;
    stage.toggleAttribute('data-slice', next !== 'idle');
    stage.toggleAttribute('data-play', next === 'act' || next === 'choice' || next === 'settle');
    L.Vitals.refresh();
    watchers.forEach((fn) => fn(next));
  }

  function setReady(value) {
    ready = value;
    dialogEl.classList.toggle('is-ready', value && phase !== 'settle');
    notesEl.classList.toggle('is-ready', value && phase === 'settle');
  }

  function setSpeaker(who) {
    dialogEl.dataset.speaker = who || 'lutie';
    const label = who === 'yuma' ? 'YUMA' : 'LUTIE';
    if (dialogSpeakerEl) dialogSpeakerEl.textContent = label;
  }

  function paintHead() {
    const now = L.Vitals.get();
    const where = scene().where;
    whereEl.textContent = `C${pad(now.cycle)} · ${pad(now.slice)}/${now.slices} · ${where}`;
  }

  /* ── Zero-reflow character-fade AVG typewriter ─────────── */

  let activeSpans = [];
  let finishTyping = null;

  function revealAll() {
    L.setSpeaking?.(false);
    typing += 1;
    for (let i = 0; i < activeSpans.length; i++) activeSpans[i].classList.add('is-on');
    const cb = finishTyping;
    finishTyping = null;
    if (cb) cb();
  }

  function say(text, instant, onDone) {
    const run = ++typing;
    const full = fill(text);
    const chars = Array.from(full);

    // Pre-lay out all characters upfront so line breaks never jitter or reflow mid-type.
    const frag = document.createDocumentFragment();
    const immediate = instant || L.reducedMotion;
    activeSpans = chars.map((ch) => {
      const span = document.createElement('span');
      span.className = immediate ? 'ch is-on' : 'ch';
      span.textContent = ch;
      frag.appendChild(span);
      return span;
    });
    whisperEl.replaceChildren(frag);

    if (immediate) {
      finishTyping = null;
      if (onDone) onDone();
      return;
    }

    const voiced = dialogEl.dataset.speaker === 'lutie';
    finishTyping = onDone || null;
    const pace = L.store.get('pace') || 1;
    const base = dialogEl.dataset.speaker === 'lutie' ? 44 : 28;
    let i = 0;

    (function stepChar() {
      if (run !== typing) return;
      if (i >= activeSpans.length) {
        L.setSpeaking?.(false);
        const cb = finishTyping;
        finishTyping = null;
        if (cb) cb();
        return;
      }
      activeSpans[i].classList.add('is-on');
      const ch = chars[i++];
      if (voiced) L.setSpeaking?.(!Object.hasOwn(PAUSE, ch));
      setTimeout(stepChar, (PAUSE[ch] || base) * pace);
    })();
  }

  /* ── The prelude ──────────────────────────────────────── */

  function arm(room, itemId) {
    const key = typeof room === 'string' ? room : room?.key || L.Shore.place() || L.Rooms?.chosen()?.key || 'office';
    game.update(s => commitAction(s, key, itemId));
  }

  function armLookback() {
    game.update(s => {
      const recalled = recallCase(s);
      return recalled === s ? s : commitAction(recalled,'pool');
    });
  }

  function armOuting(dest, mode) {
    game.update(s => commitOuting(s,dest,mode));
  }

  function loadScript() {
    const visit = {};
    request = visit;
    const run = game.get();
    if (run.turn.script) {
      visit.promise = Promise.resolve(run.turn.script);
      return visit;
    }
    visit.promise = Promise.resolve().then(() => provider.generateSlice(contextFor(run))).then(script => {
      if (request !== visit || game.get().turn !== run.turn) return null;
      const prepared = game.update(s => cacheScript(s, script));
      if (!prepared.turn?.script) throw new Error('Invalid slice content');
      return prepared.turn.script;
    }).catch(() => {
      if (request === visit && game.get().phase === 'prelude') {
        request = null;
        say('观察记录一时没有送达。轻触对话框，重新接收。', true);
      }
      return null;
    });
    return visit;
  }

  function prelude() {
    clear();
    heard = 0;
    lastHeard = 0;
    closeChoices();
    setSpeaker('inner');
    L.$$('i', dotsEl).forEach(dot => dot.classList.remove('is-heard'));
    setPhase('prelude');
    setReady(false);
    const outing = game.get().turn?.outing;
    let intro = L.Shore.place() ? '我把东西放好，在房间里坐下。轻点画面，开始这一季的相处。'
      : '先敲一敲观察窗，或者拨亮一点光吧——她听见动静就会游过来。';
    if (outing) intro = outing.mode === 'solo' ? '我带好采买单，轻轻掩上舱门。露缇隔着玻璃望过来。'
      : '便携水箱稳稳落在脚边。我检查了一遍箱扣，等她在水里安顿好。';
    say(intro,false);
    loadScript();
    clearInterval(tick);
    tick = setInterval(hear, 1500);
  }

  function hear() {
    if (phase !== 'prelude') return;
    const now = performance.now();
    if (now - lastHeard < 400) return;
    lastHeard = now;
    heard += 1;
    L.$$('i', dotsEl).forEach((dot, n) => dot.classList.toggle('is-heard', n < heard));
    if (heard >= 3) {
      clearInterval(tick);
      later(() => begin(), 550);
    }
  }

  async function begin(instant = false) {
    if (game.get().phase !== 'prelude') return false;
    clearInterval(tick);
    const visit = request || loadScript();
    const script = await visit.promise;
    if (!script || request !== visit || game.get().phase !== 'prelude') return false;
    request = null;
    skipMotion = instant;
    if (!instant) L.Passage.cue('act');
    game.update(s => attachScript(s, script));
    skipMotion = false;
    return true;
  }

  /* ── A live beat ──────────────────────────────────────── */

  function show(i, instant) {
    clear();
    typing += 1;
    index = i;
    const beat = beats[i];
    if (!beat) {
      game.update(settleSlice);
      return;
    }

    setReady(false);
    setSpeaker(beat.speaker);
    stage.dataset.glow = beat.glow || 'steady';
    const expression = beat.expression || L.store.get('mood');
    if (L.setExpression) L.setExpression(expression, {
      body: beat.body,
      quietBody: !!instant,
      speechPulse: beat.speaker === 'lutie' && !instant,
      glassTouch: beat.glassTouch !== undefined ? beat.glassTouch : false,
      pulse: !!beat.pulse,
    });
    else L.store.set('mood', expression);

    say(beat.text, instant, () => arrive(beat));
  }

  function arrive(beat) {
    if (beat.choices && picked < 0) {
      setPhase('choice');
      openChoices(beat.choices);
    } else {
      setReady(true);
    }
  }

  /* ── The choice ───────────────────────────────────────── */

  function openChoices(list) {
    drops.forEach((drop, k) => {
      const c = list[k];
      drop.hidden = !c;
      drop.classList.remove('is-picked', 'is-passed');
      if (!c) return;
      L.$('.choice__text', drop).textContent = c.label;
      L.$('.choice__hint', drop).textContent = c.hint;
    });
    choicesEl.classList.remove('is-nudge');
    choicesEl.classList.add('is-open');
  }

  function closeChoices() {
    choicesEl.classList.remove('is-open', 'is-nudge');
  }

  function nudge() {
    choicesEl.classList.remove('is-nudge');
    void choicesEl.offsetWidth;
    choicesEl.classList.add('is-nudge');
  }

  function pick(k) {
    if (L.Passage.busy() || phase !== 'choice' || picked >= 0 || !beats[fork]?.choices?.[k]) return;
    drops[k].blur();
    if (!L.Shore.place()) L.Water.surge();
    game.update(s => applyChoice(s, k));
  }

  /* ── Retrospective left-wing journal (settle) ─────────── */

  function settle(instant) {
    clear();
    typing += 1;
    closeChoices();
    setPhase('settle');
    if (!instant) L.Passage.cue('journal');
    setReady(false);
    paintHead();
    stage.dataset.glow = 'steady';
    L.setGlassTouch?.(false);

    const run = game.get();
    const entry = run.history.find(h => h.slice === run.slice);
    const sum = `本切面　凝润 ${signed(run.vitals.hyd - before.hyd)}　压力 ${signed(run.vitals.press - before.press)}`;
    const entries = [play.journal.entry].flat();
    const items = [
      ...entries.map(t => ['notes__diary', fill(t)]),
      ['notes__kept', 'SNAPSHOT · 留存台词'],
      ['notes__quote', `「${entry?.quote || ''}」`],
      ...(entry?.changes || []).map(t => ['notes__gain', t]),
      ['notes__gain notes__sum', sum],
      ['notes__go', '进入概念网 · 查看本季观测'],
    ];

    const nodes = items.map(([cls, text]) => {
      const p = document.createElement('p');
      p.className = cls;
      p.textContent = text;
      return p;
    });
    bodyEl.replaceChildren(...nodes);
    if (instant || L.reducedMotion) {
      nodes.forEach((p) => p.classList.add('is-in'));
      setReady(true);
    } else {
      nodes.forEach((p, n) => later(() => p.classList.add('is-in'), 120 + n * 160));
      later(() => setReady(true), 200 + nodes.length * 160);
    }
  }

  /** Back to idle, restoring the default LUTIE nametag. */
  function quiet() {
    clear();
    clearInterval(tick);
    typing += 1;
    closeChoices();
    whisperEl.textContent = '';
    bodyEl.replaceChildren();
    setSpeaker('lutie');
    stage.dataset.glow = 'steady';
    if (L.setExpression) L.setExpression('calm', { glassTouch: false });
    else L.store.set('mood', 'calm');
    index = -1;
    picked = -1;
    play = null;
    request = null;
    setReady(false);
    setPhase('idle');
  }

  function openWeb(instant) {
    const enter = () => {
      quiet();
      L.Web.open();
    };
    if (L.Shore.place()) L.Shore.leave(instant, enter);
    else enter();
  }

  function finish(instant = false) {
    if (L.Passage.busy()) return;
    const run = game.get();
    if (run.phase === 'settle') game.update(enterWebStep);
    else if (run.phase === 'web_step') {
      game.update(finishWebStep);
      L.Web.close();
    } else if (game.isPreview) {
      L.Vitals.jump(Math.min(42, run.slice + 1));
      if (L.Shore.place()) L.Shore.leave(instant);
    }
    return L.Vitals.get();
  }

  function restorePlace() {
    const run = game.get();
    if (!['prelude', 'theatre', 'settle'].includes(run.phase) || !run.turn) return;
    const key = run.turn.target;
    if (Object.hasOwn(L.Shore.ROOMS, key)) {
      if (L.Shore.place() !== key) L.Shore.go(key, true);
    } else if (L.Shore.place()) L.Shore.leave(true);
  }

  // Reconstruct the screen from the saved cursor, including reloads after the
  // choice or after settlement. Presentation never reapplies an action cost.
  function render(instant = false) {
    const run = game.get();
    const turn = run.turn;
    const visibleScript = run.phase === 'prelude' ? null : turn?.script?.id;
    const cursor = [run.slice, run.phase, turn?.target, visibleScript, turn?.beat, turn?.choice];
    if (frame && cursor.every((v, i) => v === frame[i])) return;
    frame = cursor;
    if (run.phase === 'web_step') {
      openWeb(instant);
      return;
    }
    if (!['prelude', 'theatre', 'settle'].includes(run.phase) || !turn) {
      if (phase !== 'idle') {
        quiet();
        if (L.Shore.place()) L.Shore.leave(true);
      }
      return;
    }
    restorePlace();
    if (run.phase === 'prelude') {
      prelude();
      return;
    }
    if (!turn.script) return;
    request = null;
    clearInterval(tick);
    closeChoices();
    before = turn.before;
    play = turn.script;
    fork = play.beats.findIndex(b => b.choices);
    picked = turn.choice ?? -1;
    const follow = picked >= 0 ? play.beats[fork].choices[picked].then : [];
    beats = [...play.beats, ...follow, ...play.close];
    paintHead();
    if (run.phase === 'settle') settle(instant);
    else {
      setPhase('act');
      show(turn.beat, instant);
    }
  }

  /* ── Turning the page ─────────────────────────────────── */

  function next() {
    if (L.Passage.busy()) return;
    switch (phase) {
      case 'prelude':
        begin();
        break;
      case 'act':
        if (!ready) revealAll();
        else if (index < beats.length - 1) game.update(s => setBeat(s, index + 1));
        else game.update(settleSlice);
        break;
      case 'choice':
        nudge();
        break;
      case 'settle':
        if (!ready) settle(true);
        else finish();
        break;
    }
  }

  function onKey(e) {
    if (phase === 'idle' || L.store.get('mode') !== 'observe' || e.metaKey || e.ctrlKey || e.altKey) return;
    const on = e.target instanceof Element ? e.target : null;
    if (on && on.closest('input, textarea, select, button, [role="slider"], [contenteditable]')) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (phase === 'choice' && e.key >= '1' && e.key <= '3') {
      pick(Number(e.key) - 1);
    }
  }

  /** Jump straight into a preview state (demo.js): idle | prelude | act | choice | settle. */
  async function jump(to, room) {
    game.preview();
    const target = room || L.Shore.place() || L.Rooms?.chosen()?.key || 'office';
    let run = game.get();
    if (to === 'settle' && run.phase === 'settle') { settle(true); return; }
    const revisit = to === 'choice' && run.turn?.choice != null;
    if (revisit || !['theatre', 'prelude'].includes(run.phase) || ['idle', 'prelude'].includes(to)) {
      game.update(s => previewSlice(s, s.slice));
      if (to === 'idle') return;
      arm(target);
    }
    if (to === 'prelude') return;
    if (game.get().phase === 'prelude' && !await begin(true)) return;
    run = game.get();
    if (run.phase !== 'theatre') return;
    skipMotion = true;
    if (to === 'act') game.update(s => setBeat(s, 1));
    if (to === 'choice' || to === 'settle') {
      if (run.turn.choice == null) game.update(s => setBeat(s, fork));
      if (to === 'settle') {
        game.update(s => applyChoice(s, 0));
        game.update(s => setBeat(s, beats.length - 1));
        game.update(settleSlice);
      }
    }
    skipMotion = false;
  }

  function init(stageEl) {
    stage = stageEl;
    dialogEl = L.$('#dialog');
    dialogSpeakerEl = L.$('#dialogSpeaker');
    whisperEl = L.$('#whisper');
    dotsEl = L.$('#preludeDots');
    choicesEl = L.$('#choices');
    drops = L.$$('.choice', choicesEl);
    notesEl = L.$('#notes');
    whereEl = L.$('#notesWhere');
    bodyEl = L.$('#notesBody');

    notesEl.addEventListener('click', next);
    drops.forEach((drop, k) => drop.addEventListener('click', () => pick(k)));

    // Clicking the main dialogue box turns the page during a live slice.
    dialogEl.parentElement.addEventListener(
      'click',
      (e) => {
        if (phase === 'idle' || phase === 'settle' || !dialogEl.contains(e.target)) return;
        e.stopPropagation();
        next();
      },
      true
    );

    // During prelude, tapping the stage or adjusting light gets her attention.
    stage.addEventListener('pointerdown', (e) => {
      if (phase === 'prelude' && L.store.get('mode') === 'observe' && !e.target.closest('.w')) hear();
    });
    L.store.on('light', () => hear(), true);
    window.addEventListener('keydown', onKey);

    setSpeaker('lutie');
    setPhase('idle');
    game.subscribe(() => render(skipMotion));
    render(true);
  }

  L.Theatre = {
    init,
    scene,
    restorePlace,
    arm,
    armOuting,
    armLookback,
    finish,
    next,
    pick,
    jump,
    phase: () => phase,
    on: (fn) => watchers.push(fn),
  };
})(window.Lutie);
