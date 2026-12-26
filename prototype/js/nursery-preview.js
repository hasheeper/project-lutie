// Isolated art and gameplay reviews. No storage or Hosted port is connected.
import './core.js';
import './icons.js';
import { installAudio } from './runtime/audio/lutie-bridge.js';
import { createGame } from './runtime/browser/store-v3.js';
import { startNextRun } from './runtime/game/engine-v3.js';
import { compileNurseryConfig, substrates } from './runtime/game/nursery.js';
import * as catalog from './runtime/game/catalog.js';
import { installWeb } from './web.js';
import { fitStage } from './stage-layout.js';
import { loadNursery } from './nursery-stage.js';
import { submergedCore } from './nursery-orb.js';
import { printCores, tube } from './ending-exhibit.js';
import { mountNursery } from './nursery-motion.js';
import { mountNurseryFlow } from './nursery-flow.js';

const views = ['raw', 'empty', 'first', 'cores'];
const samples = [
  { id: 'sea', name: '浅海', spectrum: { p: 30, k: 0, m: 0 }, x: .19, height: .111 },
  { id: 'moon', name: '月光', spectrum: { p: 2, k: 0, m: 21 }, isMind: true, x: .77, height: .087 },
  { id: 'amber', name: '琥珀', spectrum: { p: 0, k: 29, m: 0 }, x: .31, height: .065 },
];

export async function showNursery(stage, params) {
  stage.dataset.preview = 'nursery';
  fitStage(stage);
  const scene = await loadNursery();
  const L = window.Lutie;
  const mode = params.get('mode');
  installAudio(L, createGame(), L.store);
  installWeb(L, { catalog });
  const display = ['ngplus', 'dormant'].includes(mode)
    ? await showFlow(stage, scene, L, mode, params)
    : showArt(stage, scene, L, params);
  window.addEventListener('resize', () => {
    fitStage(stage);
    display.resize();
  });
  // Standalone preview owns the clock. In game the shell drives L.loop.
  const syncClock = () => document.hidden ? L.loop.pause() : L.loop.start();
  document.addEventListener('visibilitychange', syncClock);
  window.addEventListener('pagehide', event => {
    L.loop.pause();
    if (!event.persisted) display.dispose();
  });
  window.addEventListener('pageshow', syncClock);
  syncClock();
}

async function showFlow(stage, scene, L, mode, params) {
  const { playSample } = await import('./v3-play-samples.js');
  let initial = playSample('cradle').initial;
  if (params.get('empty') === '1') {
    initial.profile.cabinet = [];
  } else {
    const cabinet = initial.profile.cabinet;
    // Exercise a second shelf and a legacy specimen without spectral data.
    const prism = { ...cabinet[0], id: 'preview-prism', name: '小棱镜' };
    delete prism.spectrum;
    cabinet.push(prism, { ...cabinet[1], id: 'preview-box', name: '八音盒' });
    initial.profile.wildArchive.at(-1).heirlooms = ['lamp-prism', 'music-box'].map(templateId => ({templateId, templateVersion:2}));
    if (mode === 'dormant') {
      initial = startNextRun(initial, [prism.id, cabinet[1].id], compileNurseryConfig({
        version: 2, substrate: 'basalt', decorId: 'ring', sampleId: 'bay', firstGesture: 'watch', flow: .68, lumen: .32, temperature: 21,
      }));
    }
  }
  let flow;
  let review;
  let game;
  function begin() {
    game = createGame({ initial });
    enter(mode);
  }
  function enter(target) {
    review?.remove();
    flow?.dispose();
    flow = mountNurseryFlow(stage, scene, L, {
      mode: target, view: game.get(), preview: true,
      onBack: () => menu('归档', '开启下一次观察', begin),
      onComplete(payload) {
        if (target === 'dormant') {
          flow.dispose();
          menu('归档', '再次回望', () => enter('dormant'));
          return;
        }
        const config = compileNurseryConfig(payload.draft, payload.trace);
        const result = game.update(state => startNextRun(state, payload.coreIds, config));
        if (!result.nurseryTank) throw new Error('未能完成塑形');
        menu('', '回望生态缸', () => enter('dormant'));
      },
    });
  }
  function menu(title, label, action) {
    review = document.createElement('section');
    review.className = 'nursery nursery--review';
    if (title) review.style.backgroundImage = `linear-gradient(90deg, #041d2a66, #041825ee), url("${scene.images[0].src}")`;
    review.innerHTML = `<div class="nursery__panel">
      ${title ? `<h1>${title}</h1>` : ''}
      <button type="button" class="nursery__continue">${label} ${L.Icons.ui('next')}</button>
      ${mode === 'dormant' || action === begin ? '' : '<button type="button" class="nursery__archive">重新塑形</button>'}
    </div>`;
    stage.append(review);
    const next = review.querySelector('.nursery__continue');
    next.onclick = action;
    next.focus({ preventScroll: true });
    const restart = review.querySelector('.nursery__archive');
    if (restart) restart.onclick = begin;
  }
  begin();
  return { resize: () => flow.resize(), dispose: () => flow.dispose() };
}

