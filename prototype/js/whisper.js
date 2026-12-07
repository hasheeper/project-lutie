import { hydBand, pressBand } from './runtime/game/readings.js';
import { LocalWhisperProvider } from './runtime/game/whisper.js';

export function installWhisper(game, provider = new LocalWhisperProvider()) {
const L = window.Lutie;
let ticket;
const stage = document.querySelector('#stage');
const dialog = stage.querySelector('#dialog'), line = dialog.querySelector('#line');
const field = dialog.querySelector('#whisperInput'), key = dialog.querySelector('.whisper-key');
const name = dialog.querySelector('#dialogSpeaker'), letters = dialog.querySelector('.whisper-letters');
const trace = dialog.querySelector('.whisper-trace');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const segmenter = new Intl.Segmenter('zh', { granularity: 'grapheme' });
const characters = value => Array.from(segmenter.segment(value), part => part.segment);
let state = 'idle', session = 0, timer, composing = false;
let previousLine = '', lastSend = -Infinity, sent = [], recent = [];
let place, slice, previousFocus, touchingGlass = false;
const effects = new Set();

function available() {
  return !document.hidden && L.store.get('mode') === 'observe' && L.store.get('view') === 'human' &&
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
  key.setAttribute('aria-disabled', String(input && (!field.value.trim() || performance.now() - lastSend < 2500)));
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
  const chars = characters(field.value);
  if (chars.length > 28) field.value = chars.slice(0, 28).join('');
  paint();
  trace.style.setProperty('--voice-origin', Math.min(85, 9 + characters(field.value.slice(0, field.selectionStart)).length * 2.5) + '%');
  for (const a of trace.getAnimations()) a.cancel();
  animate(trace, [{transform:'scaleX(.04)',opacity:0},{opacity:.68,offset:.23},{transform:'scaleX(1)',opacity:0}],420);
}
function settle() {
  if (state !== 'responding') return;
  L.Hud.stopSpeech();
  change('settling');
  timer = setTimeout(() => restore(), motion.matches ? 0 : 400);
}
function send() {
  if (state !== 'input' || composing || !available()) return;
  const input = characters(field.value.trim()).slice(0,28).join('');
  const now = performance.now();
  if (!input || now - lastSend < 2500) return;
  lastSend = now;
  sent = sent.filter(at => now - at < 10000);
  sent.push(now);
  const token = session, run = game.get();
  const context = {cycle:run.cycle, hydBand:hydBand(run.vitals), pressBand:pressBand(run.vitals),
    litNodes:[...run.web.litNodes], extinguishedNodes:[...run.web.extinguishedNodes],
    ...(run.liveStars ? {liveStars:run.liveStars} : {}),
    ...(run.extinguishedStars ? {extinguishedStars:run.extinguishedStars} : {}),
    recent:[...recent]};
  const tired = sent.length >= 3 && context.hydBand !== 'critical' && context.pressBand !== 'overload';
  ticket = new AbortController();
  const signal = ticket.signal;
  const reply = tired ? Promise.resolve({text:'……', expression:'drowsy', glow:'steady'}) : Promise.resolve().then(()=>provider.reply(input,context,signal));
  // The listening animation can outlast an immediate rejection. Observe it in the same turn.
  const outcome = reply.then(value=>({value}),error=>({error}));
  const live = expected => token === session && state === expected && available();
  change('sending');
  field.value = '';
  name.textContent = 'LUTIE';
  const chars = characters(input);
  if (!motion.matches) {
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
      const response = await outcome;
      if (!live('listening')) return;
      if ('error' in response) { restore(); L.Feedback?.banner('archive','archive','低语未能送达'); return; }
      const result = response.value;
      game.recordWhisper?.(input,result.text);
      change('responding');
      recent = [...recent.slice(-5), result.text];
      stage.dataset.whisperGlow = motion.matches ? 'steady' : result.glow || 'steady';
      touchingGlass = !place && !!result.glassTouch;
      L.setExpression?.(result.expression, {body:result.body, glassTouch:touchingGlass,
        pulse:!motion.matches && result.glow === 'pulse', quietBody:motion.matches, holdMs:2500});
      if (!place && !motion.matches && result.water && result.water !== 'none') L.Water.whisper(result.water);
      L.Hud.say('whisper',{text:result.text,quietMood:true,onComplete() {
        if (live('responding')) timer = setTimeout(settle,3600);
      }});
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
new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-modal','data-ceremony','data-memory-replay','class']});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',() => restore());
change('idle');

}
