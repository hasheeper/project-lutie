import { sceneArt as defaultArt } from './scene-backgrounds.js';
import { AIR, ROOMS as ROOM_ACCESS, capOf } from './runtime/game/state.js';
import { bindForecastIntent, forecastRows } from './forecast-display.js';
import { AIRS, briefAtmosphere, stageOf } from './season-brief.js';
import { DESTINATIONS, OUTING_MODES, instituteYear } from './runtime/game/outings.js';

/* LUTIE OS — Live MAP Wings Controller.
   Left Wing: Editorial Season Briefing (atmospheric thumb + lead copy + 3 telemetry rows) + 3 stacked horizontal Climate Capsules.
   Right Wing: Unobstructed 16:9 Room Artwork + Editorial Title & Poetic Quote + Iconic 2-Row Forecast Box + Sculpted Pill CTAs / Inline Outing Drawer. */
export function installConsoleMap(L, game, {
  canVisit, forecast, selectAir, previewAir = selectAir, checkOuting, outingForecast, sceneArt = defaultArt, instruments, claimInstrument,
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
      name: '水域与亲水台',
      en: 'AQUATIC HABITAT · WATERFRONT POOL',
      art: sceneArt.pool,
      poem: '在恒温的水光之中，\n她第一次记住了安心的轮廓。',
    },
    office: {
      code: '02',
      name: '错层观察室',
      en: 'OBSERVATION DECK · GALLERY',
      art: sceneArt.office,
      poem: '隔着弧形玻璃的对望，\n让两个世界有了彼此的倒影。',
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
  let subspace = null;
  const DEST_NOTES = {
    street: '沿港商业街与甜食铺，常能带回温和的生活小物。',
    shoal: '潮水从浅湾退去，湿沙与海玻璃留在灯塔下。',
    institute: '诺伦斯生物研究所本部，样本与定期评估所在地。',
  };

  const pad2 = (n) => String(n ?? 0).padStart(2, '0');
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

    const row = (icon, label, value, arrow = '', cls = '') => ({ icon, label, value, arrow, cls });
    const pressure = m.pressDelta;
    const water = pressure
      ? row('pressure', '基础静压', pressure > 0 ? '升高' : '缓和', pressure > 0 ? '↑' : '↓', pressure > 0 ? 'is-warn' : 'is-good')
      : row('still', '浅层水温', vis.temp, { up: '↑', down: '↓' }[vis.tempDir] || '', vis.tempCls);
    const loss = m.shoreHydMul ?? 1;
    const shore = m.poolRefillBonus
      ? row('drop', '回池凝润', '充沛', '↑', 'is-good')
      : loss > 1 ? row('drop', '岸上耗水', '加剧', '↑↑', 'is-warn')
      : loss < 1 ? row('drop', '岸上耗水', '放缓', loss <= .7 ? '↓↓' : '↓', 'is-good')
      : row('drop', '岸上耗水', '如常');
    const ether = m.budChargeBonus || run.air === 'tide'
      ? row('cognition', '以太活性', '活跃', '↑', 'is-good')
      : row('cognition', '以太活性', '平稳');
    return { vis, rows: [water, shore, ether] };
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

    let footHtml = '';
    if (visitYear && selecting) {
      footHtml = `<button type="button" class="cslot-brief-link is-amber" data-map-action="receive-institute">${L.Icons.ui('archive')}<span>第 ${visitYear} 年研究所来访 · 前往接待</span><i>›</i></button>`;
    } else if (!selecting) {
      footHtml = `<button type="button" class="cslot-brief-link" data-map-action="goto-web">${L.Icons.ui('cognition')}<span>本季调度已完成 · 前往概念网</span><i>›</i></button>`;
    } else if (drawnIn) {
      const warnText = nextDoorCloses
        ? '下季舱门封闭'
        : nextClosed
          ? `下季封锁 ${nextClosed.where.split(' · ')[0]}`
          : openCodes.length === 1
            ? '仅余 01 水域可活动'
            : `可活动 ${openCodes.join(' · ')}`;
      footHtml = `<span class="cslot-brief-link is-amber">${L.Icons.ui('pressure')}<span>${esc(warnText)}</span></span>`;
    }

    const leftSig = [run.slice, run.cycle, run.phase, brief.id, run.air, run.vitals.hydCap, visitYear || '', openCodes.join(',')].join('|');
    if (leftSig === lastLeftSig && leftSlot.childElementCount) return;
    lastLeftSig = leftSig;

    leftSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--left">' +
        '<div class="cslot-section cslot-section--brief">' +
          '<div class="cslot-index">' +
            '<b>当季简报</b>' +
            `<span>CYCLE ${pad2(run.cycle)} · ${stageOf(run.cycle)}</span>` +
          '</div>' +
          '<div class="cslot-brief-card">' +
            `<div class="cslot-brief-thumb cslot-brief-thumb--${vis.tone}"><img src="${thumbSrc(vis.art)}" data-src-key="${vis.art}" decoding="async" alt="" draggable="false"></div>` +
            '<div class="cslot-brief-copy">' +
              `<b>${esc(brief.title)}</b>` +
              `<p>${esc(briefAtmosphere(brief))}</p>` +
            '</div>' +
          '</div>' +
          '<div class="cslot-telem">' +
            rows.map((r) =>
              '<div class="cslot-telem__row">' +
                `<span class="cslot-telem__label">${L.Icons.ui(r.icon)}<span>${esc(r.label)}</span></span>` +
                `<span class="cslot-telem__val ${r.cls}">${esc(r.value)}${r.arrow ? `<em>${r.arrow}</em>` : ''}</span>` +
              '</div>'
            ).join('') +
          '</div>' +
          (footHtml ? `<div class="cslot-brief-foot">${footHtml}</div>` : '') +
        '</div>' +
        '<div class="cslot-section cslot-section--climate">' +
          '<div class="cslot-index">' +
            '<b>生态舱工况</b>' +
            '<span>CLIMATE</span>' +
          '</div>' +
          '<div class="cslot-climate-list" role="radiogroup" aria-label="生态舱环境工况">' +
            AIRS.map((m) =>
              `<button type="button" class="cslot-climate-pill${m.key === run.air ? ' is-on' : ''}" role="radio" aria-checked="${m.key === run.air}" data-air="${m.key}"${selecting ? '' : ' disabled'}>` +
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
    if (outingOpen && run.vitals.hydCap === 100) {
      const trip = outingForecast(run, outingDest, outingMode);
      return trip.allowed === false ? null : { ...trip, source:'outing' };
    }
    const trip = L.Rooms?.outingForecast(run);
    if (trip) return trip;
    const room = L.Rooms?.chosen()?.key || 'office';
    return canVisit(run, room) ? { ...forecast(run,room), source:'room' } : null;
  }

  function renderOutingView(run) {
    const selecting = ['brief', 'choose'].includes(run.phase);
    const solo = checkOuting(run, 'solo');
    const carry = checkOuting(run, 'carry');
    if (outingMode === 'carry' && !carry.allowed) outingMode = 'solo';

    const gate = outingMode === 'carry' ? carry : solo;
    const total = outingForecast(run, outingDest, outingMode);
    const visit = instituteYear(run, { dest: outingDest, mode: outingMode });

    rightSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--right">' +
        '<div class="cslot-section cslot-section--outing">' +
          '<div class="cslot-index cslot-index--ctrl">' +
            '<b>推门外出</b>' +
            '<button type="button" class="cslot-mini-btn" data-map-action="close-outing">返回详情</button>' +
          '</div>' +
          '<div class="cslot-seg" role="radiogroup" aria-label="同行方式">' +
            Object.entries(OUTING_MODES).map(([id, label]) => {
              const g = id === 'carry' ? carry : solo;
              return `<button type="button" class="cslot-seg__btn${outingMode === id ? ' is-on' : ''}" data-outing-mode="${id}"${g.allowed ? '' : ' disabled'} title="${esc(g.reason)}">${esc(label)}</button>`;
            }).join('') +
          '</div>' +
          `<p class="cslot-outing-desc">${outingMode === 'solo' ? '由 Yuma 独自出门采买，露缇留在观测舱内等候。' : '露缇藏进便携水箱，一起去看看舱门以外的世界。'}</p>` +
          (!carry.allowed ? `<p class="cslot-outing-warn">提箱同行暂不可用 · ${esc(carry.reason)}</p>` : '') +
          '<div class="cslot-dests" role="radiogroup" aria-label="外出目的地">' +
            Object.entries(DESTINATIONS).map(([id, label]) =>
              `<button type="button" class="cslot-dest${outingDest === id ? ' is-on' : ''}" data-outing-dest="${id}">` +
                '<span class="cslot-dest__copy">' +
                  `<b>${esc(label)}</b><span>${esc(DEST_NOTES[id] || '')}</span>` +
                '</span>' +
                '<span class="cslot-climate-pill__dot" aria-hidden="true"></span>' +
              '</button>'
            ).join('') +
          '</div>' +
          (visit ? `<p class="cslot-outing-warn">第 ${visit} 年 · 研究所将借此询问露缇的认知表现。</p>` : '') +
          '<div class="cslot-fbox" aria-label="归舱预估">' + forecastRows(run.vitals,total) + '</div>' +
        '</div>' +
        '<div class="cslot-cta-stack">' +
          `<button type="button" class="cslot-cta" data-map-action="depart-outing"${selecting && gate.allowed ? '' : ' disabled'}>` +
            L.Icons.ui('door') +
            `<span class="cslot-cta__label">前往 · ${esc(DESTINATIONS[outingDest])}</span>` +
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
    const alternate = sceneArt && (roomKey === 'pool' ? ['wetdeck', '亲水平台'] : roomKey === 'living' ? ['bedroom', '卧室'] : null);
    if (subspace !== alternate?.[0]) subspace = null;
    const shownArt = subspace ? sceneArt[subspace] : meta.art;
    const tools = instruments && roomKey === 'office' ? instruments() : [];
    const roomItems = run.items.filter((i) => i.room === roomKey);
    const selectedItemId = L.Rooms?.selectedItem?.() || null;
    const activeItem = roomItems.find((i) => i.id === selectedItemId) || null;
    const need = ROOM_ACCESS[roomKey]?.need ?? 0;
    const lockReason = !accessible
      ? (run.vitals.hydCap < need ? '她的容器已经收窄' : '凝润过低，请先回池休养')
      : !selecting ? '本季行动已结束' : '';

    const isLivingZone = roomKey === 'living' || roomKey === 'dining';
    const showLookback = lookbackAvailable(run) && selecting;
    const visitYear = instituteYear(run);

    let ctaZh = activeItem ? `携「${activeItem.name}」进入` : '前往此处相处';
    if (subspace && accessible && selecting) ctaZh = roomKey === 'pool' ? '回到主水域相处' : '回到客厅相处';
    if (visitYear && roomKey === 'pool' && selecting && !activeItem) {
      ctaZh = '在亲水台接待来访';
    } else if (lockReason) {
      ctaZh = lockReason;
    }

    const risk = est.impact?.risk;
    const riskText = !accessible || !selecting || !risk ? ''
      : risk === 'both' ? '预计进入后凝润将干涸且心绪过载'
      : risk === 'critical' ? (est.hydAt <= 0 ? '预计进入后凝润将见底' : '预计进入后凝润将干涸')
      : '预计进入后心绪将过载';

    const trayCount = tools.length + roomItems.length;
    const trayTitle = tools.length && roomItems.length ? '器具与携行'
      : roomItems.length ? '可携行信物' : '室内科研器具';
    const trayMeta = activeItem ? '已选 1 项' : `共 ${trayCount} 项`;

    const rightSig = [
      'room', roomKey, subspace, ...tools.map(tool => tool.id + tool.canClaim + tool.claimed), run.phase, run.slice, run.air, accessible, risk || '', est.hydAt <= 0,
      selectedItemId || '', roomItems.map((i) => i.id).join(','), sealed, showLookback, visitYear || '',
    ].join('|');
    if (rightSig === lastRightSig && rightSlot.childElementCount) return;
    lastRightSig = rightSig;

    rightSlot.innerHTML =
      '<div class="cslot-zone cslot-zone--right">' +
        `<div class="cslot-section cslot-section--detail${trayCount ? ' has-tray' : ''}">` +
          (isLivingZone
            ? '<div class="cslot-index cslot-index--ctrl">' +
                '<b>区域详情</b>' +
                '<div class="cslot-inline-seg" role="group" aria-label="生活区子房间">' +
                  `<button type="button" class="cslot-inline-seg__btn${roomKey === 'living' ? ' is-on' : ''}" data-living-room="living">客厅</button>` +
                  `<button type="button" class="cslot-inline-seg__btn${roomKey === 'dining' ? ' is-on' : ''}" data-living-room="dining">餐厨</button>` +
                '</div>' +
              '</div>'
            : '<div class="cslot-index">' +
                '<b>区域详情</b>' +
                `<span>HABITAT ${meta.code}</span>` +
              '</div>') +
          `<div class="cslot-thumb${accessible ? '' : ' is-shut'}">` +
            `<img src="${thumbSrc(shownArt)}" data-src-key="${shownArt}" decoding="async" alt="${esc(subspace ? alternate[1] : meta.name)}" draggable="false">` +
            (alternate ? '<button type="button" class="v3-subspace" data-map-action="subspace">' + (subspace ? '返回区域全景' : '看一眼 · ' + alternate[1]) + '</button>' : '') +
          '</div>' +
          '<div class="cslot-room-editorial">' +
            `<h3 class="cslot-room-title"><em>${meta.code}</em>${esc(meta.name)}</h3>` +
            `<p class="cslot-room-poem">${esc(meta.poem).replace(/\n/g, '<br>')}</p>` +
            (riskText ? `<p class="cslot-room-risk">${L.Icons.ui(risk === 'overload' ? 'pressure' : 'drop')}<span>${riskText}</span></p>` : '') +
          '</div>' +
          (trayCount
            ? '<div class="cslot-tray" aria-label="室内事项与携行">' +
                `<div class="cslot-tray__head"><span>${trayTitle}</span><em>${trayMeta}</em></div>` +
                '<div class="cslot-tray__list">' +
                  tools.map((tool) => {
                    const stateText = tool.claimed ? '已申领' : tool.canClaim ? '可申领' : '待来访';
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
                      `<span class="cslot-tray__ico">${L.Icons.sense(it.kind)}</span>` +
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
            : `<button type="button" class="cslot-cta cslot-cta--ghost" data-map-action="open-outing"${selecting && !sealed ? '' : ' disabled'}>` +
                L.Icons.ui('door') +
                `<span class="cslot-cta__label">${sealed ? '舱门已封' : '推门外出'}</span>` +
              '</button>') +
        '</div>' +
      '</div>';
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
    const nextKey = outingOpen ? 'outing' : (picked ? picked.key : 'office');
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
      const tool = e.target.closest('[data-instrument]');
      if (tool && !tool.disabled) { claimInstrument(tool.dataset.instrument); return; }
      if (e.target.closest('[data-map-action="subspace"]')) {
        subspace = subspace ? null : L.Rooms.chosen()?.key === 'pool' ? 'wetdeck' : 'bedroom';
        renderRight(game.get()); return;
      }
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
    // The title and its settings only need the pictures they actually show.
    // Defer the bulk room-art decode until the terminal can use it.
    let thumbsDeferred = !!L.Title?.inMenu();
    if (!thumbsDeferred) prewarmAllThumbs();
    L.store.on('mode', (m) => {
      if (thumbsDeferred && m === 'map') {
        thumbsDeferred = false;
        prewarmAllThumbs();
      }
      if (m !== 'map' && outingOpen) {
        outingOpen = false;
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
    img.src = thumbSrc(art);
    return img;
  }

  L.ConsoleMap = { attach, render, renderLeftOnly, roomPhoto, selectedForecast,
    thumbUrl: key => thumbSrc(sceneArt[key] ?? sceneArt.pool) };
}
