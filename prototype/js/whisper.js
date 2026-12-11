import { hydBand, pressBand } from './runtime/game/readings.js';
import { LocalWhisperProvider } from './runtime/game/whisper.js';

export function installWhisper(game, provider = new LocalWhisperProvider(), online) {
const L = window.Lutie;
let ticket;
const stage = document.querySelector('#stage');
const dialog = stage.querySelector('#dialog'), line = dialog.querySelector('#line');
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
const effects = new Set();

function available() {
  return !document.hidden && stage.dataset.route !== 'title' && L.store.get('mode') === 'observe' && L.store.get('view') === 'human' &&
    L.Theatre.phase() === 'idle' && ['brief','choose'].includes(game.get().phase) && !L.Passage.busy() &&
    !stage.matches('[data-modal],[data-ceremony],[data-memory-replay],.is-passing');
}
function paint() {
  const free = available();
  dialog.toggleAttribute('data-whisper-free', free);
  field.hidden = state !== 'input';
  key.hidden = !free || !['idle','input'].includes(state);
  const input = state === 'input';
  const label = input ? '送出低语' : '对露缇低语';
  key.setAttribute('aria-label', label);
  key.title = input ? label : label + '（T）';
  key.setAttribute('aria-disabled', String(input && (!field.value.trim() || (!online?.enabled() && performance.now() - lastSend < 2500))));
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
  state = next;
  dialog.dataset.whisper = next;
  paint();
}
function restore(giveFocus = false) {
  if (state === 'idle') return;
  ticket?.abort(); ticket = undefined;
  session++;
  if (state === 'responding') L.Hud.stopSpeech();
  if (L.Theatre.phase() === 'idle') {
    name.textContent = 'LUTIE';
  }
  if (touchingGlass) L.setGlassTouch?.(false);
  touchingGlass = false;
  delete stage.dataset.whisperGlow;
  field.value = '';
  composing = false;
  line.textContent = previousLine;
  dialog.classList.add('is-idle');
  change('idle');
  if (giveFocus && available()) (previousFocus?.matches('button') && previousFocus.isConnected ? previousFocus : key).focus({preventScroll:true});
}
function sync() {
  if (state === 'error_frozen') { paint(); return; }
  if (state !== 'idle' && (!available() || slice !== game.get().slice || place !== L.Shore.place())) restore();
  paint();
}
function open() {
  if (!available() || state !== 'idle') return;
  session++;
  slice = game.get().slice;
  place = L.Shore.place();
  previousFocus = document.activeElement;
  previousLine = line.textContent || '……';
  L.Hud.stopSpeech();
  change('input');
  field.placeholder = place ? '在她身边轻声说些什么……' : '隔着玻璃轻声说些什么……';
  name.textContent = 'YUMA';
  animate(name, [{transform:'rotateX(-76deg)',opacity:.3},{transform:'none',opacity:1}],180);
  field.focus({preventScroll:true});
  const remaining = 2500 - (performance.now() - lastSend);
  if (remaining > 0) timer = setTimeout(paint, remaining);
}
function typed() {
  if (state !== 'input' || composing) return;
  if (!online?.enabled()) {
    const chars = firstCharacters(field.value,29);
    if (chars.length > 28) field.value = chars.slice(0,28).join('');
  }
  paint();
  trace.style.setProperty('--voice-origin', Math.min(85, 9 + firstCharacters(field.value.slice(0, field.selectionStart),31).length * 2.5) + '%');
  for (const a of trace.getAnimations()) a.cancel();
  animate(trace, [{transform:'scaleX(.04)',opacity:0},{opacity:.68,offset:.23},{transform:'scaleX(1)',opacity:0}],420);
}
function settle() {
  if (state !== 'responding') return;
  L.Hud.stopSpeech();
  change('settling');
  timer = setTimeout(() => restore(), motion.matches ? 0 : 400);
}
function playReply(result, live) {
  change('responding');
  stage.dataset.whisperGlow = motion.matches ? 'steady' : result.glow || 'steady';
  touchingGlass = !place && !!result.glassTouch;
  L.setExpression?.(result.expression, {body:result.body, glassTouch:touchingGlass,
    pulse:!motion.matches && result.glow==='pulse', quietBody:motion.matches, holdMs:2500});
  if (!place && !motion.matches && result.water && result.water!=='none') L.Water.whisper(result.water);
  L.Hud.say('whisper',{text:result.text,quietMood:true,onComplete() {
    if (live()) timer = setTimeout(settle,3600);
  }});
}
function send() {
  if (state !== 'input' || composing || !available()) return;
  const connected = online?.enabled(), epoch = online?.epoch();
  const input = connected ? field.value : firstCharacters(field.value.trim(),28).join('');
  const now = performance.now();
  if (!input.trim() || (!connected && now - lastSend < 2500)) return;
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
  const request = connected && (online.prepareRequest?.(input) ?? (signal => online.request(input,place,signal)));
  function attempt(fresh=false) {
    // Observe immediate rejections while the listening prelude is still playing.
    return Promise.resolve().then(async () => connected
      ? request(signal,fresh) : {reply:await localReply()}).then(value=>({value}),error=>({error}));
  }
  const live = expected => token === session && state === expected && !signal.aborted && epoch === online?.epoch() && available();
  const outcome = attempt();
  change('sending');
  field.value = '';
  name.textContent = 'LUTIE';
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
    touchingGlass = !place;
    L.setExpression?.('curious', {glassTouch:touchingGlass, holdMs:850, quietBody:motion.matches});
    timer = setTimeout(async () => {
      let response = await outcome;
      while (live('listening') && 'error' in response) {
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
        response = await attempt(!!error.executionId);
      }
      if (!live('listening')) return;
      const {reply: result, diagnostic} = response.value;
      if (connected && online.gate) online.gate.record(diagnostic,token,input);
      game.recordWhisper?.(input,result.text);
      if (!live('listening')) return;
      if (!connected) recent = [...recent.slice(-5), result.text];
      playReply(result,()=>live('responding'));
    }, 720);
  }, motion.matches ? 0 : 600);
}

