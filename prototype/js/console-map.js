import { game } from './runtime/browser/run.js';
import { AIR, ROOMS as ROOM_ACCESS, canVisit, capOf, forecast, selectAir } from './runtime/game/state.js';
import { DESTINATIONS, OUTING_MODES, checkOuting, instituteYear, outingCost, outingForecast } from './runtime/game/outings.js';

/* LUTIE OS — Live MAP Wings Controller.
   Left Wing: Editorial Season Briefing (atmospheric thumb + lead copy + 3 telemetry rows) + 3 stacked horizontal Climate Capsules.
   Right Wing: Unobstructed 16:9 Room Artwork + Editorial Title & Poetic Quote + Iconic 2-Row Forecast Box + Sculpted Pill CTAs / Inline Outing Drawer. */
(function (L) {
  'use strict';

  const AIR_MODES = [
    { key: 'still', icon: 'still', zh: '静水恒温', sub: '稳定 / 池内强回复 / 压力 −30' },
    { key: 'mist',  icon: 'mist',  zh: '漫雾同居', sub: '增湿 / 岸上耗水减半 / 压力 +10' },
    { key: 'tide',  icon: 'tide',  zh: '以太潮汐', sub: '高活性 / 灵感 +1 / 充能 ×2' },
  ];

  const BRIEF_VISUALS = {
    'warm-current':  { art: '../references/game-hud/Koma-3-ocean-bay.png',     tone: 'warm',  temp: '+1.2℃', tempDir: 'up',   tempCls: 'is-good' },
    'cold-front':    { art: '../references/game-hud/Koma-3-deep-bay.png',      tone: 'cold',  temp: '−2.4℃', tempDir: 'down', tempCls: 'is-warn' },
    'deep-pressure': { art: '../references/game-hud/Koma-1-v8-underwater.png', tone: 'deep',  temp: '−0.8℃', tempDir: 'down', tempCls: 'is-warn' },
    'ether-surge':   { art: '../references/game-hud/Koma-1-v8-underwater.png', tone: 'ether', temp: '+0.6℃', tempDir: 'up',   tempCls: 'is-good' },
    fog:             { art: '../references/game-hud/Koma-3-ocean-bay.png',     tone: 'fog',   temp: '±0.0℃', tempDir: '',     tempCls: '' },
    supply:          { art: '../references/game-hud/Koma-3-ocean-bay.png',     tone: 'warm',  temp: '+0.3℃', tempDir: '',     tempCls: 'is-good' },
    rain:            { art: '../references/game-hud/Koma-3-deep-bay.png',      tone: 'rain',  temp: '−0.5℃', tempDir: 'down', tempCls: 'is-good' },
    'calm-sea':      { art: '../references/game-hud/Koma-3-ocean-bay.png',     tone: 'calm',  temp: '+0.4℃', tempDir: '',     tempCls: 'is-good' },
  };

  const ROOM_META = {
    pool: {
      code: '01',
      name: '水域与亲水台',
      en: 'AQUATIC HABITAT · WATERFRONT POOL',
      art: '../references/game-hud/Koma-3-deep-bay.png',
      poem: '在恒温的水光之中，\n她第一次记住了安心的轮廓。',
    },
    office: {
      code: '02',
      name: '错层观察室',
      en: 'OBSERVATION DECK · GALLERY',
      art: '../references/game-hud/Koma-3-ocean-bay.png',
      poem: '隔着弧形玻璃的对望，\n让两个世界有了彼此的倒影。',
    },
    support: {
      code: '03',
      name: '维生与培育区',
      en: 'LIFE SUPPORT · CULTIVATION BAY',
      art: '../references/game-hud/shore-support.png',
      poem: '循环塔与水柱轻声低鸣，\n维系着这座深湾的全部呼吸。',
    },
    living: {
      code: '04',
      name: '人类生活区 · 客厅',
      en: 'HUMAN HABITAT · LIVING ROOM',
      art: '../references/game-hud/shore-living.png',
      poem: '在水的包围中，\n也能拥有与世界相连的温度。',
    },
    dining: {
      code: '04',
      name: '人类生活区 · 餐厨',
      en: 'HUMAN HABITAT · DINING ROOM',
      art: '../references/game-hud/shore-dining.png',
      poem: '窗边长桌与温热瓷杯，\n把岸上的日常留进她的记忆。',
    },
  };

  const DEST_NOTES = {
    street: '沿港商业街与甜食铺，常能带回温和的生活小物。',
    shoal: '退潮后的雾气浅湾，潮声与碎玻璃留在礁石之间。',
    institute: '诺伦斯生物研究所本部，样本与定期评估所在地。',
  };

  const pad2 = (n) => String(n ?? 0).padStart(2, '0');
  const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '±0');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let leftSlot = null;
  let rightSlot = null;
  let roomsBound = false;
  let outingOpen = false;
  let outingMode = 'solo';
  let outingDest = 'street';
  let lastRightKey = '';
  let lastLeftSig = '';
  let lastRightSig = '';
  const thumbCache = new Map();

  /**
   * Downsamples each 5-6MB 4K room/ocean PNG ONCE in the background into a crisp 2x Retina
   * 540×310 WebP/JPEG data URL (~18KB), eliminating 200-350ms main-thread PNG decode freezes on tab switches!
   */
  function warmThumb(url) {
    if (!url || thumbCache.has(url)) return;
    thumbCache.set(url, url); // placeholder until downsampled
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const cw = 540;
        const ch = 310;
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext('2d');
        const ir = img.naturalWidth / (img.naturalHeight || 1);
        const cr = cw / ch;
        let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
        if (ir > cr) { sw = sh * cr; sx = (img.naturalWidth - sw) / 2; }
        else { sh = sw / cr; sy = (img.naturalHeight - sh) / 2; }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
        const tiny = c.toDataURL('image/webp', 0.86);
        const dataUrl = tiny.startsWith('data:image/webp') ? tiny : c.toDataURL('image/jpeg', 0.86);
        thumbCache.set(url, dataUrl);
        // Upgrade any already-mounted matching <img> seamlessly without full innerHTML re-render
        document.querySelectorAll(`img[data-src-key="${url}"]`).forEach((el) => { el.src = dataUrl; });
      } catch { /* keep original URL if canvas tainted */ }
    };
    img.src = url;
  }

  function thumbSrc(url) {
    if (!thumbCache.has(url)) warmThumb(url);
    return thumbCache.get(url) || url;
  }

  function prewarmAllThumbs() {
    const urls = new Set([
      ...Object.values(ROOM_META).map((r) => r.art),
      ...Object.values(BRIEF_VISUALS).map((b) => b.art),
    ]);
    let delay = 250;
    urls.forEach((u) => {
      setTimeout(() => warmThumb(u), delay);
      delay += 140; // stagger gently on idle so boot never spikes
    });
  }

  function ensureRooms() {
    if (!roomsBound && L.Rooms?.onChange) {
      roomsBound = true;
      L.Rooms.onChange(() => { if (L.store.get('mode') === 'map') render(); });
    }
  }

  function buildBriefRows(run, brief) {
    const m = brief.modifiers || {};
    const vis = BRIEF_VISUALS[brief.id] || BRIEF_VISUALS['warm-current'];

    // Row 1: Shallow water temp / pressure shift
    const row1 = m.pressDelta
      ? {
          label: '基础静压',
          value: signed(m.pressDelta),
          arrow: m.pressDelta > 0 ? '↑' : '↓',
          cls: m.pressDelta > 0 ? 'is-warn' : 'is-good',
        }
      : {
          label: '浅层水温',
          value: vis.temp,
          arrow: vis.tempDir === 'up' ? '↑' : vis.tempDir === 'down' ? '↓' : '',
          cls: vis.tempCls,
        };

    // Row 2: Shore hydration multiplier or pool refill bonus
    let row2;
    if (m.shoreHydMul && m.shoreHydMul !== 1) {
      const pct = Math.round((m.shoreHydMul - 1) * 100);
      row2 = {
        label: '岸上耗水',
        value: `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`,
        arrow: pct > 0 ? '↑' : '↓',
        cls: pct > 0 ? 'is-warn' : 'is-good',
      };
    } else if (m.poolRefillBonus) {
      row2 = { label: '回池凝润', value: `+${m.poolRefillBonus}`, arrow: '↑', cls: 'is-good' };
    } else {
      row2 = { label: '岸上耗水', value: '常态', arrow: '', cls: '' };
    }

    // Row 3: Ether activity / bud charge bonus
    let row3;
    if (m.budChargeBonus) {
      row3 = { label: '以太活性', value: `充能 +${m.budChargeBonus}`, arrow: '↑', cls: 'is-good' };
    } else if (run.air === 'tide') {
      row3 = { label: '以太活性', value: '潮汐高敏', arrow: '↑', cls: 'is-good' };
    } else if (run.air === 'mist') {
      row3 = { label: '以太活性', value: '漫雾柔和', arrow: '', cls: '' };
    } else {
      row3 = { label: '以太活性', value: '稳定', arrow: '', cls: '' };
    }

    return { vis, rows: [row1, row2, row3] };
  }

  function renderLeft(run) {
    if (!leftSlot) return;
    const selecting = ['brief', 'choose'].includes(run.phase);
    const brief = run.seasonBrief || { id: 'warm-current', title: '暖流经过', summary: '南侧浅层水温回升，岸上耗水降低一成。', modifiers: {} };
    const { vis, rows } = buildBriefRows(run, brief);

    const shut = L.Rooms?.shut?.() || [false, false, false, false];
    const openCodes = (L.Rooms?.ROOMS || []).filter((_, i) => !shut[i]).map((r) => r.where.slice(0, 2));
    const nextCap = capOf(run.slice + 1);
    const nextClosed = (L.Rooms?.ROOMS || []).find(
      (r) => ROOM_ACCESS[r.key].need > nextCap && ROOM_ACCESS[r.key].need <= run.vitals.hydCap
    );
    const nextDoorCloses = run.vitals.hydCap === 100 && nextCap < 100;
    const drawnIn = nextDoorCloses || run.cycle >= 7 || openCodes.length < 4;
    const visitYear = instituteYear(run);

    let footHtml;
    if (visitYear && selecting) {
      footHtml = `<button type="button" class="cslot-brief-link is-amber" data-map-action="receive-institute">第 ${visitYear} 年研究所来访 · 前往接待 <i>›</i></button>`;
    } else if (!selecting) {
      footHtml = '<button type="button" class="cslot-brief-link" data-map-action="goto-web">本季调度已完成 · 前往概念网 <i>›</i></button>';
    } else if (drawnIn) {
      const warnText = nextDoorCloses
        ? '下季舱门封闭'
        : nextClosed
          ? `下季封锁 ${nextClosed.where.split(' · ')[0]}`
          : openCodes.length === 1
            ? '仅余 01 水域可活动'
            : `可活动 ${openCodes.join(' · ')}`;
      footHtml = `<span class="cslot-brief-link is-amber">${esc(warnText)}</span>`;
    } else {
      footHtml = '<button type="button" class="cslot-brief-link" data-map-action="goto-archive">查看往季观测记录 <i>›</i></button>';
    }

    const leftSig = [run.slice, run.cycle, run.phase, brief.id, run.air, run.vitals.hydCap, visitYear || '', openCodes.join(',')].join('|');
    if (leftSig === lastLeftSig && leftSlot.childElementCount) return;
    lastLeftSig = leftSig;

    leftSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--left">' +
        '<div class="cslot-section cslot-section--brief">' +
          '<div class="cslot-head-stack">' +
            '<div class="cslot-head-stack__left"><b>当季简报</b><i>SEASON BRIEFING</i></div>' +
            `<span class="cslot-head-stack__meta">CYCLE ${pad2(run.cycle)} · 切面 ${pad2(run.slice)}</span>` +
          '</div>' +
          '<div class="cslot-brief-card">' +
            `<div class="cslot-brief-thumb cslot-brief-thumb--${vis.tone}"><img src="${thumbSrc(vis.art)}" data-src-key="${vis.art}" decoding="async" alt="" draggable="false"></div>` +
            '<div class="cslot-brief-copy">' +
              `<b>${esc(brief.title)}：</b>` +
              `<p>${esc(brief.summary)}</p>` +
            '</div>' +
          '</div>' +
          '<div class="cslot-telem">' +
            rows.map((r) =>
              '<div class="cslot-telem__row">' +
                `<span class="cslot-telem__label"><i class="cslot-telem__dot" aria-hidden="true"></i>${esc(r.label)}</span>` +
                `<span class="cslot-telem__val ${r.cls}">${esc(r.value)}${r.arrow ? `<em>${r.arrow}</em>` : ''}</span>` +
              '</div>'
            ).join('') +
          '</div>' +
          `<div class="cslot-brief-foot">${footHtml}</div>` +
        '</div>' +
        '<div class="cslot-rule"></div>' +
        '<div class="cslot-section cslot-section--climate">' +
          '<div class="cslot-head-stack">' +
            '<div class="cslot-head-stack__left"><b>生态舱工况</b><i>ENVIRONMENT MODE</i></div>' +
          '</div>' +
          '<div class="cslot-climate-list" role="radiogroup" aria-label="生态舱环境工况">' +
            AIR_MODES.map((m) =>
              `<button type="button" class="cslot-climate-pill${m.key === run.air ? ' is-on' : ''}" role="radio" aria-checked="${m.key === run.air}" data-air="${m.key}"${selecting ? '' : ' disabled'}>` +
                `<span class="cslot-climate-pill__ico">${L.Icons.ui(m.icon)}</span>` +
                `<span class="cslot-climate-pill__txt"><b>${m.zh}</b><i>${m.sub}</i></span>` +
              '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderOutingView(run) {
    const selecting = ['brief', 'choose'].includes(run.phase);
    const solo = checkOuting(run, 'solo');
    const carry = checkOuting(run, 'carry');
    if (outingMode === 'carry' && !carry.allowed) outingMode = 'solo';

    const gate = outingMode === 'carry' ? carry : solo;
    const cost = outingCost(run, outingDest, outingMode);
    const total = outingForecast(run, outingDest, outingMode);
    const visit = instituteYear(run, { dest: outingDest, mode: outingMode });

    rightSlot.innerHTML =
      '<div class="cslot-zone">' +
        '<div class="cslot-section">' +
          '<div class="cslot-head cslot-head--split">' +
            '<span><b>推门外出</b><i>EXIT TO FACILITY</i></span>' +
            '<button type="button" class="cslot-mini-btn" data-map-action="close-outing">返回详情</button>' +
          '</div>' +
          '<div class="cslot-seg" role="radiogroup" aria-label="同行方式">' +
            Object.entries(OUTING_MODES).map(([id, label]) => {
              const g = id === 'carry' ? carry : solo;
              return `<button type="button" class="cslot-seg__btn${outingMode === id ? ' is-on' : ''}" data-outing-mode="${id}"${g.allowed ? '' : ' disabled'} title="${esc(g.reason || '')}">${esc(label)}</button>`;
            }).join('') +
          '</div>' +
          `<p class="cslot-outing-desc">${outingMode === 'solo' ? '由 Yuma 独自出门采买，露缇留在观测舱内等候。' : '露缇藏进便携水箱，一起去看看舱门以外的世界。'}</p>` +
          (!carry.allowed ? `<p class="cslot-outing-warn">提箱同行暂不可用 · ${esc(carry.reason)}</p>` : '') +
          '<div class="cslot-dests" role="radiogroup" aria-label="外出目的地">' +
            Object.entries(DESTINATIONS).map(([id, label]) =>
              `<button type="button" class="cslot-dest${outingDest === id ? ' is-on' : ''}" data-outing-dest="${id}">` +
                `<b>${esc(label)}</b><span>${esc(DEST_NOTES[id] || '')}</span>` +
              '</button>'
            ).join('') +
          '</div>' +
          (visit ? `<p class="cslot-outing-warn">第 ${visit} 年 · 研究所将借此询问露缇的认知表现。</p>` : '') +
          '<div class="cslot-fbox">' +
            '<div class="cslot-fbox__row">' +
              `<span class="cslot-fbox__key">${L.Icons.ui('drop')}<b>凝润变化</b><i>HUMIDITY</i></span>` +
              `<span class="cslot-fbox__val ${total.hydAt <= 20 ? 'is-warn' : ''}">${signed(cost.hyd)}<small>→ ${total.hydAt}</small></span>` +
            '</div>' +
            '<div class="cslot-fbox__row">' +
              `<span class="cslot-fbox__key">${L.Icons.ui('pressure')}<b>压力变化</b><i>PRESSURE</i></span>` +
              `<span class="cslot-fbox__val ${total.pressAt >= run.vitals.pressCap - 10 ? 'is-warn' : ''}">${signed(cost.press)}<small>→ ${total.pressAt}</small></span>` +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="cslot-cta-stack">' +
          `<button type="button" class="cslot-cta" data-map-action="depart-outing"${selecting && gate.allowed ? '' : ' disabled'}>` +
            L.Icons.ui('door') +
            `<span class="cslot-cta__stack"><span class="cslot-cta__zh">确认出发 · ${esc(DESTINATIONS[outingDest])}</span><span class="cslot-cta__en">CONFIRM DEPARTURE</span></span>` +
            L.Icons.ui('next') +
          '</button>' +
        '</div>' +
      '</div>';
  }

  function renderRight(run) {
    if (!rightSlot) return;
    const selecting = ['brief', 'choose'].includes(run.phase);
    const sealed = run.vitals.hydCap < 100;
    if (outingOpen && (!selecting || sealed)) outingOpen = false;
    if (outingOpen) {
      renderOutingView(run);
      return;
    }

    const picked = L.Rooms?.chosen?.();
    const roomKey = picked ? picked.key : 'office';
    const meta = ROOM_META[roomKey] || ROOM_META.office;
    const accessible = canVisit(run, roomKey);
    const est = forecast(run, roomKey);
    const roomItems = run.items.filter((i) => i.room === roomKey);
    const selectedItemId = L.Rooms?.selectedItem?.() || null;
    const activeItem = roomItems.find((i) => i.id === selectedItemId) || null;
    const need = ROOM_ACCESS[roomKey]?.need ?? 0;
    const lockReason = !accessible
      ? (run.vitals.hydCap < need ? `凝润上限需 ≥ ${need}` : '凝润过低，请先回池休养')
      : !selecting ? '本季行动已结束' : '';

    const isLivingZone = roomKey === 'living' || roomKey === 'dining';
    const showLookback = run.slice === 42 && !run.caseRecalled && selecting;
    const visitYear = instituteYear(run);

    let ctaZh = activeItem ? `携「${activeItem.name}」进入` : '前往此处相处';
    let ctaEn = activeItem ? 'ENTER WITH RELIC' : 'ENTER THIS AREA';
    if (visitYear && roomKey === 'pool' && selecting && !activeItem) {
      ctaZh = '在亲水台接待来访';
      ctaEn = `RECEIVE YEAR ${visitYear} VISIT`;
    } else if (lockReason) {
      ctaZh = lockReason;
      ctaEn = 'UNAVAILABLE';
    }

    const hydCls = est.hydAt <= 20 ? 'is-warn' : est.hyd >= 0 ? 'is-good' : '';
    const pressCls = est.pressAt >= run.vitals.pressCap - 10 ? 'is-warn' : est.press <= 0 ? 'is-good' : '';

    const rightSig = [
      'room', roomKey, run.phase, run.slice, run.air, accessible, est.hyd, est.hydAt, est.press, est.pressAt,
      selectedItemId || '', roomItems.map((i) => i.id).join(','), sealed, showLookback, visitYear || '',
    ].join('|');
    if (rightSig === lastRightSig && rightSlot.childElementCount) return;
    lastRightSig = rightSig;

    rightSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--right">' +
        '<div class="cslot-section cslot-section--detail">' +
          '<div class="cslot-head cslot-head--split">' +
            '<span><b>区域详情</b><i>AREA DETAILS</i></span>' +
            (isLivingZone
              ? '<div class="cslot-inline-seg" role="group" aria-label="生活区子房间">' +
                  `<button type="button" class="cslot-inline-seg__btn${roomKey === 'living' ? ' is-on' : ''}" data-living-room="living">客厅</button>` +
                  `<button type="button" class="cslot-inline-seg__btn${roomKey === 'dining' ? ' is-on' : ''}" data-living-room="dining">餐厨</button>` +
                '</div>'
              : '') +
          '</div>' +
          `<div class="cslot-thumb${accessible ? '' : ' is-shut'}">` +
            `<img src="${thumbSrc(meta.art)}" data-src-key="${meta.art}" decoding="async" alt="${esc(meta.name)}" draggable="false">` +
          '</div>' +
          '<div class="cslot-room-editorial">' +
            `<h3 class="cslot-room-title"><em>${meta.code}</em>${esc(meta.name)}</h3>` +
            `<span class="cslot-room-en">${meta.en}</span>` +
            `<p class="cslot-room-poem">${esc(meta.poem).replace(/\n/g, '<br>')}</p>` +
          '</div>' +
          '<div class="cslot-fbox">' +
            '<div class="cslot-fbox__row">' +
              `<span class="cslot-fbox__key">${L.Icons.ui('drop')}<b>凝润预估</b><i>HUMIDITY</i></span>` +
              `<span class="cslot-fbox__val ${hydCls}">${signed(est.hyd)}<small>→ ${est.hydAt}</small></span>` +
            '</div>' +
            '<div class="cslot-fbox__row">' +
              `<span class="cslot-fbox__key">${L.Icons.ui('pressure')}<b>压力预估</b><i>PRESSURE</i></span>` +
              `<span class="cslot-fbox__val ${pressCls}">${signed(est.press)}<small>→ ${est.pressAt}</small></span>` +
            '</div>' +
          '</div>' +
          (roomItems.length
            ? '<div class="cslot-room-items__list">' +
                roomItems.map((it) =>
                  `<button type="button" class="cslot-relic-pill${it.id === selectedItemId ? ' is-on' : ''}" data-relic-id="${esc(it.id)}"${selecting && accessible ? '' : ' disabled'}>` +
                    L.Icons.sense(it.kind) + `<span>${esc(it.name)}</span>` +
                  '</button>'
                ).join('') +
              '</div>'
            : '') +
        '</div>' +
        '<div class="cslot-cta-stack">' +
          `<button type="button" class="cslot-cta" data-map-action="enter-room"${selecting && accessible ? '' : ' disabled'}>` +
            L.Icons.ui('enter') +
            `<span class="cslot-cta__stack"><span class="cslot-cta__zh">${esc(ctaZh)}</span><span class="cslot-cta__en">${ctaEn}</span></span>` +
            L.Icons.ui('next') +
          '</button>' +
          (showLookback
            ? '<button type="button" class="cslot-cta cslot-cta--ghost" data-map-action="lookback">' +
                L.Icons.ui('door') +
                '<span class="cslot-cta__stack"><span class="cslot-cta__zh">在亲水台提箱回望</span><span class="cslot-cta__en">FINAL LOOKBACK</span></span>' +
              '</button>'
            : `<button type="button" class="cslot-cta cslot-cta--ghost" data-map-action="open-outing"${selecting && !sealed ? '' : ' disabled'}>` +
                L.Icons.ui('door') +
                `<span class="cslot-cta__stack"><span class="cslot-cta__zh">${sealed ? '舱门已封' : '推门外出'}</span><span class="cslot-cta__en">${sealed ? 'LOCK SEALED' : 'EXIT TO FACILITY'}</span></span>` +
              '</button>') +
        '</div>' +
      '</div>';
  }

  function animateSlot(el) {
    const zone = el?.firstElementChild;
    if (!zone) return;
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
    const nextKey = outingOpen ? 'outing' : (picked ? picked.key : 'office');
    const changed = nextKey !== lastRightKey;
    lastRightKey = nextKey;
    renderRight(run);
    if (changed) animateSlot(rightSlot);
  }

  function renderLeftOnly() {
    ensureRooms();
    renderLeft(game.get());
  }

  function bindEvents() {
    leftSlot?.addEventListener('click', (e) => {
      const airBtn = e.target.closest('[data-air]');
      if (airBtn && !airBtn.disabled) {
        const key = airBtn.dataset.air;
        if (key in AIR) game.update((s) => selectAir(s, key));
        return;
      }
      const act = e.target.closest('[data-map-action]');
      if (!act) return;
      if (act.dataset.mapAction === 'receive-institute') L.Rooms?.receiveInstitute?.();
      else if (act.dataset.mapAction === 'goto-web') L.Console.open('web');
      else if (act.dataset.mapAction === 'goto-archive') L.Console.open('archive');
    });

    rightSlot?.addEventListener('click', (e) => {
      const livingBtn = e.target.closest('[data-living-room]');
      if (livingBtn) {
        L.Rooms?.setLiving?.(livingBtn.dataset.livingRoom);
        return;
      }
      const relicBtn = e.target.closest('[data-relic-id]');
      if (relicBtn && !relicBtn.disabled) {
        L.Rooms?.selectItem?.(relicBtn.dataset.relicId);
        return;
      }
      const modeBtn = e.target.closest('[data-outing-mode]');
      if (modeBtn && !modeBtn.disabled) {
        outingMode = modeBtn.dataset.outingMode;
        renderRight(game.get());
        return;
      }
      const destBtn = e.target.closest('[data-outing-dest]');
      if (destBtn) {
        outingDest = destBtn.dataset.outingDest;
        renderRight(game.get());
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
          lastRightSig = '';
          lastRightKey = 'outing';
          renderRight(game.get());
          animateSlot(rightSlot);
          break;
        case 'close-outing':
          outingOpen = false;
          lastRightSig = '';
          lastRightKey = '';
          render();
          break;
        case 'depart-outing':
          outingOpen = false;
          L.Rooms?.departOuting?.(outingDest, outingMode);
          break;
        case 'lookback':
          L.Rooms?.lookback?.();
          break;
      }
    });
  }

  function attach(leftEl, rightEl) {
    leftSlot = leftEl;
    rightSlot = rightEl;
    bindEvents();
    ensureRooms();
    prewarmAllThumbs();
    L.store.on('mode', (m) => {
      if (m !== 'map' && outingOpen) {
        outingOpen = false;
        lastRightSig = '';
      }
    });
    game.subscribe(() => { if (L.store.get('mode') === 'map') render(); });
  }

  L.ConsoleMap = { attach, render, renderLeftOnly };
})(window.Lutie);
