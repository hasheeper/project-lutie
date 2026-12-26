import { answerWindow, canAnswerWindow } from './runtime/game/nursery-encounter.js';
import { rhythms } from './runtime/game/nursery-memory.js';

// Reuse the observation pane and light dial, including their normal hit testing.
export function installNurseryWindow(L, stage, game, getRun) {
  let waiting;
  let holding;
  let busy = false;
  let release;
  let stillSince;
  let message;
  const dialog = stage.querySelector('#dialog');
  const whispering = () => dialog.dataset.whisper && dialog.dataset.whisper !== 'idle';
  const available = () => !busy && !document.hidden && !whispering() && stage.dataset.route === 'play' &&
    stage.dataset.place === 'window' && L.store.get('view') === 'human' &&
    !stage.matches('[data-modal],[data-routing],[data-opening],[data-nursery],[data-memory-replay],[data-presence],.is-passing') &&
    L.store.get('mode') === 'observe' && L.Theatre.phase() === 'idle' && canAnswerWindow(getRun());

  function clearHold() {
    clearTimeout(holding?.timer);
    holding = null;
  }
  function clearMessage() {
    if (!message) return;
    clearTimeout(message);
    delete stage.dataset.nurseryReply;
    if (!whispering()) {
      L.Hud.stopSpeech();
      stage.querySelector('#line').replaceChildren();
      L.Hud.setDialogDock(false);
    }
    message = null;
  }
  function say(text) {
    stage.dataset.nurseryReply = '';
    L.Hud.setDialogDock(true);
    L.Hud.say('idle', {text, quietMood:true});
    message = setTimeout(clearMessage, 3800);
  }
  function reset() {
    clearMessage();
    clearHold();
    if (waiting) L.setGlassTouch?.(false);
    clearTimeout(waiting);
    waiting = null;
    stillSince = undefined;
    if (release) {
      clearTimeout(release);
      release = null;
      L.setGlassTouch?.(false);
    }
  }
  function gesture() {
    return available() && getRun().nurseryTank?.firstGesture;
  }
  function rhythm() {
    return rhythms[getRun().nurseryTank?.temperature ?? 20];
  }
  function waitForResponse(kind, echo, delay = 0) {
    if (waiting || gesture() !== kind) return;
    waiting = setTimeout(() => {
      if (gesture() === kind) void respond(kind, echo);
      else reset();
    }, delay + rhythm().wait * 1000);
  }
  async function respond(kind, echo) {
    if (gesture() !== kind) return;
    reset();
    const epoch = game.sessionEpoch;
    const slice = getRun().slice;
    busy = true;
    try {
      if (game.hosted) await game.command('answerWindow', {gesture:kind, echo});
      else {
        game.update(state => answerWindow(state, kind, echo), true);
        if (game.saveFailed) throw Error('save failed');
      }
      const run = getRun();
      if (epoch !== game.sessionEpoch || run.slice !== slice || run.nurseryMemory?.echo !== echo ||
          run.turn || whispering() || L.store.get('mode') !== 'observe') return;
      const lines = {
        knock: echo === 'lutie' ? '……咚。这样，就有两下了。' : '嗯。这下，凑成一对了。',
        palm: run.nurseryMemory.trace.followed ? '慢慢挪哦。我的手，跟得上你。' : '刚好……我的手，在你手心里。',
        lamp: run.nurseryMemory.trace.lightReturn ? '柔柔的……这边，我可以再靠近一点。' : '这里暖暖的。再往这边挪一点点？',
        watch: '你一直在呀。这回，是我先找到你的。',
      };
      const glassTouch = kind === 'palm' || kind === 'knock';
      const holdMs = 1200 + rhythm().linger * 1000;
      L.setExpression?.('happy', { glassTouch, glow:'warm', holdMs, pulse:true });
      if (glassTouch) release = setTimeout(() => {
        L.setGlassTouch?.(false);
        release = null;
      }, holdMs - 100);
      say(lines[kind]);
    } catch {
      if (epoch === game.sessionEpoch) L.Feedback.banner('web', 'cognition', '这次回应没能记下，请再试一次。');
    } finally {
      busy = false;
    }
  }

  L.onNurseryGlass = event => {
    const kind = gesture();
    if (kind === 'knock') {
      if (waiting) return void respond(kind, 'player');
      L.setExpression?.('curious', {glassTouch:true, holdMs:1450 + rhythm().wait * 1000});
      say('还差……一下？');
      waitForResponse(kind, 'lutie', 1300);
    }
    if (kind === 'palm') {
      clearHold();
      holding = {id:event.pointerId, x:event.clientX, y:event.clientY,
        timer:setTimeout(() => waitForResponse(kind, 'player'), 500)};
    }
  };
  L.onNurseryLight = () => {
    waitForResponse('lamp', 'player');
  };
  window.addEventListener('pointermove', e => {
    if (holding?.id === e.pointerId && Math.hypot(e.clientX - holding.x, e.clientY - holding.y) > 16) clearHold();
  }, {passive:true});
  for (const type of ['pointerup','pointercancel']) window.addEventListener(type, clearHold, true);
  for (const type of ['pointerdown','keydown']) stage.addEventListener(type, () => { stillSince = undefined; }, true);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('blur', reset);
  game.onSessionReset(reset);
  L.store.on('mode', reset);
  dialog.addEventListener('focusin', () => {
    if (whispering()) reset();
  });
  const shouldWatch = () => getRun().nurseryTank?.firstGesture === 'watch' && canAnswerWindow(getRun());
  let watching = shouldWatch();
  game.subscribe(() => {
    watching = shouldWatch();
    if (!canAnswerWindow(getRun()) && !busy) reset();
  });
  L.loop.add(() => {
    if (!watching && !waiting && !holding) return;
    if (!available()) {
      if (waiting || holding || stillSince) reset();
      return;
    }
    if (getRun().nurseryTank.firstGesture !== 'watch') return;
    stillSince ??= performance.now();
    if (performance.now() - stillSince >= 3650 + rhythm().wait * 1000) void respond('watch', 'lutie');
  });
}
