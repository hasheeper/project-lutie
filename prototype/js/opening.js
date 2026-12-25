import { openingArt } from './scene-backgrounds.js';

const PROLOGUE_KEY = 'lutie.prologue.v1';
const PAUSE = { '…': 75, '，': 125, '、': 105, '。': 165, '？': 165, '！': 165, '—': 70 };

const FIRST_RUN_BEATS = [
  {
    act: 'infant',
    room: 'support',
    eyebrow: '诺伦斯生物研究所',
    title: '两年前',
    speaker: 'inner',
    text: '两年前，我在诺伦斯西北近海带回了一枚几厘米的透明凝胶球。',
  },
  {
    act: 'infant',
    room: 'support',
    eyebrow: '诺伦斯生物研究所',
    title: '两年前',
    speaker: 'inner',
    text: '生物研究所的图鉴称它为「幽影水凝体」——靠光与水维生，通常只会短暂模仿水草与礁石的轮廓。',
  },
  {
    act: 'blueprint',
    room: 'living',
    eyebrow: '诺伦斯生物研究所',
    title: '独立设施 · 启用日',
    speaker: 'inner',
    text: '可这一只不一样。它每天隔着玻璃看着我，竟在第二年照着我的样子，模仿出了人类少女形态。',
  },
  {
    act: 'blueprint',
    room: 'living',
    eyebrow: '诺伦斯生物研究所',
    title: '独立设施 · 启用日',
    speaker: 'inner',
    text: '我给她起名叫「露缇」，向生物学院递交了独立立项。今天，这间带恒温水池的观察设施正式启用。',
  },
  {
    act: 'chamber',
    room: '',
    eyebrow: '',
    title: '',
    speaker: 'inner',
    text: '图鉴里写着，一般的幽影水凝体每隔五六年就会退回幼体——散去所有拟态，变回最初那枚凝胶球。',
  },
  {
    act: 'chamber',
    room: '',
    eyebrow: '',
    title: '',
    speaker: 'inner',
    text: '新的观测手记还空着第一页，从今天起，慢慢把她的每一天都记下来吧。',
  },
  {
    act: 'chamber',
    room: '',
    eyebrow: '',
    title: '',
    speaker: 'inner',
    text: '刚搬进新水池，她还有些安静。她靠全身胶质膜听低频震动——隔着玻璃轻轻敲一下吧。',
    waitForKnock: true,
  },
  {
    act: 'chamber',
    room: '',
    eyebrow: '',
    title: '',
    speaker: 'lutie',
    text: '……光。……Yuma？',
  },
  {
    act: 'chamber',
    room: '',
    eyebrow: '',
    title: '',
    speaker: 'inner',
    text: '看起来没有什么问题。先从右侧的「空间调度」看看今天的舱室安排吧。',
  },
];

