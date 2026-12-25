import './core.js';
import './icons.js';
import './water.js';
import './crystal.js';
import './console-optics.js';
import './confirm.js';
import { installTitle } from './title.js';
import { installAgentPresence } from './agent-presence.js';
import { createGame } from './runtime/browser/store-v3.js';
import { createErrorGate } from './runtime/llm/error-gate.js';
import { installAudio } from './runtime/audio/lutie-bridge.js';
import { fitStage } from './stage-layout.js';
import { sceneArt } from './scene-backgrounds.js';

const nextFrame = () => new Promise(requestAnimationFrame);

function createRunPort(game) {
  const listeners = new Set();
  const get = () => game.hosted ? game.chamber : game.select(state => state.run);
  let previous = get();
  game.subscribe((_, __, events) => {
    const current = get(), old = previous;
    previous = current;
    for (const fn of listeners) fn(current, old, events);
  });
  return {
    records: game, get, update: game.update, reset: game.reset, setAutoRecord: game.setAutoRecord,
    get demoStart() { return game.demoStart; },
    get savedAt() { return game.savedAt; },
    get autoRecord() { return game.autoRecord; },
    get canReset() { return game.canReset; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

export async function installShell(stage, params, direct, hosted) {
  const L = window.Lutie;
  if (hosted) stage.dataset.hosted = 'true';
  const preview = params.get('preview') === 'v3-play';
  const showcase = params.get('preview') === 'v3-showcase';
  const presenceDemo = stage.dataset.preview ? await import('./agent-presence-preview.js') : null;
  const sample = presenceDemo ? presenceDemo.sample(stage.dataset.preview, params)
    : preview || showcase ? (await import('./v3-play-samples.js')).playSample(showcase ? 'archive' : params.get('scenario')) : {};
  const game = hosted ?? createGame({
    initial: sample.initial,
    storage: params.has('preview') ? undefined : localStorage,
    onError: message => queueMicrotask(() => {
      if (L.Title?.inMenu()) {
        void L.Confirm.ask({ title: '记录未能写入', note: message, accept: '返回标题', cancel: '关闭', warning: true });
      } else L.Feedback?.banner('archive', 'archive', message);
    }),
  });
  const runPort = createRunPort(game);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let chamber, chamberMount, system, systemMount, port, transition;
  let title;
  const errorGate = hosted ? null : createErrorGate({
    epoch: () => game.sessionEpoch,
    choose: (signal, {lane, word}) => L.Confirm.choose({
      caption:lane ?? '观察窗', title:word ? '这句题词还没落下' : lane ? '这一页暂时停住了' : '声音没有传回来',
      note:word ? '星图已记录，可以再听一次，也可以留下原词。' : lane ? '已经发生的相处还在。可以再试一次，也可以沿既有记录继续。' : '这句话还留在窗边。可以再试一次，或等会儿再说。',
      actions:[lane ? {id:'default',label:word ? '保留默认词' : '使用默认继续'} : {id:'abandon',label:'放弃这句'},{id:'settings',label:'前往设置与调试'},{id:'retry',label:'重新尝试'}],
      dismissible:false, signal,
    }),
    async openSettings() {
      const requestId = errorGate.debugBridge.read()?.requestId;
      const ui = await ensureSystem();
      const current = errorGate.debugBridge.read();
      if (current?.canRetry && current.requestId === requestId) ui.open('ai');
    },
    closeSettings: () => L.System.close(),
  });
  if (errorGate) game.onSessionReset(errorGate.reset);
  L.store.on('mode', (mode, previous) => { if (previous === 'system' && mode !== 'system') errorGate?.settingsClosed(); });
  stage.dataset.engine = 'v3';
  if (preview || showcase) stage.dataset.preview = params.get('preview');
  stage.querySelector('#demo')?.setAttribute('hidden', '');

  function applySettings() {
    const p = game.settings;
    stage.style.setProperty('--fx-caustics', String(p.caustics / 0.7));
    stage.style.setProperty('--fx-motes', String(p.motes));
    stage.dataset.raster = p.raster ? 'on' : 'off';
    stage.dataset.senseStyle = p.vivid ? 'vivid' : 'soft';
    stage.dataset.fontScale = p.largeFont ? 'large' : 'normal';
    L.reducedMotion = p.reducedMotion || motion.matches;
    stage.toggleAttribute('data-reduced-motion', L.reducedMotion);
    L.store.set('parallax', L.reducedMotion ? 0 : p.parallax / 0.5);
    L.store.set('pace', Math.pow(2, 1 - p.pace * 2));
    L.store.set('autoAdvance', p.autoAdvance);
    L.store.set('dwellMs', (1 + p.dwell * 5) * 1000);
    L.store.set('shortSeason', p.shortSeason);
    L.Audio?.applySettings(p);
  }

  function ensureSystem() {
    return systemMount ??= import('./system.js').then(({ installSystem }) => {
      system = installSystem(L, runPort, stage, applySettings, enterLoaded, errorGate?.debugBridge);
      if (port) system.attach(port);
      return system;
    }).catch(error => {
      systemMount = undefined;
      throw error;
    });
  }

  function reportError(error) {
    console.error(error);
    void L.Confirm.ask({ title: '观测界面未能载入', note: '请关闭此提示后重试。', accept: '返回', cancel: '关闭' });
  }

  L.System = {
    attach(next) { port = next; system?.attach(next); },
    open(index) {
      if (title?.isOpen()) return title.openOverlay('system', index);
      if (system) return system.open(index);
      void ensureSystem().then(ui => ui.open(index)).catch(reportError);
    },
    close() { system?.close(); },
  };
  L.SaveFolio = {
    open(mode, options) {
      if (game.capabilities?.manualSaves === false) return;
      if (title?.isOpen()) return title.openOverlay('folio', mode);
      if (system) return system.openFolio(mode, options);
      void ensureSystem().then(ui => ui.openFolio(mode, options)).catch(reportError);
    },
    close() { system?.closeFolio(); },
    isOpen() { return L.store.get('mode') === 'folio'; },
  };
  const sysEntry = stage.querySelector('#sysEntry');
  sysEntry.addEventListener('click', () => {
    if (!system?.hasPanel()) L.System.open();
  });

  const folioEntry = stage.querySelector('#folioEntry');
  if (game.capabilities?.manualSaves === false) { folioEntry.hidden = true; folioEntry.inert = true; }
  else folioEntry.addEventListener('click', () => {
    if (!system?.hasFolio()) L.SaveFolio.open('save');
  });

  // Register before the waiting layer captures dialogue clicks and all keys.
  // The theatre loads later and owns the read-only controls during inline waits.
  function routeReadingInput(event) {
    if (L.AgentPresence?.isActive() && !stage.hasAttribute('data-presence')) {
      L.Theatre?.readDuringWait?.(event);
    }
  }
  for (const type of ['click', 'wheel', 'keydown', 'keyup']) {
    window.addEventListener(type, routeReadingInput, { capture: true, passive: false });
  }
  L.AgentPresence = installAgentPresence(stage);
  if (!direct) L.Theatre = { phase: () => 'idle', restorePlace() {}, finish() {} };
  installAudio(L, game, L.store);
  stage.dataset.mode = L.store.get('mode');
  L.store.on('mode', mode => { stage.dataset.mode = mode; }, true);
  L.store.on('mode', mode => {
    if (mode === 'map' && !L.Map.ready) {
      L.Map.ready = import('./map-model.js').catch(error => console.warn('Map model unavailable.', error));
    }
  }, true);
  applySettings();
  motion.addEventListener('change', applySettings);

  const layout = () => { if (!chamber) fitStage(stage); };
  layout();
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => {
    if (stage.dataset.route !== 'play' || stage.dataset.routing) return;
    if (document.hidden) chamber?.suspend();
    else chamber?.resume();
  });

  const syncHash = (route, method) => {
    const hash = '#/' + route;
    if (location.hash !== hash) history[method + 'State'](history.state, '', hash);
  };

  function ensureChamber() {
    if (chamberMount) return chamberMount;
    const image = stage.querySelector('.scene__bg');
    image.src = sceneArt.pool;
    const still = image.decode().catch(() => {});
    const loading = import('./v3-play.js');
    chamberMount = (async () => {
      const { mountChamber } = await loading;
      chamber = await mountChamber(L, { stage, params, game, runPort, sample, preview, showcase, presenceDemo, errorGate });
      await still;
      await nextFrame();
    })().catch(error => {
      chamberMount = undefined;
      throw error;
    });
    return chamberMount;
  }

  function enterPlay({ historyMethod = 'push', restore, fromTitle = true, replayOpening = false, nursery = false } = {}) {
    if (transition) return transition;
    if (stage.dataset.route === 'play' && chamber) { restore?.(); return Promise.resolve(); }
    syncHash('play', historyMethod);
    stage.dataset.route = 'play';
    hosted?.setTitleVisible(false);
    stage.dataset.routing = 'chamber';
    const leaving = fromTitle ? title.leave() : Promise.resolve();
    transition = (async () => {
      await Promise.all([leaving, ensureChamber()]);
      restore?.();
      if (nursery) chamber.nextObservation();
      else if (!restore && fromTitle) await L.Opening?.prepareFor(runPort.get(), replayOpening);
      chamber.resume();
      if (!nursery && !restore && fromTitle) L.Opening?.beginIfNeeded(runPort.get(), replayOpening);
      title.dismiss();
      chamber.resumeSeason?.();
      await nextFrame();
      delete stage.dataset.routing;
    })().catch(error => {
      // Keep the title usable if a dynamic chunk or its initialization failed.
      stage.dataset.route = 'title';
      hosted?.setTitleVisible(true);
      delete stage.dataset.routing;
      syncHash('title', 'replace');
      title.show();
      reportError(error);
    }).finally(() => { transition = undefined; });
    return transition;
  }

  function overlayOpen() {
    return [stage.dataset.title, L.store.get('mode')].some(state => state === 'system' || state === 'folio');
  }

  function showTitle({ historyMethod = 'push', focusFirst = true } = {}) {
    if (transition || stage.dataset.nursery || ((stage.dataset.modal || overlayOpen()) && !canLeaveRecovery()) ||
        (stage.hasAttribute('data-presence') && !canLeaveRecovery()) || L.Passage?.busy()) return;
    L.Opening?.abort();
    if (stage.dataset.route === 'play') {
      const closeDebug = errorGate?.debugBridge.read()?.canRetry;
      game.invalidateSession();
      if (closeDebug) L.System.close();
    }
    stage.dataset.route = 'title';
    hosted?.setTitleVisible(true);
    syncHash('title', historyMethod);
    chamber?.suspend();
    title.show({ focusFirst });
  }

  function canLeaveRecovery() {
    if (!errorGate?.pending) return false;
    if (stage.dataset.modal) return !!stage.querySelector('#actionConfirm[data-multiple]:not([hidden])');
    return errorGate.debugBridge.read()?.canRetry === true;
  }

  function restoreLoaded() {
    const phase = runPort.get().phase;
    if (phase === 'web_step') L.Web.open();
    else {
      L.store.set('mode', 'observe');
      if (!['prelude', 'theatre', 'settle'].includes(phase)) L.Shore.restore('');
      L.Theatre.restorePlace();
    }
    chamber?.resumeSeason?.();
  }

  function enterLoaded() {
    if (title.inMenu()) {
      title.leaveOverlay();
      return enterPlay({ restore: restoreLoaded });
    }
    restoreLoaded();
  }

  title = installTitle(L, runPort, { enterPlay, showTitle, ensureSystem, reportError });
  window.addEventListener('hashchange', () => {
    if ((!location.hash || location.hash === '#/title') && canLeaveRecovery()) {
      showTitle({ historyMethod:'replace' });
      return;
    }
    if (transition || stage.dataset.nursery || stage.dataset.modal || overlayOpen() ||
        stage.hasAttribute('data-presence') || L.Passage?.busy()) {
      syncHash(stage.dataset.route, 'replace');
    } else if (location.hash === '#/play') {
      void enterPlay({ historyMethod: 'replace' });
    } else if (!location.hash || location.hash === '#/title') {
      showTitle({ historyMethod: 'replace' });
    } else syncHash(stage.dataset.route, 'replace');
  });

  if (direct) return enterPlay({ historyMethod: 'replace', fromTitle: false, restore: hosted ? restoreLoaded : undefined });
  showTitle({ historyMethod: 'replace', focusFirst: false });
  if (game.corrupt !== null) await title.openOverlay('folio');
}