function showArt(stage, scene, L, params) {
  stage.dataset.nursery = 'sculpt';
  const root = document.createElement('section');
  root.className = 'nursery';
  root.innerHTML = `
    <div class="nursery__plate" role="group" aria-label="诺伦斯研究所 · 桌面生态缸"></div>
    <div class="nursery__actions">
      <button class="nursery__drop" type="button" aria-label="滴入水样" title="滴入水样">${L.Icons.ui('drop')}</button>
      <button type="button" aria-label="切换界面缩放" title="切换界面缩放">${L.Icons.ui('settings')}</button>
      <a class="nursery__skip" href="?preview=v3-play" aria-label="跳过" title="跳过">${L.Icons.ui('skip')}</a>
    </div>
    <div class="nursery__panel">
      <div class="nursery__steps" aria-label="第一步，共四步">
        <span aria-current="step">Ⅰ</span><i></i>Ⅱ<i></i>Ⅲ<i></i>Ⅳ
      </div>
      <h1>铺底<span>与埋核</span></h1>
      <div class="nursery__caption" lang="en">SUBSTRATE</div>
      <div class="nursery__sands">
        ${substrates.map(({ name }, i) => `<label><input type="radio" name="substrate" value="${i}" ${i === 0 ? 'checked' : ''}>${name}</label>`).join('')}
      </div>
      <div class="nursery__shelf">
        <h2>前世晶核</h2>
        <div class="nursery__cores"></div>
        <p>轻点沉入缸底砂层</p>
      </div>
      <button class="nursery__continue" type="button">继续 ${L.Icons.ui('next')}</button>
    </div>`;
  stage.append(root);
  const display = mountNursery(root, scene, L);
  const shelf = root.querySelector('.nursery__cores');
  const next = root.querySelector('.nursery__continue');
  const { rightPanel } = scene.anchors;
  root.style.setProperty('--panel-edge', (1 - rightPanel.x1) * 100 + '%');
  root.style.setProperty('--panel-width', (rightPanel.x1 - rightPanel.x0) * 72 + '%');
  const crystals = samples.map((core, slot) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', core.name);
    button.setAttribute('aria-pressed', String(core.id !== 'moon'));
    const size = scene.height * core.height;
    button.innerHTML = tube(core, slot);
    shelf.append(button);
    button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      render();
    });
    return { ...core, image: submergedCore(size, core), button };
  });
  printCores(shelf, samples);

  let view = views.includes(params.get('view')) ? params.get('view') : 'cores';
  let lastScene = view === 'first' ? 'first' : 'cores';
  let sand = 0;

  function render() {
    const buried = view === 'cores' ? crystals.filter(c => c.button.getAttribute('aria-pressed') === 'true') : [];
    display.show(view, sand, buried);
    root.dataset.view = view;
    next.title = view === 'first' ? '对照二周目' : '对照首周目';
  }

  function switchTo(target) {
    view = target;
    if (view === 'cores' || view === 'first') lastScene = view;
    render();
  }

  const compare = () => switchTo(view === 'empty' || view === 'raw' ? lastScene : 'empty');
  root.querySelector('.nursery__sands').addEventListener('change', event => {
    sand = Number(event.target.value);
    L.Audio.nurserySubmerge(scene.anchors.tankGlass.cx, 'sand');
    render();
  });
  root.querySelector('.nursery__drop').addEventListener('click', () => display.drop());
  root.querySelector('.nursery__actions button:last-of-type').addEventListener('click', () => {
    stage.dataset.fontScale = stage.dataset.fontScale === 'large' ? 'normal' : 'large';
  });
  next.addEventListener('click', () => switchTo(view === 'first' ? 'cores' : 'first'));
  const seaKeys = { 4: 'light', 5: 'fish', 6: 'bubbles' };
  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (/^[0-3]$/.test(event.key)) switchTo(views[Number(event.key)]);
    if (Object.hasOwn(seaKeys, event.key)) display.toggleSea(seaKeys[event.key]);
    if (event.code === 'Space' && event.target === document.body) compare();
  });
  render();
  return display;
}