export function installOpening(L, { stage, preview, showcase, storage, hosted }) {
  const headEl = L.$('#openingHead', stage);
  const stampEl = L.$('#openingStamp', stage);
  const eyebrowEl = L.$('#openingEyebrow', stage);
  const titleEl = L.$('#openingTitle', stage);
  const skipBtn = L.$('#openingSkip', stage);
  const dialogEl = L.$('#dialog', stage);
  const speakerEl = L.$('#dialogSpeaker', stage);
  const lineEl = L.$('#line', stage);
  const whisperEl = L.$('#whisper', stage);
  const platesEl = L.$('#openingPlates', stage);
  const infantPlate = platesEl?.querySelector('[data-opening-plate="infant"]');
  const blueprintPlate = platesEl?.querySelector('[data-opening-plate="blueprint"]');
  const tapsEl = L.$('.taps', stage);

  if (infantPlate) infantPlate.style.backgroundImage = `url("${openingArt.infant}")`;
  if (blueprintPlate) blueprintPlate.style.backgroundImage = `url("${openingArt.blueprint}")`;

  let active = false;
  let replaying = false;
  let transitioning = false;
  let waitingKnock = false;
  let beats = [];
  let index = -1;
  let ready = false;
  let typingToken = 0;
  let typeTimer = 0;
  let rippleTimer = 0;
  const seqTimers = new Set();
  let activeSpans = [];
  const decoded = new Map();

  function later(fn, ms) {
    const id = setTimeout(() => {
      seqTimers.delete(id);
      fn();
    }, ms);
    seqTimers.add(id);
    return id;
  }

  function clearTimers() {
    typingToken++;
    clearTimeout(typeTimer);
    clearInterval(rippleTimer);
    for (const id of seqTimers) clearTimeout(id);
    seqTimers.clear();
    typeTimer = 0;
    rippleTimer = 0;
  }

  function preload(url) {
    if (!url) return Promise.resolve();
    if (decoded.has(url)) return decoded.get(url);
    const img = new Image();
    img.src = url;
    const p = img.decode().catch(() => {});
    decoded.set(url, p);
    return p;
  }

  function hasSeen() {
    if (hosted) return hosted.prologueSeen;
    if (!storage) return true;
    try { return storage.getItem(PROLOGUE_KEY) === '1'; } catch { return false; }
  }

  function markSeen() {
    if (hosted) {
      void hosted.command('prologueSeen').catch(error => {
        if (error.name !== 'AbortError') L.Feedback?.banner('archive','archive','序章记录未能保存');
      });
      return;
    }
    if (!storage) return;
    try { storage.setItem(PROLOGUE_KEY, '1'); } catch { /* storage unavailable */ }
  }

  function stopKnockBeacon() {
    clearInterval(rippleTimer);
    rippleTimer = 0;
    tapsEl?.querySelectorAll('.tap--guide').forEach(el => el.remove());
  }

  function spawnKnockBeacon() {
    if (!tapsEl || !active || !waitingKnock) return;
    const tap = document.createElement('div');
    tap.className = 'tap tap--guide';
    tap.style.left = '910px';
    tap.style.top = '455px';
    tap.innerHTML = '<i></i><i></i><i></i>';
    tap.lastChild.addEventListener('animationend', () => tap.remove());
    tapsEl.appendChild(tap);
  }

  function syncPlates(act) {
    if (!platesEl) return;
    if (act === 'infant') {
      platesEl.classList.add('is-shown');
      infantPlate?.classList.add('is-on');
      blueprintPlate?.classList.remove('is-on');
    } else if (act === 'blueprint') {
      platesEl.classList.add('is-shown');
      // Keep infant underneath while blueprint smoothly dissolves on top (zero dark dip).
      infantPlate?.classList.add('is-on');
      blueprintPlate?.classList.add('is-on');
    } else {
      // Dissolve the entire plate stack gently away to unveil the live observation pod underneath.
      platesEl.classList.remove('is-shown');
    }
  }

  function setStamp(beat) {
    if (!stampEl) return;
    if (!beat.title) {
      stampEl.classList.remove('is-shown');
      return;
    }
    if (eyebrowEl) eyebrowEl.textContent = beat.eyebrow;
    if (titleEl) titleEl.textContent = beat.title;
    stampEl.hidden = false;
    void stampEl.offsetWidth;
    stampEl.classList.add('is-shown');
  }

  function applyStageState(beat) {
    if (beat.act === 'chamber') {
      stage.dataset.opening = beat.waitForKnock && waitingKnock ? 'knock' : 'chamber';
      stage.dataset.openingAct = 'chamber';
      stage.dataset.place = 'window';
      delete stage.dataset.room;
      L.syncRigPlayback?.(true);
    } else {
      stage.dataset.opening = 'scene';
      stage.dataset.openingAct = beat.act;
      stage.dataset.place = 'shore';
      stage.dataset.room = beat.room;
    }
    syncPlates(beat.act);
  }

  function finishTyping() {
    clearTimeout(typeTimer);
    typeTimer = 0;
    typingToken++;
    for (const span of activeSpans) span.classList.add('is-on');
    L.setSpeaking?.(false);
    ready = true;
    const beat = beats[index];
    if (beat?.waitForKnock) {
      waitingKnock = true;
      stage.dataset.opening = 'knock';
      dialogEl.classList.remove('is-ready');
      stopKnockBeacon();
      spawnKnockBeacon();
      rippleTimer = setInterval(spawnKnockBeacon, 1500);
    } else {
      dialogEl.classList.add('is-ready');
    }
  }

  function renderBeatContent(i) {
    const beat = beats[i];
    if (!beat || !active) return;
    index = i;
    ready = false;
    waitingKnock = false;
    stopKnockBeacon();
    clearTimeout(typeTimer);
    const runToken = ++typingToken;

    dialogEl.dataset.speaker = beat.speaker;
    if (beat.speaker !== 'inner') {
      dialogEl.dataset.speakerTag = beat.speaker;
      speakerEl.textContent = beat.speaker === 'lutie' ? 'LUTIE' : beat.speaker === 'yuma' ? 'YUMA' : '';
    }
    dialogEl.classList.remove('is-ready', 'is-idle', 'is-opening-hushed');

    const chars = Array.from(beat.text);
    const frag = document.createDocumentFragment();
    const immediate = L.reducedMotion;
    activeSpans = chars.map(ch => {
      const span = document.createElement('span');
      span.className = immediate ? 'ch is-on' : 'ch';
      span.textContent = ch;
      frag.appendChild(span);
      return span;
    });
    whisperEl.replaceChildren(frag);

    if (immediate) {
      finishTyping();
      return;
    }

    let k = 0;
    const pace = L.store.get('pace') || 1;
    (function step() {
      if (runToken !== typingToken || !active) return;
      if (k >= activeSpans.length) {
        finishTyping();
        return;
      }
      activeSpans[k].classList.add('is-on');
      const ch = chars[k++];
      if (beat.speaker === 'lutie') {
        L.setSpeaking?.(!Object.hasOwn(PAUSE, ch));
        L.Audio?.speak('lutie', ch, 'curious');
      }
      typeTimer = setTimeout(step, (PAUSE[ch] || 40) * pace);
    })();
  }

  function transitionToAct(nextIdx) {
    const prevBeat = beats[index];
    const nextBeat = beats[nextIdx];
    const quiet = L.reducedMotion;
    if (quiet) {
      applyStageState(nextBeat);
      setStamp(nextBeat);
      renderBeatContent(nextIdx);
      return;
    }

    transitioning = true;
    dialogEl.classList.remove('is-ready');
    dialogEl.classList.add('is-opening-hushed');
    stampEl?.classList.remove('is-shown');

    if (prevBeat.act === 'infant' && nextBeat.act === 'blueprint') {
      // Smooth 1.05s dissolve from infant jar to warm field-guide desk, then gently type Beat 3.
      later(() => {
        if (!active) return;
        applyStageState(nextBeat);
      }, 180);
      later(() => {
        if (!active) return;
        setStamp(nextBeat);
      }, 540);
      later(() => {
        if (!active) return;
        transitioning = false;
        renderBeatContent(nextIdx);
      }, 760);
      return;
    }

    if (nextBeat.act === 'chamber') {
      // Switch to real underwater window silently behind the still-opaque blueprint, then dissolve blueprint away!
      later(() => {
        if (!active) return;
        whisperEl.replaceChildren();
        stage.dataset.place = 'window';
        delete stage.dataset.room;
        stage.dataset.opening = 'chamber';
        stage.dataset.openingAct = 'chamber';
        L.syncRigPlayback?.(true);
        // Next frame: start 1.15s optical dissolve + gentle push-in reveal of live Lutie.
        requestAnimationFrame(() => {
          if (!active) return;
          syncPlates('chamber');
        });
      }, 240);
      later(() => {
        if (!active) return;
        transitioning = false;
        renderBeatContent(nextIdx);
      }, 940);
      return;
    }

    transitioning = false;
    applyStageState(nextBeat);
    setStamp(nextBeat);
    renderBeatContent(nextIdx);
  }

  function advance() {
    if (!active || transitioning || waitingKnock) return;
    if (!ready) {
      finishTyping();
      return;
    }
    const nextIdx = index + 1;
    if (nextIdx >= beats.length) {
      complete(true);
      return;
    }
    const prevBeat = beats[index];
    const nextBeat = beats[nextIdx];
    if (prevBeat.act !== nextBeat.act) {
      transitionToAct(nextIdx);
    } else {
      renderBeatContent(nextIdx);
    }
  }

  function triggerKnock(e) {
    if (!active || transitioning || !waitingKnock) return;
    waitingKnock = false;
    stopKnockBeacon();
    stage.dataset.opening = 'chamber';
    L.Audio?.paneContact(false);
    if (tapsEl && e) {
      const box = stage.getBoundingClientRect();
      const scale = box.width / stage.clientWidth || 1;
      const tap = document.createElement('div');
      tap.className = 'tap';
      tap.style.left = `${(e.clientX - box.left) / scale}px`;
      tap.style.top = `${(e.clientY - box.top) / scale}px`;
      tap.innerHTML = '<i></i><i></i><i></i>';
      tap.lastChild.addEventListener('animationend', () => tap.remove());
      tapsEl.appendChild(tap);
    }
    L.setExpression?.('curious');
    L.tapRig?.(e);
    L.Hud?.stir?.('curious', 4);
    renderBeatContent(index + 1);
  }

  function teardown(commitSeen, quick = false) {
    if (!active) return;
    active = false;
    transitioning = false;
    waitingKnock = false;
    clearTimers();
    stopKnockBeacon();
    if (commitSeen && !replaying && !hasSeen()) markSeen();
    stampEl?.classList.remove('is-shown');
    if (quick) platesEl?.classList.add('is-quick');
    platesEl?.classList.remove('is-shown');
    const clearMs = quick ? 420 : 1250;
    later(() => {
      if (!active) {
        headEl.hidden = true;
        platesEl?.classList.remove('is-quick');
        infantPlate?.classList.remove('is-on');
        blueprintPlate?.classList.remove('is-on');
      }
    }, clearMs);
    delete stage.dataset.opening;
    delete stage.dataset.openingAct;
    L.Shore?.restore('');
    stage.dataset.place = 'window';
    delete stage.dataset.room;
    lineEl?.replaceChildren();
    whisperEl.replaceChildren();
    delete dialogEl.dataset.speaker;
    delete dialogEl.dataset.speakerTag;
    speakerEl.textContent = 'LUTIE';
    dialogEl.classList.remove('is-ready', 'is-opening-hushed');
    L.setSpeaking?.(false);
    L.syncRigPlayback?.(true);
  }

  function complete(commitSeen = true, quick = false) {
    if (!active) return;
    const wasScene = stage.dataset.opening === 'scene';
    teardown(commitSeen, quick);
    const mapBtn = L.$('#mapEntry', stage);
    mapBtn?.classList.add('has-news');
    // Let the HUD glass bloom gently before Lutie speaks her first idle line.
    if (quick || wasScene || L.reducedMotion) {
      L.Hud?.say?.('idle', { quietMood: true });
    } else {
      later(() => {
        if (!active && (!L.Theatre || L.Theatre.phase() === 'idle')) {
          L.Hud?.say?.('idle', { quietMood: true });
        }
      }, 420);
    }
  }

  function isFreshRun(run) {
    return !preview && !showcase && run?.runIndex === 1 && run.history.length === 0 && run.phase === 'brief';
  }

  function prepareFor(run, forceReplay = false) {
    if (!forceReplay && (!isFreshRun(run) || hasSeen())) return Promise.resolve();
    return Promise.all([preload(openingArt.infant), preload(openingArt.blueprint)]);
  }

  function startNow(forceReplay = false) {
    beats = FIRST_RUN_BEATS;
    active = true;
    replaying = forceReplay;
    transitioning = false;
    waitingKnock = false;
    index = 0;
    L.Hud?.stopSpeech?.();
    lineEl?.replaceChildren();
    platesEl?.classList.remove('is-quick');
    // Snap Act 1 plate to solid opacity=1 BEFORE the title curtain lifts so Lutie can never flash through.
    platesEl?.classList.add('is-instant');
    L.store.set('mode', 'observe');
    L.store.set('view', 'human');
    headEl.hidden = false;
    stampEl?.classList.remove('is-shown');
    dialogEl.dataset.speaker = 'inner';
    dialogEl.dataset.speakerTag = '';
    speakerEl.textContent = '';
    dialogEl.classList.add('is-opening-hushed');
    whisperEl.replaceChildren();
    applyStageState(beats[index]);
    if (platesEl) void platesEl.offsetWidth;
    requestAnimationFrame(() => platesEl?.classList.remove('is-instant'));
    preload(openingArt.blueprint);

    if (L.reducedMotion) {
      setStamp(beats[index]);
      renderBeatContent(index);
      return true;
    }

    // Give the glowing specimen jar a gentle breath before fading in the stamp and first line.
    transitioning = true;
    later(() => {
      if (!active) return;
      setStamp(beats[index]);
    }, 260);
    later(() => {
      if (!active) return;
      transitioning = false;
      renderBeatContent(index);
    }, 460);
    return true;
  }

  function beginIfNeeded(run, forceReplay = false) {
    if (forceReplay) return startNow(true);
    if (!isFreshRun(run) || hasSeen()) return false;
    return startNow(false);
  }

  function abort() {
    teardown(false, true);
  }

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    complete(true, true);
  });

  stage.addEventListener('pointerdown', (e) => {
    if (!active || e.button || !e.isPrimary) return;
    if (e.target.closest('#openingSkip')) return;
    if (transitioning) {
      e.stopPropagation();
      return;
    }
    if (waitingKnock) {
      if (e.target.closest('#dialog')) return;
      e.stopPropagation();
      triggerKnock(e);
      return;
    }
    e.stopPropagation();
    advance();
  }, true);

  window.addEventListener('keydown', (e) => {
    if (!active || stage.dataset.modal || stage.dataset.title === 'open') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) complete(true, true);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && !transitioning) {
        if (waitingKnock) triggerKnock(null);
        else advance();
      }
      return;
    }
    if (['v', 'V', 't', 'T', 'l', 'L', 'a', 'A', 'h', 'H'].includes(e.key)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  const api = {
    active: () => active,
    hasSeen,
    prepareFor,
    beginIfNeeded,
    skip: () => complete(true, true),
    abort,
    replay: () => !active && startNow(true),
  };
  L.Opening = api;
  return api;
}
