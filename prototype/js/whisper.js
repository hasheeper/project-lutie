import { canProactiveGreet, shouldProactiveGreet } from './runtime/game/engine-v3.js';
import { hydBand, pressBand } from './runtime/game/readings.js';
import { LocalWhisperProvider } from './runtime/game/whisper.js';

export function installWhisper(game, provider = new LocalWhisperProvider(), online) {
const L = window.Lutie;
let ticket;
const stage = document.querySelector('#stage');
const dialog = stage.querySelector('#dialog'), line = dialog.querySelector('#line');
const dock = stage.querySelector('#whisperDock');
const field = dialog.querySelector('#whisperInput'), key = dialog.querySelector('.whisper-key');
const name = dialog.querySelector('#dialogSpeaker'), letters = dialog.querySelector('.whisper-letters');
const trace = dialog.querySelector('.whisper-trace');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const segmenter = new Intl.Segmenter('zh', { granularity: 'grapheme' });
function firstCharacters(value, limit) {
  const chars = [];
  for (const part of segmenter.segment(value)) {
    chars.push(part.segment);
    if (chars.length === limit) break;
  }
  return chars;
}
let state = 'idle', session = 0, timer, composing = false;
let previousLine = '', lastSend = -Infinity, sent = [], recent = [];
let place, slice, previousFocus, touchingGlass = false;
let proactiveActive = false, proactiveTicket = null, proactiveInFlightKey = null;
let proactiveDelayTimer = 0, proactiveDelayKey = '';
const checkedProactiveKeys = new Set();
const attemptedProactiveKeys = new Set();
const MAX_QUEUE = 6;
const whisperQueue = [];
let queueCompose = false, replyDone = false, waitingFollowUp = false, pendingHoldMs = 3600;
const effects = new Set();

const canQueue = () => ['sending', 'listening', 'responding'].includes(state);

function clearQueue() {
  whisperQueue.length = 0;
  queueCompose = false;
  delete dialog.dataset.whisperCompose;
  delete key.dataset.queueCount;
  delete dialog.dataset.whisperQueue;
}

function normalizeInput(raw) {
  const value = String(raw ?? '');
  return online?.enabled() ? value : firstCharacters(value.trim(), 28).join('');
}

function clearProactiveDelay() {
  if (proactiveDelayTimer) {
    clearTimeout(proactiveDelayTimer);
    proactiveDelayTimer = 0;
  }
  proactiveDelayKey = '';
}

function abortProactive() {
  clearProactiveDelay();
  if (proactiveTicket) {
    proactiveTicket.abort();
    proactiveTicket = null;
  }
  proactiveInFlightKey = null;
}

function guardSurface() {
  return !document.hidden && ['web','map'].includes(L.store.get('mode')) && !L.Title?.inMenu() &&
    L.Theatre.phase()==='idle' && !L.Passage.busy() && ['brief','choose'].includes(game.get().phase);
}
function available() {
  const run = game.get();
  return !document.hidden && stage.dataset.route !== 'title' && L.store.get('mode') === 'observe' && L.store.get('view') === 'human' &&
    L.Theatre.phase() === 'idle' && ['brief','choose','web_step'].includes(run.phase) && !run.seasonEndRequested && !run.turn?.seasonEndRequested &&
    !L.Passage.busy() &&
    !stage.matches('[data-title="open"],[data-title="leaving"],[data-modal],[data-ceremony],[data-presence],[data-memory-replay],[data-opening],.is-passing');
}
function paint() {
  const free = available();
  const input = state === 'input' || queueCompose;
  const queueable = canQueue();
  dialog.toggleAttribute('data-whisper-free', free);
  field.hidden = !input;
  key.hidden = !free || (!input && !queueable);
  if (dock) dock.hidden = !free || state !== 'idle';
  if (whisperQueue.length > 0) {
    key.dataset.queueCount = String(whisperQueue.length);
    dialog.dataset.whisperQueue = String(whisperQueue.length);
  } else {
    delete key.dataset.queueCount;
    delete dialog.dataset.whisperQueue;
  }
  const full = whisperQueue.length >= MAX_QUEUE;
  const label = input
    ? (queueCompose ? '加入低语队列' : '送出低语')
    : (queueable ? (whisperQueue.length ? `继续低语（待发送 ${whisperQueue.length}）` : '继续低语') : '对露缇低语');
  key.setAttribute('aria-label', label);
  key.title = input ? label : label + '（T）';
  key.setAttribute('aria-disabled', String(
    input
      ? (!field.value.trim() || (queueCompose && full) || (!queueCompose && !online?.enabled() && performance.now() - lastSend < 2500))
      : (queueable && full)
  ));
}
function animate(el, frames, timing) {
  if (motion.matches) return;
  const animation = el.animate(frames, timing);
  effects.add(animation);
  animation.finished.then(() => effects.delete(animation), () => effects.delete(animation));
}
function change(next) {
  clearTimeout(timer);
  for (const animation of effects) animation.cancel();
  effects.clear();
  letters.replaceChildren();
  if (next !== 'responding') {
    replyDone = false;
    waitingFollowUp = false;
  }
  if (next === 'error_frozen' && queueCompose) {
    queueCompose = false;
    delete dialog.dataset.whisperCompose;
    field.value = '';
    composing = false;
    field.blur();
  }
  state = next;
  dialog.dataset.whisper = next;
  if (next === 'idle') L.Hud?.setDialogDock?.(false);
  else if (next !== 'settling') L.Hud?.setDialogDock?.(true);
  paint();
}
function restore(giveFocus = false) {
  abortProactive();
  clearQueue();
  if (state === 'idle') {
    paint();
    return;
  }
  ticket?.abort(); ticket = undefined;
  session++;
  if (state === 'responding') L.Hud.stopSpeech();
  proactiveActive = false;
  if (L.Theatre.phase() === 'idle') {
    name.textContent = 'LUTIE';
  }
  if (touchingGlass) L.setGlassTouch?.(false);
  touchingGlass = false;
  L.setThinking?.(false);
  delete stage.dataset.whisperGlow;
  field.value = '';
  composing = false;
  line.textContent = previousLine;
  dialog.classList.add('is-idle');
  change('idle');
  if (giveFocus && available()) {
    const fallback = dock && !dock.hidden ? dock : key;
    (previousFocus?.matches('button') && previousFocus.isConnected && !previousFocus.hidden ? previousFocus : fallback).focus({preventScroll:true});
  }
}
function scheduleAutoProactive() {
  if (!online?.enabled() || !online.prepareProactive || state !== 'idle' || proactiveTicket || !available() || L.Shore.place()) {
    clearProactiveDelay();
    return;
  }
  const run = game.get();
  const epoch = online.epoch();
  const outingKey = `${epoch}:${run.slice}:outing_return`;
  if (canProactiveGreet(run, 'outing_return') && !attemptedProactiveKeys.has(outingKey)) {
    if (proactiveDelayKey !== outingKey) {
      clearProactiveDelay();
      proactiveDelayKey = outingKey;
      proactiveDelayTimer = setTimeout(() => {
        proactiveDelayTimer = 0;
        proactiveDelayKey = '';
        void requestProactive('outing_return');
      }, motion.matches ? 150 : 650);
    }
    return;
  }
  const afterKey = `${epoch}:${run.slice}:after_scene`;
  if (canProactiveGreet(run, 'after_scene') && !checkedProactiveKeys.has(afterKey)) {
    if (!shouldProactiveGreet(run, 'after_scene').trigger) {
      checkedProactiveKeys.add(afterKey);
      clearProactiveDelay();
      return;
    }
    if (proactiveDelayKey !== afterKey) {
      clearProactiveDelay();
      proactiveDelayKey = afterKey;
      proactiveDelayTimer = setTimeout(() => {
        proactiveDelayTimer = 0;
        proactiveDelayKey = '';
        void requestProactive('after_scene', { force: true });
      }, motion.matches ? 300 : 1800);
    }
    return;
  }
  clearProactiveDelay();
}
function sync() {
  if (state === 'error_frozen') { clearProactiveDelay(); paint(); return; }
  const currentSlice = game.get().slice;
  if (proactiveTicket && (!(proactiveInFlightKey?.endsWith(':anchor_guard') ? guardSurface() : available()) || L.Shore.place() || (proactiveInFlightKey !== null && !proactiveInFlightKey.includes(`:${currentSlice}:`)))) {
    abortProactive();
  }
  if (state !== 'idle' && (!available() || slice !== currentSlice || place !== L.Shore.place())) restore();
  else if (whisperQueue.length && (!available() || whisperQueue[0].epoch !== online?.epoch() || whisperQueue[0].slice !== currentSlice || whisperQueue[0].place !== L.Shore.place())) {
    clearQueue();
  }
  paint();
  scheduleAutoProactive();
}
function open() {
  if (!available() || state !== 'idle') return;
  abortProactive();
  session++;
  slice = game.get().slice;
  place = L.Shore.place();
  previousFocus = document.activeElement;
  previousLine = '';
  proactiveActive = false;
  L.Hud.stopSpeech();
  change('input');
  field.placeholder = place ? '在她身边轻声说些什么……' : '隔着玻璃轻声说些什么……';
  name.textContent = 'YUMA';
  animate(name, [{transform:'rotateX(-76deg)',opacity:.3},{transform:'none',opacity:1}],180);
  field.focus({preventScroll:true});
  const remaining = 2500 - (performance.now() - lastSend);
  if (remaining > 0) timer = setTimeout(paint, remaining);
}
function openQueueCompose() {
  if (!available() || !canQueue() || whisperQueue.length >= MAX_QUEUE) return;
  queueCompose = true;
  dialog.dataset.whisperCompose = '1';
  field.value = '';
  composing = false;
  field.placeholder = whisperQueue.length
    ? `继续排队低语（待发送 ${whisperQueue.length}/${MAX_QUEUE}）……`
    : '继续低语（本句结束后依次送出）……';
  name.textContent = 'YUMA';
  paint();
  field.focus({preventScroll:true});
}
function closeQueueCompose(refocus = false) {
  if (!queueCompose) return;
  queueCompose = false;
  delete dialog.dataset.whisperCompose;
  field.value = '';
  composing = false;
  field.blur();
  if (state !== 'input' && L.Theatre.phase() === 'idle') name.textContent = 'LUTIE';
  paint();
  if (refocus && !key.hidden) key.focus({preventScroll:true});
  if (state === 'responding' && replyDone) {
    clearTimeout(timer);
    if (whisperQueue.length) {
      if (motion.matches) settle();
      else timer = setTimeout(settle, 480);
    } else {
      timer = setTimeout(settle, motion.matches ? 0 : Math.min(pendingHoldMs, 1600));
    }
  }
}
function enqueue(raw) {
  if (!available() || whisperQueue.length >= MAX_QUEUE) return false;
  const input = normalizeInput(raw);
  if (!input.trim()) return false;
  whisperQueue.push({
    input,
    epoch: online?.epoch(),
    slice: game.get().slice,
    place: L.Shore.place(),
  });
  paint();
  return true;
}
function submitQueueCompose() {
  if (!queueCompose || composing || !available()) return;
  const raw = field.value;
  if (!raw.trim() || whisperQueue.length >= MAX_QUEUE) return;
  enqueue(raw);
  closeQueueCompose(false);
}
function replyToProactive() {
  if (!available() || state !== 'responding' || !proactiveActive) return;
  abortProactive();
  session++;
  L.Hud.stopSpeech();
  proactiveActive = false;
  if (touchingGlass) L.setGlassTouch?.(false);
  touchingGlass = false;
  L.setThinking?.(false);
  delete stage.dataset.whisperGlow;
  slice = game.get().slice;
  place = L.Shore.place();
  previousFocus = dock || document.activeElement;
  previousLine = '';
  field.value = '';
  composing = false;
  change('input');
  field.placeholder = place ? '在她身边轻声说些什么……' : '隔着玻璃轻声说些什么……';
  name.textContent = 'YUMA';
  animate(name, [{transform:'rotateX(-76deg)',opacity:.3},{transform:'none',opacity:1}],180);
  field.focus({preventScroll:true});
}
function typed() {
  if ((state !== 'input' && !queueCompose) || composing) return;
  if (!online?.enabled()) {
    const chars = firstCharacters(field.value,29);
    if (chars.length > 28) field.value = chars.slice(0,28).join('');
  }
  paint();
  trace.style.setProperty('--voice-origin', Math.min(85, 9 + firstCharacters(field.value.slice(0, field.selectionStart),31).length * 2.5) + '%');
  for (const a of trace.getAnimations()) a.cancel();
  animate(trace, [{transform:'scaleX(.04)',opacity:0},{opacity:.68,offset:.23},{transform:'scaleX(1)',opacity:0}],420);
}
function drainQueue() {
  if (queueCompose) return false;
  while (whisperQueue.length) {
    const next = whisperQueue.shift();
    const sameContext = available() &&
      next.epoch === online?.epoch() &&
      next.slice === game.get().slice &&
      next.place === L.Shore.place();
    if (!sameContext) continue;
    if (!online?.enabled()) {
      const remaining = 2500 - (performance.now() - lastSend);
      if (remaining > 0) {
        whisperQueue.unshift(next);
        paint();
        clearTimeout(timer);
        timer = setTimeout(drainQueue, remaining);
        return true;
      }
    }
    L.Hud.stopSpeech();
    proactiveActive = false;
    if (touchingGlass) L.setGlassTouch?.(false);
    touchingGlass = false;
    delete stage.dataset.whisperGlow;
    session++;
    slice = game.get().slice;
    place = L.Shore.place();
    previousLine = '';
    paint();
    return sendInput(next.input);
  }
  paint();
  return false;
}
function settle() {
  if (state !== 'responding' || queueCompose) return;
  L.Hud.stopSpeech();
  proactiveActive = false;
  if (whisperQueue.length && drainQueue()) return;
  change('settling');
  L.Hud?.setDialogDock?.(false);
  timer = setTimeout(() => {
    if (whisperQueue.length && drainQueue()) return;
    restore();
  }, motion.matches ? 0 : 360);
}
function playReply(result, live, holdMs = 3600) {
  replyDone = false;
  waitingFollowUp = false;
  pendingHoldMs = holdMs;
  const followUp = typeof result.followUp === 'string' && result.followUp.trim() ? result.followUp.trim() : '';
  if (!queueCompose) name.textContent = 'LUTIE';
  change('responding');
  L.setThinking?.(false);
  stage.dataset.whisperGlow = motion.matches ? 'steady' : result.glow || 'steady';
  touchingGlass = !place && !!result.glassTouch;
  L.setExpression?.(result.expression, {body:result.body, glassTouch:touchingGlass,
    pulse:!motion.matches && result.glow==='pulse', quietBody:motion.matches, holdMs:2500});
  if (!place && !motion.matches && result.water && result.water!=='none') L.Water.whisper(result.water);
  const finishAll = () => {
    waitingFollowUp = false;
    if (!live()) return;
    replyDone = true;
    if (queueCompose) return;
    timer = setTimeout(settle, whisperQueue.length ? (motion.matches ? 0 : 900) : holdMs);
  };
  L.Hud.say('whisper',{text:result.text,quietMood:true,onComplete() {
    if (!live()) return;
    if (followUp && !whisperQueue.length) {
      waitingFollowUp = true;
      timer = setTimeout(() => {
        waitingFollowUp = false;
        if (!live()) return;
        if (whisperQueue.length) {
          finishAll();
          return;
        }
        L.Hud.say('whisper', { text: followUp, quietMood: true, onComplete: finishAll });
      }, motion.matches ? 300 : 1400);
      return;
    }
    finishAll();
  }});
}
async function requestProactive(reason, { force = false } = {}) {
  const guard=reason==='anchor_guard';
  const prepare=online?.prepareProactive ?? (guard && online?.prepareGuard);
  if (!online?.enabled() || !prepare) return false;
  const visible=guard?guardSurface:available;
  if (state !== 'idle' || proactiveTicket || !visible() || L.Shore.place()) return false;
  const run = game.get();
  if (!canProactiveGreet(run, reason)) return false;
  const startSlice = run.slice;
  const startEpoch = online.epoch();
  const key = `${startEpoch}:${startSlice}:${reason}`;
  if (proactiveInFlightKey === key) return false;
  if ((reason === 'season' || reason === 'after_scene') && !force) {
    if (checkedProactiveKeys.has(key)) return false;
    checkedProactiveKeys.add(key);
    if (!shouldProactiveGreet(run, reason).trigger) return false;
  }
  if (reason === 'after_scene') checkedProactiveKeys.add(key);
  if (reason === 'outing_return') attemptedProactiveKeys.add(key);
  clearProactiveDelay();
  const controller = new AbortController();
  proactiveTicket = controller;
  proactiveInFlightKey = key;
  try {
    const send = prepare(reason);
    const receipt = await send(controller.signal);
    if (controller.signal.aborted || proactiveTicket !== controller) return false;
    if (startEpoch !== online.epoch() || state !== 'idle' || !visible() || L.Shore.place() || game.get().slice !== startSlice) return false;
    const rawReply = receipt?.reply;
    const result = rawReply ? (reason === 'hover_glass' ? { ...rawReply, glassTouch: true } : rawReply) : null;
    if (!result || typeof result.text !== 'string' || !result.text.trim()) return false;
    if (guard) {
      if (game.get().review?.nodeId!==run.review?.nodeId || game.get().runIndex!==run.runIndex) return false;
      online.commitGuard?.(result.text);
      L.Feedback.banner(L.store.get('mode'),'shield','露缇　'+result.text);
      return true;
    }
    session++;
    slice = startSlice;
    place = '';
    previousLine = '';
    proactiveActive = true;
    const token = session;
    playReply(result, () => token === session && state === 'responding', 5000);
    return true;
  } catch {
    return false;
  } finally {
    if (proactiveTicket === controller) proactiveTicket = null;
    if (proactiveInFlightKey === key) proactiveInFlightKey = null;
  }
}
function sendInput(rawInput) {
  if (!available()) return false;
  const connected = online?.enabled(), epoch = online?.epoch();
  const input = normalizeInput(rawInput);
  const now = performance.now();
  if (!input.trim() || (!connected && now - lastSend < 2500)) return false;
  const token = session;
  function localReply() {
    lastSend = now;
    sent = sent.filter(at => now - at < 10000);
    sent.push(now);
    const run = game.get();
    const context = {cycle:run.cycle, hydBand:hydBand(run.vitals), pressBand:pressBand(run.vitals),
      litNodes:[...run.web.litNodes], extinguishedNodes:[...run.web.extinguishedNodes],
      ...(run.liveStars ? {liveStars:run.liveStars} : {}),
      ...(run.extinguishedStars ? {extinguishedStars:run.extinguishedStars} : {}),
      recent:[...recent]};
    const tired = sent.length >= 3 && context.hydBand !== 'critical' && context.pressBand !== 'overload';
    return tired ? {text:'……', expression:'drowsy', glow:'steady'} : provider.reply(input,context,signal);
  }
  ticket = new AbortController();
  const signal = ticket.signal;
  // Bind expectedCheckpointId only when dequeued and actually dispatched so queued whispers never collide with HEAD_STALE.
  const request = connected && (online.prepareRequest?.(input) ?? (signal => online.request(input,place,signal)));
  function attempt(fresh=false) {
    // Observe immediate rejections while the listening prelude is still playing.
    return Promise.resolve().then(async () => connected
      ? request(signal,fresh) : {reply:await localReply()}).then(value=>({value}),error=>({error}));
  }
  const live = expected => token === session && state === expected && !signal.aborted && epoch === online?.epoch() && available();
  const outcome = attempt();
  change('sending');
  if (!queueCompose) {
    field.value = '';
    name.textContent = 'LUTIE';
  }
  if (!motion.matches) {
    const chars = firstCharacters(input,28);
    const end = Math.min(360, (chars.length - 1) * 40);
    chars.forEach((ch, i) => {
      const span = document.createElement('span');
      span.textContent = ch;
      letters.append(span);
      const delay = chars.length > 1 ? end * i / (chars.length - 1) : 0;
      animate(span, [{opacity:1},{transform:'translateY(-16px)',filter:'blur(2px)',opacity:0}],
        {delay,duration:240,fill:'forwards',easing:'ease-in'});
    });
    for (let i=0; i<Math.min(6, Math.max(3,chars.length)); i++) {
      const mote = document.createElement('i');
      mote.style.left = Math.min(85, 2 + i * Math.min(chars.length, 16) * .8) + '%';
      letters.append(mote);
      animate(mote,[{opacity:0},{opacity:.8,offset:.22},{opacity:0,transform:`translate(${i*4-8}px,-40px)`}],
        {duration:420,delay:i*32,easing:'ease-out'});
    }
  }
  timer = setTimeout(() => {
    if (!live('sending')) return;
    change('listening');
    touchingGlass = false;
    L.setThinking?.(L.resolveThinkingMode?.() || 'calm');
    timer = setTimeout(async () => {
      let response = await outcome;
      while (live('listening') && 'error' in response) {
        L.setThinking?.(false);
        if (!connected) { restore(); L.Feedback?.banner('archive','archive','低语未能送达'); return; }
        const error = response.error;
        if (error?.name === 'AbortError') { restore(); return; }
        change('error_frozen');
        const diagnostic = error?.diagnostic ?? {initial:{role:'fast',raw:'',elapsedMs:0,failure:String(error)},repairTrace:[]};
        const retry = online.recover ? await online.recover(error,signal)
          : await online.gate.recover(diagnostic,token,input,epoch,signal) === 'retry';
        if (token !== session || signal.aborted) return;
        const samePlace = available() && epoch===online.epoch() && slice===game.get().slice && place===L.Shore.place();
        if (!retry || !samePlace) {
          restore(true);
          if (online.prepareRequest && samePlace) {open();field.value=input;typed();}
          return;
        }
        change('listening');
        L.setThinking?.(L.resolveThinkingMode?.() || 'calm');
        response = await attempt(retry?.mode ? retry : !!error.executionId);
      }
      if (!live('listening')) return;
      const {reply: result, diagnostic} = response.value;
      if (connected && online.gate) online.gate.record(diagnostic,token,input);
      const combined = result.followUp?.trim() ? `${result.text.trim()} ${result.followUp.trim()}` : result.text;
      game.recordWhisper?.(input, combined);
      if (!live('listening')) return;
      if (!connected) recent = [...recent.slice(-5), combined];
      playReply(result,()=>live('responding'));
    }, 720);
  }, motion.matches ? 0 : 600);
  return true;
}
function send() {
  if (state !== 'input' || composing || !available()) return;
  sendInput(field.value);
}
function queueWhisper(raw) {
  if (!available()) return false;
  const input = normalizeInput(raw);
  if (!input.trim()) return false;
  if (state === 'idle') {
    abortProactive();
    session++;
    slice = game.get().slice;
    place = L.Shore.place();
    previousFocus = document.activeElement;
    previousLine = '';
    proactiveActive = false;
    L.Hud.stopSpeech();
    return sendInput(input);
  }
  if (state === 'input') {
    if (!field.value.trim()) return sendInput(input);
    return enqueue(input);
  }
  if (state === 'settling') {
    if (!enqueue(input)) return false;
    clearTimeout(timer);
    return drainQueue();
  }
  if (!enqueue(input)) return false;
  if (state === 'responding' && (replyDone || waitingFollowUp) && !queueCompose) {
    waitingFollowUp = false;
    clearTimeout(timer);
    if (motion.matches) settle();
    else timer = setTimeout(settle, 480);
  }
  return true;
}

dock?.addEventListener('click', e => { e.stopPropagation(); open(); });
// Prevent pointer focus from leaving an empty input before a send-button click.
key.addEventListener('pointerdown', e => { if (state === 'input' || queueCompose) e.preventDefault(); });
key.addEventListener('click', e => {
  e.stopPropagation();
  if (state === 'input') send();
  else if (queueCompose) submitQueueCompose();
  else if (canQueue()) openQueueCompose();
  else open();
});
field.addEventListener('compositionstart', () => { composing = true; });
field.addEventListener('compositionend', () => { composing = false; typed(); });
field.addEventListener('input', typed);
field.addEventListener('blur', e => {
  if (state === 'input' && !field.value.trim() && !composing && e.relatedTarget !== key) restore();
  else if (queueCompose && !field.value.trim() && !composing && e.relatedTarget !== key) closeQueueCompose();
});
dialog.addEventListener('click', e => {
  if (state === 'idle' || e.target.closest('.whisper-key, #whisperInput')) return;
  e.stopImmediatePropagation();
  if (queueCompose) return;
  if (state === 'responding') {
    if (proactiveActive) replyToProactive();
    else settle();
  }
}, true);
window.addEventListener('keydown', e => {
  if (e.isComposing || e.keyCode === 229 || composing) return;
  if ((state === 'input' || queueCompose) && (e.target === field || e.target === key)) {
    if (e.key === 'Escape' || (e.key === 'Enter' && !e.repeat)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        if (queueCompose) closeQueueCompose(true);
        else restore(true);
      } else if (queueCompose) submitQueueCompose();
      else send();
    }
    return;
  }
  if (e.key.toLowerCase() !== 't' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
      e.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || !available()) return;
  if (state === 'idle') {
    e.preventDefault(); e.stopImmediatePropagation(); open();
  } else if (canQueue() && !queueCompose) {
    e.preventDefault(); e.stopImmediatePropagation(); openQueueCompose();
  }
}, true);
field.addEventListener('keydown', e => e.stopPropagation());
L.Theatre.on(sync);
L.Shore.on(sync);
L.store.on('mode',sync,true);
L.store.on('view',sync,true);
game.subscribe(sync);
online?.onReset(() => {
  restore();
  checkedProactiveKeys.clear();
  attemptedProactiveKeys.clear();
  recent = []; sent = []; lastSend = -Infinity;
});
online?.onExternalReply?.(result=>{
  if (!available() || !['idle','error_frozen','responding'].includes(state)) return;
  restore();
  const token=++session;
  slice=game.get().slice;
  place=L.Shore.place();
  previousLine='';
  proactiveActive=false;
  playReply(result,()=>token===session && state==='responding');
});
new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-route','data-title','data-modal','data-ceremony','data-presence','data-memory-replay','data-opening','data-place','data-scene','class']});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',() => restore());
L.openWhisper = open;
L.queueWhisper = queueWhisper;
L.whisperQueueLength = () => whisperQueue.length;
L.clearWhisperQueue = clearQueue;
L.requestProactiveWhisper = requestProactive;
change('idle');

}
