import {tideTray, tideDock, resolveTideTab} from './waning.js';
import { outingNote, soloRoute } from './outing-panel.js';
import { sceneArt as defaultArt } from './scene-backgrounds.js';
import { AIR, ROOM_NAMES, ROOMS as ROOM_ACCESS, capOf } from './runtime/game/state.js';
import { bindForecastIntent, forecastRows } from './forecast-display.js';
import { AIRS, briefAtmosphere, stageOf } from './season-brief.js';
import { canCarryItem, hasUncollectedOutingItem, DESTINATIONS, OUTING_MODES } from './runtime/game/outings.js';

// Five major marks, centred on the ordinary seasonal reading.
const gaugeTicks = [-90, -45, 0, 45, 90].map(angle =>
  `<path transform="rotate(${angle})" d="M0 -32v-3"/>`
).join('');

export function installConsoleMap(L, game, {
  canVisit, forecast, changeAir, selectAir, previewAir = selectAir, checkOuting, outingForecast, sceneArt = defaultArt, instruments, claimInstrument,
  showEventCue = () => false,
  lookbackAvailable = run => run.slice === 42 && !run.caseRecalled,
}) {

  const deepBriefArt = new URL('../../references/game-hud/Koma-1-v8-underwater.webp', import.meta.url).href;
  const BRIEF_VISUALS = {
    'warm-current':  { art: new URL('../../references/game-hud/Koma-3-ocean-bay.webp', import.meta.url).href,     tone: 'warm',  temp: '回暖', tempDir: 'up',   tempCls: 'is-good' },
    'cold-front':    { art: new URL('../../references/game-hud/Koma-3-deep-bay.webp', import.meta.url).href,      tone: 'cold',  temp: '偏冷', tempDir: 'down', tempCls: 'is-warn' },
    'deep-pressure': { art: deepBriefArt, tone: 'deep',  temp: '微凉', tempDir: 'down', tempCls: 'is-warn' },
    'ether-surge':   { art: deepBriefArt, tone: 'ether', temp: '微暖', tempDir: 'up',   tempCls: 'is-good' },
    fog:             { art: new URL('../../references/game-hud/Koma-3-ocean-bay.webp', import.meta.url).href,     tone: 'fog',   temp: '平稳', tempDir: '',     tempCls: '' },
    supply:          { art: new URL('../../references/game-hud/Koma-3-ocean-bay.webp', import.meta.url).href,     tone: 'warm',  temp: '温和', tempDir: '',     tempCls: 'is-good' },
    rain:            { art: new URL('../../references/game-hud/Koma-3-deep-bay.webp', import.meta.url).href,      tone: 'rain',  temp: '微凉', tempDir: 'down', tempCls: 'is-good' },
    'calm-sea':      { art: new URL('../../references/game-hud/Koma-3-ocean-bay.webp', import.meta.url).href,     tone: 'calm',  temp: '温和', tempDir: '',     tempCls: 'is-good' },
  };

  const ROOM_META = {
    pool: {
      code: '01',
      name: '主水池',
      en: 'AQUATIC HABITAT · WATERFRONT POOL',
      art: sceneArt.pool,
      poem: '在恒温的水光之中，\n她第一次记住了安心的轮廓。',
    },
    wetdeck: {
      code: '01', name: '浅水平台', en: 'AQUATIC HABITAT · SHALLOW DECK',
      art: sceneArt.wetdeck, poem: '坐在浅台边，\n脚下的水漫过一级台阶。',
    },
    bedroom: {
      code: '04', name: '人类生活区 · 卧室', en: 'HUMAN HABITAT · BEDROOM',
      art: sceneArt.bedroom, poem: '床头留一盏小灯，\n夜色落在柔软的织物上。',
    },
    office: {
      code: '02',
      name: '错层观察室',
      en: 'OBSERVATION DECK · GALLERY',
      art: sceneArt.office,
      poem: '两人并肩坐在灯下，\n弧窗映出书桌与身后的水光。',
    },
    support: {
      code: '03',
      name: '维生与培育区',
      en: 'LIFE SUPPORT · CULTIVATION BAY',
      art: sceneArt.support,
      poem: '循环塔与水柱轻声低鸣，\n维系着这座深湾的全部呼吸。',
    },
    living: {
      code: '04',
      name: '人类生活区 · 客厅',
      en: 'HUMAN HABITAT · LIVING ROOM',
      art: sceneArt.living,
      poem: '在水的包围中，\n也能拥有与世界相连的温度。',
    },
    dining: {
      code: '04',
      name: '人类生活区 · 餐厨',
      en: 'HUMAN HABITAT · DINING ROOM',
      art: sceneArt.dining,
      poem: '窗边长桌与温热瓷杯，\n把岸上的日常留进她的记忆。',
    },
  };

  if (sceneArt) for (const [key, room] of Object.entries(ROOM_META)) room.art = sceneArt[key];
  const DEST_NOTES = {
    street: '沿港商业街与甜食铺',
    shoal: '灯塔下的湿沙与海玻璃',
    institute: '样本室与观察井',
  };

  const pad2 = (n) => String(n ?? 0).padStart(2, '0');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function eventNote(cue) {
    const kind = cue.kind === 'fixed' ? '记事' : '微澜';
    const split = cue.teaser.indexOf(' · ');
    const title = split < 0 ? kind : cue.teaser.slice(0, split);
    const action = split < 0 ? cue.teaser : cue.teaser.slice(split + 3);
    return `<p class="console-note cslot-room-cue cslot-room-cue--${cue.kind}" role="note" aria-label="${esc(title)}" title="${esc(title)}">
      ${L.Icons.sense('ether')}<span>${esc(action)}</span>
    </p>`;
  }

  let leftSlot = null;
  let rightSlot = null;
  let roomsBound = false;
  let outingOpen = false;
  let outingMode = 'solo';
  let outingDest = 'street';
  let lastRightKey = '';
  let lastLeftSig = '';
  let lastRightSig = '';
  let tideOpen = false;
  let tideTab = null;
  let tideSlice = 0;
  let lastTideTarget = null;
  let lastTideItem = null;

  function ensureRooms() {
    if (!roomsBound && L.Rooms?.onChange) {
      roomsBound = true;
      L.Rooms.onChange(() => { if (L.store.get('mode') === 'map') render(); });
    }
  }

  function gauge(icon, label, reading, level = 0, tone = '') {
    const symbol = icon === 'ether' ? L.Icons.sense(icon) : L.Icons.ui(icon);
    return `<div class="cslot-gauge ${tone}" role="img" tabindex="0" aria-label="${label}，${reading}">
      <div class="cslot-gauge__face">
        <svg viewBox="-40 -40 80 60" fill="none" stroke="currentColor" aria-hidden="true">
          <g class="cslot-gauge__scale">
            <path d="M-28 0a28 28 0 0 1 56 0M-31 10h6M25 10h6m-3-3v6"/>
            ${gaugeTicks}
          </g>
          <g class="cslot-gauge__light">
            <path d="M0 -28a28 28 0 0 1 28 28" pathLength="2" stroke-width="2"
              transform="scale(${level < 0 ? -1 : 1} 1)" stroke-dasharray="${Math.abs(level)} 2"/>
            <circle transform="rotate(${level * 45})" cy="-28" r="2.6" fill="currentColor"/>
          </g>
        </svg>
        ${symbol}<span>${reading}</span>
      </div>
      ${label}
    </div>`;
  }

  function briefGauges(run, brief, vis) {
    const m = brief.modifiers || {};
    const pressure = m.pressDelta;
    const water = pressure
      ? gauge('pressure', '基础静压', pressure > 0 ? '升高' : '缓和', Math.sign(pressure), pressure > 0 ? 'is-warn' : 'is-good')
      : gauge('still', '浅层水温', vis.temp, { up: 1, down: -1 }[vis.tempDir] || 0, vis.tempCls);
    const loss = m.shoreHydMul ?? 1;
    const shore = m.poolRefillBonus
      ? gauge('drop', '回池凝润', '充沛', 1, 'is-good')
      : loss > 1 ? gauge('drop', '岸上耗水', '加剧', 2, 'is-warn')
      : loss < 1 ? gauge('drop', '岸上耗水', '放缓', loss <= .7 ? -2 : -1, 'is-good')
      : gauge('drop', '岸上耗水', '如常');
    const ether = m.budChargeBonus || run.air === 'tide'
      ? gauge('ether', '以太活性', '活跃', 1, 'is-good')
      : gauge('ether', '以太活性', '平稳');
    return water + shore + ether;
  }

  function renderLeft(run) {
    if (!leftSlot) return;
    const selecting = ['brief', 'choose'].includes(run.phase);
    const brief = run.seasonBrief || { id: 'warm-current', title: '暖流经过', summary: '南侧浅层水温回升，岸上耗水降低一成。', modifiers: {} };
    const vis = BRIEF_VISUALS[brief.id] || BRIEF_VISUALS['warm-current'];

    const shut = L.Rooms?.shut?.() || [false, false, false, false];
    const openCodes = (L.Rooms?.ROOMS || []).filter((_, i) => !shut[i]).map((r) => r.where.slice(0, 2));
    const nextCap = capOf(run.slice + 1);
    const nextClosed = (L.Rooms?.ROOMS || []).find(
      (r) => ROOM_ACCESS[r.key].need > nextCap && ROOM_ACCESS[r.key].need <= run.vitals.hydCap
    );
    const nextDoorCloses = run.vitals.hydCap === 100 && nextCap < 100;
    const drawnIn = nextDoorCloses || run.cycle >= 7 || openCodes.length < 4;

    let footHtml = '';
    if (!selecting) {
      footHtml = `<button type="button" class="cslot-brief-link" data-map-action="goto-web">${L.Icons.ui('cognition')}<span>本季调度已完成 · 前往概念网</span><i>›</i></button>`;
    } else if (drawnIn) {
      const warnText = nextDoorCloses
        ? ('runIndex' in run ? '本季是最后一次认物的机会' : '下季起舱门封锁')
        : nextClosed
          ? `下季封锁 ${nextClosed.where.split(' · ')[0]}`
          : openCodes.length === 1
            ? '仅余 01 水域可活动'
            : `可活动 ${openCodes.join(' · ')}`;
      footHtml = `<p class="console-note console-note--warm">${L.Icons.ui('pressure')}<span>${esc(warnText)}</span></p>`;
    }

    const leftSig = [run.slice, run.cycle, run.phase, brief.id, run.air, run.vitals.hydCap, openCodes.join(',')].join('|');
    if (leftSig === lastLeftSig && leftSlot.childElementCount) return;
    lastLeftSig = leftSig;

    leftSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--left">' +
        '<div class="cslot-section cslot-section--brief">' +
          '<div class="cslot-index">' +
            '<b>当季简报</b>' +
            `<span>CYCLE ${pad2(run.cycle)} · ${stageOf(run.cycle)}</span>` +
          '</div>' +
          `<div class="cslot-brief-thumb cslot-brief-thumb--${vis.tone}">` +
            `<wing-photo><img src="${vis.art}" data-src-key="${vis.art}" decoding="async" alt="" draggable="false"></wing-photo>` +
            '<div class="cslot-brief-copy">' +
              `<b>${esc(brief.title)}</b>` +
              `<p>${esc(briefAtmosphere(brief))}</p>` +
            '</div>' +
          '</div>' +
          `<div class="cslot-telem">${briefGauges(run, brief, vis)}</div>` +
          (footHtml ? `<div class="cslot-brief-foot">${footHtml}</div>` : '') +
        '</div>' +
        '<div class="cslot-section cslot-section--climate">' +
          '<div class="cslot-index">' +
            '<b>生态舱工况</b>' +
            '<span>CLIMATE</span>' +
          '</div>' +
          '<div class="cslot-climate-list" role="radiogroup" aria-label="生态舱环境工况">' +
            AIRS.map((m) =>
              `<button type="button" class="cslot-climate-pill${m.key === run.air ? ' is-on' : ''}" role="radio" aria-checked="${m.key === run.air}" data-air="${m.key}"${selecting && (changeAir || game.update) ? '' : ' disabled'}>` +
                `<span class="cslot-climate-pill__ico">${L.Icons.ui(m.key)}</span>` +
                `<span class="cslot-climate-pill__txt"><b>${m.name}</b><i>${m.note}</i></span>` +
                '<span class="cslot-climate-pill__dot" aria-hidden="true"></span>' +
              '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function selectedForecast(run) {
    if (outingOpen) {
      const trip = outingForecast(run, outingDest, outingMode);
      return trip.allowed === false ? null : { ...trip, source:'outing' };
    }
    const trip = L.Rooms?.outingForecast(run);
    if (trip) return trip;
    const room = L.Rooms?.chosen()?.key || 'office';
    return canVisit(run, room) ? { ...forecast(run,room), source:'room' } : null;
  }

  function renderOutingView(run) {
    const current = 'runIndex' in run;
    if (current) outingDest = soloRoute(run,outingDest);
    const solo = checkOuting(run, 'solo');
    const carry = checkOuting(run, 'carry');
    if (outingMode === 'carry' && !carry.allowed) outingMode = 'solo';
    else if (outingMode === 'solo' && !solo.allowed && carry.allowed) outingMode = 'carry';
    const currentGate = outingMode === 'solo' ? solo : carry;
    const total = outingForecast(run, outingDest, outingMode);

    // Keep the three images and the focused control mounted while comparing routes.
    if (!rightSlot.querySelector('.cslot-section--outing')) {
      lastRightSig = '';
      rightSlot.innerHTML = `
        <div class="cslot-zone cslot-zone--right">
          <div class="cslot-section cslot-section--outing">
            <div class="cslot-index cslot-index--ctrl">
              <b>推门外出</b>
              <button type="button" class="cslot-mini-btn" data-map-action="close-outing">返回详情</button>
            </div>
            <div class="cslot-dests" role="group" aria-label="外出目的地">
              ${Object.entries(DESTINATIONS).map(([id, label]) => `
                <button type="button" class="cslot-dest" data-outing-dest="${id}">
                  <wing-photo><img decoding="async" src="${esc(sceneArt[id])}" alt="" draggable="false"></wing-photo>
                  <span class="cslot-dest__copy"><b>${esc(label)}</b>${esc(DEST_NOTES[id])}</span>
                  <span class="cslot-climate-pill__dot" aria-hidden="true"></span>
                </button>`).join('')}
            </div>
            ${current ? '<div class="outing-terms" data-outing-mode="solo"><b>独行采买</b><span>每年最多两次 · 不占本季切面</span></div>' : `<div class="cslot-seg" role="group" aria-label="同行方式">
              ${Object.entries(OUTING_MODES).map(([id, label]) => `
                <button type="button" class="cslot-seg__btn" data-outing-mode="${id}">${esc(label)}</button>`).join('')}
            </div>`}
            <p class="cslot-outing-desc" aria-live="polite"></p>
            <div class="cslot-fbox" aria-label="归舱预估"></div>
          </div>
          <div class="cslot-cta-stack">
            <button type="button" class="cslot-cta" data-map-action="depart-outing">
              ${L.Icons.ui('door')}<span class="cslot-cta__label"></span>${L.Icons.ui('next')}
            </button>
          </div>
        </div>`;
    }
    for (const button of rightSlot.querySelectorAll('[data-outing-mode], [data-outing-dest]')) {
      const {outingMode:mode, outingDest:dest} = button.dataset;
      const selected = mode === outingMode || dest === outingDest;
      button.classList.toggle('is-on', selected);
      button.setAttribute('aria-pressed', String(selected));
      if (mode === 'carry') {
        button.disabled = !carry.allowed;
      }
      if (current && dest) {
        button.disabled = !hasUncollectedOutingItem(dest,'solo',run.items);
        button.title = button.disabled ? '此处小物已悉数带回' : '';
      }
      if (mode === 'solo') button.disabled = !solo.allowed;
    }
    const note = rightSlot.querySelector('.cslot-outing-desc');
    const warn = total.allowed === false || !currentGate.allowed || (!current && outingMode === 'solo' && !carry.allowed);
    const description = current ? total.reason || outingNote(run) : !currentGate.allowed
      ? (outingMode === 'solo' ? '暂不能独行 · ' + solo.reason : '暂不能提箱 · ' + carry.reason)
      : outingMode === 'solo'
        ? (!carry.allowed
          ? '顺路带回一件信物，不占本季切面。暂不能提箱 · ' + carry.reason
          : '顺路带回一件信物，不占本季切面，可当季携物相处。每年至多两次。')
        : (!solo.allowed
          ? '带上便携水箱与露缇同行，每年限一次。暂不能独行 · ' + solo.reason
          : '便携黄铜水箱全程保湿。留意心绪，每年限一次。');
    note.classList.toggle('cslot-outing-warn', warn);
    note.innerHTML = warn
      ? `<span class="console-note console-note--warm">${L.Icons.sense('ether')}<span>${esc(description)}</span></span>`
      : esc(description);
    rightSlot.querySelector('.cslot-fbox').innerHTML = forecastRows(run.vitals, total);
    rightSlot.querySelector('.cslot-cta__label').textContent = (outingMode === 'solo' ? '顺路前往 · ' : '前往 · ') + DESTINATIONS[outingDest];
    rightSlot.querySelector('[data-map-action="depart-outing"]').disabled = !currentGate.allowed || total.allowed === false;
  }

  function renderRight(run) {
    if (!rightSlot) return;
    const selecting = ['brief', 'choose'].includes(run.phase);
    if (outingOpen && !selecting) outingOpen = false;
    if (tideOpen && (!selecting || !L.Waning?.get())) tideOpen = false;
    if (outingOpen) {
      renderOutingView(run);
      return;
    }

    const picked = L.Rooms?.chosen?.();
    const roomKey = picked ? picked.key : 'office';
    const meta = ROOM_META[roomKey] || ROOM_META.office;
    const accessible = canVisit(run, roomKey);
    const est = forecast(run, roomKey);
    const shownArt = meta.art;
    const tools = instruments && roomKey === 'office' ? instruments() : [];
    const roomItems = run.cycle >= 7 ? [] : run.items.filter(item => canCarryItem(item, roomKey));
    const selectedItemId = L.Rooms?.selectedItem?.() || null;
    const activeItem = roomItems.find((i) => i.id === selectedItemId) || null;
    const waning = selecting ? (L.Waning?.get() ?? null) : null;
    if (waning && run.slice !== tideSlice) {
      tideSlice = run.slice;
      tideTab = null;
      lastTideTarget = null;
      lastTideItem = null;
    }
    const target = waning ? (waning.targets.find(t => t.id === L.Rooms.selectedTarget()) ?? null) : null;
    if (waning) {
      const curTarget = target?.id ?? null;
      if (selectedItemId && selectedItemId !== lastTideItem && waning.items.some(i => i.itemId === selectedItemId)) {
        tideTab = 'relic';
      } else if (curTarget && !selectedItemId && curTarget !== lastTideTarget) {
        tideTab = 'thought';
      }
      lastTideTarget = curTarget;
      lastTideItem = selectedItemId;
    }
    const activeTideTab = waning ? resolveTideTab(waning, roomKey, { tab: tideTab, selectedItemId }) : '';
    const need = ROOM_ACCESS[roomKey]?.need ?? 0;
    const lockReason = !accessible
      ? (run.vitals.hydCap < need ? '她的容器已经收窄' : '凝润过低，请先回池休养')
      : !selecting ? '本季行动已结束' : '';

    const siblings = L.Rooms?.roomKeys(picked?.index) ?? [];
    const showLookback = lookbackAvailable(run) && selecting;
    const activeCue = selecting && showEventCue() && run.activeEventCue ? run.activeEventCue : null;
    const roomCue = activeCue && (run.firstSolo === 'pending' || activeCue.room === roomKey) && accessible ? activeCue : null;

    let ctaZh = '前往此处相处';
    if (activeItem) ctaZh = [...activeItem.name].length > 9 ? '携所选信物进入' : `携「${activeItem.name}」进入`;
    if (target) ctaZh=(target.knot?'直面':'携念')+' · '+target.name;
    if (lockReason) {
      ctaZh = lockReason;
    }

    const risk = est.impact?.risk;
    const constitution = [est.impact?.constitutionHint, est.impact?.sampleHint].filter(Boolean).join('　');
    const riskText = !accessible || !selecting || !risk ? ''
      : risk === 'both' ? '凝润将近干涸，心绪也会过载'
      : risk === 'critical' ? (est.hydAt <= 0 ? '凝润将见底' : '凝润将近干涸')
      : '心绪将过载';

    const trayCount = tools.length + roomItems.length;
    const trayTitle = tools.length && roomItems.length ? '器具与携行'
      : roomItems.length ? '可携行信物' : '室内科研器具';
    const trayMeta = activeItem ? '已选 1 项' : `共 ${trayCount} 项`;

    const rightSig = [
      'room', roomKey, tideOpen, target?.id, activeTideTab, JSON.stringify(waning), run.review?.nodeId, ...tools.map(tool => tool.id + tool.canClaim + tool.claimed), run.phase, run.slice, run.air, run.vitals.press, accessible, risk || '', est.hydAt <= 0, constitution,
      selectedItemId || '', roomItems.map(i => [i.id,i.name,i.iconHint,i.templateVersion].join('/')).join(','), showLookback, activeCue ? [activeCue.eventId, activeCue.room, activeCue.teaser].join(':') : '',
    ].join('|');
    if (rightSig === lastRightSig && rightSlot.childElementCount) return;
    lastRightSig = rightSig;

    if (waning && tideOpen) {
      const previousList = rightSlot.querySelector('.tide-list');
      const scroll = previousList?.dataset.list === activeTideTab ? previousList.scrollTop : 0;
      const carryTab = selectedItemId ? 'relic' : 'thought';
      const returnToPick = target && activeTideTab !== carryTab;
      const action = returnToPick ? `data-tide-tab="${carryTab}"` : 'data-map-action="enter-room"';
      const label = returnToPick ? '返回已选 · ' + target.name : ctaZh;
      const showEntry = returnToPick || activeTideTab !== 'guard';
      rightSlot.innerHTML =
        '<div class="cslot-zone cslot-zone--right is-waning-drawer">' +
          '<div class="cslot-section cslot-section--tide">' +
            '<div class="cslot-index">' +
              `<button type="button" class="tide-link" data-map-action="close-tide" aria-label="返回${esc(meta.name)}详情">${L.Icons.ui('back')}${esc(meta.name)}</button>` +
              `<button type="button" class="tide-link" data-map-action="goto-web">${L.Icons.ui('cognition')}星图</button>` +
            '</div>' +
            `<div class="cslot-thumb"><wing-photo><img src="${shownArt}" alt="" decoding="async" draggable="false"></wing-photo></div>` +
            tideTray(waning, target, run.items, roomKey, { tab: activeTideTab, selectedItemId }) +
          '</div>' +
          (showEntry ? '<div class="cslot-cta-stack">' +
            `<button type="button" class="cslot-cta${returnToPick ? ' cslot-cta--ghost' : ''}" ${action}${returnToPick || accessible ? '' : ' disabled'}>` +
              L.Icons.ui(returnToPick ? 'back' : 'enter') +
              `<span class="cslot-cta__label">${esc(label)}</span>` +
              (returnToPick ? '' : L.Icons.ui('next')) +
            '</button>' +
          '</div>' : '') +
        '</div>';
      const list = rightSlot.querySelector('.tide-list');
      // The room subscribes before the chart. Let the same change reach the
      // star painter before sampling its frost and protection marks.
      queueMicrotask(() => {
        if (!list.isConnected) return;
        for (const canvas of list.querySelectorAll('[data-specimen]')) {
          L.Web.paintSpecimen(canvas, canvas.dataset.specimen, 0, 0, 0);
        }
      });
      list.scrollTop = scroll;
      list.querySelector('.is-on')?.scrollIntoView({block:'nearest', inline:'nearest'});
      function shadeEdges() {
        list.classList.toggle('has-above', list.scrollTop > 1);
        list.classList.toggle('has-below', list.scrollTop + list.clientHeight < list.scrollHeight - 1);
      }
      shadeEdges();
      list.addEventListener('scroll', shadeEdges, { passive: true });
      return;
    }
    rightSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--right">' +
        '<div class="cslot-section cslot-section--detail">' +
          (siblings.length > 1
            ? '<div class="cslot-index cslot-index--ctrl">' +
                '<b>区域详情</b>' +
                '<div class="cslot-inline-seg" role="group" aria-label="分区房间">' +
                  siblings.map(key => {
                    const active = key === roomKey;
                    const living = meta.code === '04' ? ' data-living-room="' + key + '"' : '';
                    const cueCls = activeCue?.room === key ? ' has-cue has-cue--' + activeCue.kind : '';
                    return '<button type="button" class="cslot-inline-seg__btn' + (active ? ' is-on' : '') + cueCls +
                      '" aria-pressed="' + active + '" data-scene-room="' + key + '"' + living + '>' + ROOM_NAMES[key] + '</button>';
                  }).join('') +
                '</div>' +
              '</div>'
            : '<div class="cslot-index">' +
                '<b>区域详情</b>' +
                `<span>HABITAT ${meta.code}</span>` +
              '</div>') +
          `<div class="cslot-thumb${accessible ? '' : ' is-shut'}">` +
            `<wing-photo><img src="${shownArt}" data-src-key="${shownArt}" decoding="async" alt="" draggable="false"></wing-photo>` +
            `<h3 class="cslot-room-title">${siblings.length > 1 ? `<em>${meta.code}</em>` : ''}${esc(meta.name)}</h3>` +
          '</div>' +
          '<div class="cslot-room-editorial">' +
            (roomCue ? eventNote(roomCue) : !constitution && !riskText
              ? `<p class="cslot-room-poem">${esc(meta.poem).replace(/\n/g, '<br>')}</p>` : '') +
            (constitution ? `<p class="console-note forecast-constitution">${L.Icons.ui('still')}<span>${esc(constitution)}</span></p>` : '') +
            (riskText ? `<p class="console-note console-note--warm cslot-room-risk">${L.Icons.ui(risk === 'overload' ? 'pressure' : 'drop')}<span>${riskText}</span></p>` : '') +
          '</div>' +
          (waning ? tideDock(waning, target, run.items, roomKey, { selectedItemId }) : trayCount
            ? `<div class="cslot-tray" role="group" aria-label="${trayTitle}">` +
                (tools.length || trayCount > 1 ? `<div class="cslot-tray__head"><span>${trayTitle}</span><em>${trayMeta}</em></div>` : '') +
                '<div class="cslot-tray__list">' +
                  tools.map((tool) => {
                    const stateText = tool.claimed ? '已申领' : tool.canClaim ? '可申领' : '暂不可领';
                    const stateCls = tool.claimed ? ' is-done' : tool.canClaim ? ' is-ready' : '';
                    return `<button type="button" class="cslot-tray__item${stateCls}" data-instrument="${esc(tool.id)}"${tool.canClaim ? '' : ' disabled'}>` +
                      `<span class="cslot-tray__ico">${L.Icons.ui('shield')}</span>` +
                      `<span class="cslot-tray__name">${esc(tool.name)}</span>` +
                      `<span class="cslot-tray__tag">${stateText}</span>` +
                    '</button>';
                  }).join('') +
                  roomItems.map((it) => {
                    const on = it.id === selectedItemId;
                    return `<button type="button" class="cslot-tray__item${on ? ' is-on' : ''}" data-relic-id="${esc(it.id)}"${selecting && accessible ? '' : ' disabled'}>` +
                      `<span class="cslot-tray__ico">${L.Icons.forItem(it)}</span>` +
                      `<span class="cslot-tray__name">${esc(it.name)}</span>` +
                      `<span class="cslot-tray__tag">${on ? '携行' : ''}<i class="cslot-tray__dot" aria-hidden="true"></i></span>` +
                    '</button>';
                  }).join('') +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +
        '<div class="cslot-cta-stack">' +
          `<button type="button" class="cslot-cta" data-map-action="enter-room"${selecting && accessible ? '' : ' disabled'}>` +
            L.Icons.ui('enter') +
            `<span class="cslot-cta__label">${esc(ctaZh)}</span>` +
            L.Icons.ui('next') +
          '</button>' +
          (showLookback
            ? '<button type="button" class="cslot-cta cslot-cta--ghost" data-map-action="lookback">' +
                L.Icons.ui('door') +
                '<span class="cslot-cta__label">在亲水台提箱回望</span>' +
              '</button>'
            : `<button type="button" class="cslot-cta cslot-cta--ghost" data-map-action="open-outing"${selecting ? '' : ' disabled'}>` +
                L.Icons.ui('door') +
                `<span class="cslot-cta__label">推门外出</span>` +
              '</button>') +
        '</div>' +
      '</div>';
    const selected = rightSlot.querySelector('.cslot-tray__item.is-on');
    if (selected) selected.scrollIntoView({block:'nearest', inline:'nearest'});
  }

  function animateSlot(el) {
    const zone = el?.firstElementChild;
    if (!zone?.closest('.console-page.is-current')) return;
    zone.classList.remove('cslot-enter');
    void zone.offsetWidth;
    zone.classList.add('cslot-enter');
  }

  function render() {
    ensureRooms();
    if (L.store.get('mode') !== 'map') return;
    const run = game.get();
    renderLeft(run);
    const picked = L.Rooms?.chosen?.();
    const nextKey = outingOpen ? 'outing' : tideOpen ? 'tide' : (picked ? picked.key : 'office');
    const changed = nextKey !== lastRightKey;
    lastRightKey = nextKey;
    renderRight(run);
    L.Vitals?.paintPreview();
    if (changed) animateSlot(rightSlot);
  }

  function renderLeftOnly() {
    ensureRooms();
    renderLeft(game.get());
  }

  function bindEvents() {
    bindForecastIntent(leftSlot, 'button[data-air]', btn => {
      const run = previewAir(game.get(), btn.dataset.air);
      const target = selectedForecast(run);
      return target && { ...target, source:'climate' };
    });
    bindForecastIntent(rightSlot, '[data-map-action="enter-room"],[data-map-action="depart-outing"]',
      () => selectedForecast(game.get()));
    leftSlot?.addEventListener('click', (e) => {
      const airBtn = e.target.closest('button[data-air]');
      if (airBtn && !airBtn.disabled) {
        const key = airBtn.dataset.air;
        if (key in AIR && changeAir) void changeAir(key);
        else if (key in AIR && game.update) game.update((s) => selectAir(s, key));
        return;
      }
      const act = e.target.closest('[data-map-action]');
      if (!act) return;
      if (act.dataset.mapAction === 'goto-web') L.Console.open('web');
      else if (act.dataset.mapAction === 'goto-archive') L.Console.open('archive');
    });

    rightSlot?.addEventListener('click', (e) => {
      const tTab = e.target.closest('[data-tide-tab]');
      if (tTab) {
        tideTab = tTab.dataset.tideTab;
        renderRight(game.get());
        return;
      }
      if (e.target.closest('[data-tide-clear]')) {
        const cur = L.Rooms?.chosen?.();
        if (cur) L.Rooms.choose(cur.index, null, cur.key, null);
        return;
      }
      const jump = e.target.closest('[data-tide-jump]');
      if (jump) {
        L.Rooms?.setRoom?.(jump.dataset.tideJump);
        return;
      }
      const guard=e.target.closest('[data-guard]');
      if (guard) { void L.Waning.guard(guard.dataset.guard); return; }
      const thought=e.target.closest('[data-thought]');
      if (thought) { tideTab = 'thought'; L.Rooms.selectThought(thought.dataset.thought); return; }
      const tool = e.target.closest('[data-instrument]');
      if (tool && !tool.disabled) { claimInstrument(tool.dataset.instrument); return; }
      const roomBtn = e.target.closest('[data-scene-room]');
      if (roomBtn) {
        L.Rooms.setRoom(roomBtn.dataset.sceneRoom);
        return;
      }
      const relicBtn = e.target.closest('[data-relic-id]');
      if (relicBtn && !relicBtn.disabled) {
        if (L.Waning?.get()) tideTab = 'relic';
        L.Rooms?.selectItem?.(relicBtn.dataset.relicId);
        return;
      }
      const route = e.target.closest('[data-outing-mode], [data-outing-dest]');
      if (route && !route.disabled) {
        outingMode = route.dataset.outingMode ?? outingMode;
        outingDest = route.dataset.outingDest ?? outingDest;
        renderRight(game.get());
        L.Vitals?.paintPreview();
        return;
      }
      const act = e.target.closest('[data-map-action]');
      if (!act || act.disabled) return;
      switch (act.dataset.mapAction) {
        case 'enter-room':
          L.Rooms?.enter?.();
          break;
        case 'open-outing':
          outingOpen = true;
          tideOpen = false;
          lastRightSig = '';
          render();
          rightSlot.querySelector('[data-outing-dest].is-on')?.focus({preventScroll:true});
          break;
        case 'close-outing':
          outingOpen = false;
          lastRightSig = '';
          lastRightKey = '';
          render();
          rightSlot.querySelector('[data-map-action="open-outing"]')?.focus({preventScroll:true});
          break;
        case 'open-tide':
          tideOpen = true;
          outingOpen = false;
          tideTab = act.dataset.openTab || 'thought';
          lastRightSig = '';
          render();
          break;
        case 'close-tide':
          tideOpen = false;
          lastRightSig = '';
          lastRightKey = '';
          render();
          break;
        case 'depart-outing':
          L.Rooms?.departOuting?.(outingDest, outingMode);
          break;
        case 'lookback':
          L.Rooms?.lookback?.();
          break;
        case 'goto-web':
          L.Console.open('web');
          break;
      }
    });
  }

  function attach(leftEl, rightEl) {
    leftSlot = leftEl;
    rightSlot = rightEl;
    bindEvents();
    ensureRooms();
    L.store.on('mode', (m) => {
      if (m !== 'map' && (outingOpen || tideOpen)) {
        outingOpen = false;
        tideOpen = false;
        lastRightSig = '';
      }
    });
    game.subscribe(() => { if (L.store.get('mode') === 'map') render(); });
  }

  function roomPhoto(room) {
    const art = sceneArt?.[room] ?? ROOM_META[room]?.art;
    if (!art) return null;
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.dataset.srcKey = art;
    img.src = art;
    return img;
  }

  function closeOuting() {
    if (!outingOpen) return;
    outingOpen = false;
    lastRightSig = '';
    lastRightKey = '';
    if (L.store.get('mode') === 'map') render();
  }

  L.ConsoleMap = { attach, render, renderLeftOnly, closeOuting, roomPhoto, selectedForecast,
    thumbUrl: key => sceneArt[key] ?? sceneArt.pool };
}