// Prevent pointer focus from leaving an empty input before a send-button click.
key.addEventListener('pointerdown', e => { if (state === 'input') e.preventDefault(); });
key.addEventListener('click', e => { e.stopPropagation(); if (state === 'input') send(); else open(); });
field.addEventListener('compositionstart', () => { composing = true; });
field.addEventListener('compositionend', () => { composing = false; typed(); });
field.addEventListener('input', typed);
field.addEventListener('blur', e => {
  if (state === 'input' && !field.value.trim() && !composing && e.relatedTarget !== key) restore();
});
dialog.addEventListener('click', e => {
  if (state === 'idle' || e.target.closest('.whisper-key')) return;
  e.stopImmediatePropagation();
  if (state === 'responding') settle();
}, true);
window.addEventListener('keydown', e => {
  if (e.isComposing || e.keyCode === 229 || composing) return;
  if (state === 'input' && (e.target === field || e.target === key)) {
    if (e.key === 'Escape' || (e.key === 'Enter' && !e.repeat)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape') restore(true); else send();
    }
    return;
  }
  if (e.key.toLowerCase() !== 't' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
      e.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || !available() || state !== 'idle') return;
  e.preventDefault(); e.stopImmediatePropagation(); open();
}, true);
field.addEventListener('keydown', e => e.stopPropagation());
L.Theatre.on(sync);
L.Shore.on(sync);
L.store.on('mode',sync,true);
L.store.on('view',sync,true);
game.subscribe(sync);
online?.onReset(() => { restore(); recent = []; sent = []; lastSend = -Infinity; });
online?.onExternalReply?.(result=>{
  if (!available() || !['idle','error_frozen','responding'].includes(state)) return;
  restore();
  const token=++session;
  slice=game.get().slice;
  place=L.Shore.place();
  previousLine=line.textContent || '……';
  playReply(result,()=>token===session && state==='responding');
});
new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-route','data-modal','data-ceremony','data-memory-replay','class']});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',() => restore());
change('idle');

}
