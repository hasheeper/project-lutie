import './core.js';
import './icons.js';
import './geometry.js';
import './frame.js';
import './blob.js';
import './shapes.js';
import './glass.js';
import './liquid.js';
import './console-optics.js';
import './console.js';
import { installWeb } from './web.js';
import { installInspector } from './web-inspector.js';
import { pad, stageOf } from './season-brief.js';
import { createGame } from './runtime/browser/store-v3.js';
import { spectrumSample } from './spectrum-sample.js';
import { spectrumProjection } from './spectrum-projection.js';
import { spectrumInk } from './spectrum-ink.js';

const L = window.Lutie;
const stage = L.$('#stage');
stage.dataset.preview = 'spectrum';
stage.dataset.place = 'window';
stage.dataset.mode = 'web';
L.store.set('mode','web');
const sample = spectrumSample();
const game = createGame({initial:sample.before});
const view = game.get();

for (const el of stage.querySelectorAll('.hud__layer > :not(#consoleBackplane,#web,#console,#airNote,.w-env,.w-cycle)')) el.remove();
for (const el of stage.querySelectorAll('.chamber-camera > :not(.scene), .world--sense, .imprint')) el.remove();
const web = L.$('#web');
web.setAttribute('aria-hidden','false');
web.setAttribute('aria-label','认知概念网');
const source = spectrumProjection(game);
installWeb(L,{catalog:source.catalog,game:source,ink:spectrumInk(source),spacing:1.075});
installInspector(source,source.catalog.NODES);
L.Web.init(stage);
const observe = () => { location.href = './?demo=0'; };
L.store.on('mode', (mode, previous) => {
  if (previous === 'web' && mode === 'observe') observe();
}, true);
function navigate(tab) {
  if (tab === 'web') { L.Web.focus(null); return; }
  location.href = './?demo=0&preview=' + (tab === 'map' ? 'map' : 'archive-relics');
}
L.Console.init(stage,{navigate,back:observe});
const W = 1820, H = 1024;
const port = L.Frame.build(L.$('#hull'),L.$('#lamps'),W,H);
L.$('.pane').style.clipPath = `path('${port.glass}')`;
L.$('.bevel').style.clipPath = `path(evenodd, '${port.bevel}')`;
L.Web.fit(port); L.Console.fit(port);

// Use the two existing stations on the curved sill for the in-memory comparison.
const compare = L.$('.web__recent',web);
compare.hidden=false; compare.classList.add('spectrum-compare');
compare.setAttribute('aria-pressed','false'); compare.querySelector('em').textContent='退潮对照';
L.$('.web__record-empty',web).hidden=true;
const station=L.$('.web-budget',web);
station.removeAttribute('role'); station.removeAttribute('aria-label');
station.innerHTML='<button type="button" class="web__recent spectrum-reset"><em>复位视野</em>'+L.Icons.ui('locate')+'</button>';
L.$('.spectrum-reset',web).addEventListener('click',() => L.Web.focus(null));
compare.addEventListener('click', () => {
  const ebb = compare.getAttribute('aria-pressed') === 'false';
  compare.setAttribute('aria-pressed',String(ebb));
  compare.querySelector('em').textContent = ebb ? '回到潮前' : '退潮对照';
  game.update(() => ebb ? sample.after : sample.before);
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
motion.addEventListener('change', () => { L.reducedMotion = motion.matches; });
function size() {
  const scale = Math.min(innerWidth/W,innerHeight/H);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  stage.style.setProperty('--spectrum-hit', Math.max(44,44/scale) + 'px');
  L.Web.resize(W,H,scale);
}
size();
window.addEventListener('resize',size);

// The corner instruments are read-only in this specimen, with the same physical skins.
const cell = L.$('.w-env'), clock = L.$('.w-cycle');
cell.inert = clock.inert = true;
L.Glass.mountAll(cell.parentElement);
L.$('.vital-hyd__label').insertAdjacentHTML('afterbegin', L.Icons.ui('drop'));
const [cx,cy,radius] = L.Shapes.env.parts[0].spine.at(-1);
cell.style.setProperty('--dial-x',cx+'px'); cell.style.setProperty('--dial-y',cy+'px');
cell.style.setProperty('--dial-size',(radius*1.76)+'px');
const { origin } = L.Shapes.vein;
cell.style.setProperty('--vein-x', origin[0]+'px'); cell.style.setProperty('--vein-y',origin[1]+'px');
cell.dataset.hyd = view.vitals.hydration.kind; cell.dataset.press = view.vitals.pressure.kind; cell.dataset.fragility = '0';
L.$('.vital-hyd__band').textContent = view.vitals.hydration.label;
L.store.set('hydration',view.vitals.hydrationFill);
L.Liquid.init(L.$('#veinLiquid')); L.Liquid.band(view.vitals.hydration.kind);
const light = L.store.get('light'), angle = (135+270*light)*Math.PI/180;
L.$('#dialValue').setAttribute('stroke-dasharray',75*light+' 100');
L.$('#dialKnob').setAttribute('cx',56+42*Math.cos(angle)); L.$('#dialKnob').setAttribute('cy',56+42*Math.sin(angle));
L.$('#cycleYear').textContent = pad(view.cycle); L.$('#cycleStage').textContent = stageOf(view.cycle);
L.$('#briefName').textContent = view.brief.title;
L.$('#briefGlyph').innerHTML = L.Icons.ui(view.air);
L.$('#cycleShell').setAttribute('d',L.Glass.outline('cycle'));
const stops = L.$('#cycleStops');
for (let i = 0; i < 8; i++) {
  const rect = document.createElementNS(stops.namespaceURI,'rect');
  rect.setAttribute('transform',`rotate(${-70+140*i/7} 44 43)`);
  if (i+1 === view.cycle) rect.classList.add('is-now');
  if (i+1 < view.cycle) rect.classList.add('is-past');
  stops.append(rect);
}
L.loop.start();
const initialFocus = new URLSearchParams(location.search).get('focus');
if (view.nodes.some(n => n.alive && n.id === initialFocus)) L.Web.focus(initialFocus);
