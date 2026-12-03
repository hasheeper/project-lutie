import { game } from './runtime/browser/run.js';
import { nodeName } from './runtime/game/state.js';
import { DESTINATIONS, OUTING_MODES, itemSeed } from './runtime/game/outings.js';
import { matchingSeeds } from './runtime/game/web-engine.js';

/* LUTIE OS — Live ARCHIVE Controller (3 Subtabs: Sensorial Relics / Snapshots / Research Log).
   Mounts cleanly into `#consoleArchiveLeft` and the wide 568×672 Right Detail Wing (`#consoleRightSlot`). */
(function (L) {
  'use strict';

  const SUBTABS = [
    { key: 'relics', zh: '感官信物', en: 'SENSORIAL RELICS' },
    { key: 'snapshots', zh: '快照记忆', en: 'SNAPSHOTS' },
    { key: 'log', zh: '研究所记录', en: 'RESEARCH LOG' },
  ];

  const SENSES = [
    { key: 'all',   zh: '全部', en: 'ALL' },
    { key: 'touch', zh: '触感', en: 'TOUCH',  tone: 'cyan',  poem: '指尖记住的形状，\n比言语更早抵达。' },
    { key: 'light', zh: '光影', en: 'LIGHT',  tone: 'cyan',  poem: '穿过水面的折光，\n替世界留下一道边。' },
    { key: 'taste', zh: '味觉', en: 'TASTE',  tone: 'amber', poem: '让记忆\n有了温度。' },
    { key: 'sound', zh: '声响', en: 'SOUND',  tone: 'mint',  poem: '潮汐与钟摆的回声，\n在玻璃里久久未散。' },
    { key: 'ether', zh: '以太', en: 'AETHER', tone: 'amber', poem: '潮头泛起的微光，\n牵动深海处的共鸣。' },
  ];

  const ROOM_LABEL = {
    pool: '01 水域与亲水台',
    office: '02 错层观察室',
    support: '03 维生与培育区',
    living: '04 人类生活区 · 客厅',
    dining: '04 人类生活区 · 餐厨',
  };

  const pad2 = (n) => String(n ?? 0).padStart(2, '0');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let leftEl = null;
  let rightSlot = null;
  let subtab = 'relics';
  let senseFilter = 'all';
  let selectedRelicId = null;
  let selectedSnapIdx = 0;
  let selectedLogIdx = 0;
  let lastDetailKey = '';
  let lastRenderSig = '';

  function pulseDetail() {
    const zone = rightSlot?.firstElementChild;
    if (!zone) return;
    zone.classList.remove('cslot-enter');
    void zone.offsetWidth;
    zone.classList.add('cslot-enter');
  }

  function senseMeta(kind) {
    return SENSES.find((s) => s.key === kind) || SENSES[1];
  }

  function renderSubtabs() {
    return (
      '<div class="cslot-subtabs" role="tablist" aria-label="档案分类">' +
        SUBTABS.map((t, idx) =>
          (idx ? '<span class="cslot-subsep" aria-hidden="true"></span>' : '') +
          `<button type="button" class="cslot-subtab${subtab === t.key ? ' is-on' : ''}" role="tab" aria-selected="${subtab === t.key}" data-arch-tab="${t.key}">` +
            `<b>${t.zh}</b><i>${t.en}</i>` +
          '</button>'
        ).join('') +
      '</div>'
    );
  }

  /* ── Subtab 1: Sensorial Relics ───────────────────────── */

  function renderRelics(run) {
    const allItems = run.items || [];
    const list = senseFilter === 'all' ? allItems : allItems.filter((it) => it.kind === senseFilter);
    if (!list.some((it) => it.id === selectedRelicId)) {
      selectedRelicId = list[0]?.id ?? null;
    }
    const active = list.find((it) => it.id === selectedRelicId) || null;

    const filterHtml =
      '<div class="cslot-filter-groove" role="radiogroup" aria-label="感官类型筛选">' +
        SENSES.map((s) => {
          const count = s.key === 'all' ? allItems.length : allItems.filter((i) => i.kind === s.key).length;
          return (
            `<button type="button" class="cslot-chip${senseFilter === s.key ? ' is-on' : ''}${count === 0 && s.key !== 'all' ? ' is-zero' : ''}" role="radio" aria-checked="${senseFilter === s.key}" data-arch-sense="${s.key}">` +
              L.Icons.sense(s.key) +
              `<span><b>${s.zh}</b><i>${s.en}</i></span>` +
            '</button>'
          );
        }).join('') +
      '</div>';

    let rowsHtml;
    if (!list.length) {
      const msg = allItems.length
        ? `当前尚未收集到「${senseMeta(senseFilter).zh}」类感官信物`
        : '尚未从外界带回感官信物';
      rowsHtml =
        '<div class="cslot-empty">' +
          `<p>${esc(msg)}</p>` +
          '<span>可在「空间调度」中推门外出采买或提箱远足，将岸上的微小物什留在对应房间内。</span>' +
          '<button type="button" class="cslot-empty__link" data-arch-action="goto-map">前往空间调度 →</button>' +
        '</div>';
    } else {
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll">' +
          list.map((it, idx) => {
            const on = it.id === selectedRelicId;
            const resonant = matchingSeeds(run.web, { item: it }).length > 0;
            return (
              `<button type="button" class="cslot-row${on ? ' is-on' : ''}${resonant ? ' has-resonance' : ''}" data-relic-pick="${esc(it.id)}">` +
                L.Icons.sense(it.kind) +
                `<em>${pad2(idx + 1)}</em>` +
                `<span class="cslot-row__title">${esc(it.name)}</span>` +
                `<span class="cslot-row__loc">${esc(ROOM_LABEL[it.room] || it.room)}${resonant ? ' · 共鸣' : ''}</span>` +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    leftEl.innerHTML = renderSubtabs() + filterHtml + rowsHtml;

    if (!active) {
      rightSlot.innerHTML =
        '<div class="cslot-zone">' +
          '<div class="cslot-arch-hero">' +
            L.Icons.reticle(L.Icons.sense(senseFilter === 'all' ? 'ether' : senseFilter), { seed: 'relic-idle', tone: 'cyan' }) +
            '<div class="cslot-arch-sense">' +
              '<em>STANDBY ARCHIVE</em>' +
              '<b>待录信物</b>' +
              '<p>从岸上带回的小物，<br>会留在这里等待共鸣。</p>' +
            '</div>' +
          '</div>' +
          '<div class="cslot-arch-meta">' +
            `<div class="cslot-arch-line"><span>已录总数<i>COLLECTED</i></span><strong>${allItems.length} 件感官信物</strong></div>` +
            `<div class="cslot-arch-line"><span>获取途径<i>ACQUISITION</i></span><strong>空间调度 · 推门外出（独行 / 提箱）</strong></div>` +
            '<div class="cslot-arch-line"><span>使用方式<i>CATALYST</i></span><strong>在对应房间携入相处，可催化概念星种</strong></div>' +
          '</div>' +
          '<button type="button" class="cslot-cta cslot-cta--narrow" data-arch-action="goto-map">' +
            L.Icons.ui('facility') +
            '<span class="cslot-cta__stack"><span class="cslot-cta__zh">前往空间调度外出寻物</span><span class="cslot-cta__en">OPEN FACILITY CONSOLE</span></span>' +
            L.Icons.ui('next') +
          '</button>' +
        '</div>';
      return;
    }

    const sm = senseMeta(active.kind);
    const seeds = matchingSeeds(run.web, { item: active });
    const seedHint = itemSeed(active);
    const resonanceText = seeds.length
      ? `可催化 · ${seeds.map((s) => nodeName(s.targetKnowledgeId)).join('、')}`
      : seedHint
        ? `关联概念 · ${nodeName(seedHint.nodeId)}（待星种萌芽）`
        : '静置收藏中';
    const originText = [
      active.slice ? `切面 ${pad2(active.slice)}` : '',
      DESTINATIONS[active.dest] || '',
      active.mode ? OUTING_MODES[active.mode] : '',
    ].filter(Boolean).join(' · ') || '舱外携回';
    const canCarryNow = ['brief', 'choose'].includes(run.phase);

    rightSlot.innerHTML =
      '<div class="cslot-zone">' +
        '<div class="cslot-arch-hero">' +
          L.Icons.reticle(L.Icons.sense(active.kind), { seed: active.id, tone: seeds.length ? 'amber' : sm.tone }) +
          '<div class="cslot-arch-sense">' +
            `<em>${sm.en} · ${esc(sm.zh)}</em>` +
            `<b>${esc(active.name)}</b>` +
            `<p>${esc(sm.poem).replace(/\n/g, '<br>')}</p>` +
          '</div>' +
        '</div>' +
        '<div class="cslot-arch-meta">' +
          `<div class="cslot-arch-line"><span>切面来源<i>SOURCE</i></span><strong>${esc(originText)}</strong></div>` +
          `<div class="cslot-arch-line"><span>放置房间<i>LOCATION</i></span><strong>${esc(ROOM_LABEL[active.room] || active.room)}</strong></div>` +
          `<div class="cslot-arch-line"><span>概念网共鸣<i>RESONANCE</i></span><strong class="${seeds.length ? 'is-amber' : ''}">${esc(resonanceText)}</strong></div>` +
        '</div>' +
        `<button type="button" class="cslot-cta cslot-cta--narrow" data-arch-action="carry-relic" data-relic-id="${esc(active.id)}">` +
          L.Icons.ui('enter') +
          `<span class="cslot-cta__stack"><span class="cslot-cta__zh">${canCarryNow ? '携此物前往对应房间' : '在空间调度查看房间'}</span><span class="cslot-cta__en">GO TO ROOM</span></span>` +
          L.Icons.ui('next') +
        '</button>' +
      '</div>';
  }

  /* ── Subtab 2: Snapshots ──────────────────────────────── */

  function renderSnapshots(run) {
    const snaps = [...(run.snapshots || [])].reverse(); // newest first
    if (selectedSnapIdx >= snaps.length) selectedSnapIdx = 0;
    const active = snaps[selectedSnapIdx] || null;

    let rowsHtml;
    if (!snaps.length) {
      rowsHtml =
        '<div class="cslot-empty">' +
          '<p>尚未凝结对话快照</p>' +
          '<span>每次完成房间相处或推门外出后，露缇留下的话语与对应概念星辰都会沉淀在此。</span>' +
          '<button type="button" class="cslot-empty__link" data-arch-action="goto-map">开始本季相处 →</button>' +
        '</div>';
    } else {
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll">' +
          snaps.map((sn, idx) => {
            const on = idx === selectedSnapIdx;
            const word = sn.nodeId ? nodeName(sn.nodeId) : '余韵';
            return (
              `<button type="button" class="cslot-row${on ? ' is-on' : ''}" data-snap-idx="${idx}">` +
                L.Icons.ui('cognition') +
                `<em>${pad2(sn.slice)}</em>` +
                `<span class="cslot-row__title">${esc(sn.quote || '（无声留影）')}</span>` +
                `<span class="cslot-row__loc">${esc(word)}</span>` +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    leftEl.innerHTML = renderSubtabs() + rowsHtml;

    if (!active) {
      rightSlot.innerHTML =
        '<div class="cslot-zone">' +
          '<div class="cslot-arch-hero">' +
            L.Icons.reticle(L.Icons.ui('cognition'), { seed: 'snap-idle', tone: 'cyan' }) +
            '<div class="cslot-arch-sense">' +
              '<em>MEMORY ECHO</em>' +
              '<b>静候回声</b>' +
              '<p>穿过水与玻璃的话语，<br>将在切面落幕后留痕。</p>' +
            '</div>' +
          '</div>' +
          '<div class="cslot-arch-meta">' +
            `<div class="cslot-arch-line"><span>已录快照<i>RECORDED</i></span><strong>0 段记忆切片</strong></div>` +
            `<div class="cslot-arch-line"><span>当前进度<i>PROGRESS</i></span><strong>切面 ${pad2(run.slice)} / 42 · 周期 ${pad2(run.cycle)}</strong></div>` +
          '</div>' +
          '<button type="button" class="cslot-cta cslot-cta--narrow" data-arch-action="goto-web">' +
            L.Icons.ui('cognition') +
            '<span class="cslot-cta__stack"><span class="cslot-cta__zh">前往认知概念网</span><span class="cslot-cta__en">OPEN COGNITION WEB</span></span>' +
            L.Icons.ui('next') +
          '</button>' +
        '</div>';
      return;
    }

    const where = active.outing
      ? `${DESTINATIONS[active.outing.dest] || active.outing.dest} · ${OUTING_MODES[active.outing.mode] || ''}`
      : (ROOM_LABEL[active.room] || active.room);
    const word = active.nodeId ? nodeName(active.nodeId) : '未关联节点';
    const lit = active.nodeId && run.web.litNodes.includes(active.nodeId);

    rightSlot.innerHTML =
      '<div class="cslot-zone">' +
        '<div class="cslot-snap-quote">' +
          `<i>SNAPSHOT · SLICE ${pad2(active.slice)}</i>` +
          `<blockquote>「${esc(active.quote)}」</blockquote>` +
        '</div>' +
        '<div class="cslot-arch-meta">' +
          `<div class="cslot-arch-line"><span>记录切面<i>SLICE</i></span><strong>切面 ${pad2(active.slice)} / 42</strong></div>` +
          `<div class="cslot-arch-line"><span>发生地点<i>LOCATION</i></span><strong>${esc(where)}</strong></div>` +
          `<div class="cslot-arch-line"><span>关联星辰<i>CONCEPT</i></span><strong class="${lit ? '' : 'is-dim'}">${esc(word)}${lit ? '' : '（已熄灭）'}</strong></div>` +
        '</div>' +
        `<button type="button" class="cslot-cta cslot-cta--narrow" data-arch-action="locate-node" data-node-id="${esc(active.nodeId || '')}"${lit ? '' : ' disabled'}>` +
          L.Icons.ui('cognition') +
          `<span class="cslot-cta__stack"><span class="cslot-cta__zh">${lit ? `在概念网中定位「${word}」` : '该星辰当前未点亮'}</span><span class="cslot-cta__en">LOCATE IN COGNITION WEB</span></span>` +
          L.Icons.ui('next') +
        '</button>' +
      '</div>';
  }

  /* ── Subtab 3: Research Log ───────────────────────────── */

  function renderLog(run) {
    const inst = run.institute || { reports: { 3: null, 5: null, 7: null }, supportLevel: 0, scrutiny: 0 };
    const logs = [...(run.history || [])].reverse(); // newest first
    if (selectedLogIdx >= logs.length) selectedLogIdx = 0;
    const active = logs[selectedLogIdx] || null;

    const repSummary = [3, 5, 7].map((yr) => {
      const r = inst.reports?.[yr];
      const txt = r === 'hide' ? '隐瞒' : r === 'report' ? '如实上报' : '待评';
      return `<span>第 ${yr} 年 · <b>${txt}</b></span>`;
    }).join('');

    const ribbonHtml =
      '<div class="cslot-inst-ribbon">' +
        `<div class="cslot-inst-kv"><span>研究所支持</span><b>${inst.supportLevel}</b></div>` +
        `<div class="cslot-inst-kv"><span>外部关注度</span><b class="${inst.scrutiny > 0 ? 'is-amber' : ''}">${inst.scrutiny}</b></div>` +
        `<div class="cslot-inst-years">${repSummary}</div>` +
      '</div>';

    let rowsHtml;
    if (!logs.length) {
      rowsHtml =
        '<div class="cslot-empty">' +
          '<p>观测履历尚未写入</p>' +
          '<span>诺伦斯生物研究所 01 号观察舱运行正常。每完成一个季节切面，调度决策与认知演化记录都将自动归档。</span>' +
        '</div>';
    } else {
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll">' +
          logs.map((entry, idx) => {
            const on = idx === selectedLogIdx;
            const where = entry.outing
              ? DESTINATIONS[entry.outing.dest] || entry.outing.dest
              : (ROOM_LABEL[entry.room] || entry.room).replace(/^\d+\s*/, '');
            const tag = entry.gained?.length
              ? `点亮 ${entry.gained.map(nodeName).join('、')}`
              : entry.lost?.length
                ? `熄灭 ${entry.lost.map(nodeName).join('、')}`
                : (entry.changes?.[0] || '常规记录');
            return (
              `<button type="button" class="cslot-row${on ? ' is-on' : ''}" data-log-idx="${idx}">` +
                L.Icons.ui('archive') +
                `<em>${pad2(entry.slice)}</em>` +
                `<span class="cslot-row__title">${esc(where)} · ${esc(entry.choice || '观察记录')}</span>` +
                `<span class="cslot-row__loc">${esc(tag)}</span>` +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    leftEl.innerHTML = renderSubtabs() + ribbonHtml + rowsHtml;

    if (!active) {
      rightSlot.innerHTML =
        '<div class="cslot-zone">' +
          '<div class="cslot-dossier">' +
            '<i>NORRENS BIOLOGICAL INSTITUTE · FILE 01</i>' +
            '<h3>01 号深湾生态观察舱 · 初始简档</h3>' +
            '<p>收容个体「露缇」（拟态水母型样本）处于早期感知成形阶段。观察员 Yuma 需在 42 个季节切面内维系舱内凝润与神经压力平衡，并记录其概念网络的自发涌现。</p>' +
          '</div>' +
          '<div class="cslot-arch-meta">' +
            `<div class="cslot-arch-line"><span>当前周期<i>CYCLE</i></span><strong>第 ${pad2(run.cycle)} / 08 周期 · 切面 ${pad2(run.slice)} / 42</strong></div>` +
            `<div class="cslot-arch-line"><span>已点亮星辰<i>LIT NODES</i></span><strong>${run.web.litNodes.length} 颗认知节点（峰值 ${run.peakNodes}）</strong></div>` +
            `<div class="cslot-arch-line"><span>例行审查<i>EVALUATION</i></span><strong>第 3 · 5 · 7 周期研究所定期回访</strong></div>` +
          '</div>' +
          '<button type="button" class="cslot-cta cslot-cta--narrow" data-arch-action="goto-map">' +
            L.Icons.ui('facility') +
            '<span class="cslot-cta__stack"><span class="cslot-cta__zh">返回空间调度展开观察</span><span class="cslot-cta__en">BEGIN OBSERVATION</span></span>' +
            L.Icons.ui('next') +
          '</button>' +
        '</div>';
      return;
    }

    const where = active.outing
      ? `${DESTINATIONS[active.outing.dest] || active.outing.dest}（${OUTING_MODES[active.outing.mode] || ''}）`
      : (ROOM_LABEL[active.room] || active.room);
    const changes = active.changes?.length ? active.changes.join(' · ') : '水体与概念网平稳过渡';

    rightSlot.innerHTML =
      '<div class="cslot-zone">' +
        '<div class="cslot-dossier">' +
          `<i>RESEARCH LOG · SLICE ${pad2(active.slice)}</i>` +
          `<h3>${esc(where)}</h3>` +
          (active.quote ? `<blockquote>「${esc(active.quote)}」</blockquote>` : '') +
        '</div>' +
        '<div class="cslot-arch-meta">' +
          `<div class="cslot-arch-line"><span>本季抉择<i>DECISION</i></span><strong>${esc(active.choice || '—')}</strong></div>` +
          `<div class="cslot-arch-line"><span>认知变动<i>DELTA</i></span><strong>${esc(changes)}</strong></div>` +
          `<div class="cslot-arch-line"><span>星辰增减<i>NODES</i></span><strong>+${active.gained?.length || 0} 点亮 / −${active.lost?.length || 0} 熄灭</strong></div>` +
        '</div>' +
        '<button type="button" class="cslot-cta cslot-cta--narrow" data-arch-action="goto-web">' +
          L.Icons.ui('cognition') +
          '<span class="cslot-cta__stack"><span class="cslot-cta__zh">检视当前认知概念网</span><span class="cslot-cta__en">INSPECT COGNITION WEB</span></span>' +
          L.Icons.ui('next') +
        '</button>' +
      '</div>';
  }

  function render() {
    if (L.store.get('mode') !== 'archive' || !leftEl || !rightSlot) return;
    const run = game.get();
    const sig = [
      subtab, senseFilter, selectedRelicId || '', selectedSnapIdx, selectedLogIdx,
      run.slice, run.phase, run.items.length, run.snapshots.length, run.history.length,
      run.web.litNodes.length, run.institute?.supportLevel ?? 0, run.institute?.scrutiny ?? 0,
    ].join('|');
    if (sig === lastRenderSig && leftEl.childElementCount && rightSlot.childElementCount) return;
    lastRenderSig = sig;
    if (subtab === 'relics') renderRelics(run);
    else if (subtab === 'snapshots') renderSnapshots(run);
    else renderLog(run);
    const key = `${subtab}:${selectedRelicId}:${selectedSnapIdx}:${selectedLogIdx}`;
    if (key !== lastDetailKey) {
      lastDetailKey = key;
      pulseDetail();
    }
  }

  function bindEvents() {
    leftEl?.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-arch-tab]');
      if (tabBtn) {
        subtab = tabBtn.dataset.archTab;
        render();
        return;
      }
      const senseBtn = e.target.closest('[data-arch-sense]');
      if (senseBtn) {
        senseFilter = senseBtn.dataset.archSense;
        render();
        return;
      }
      const relicBtn = e.target.closest('[data-relic-pick]');
      if (relicBtn) {
        selectedRelicId = relicBtn.dataset.relicPick;
        render();
        return;
      }
      const snapBtn = e.target.closest('[data-snap-idx]');
      if (snapBtn) {
        selectedSnapIdx = Number(snapBtn.dataset.snapIdx) || 0;
        render();
        return;
      }
      const logBtn = e.target.closest('[data-log-idx]');
      if (logBtn) {
        selectedLogIdx = Number(logBtn.dataset.logIdx) || 0;
        render();
        return;
      }
      const act = e.target.closest('[data-arch-action]');
      if (act?.dataset.archAction === 'goto-map') L.Console.open('map');
    });

    rightSlot?.addEventListener('click', (e) => {
      const act = e.target.closest('[data-arch-action]');
      if (!act || act.disabled) return;
      switch (act.dataset.archAction) {
        case 'goto-map':
          L.Console.open('map');
          break;
        case 'goto-web':
          L.Console.open('web');
          break;
        case 'carry-relic': {
          const id = act.dataset.relicId;
          L.Console.open('map');
          if (id) requestAnimationFrame(() => L.Rooms?.selectItem?.(id));
          break;
        }
        case 'locate-node': {
          const nodeId = act.dataset.nodeId;
          L.Console.open('web');
          if (nodeId) setTimeout(() => L.Web?.focus?.(nodeId), 90);
          break;
        }
      }
    });
  }

  function attach(archiveLeftEl, wingRightSlot) {
    leftEl = archiveLeftEl;
    rightSlot = wingRightSlot;
    bindEvents();
    game.subscribe(() => { if (L.store.get('mode') === 'archive') render(); });
  }

  L.ConsoleArchive = { attach, render };
})(window.Lutie);
