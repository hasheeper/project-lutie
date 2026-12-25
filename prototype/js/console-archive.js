import { stageOf, yearStamp } from './season-brief.js';
import { DESTINATIONS, OUTING_MODES, itemTarget, itemTemplate } from './runtime/game/outings.js';
import { NODES, TIERS } from './runtime/game/catalog.js';
import { mountArchiveRelief } from './archive-relief.js';

/* LUTIE OS — Live ARCHIVE Controller (3 Subtabs: Sensorial Relics / Snapshots / Research Log).
   Mounts cleanly into `#consoleArchiveLeft` and the wide 568×672 Right Detail Wing (`#consoleRightSlot`). */
export function installConsoleArchive(L, game, {nodeName, matchingSeeds, readMemory, cameraPlace, shelves, catalogue = NODES}) {

  const SUBTABS = [
    { key: 'relics', zh: '感官信物', en: 'SENSORIAL RELICS' },
    { key: 'snapshots', zh: '快照记忆', en: 'SNAPSHOTS' },
    { key: 'log', zh: '研究所记录', en: 'RESEARCH LOG' },
  ];

  const SENSES = [
    { key: 'all',   zh: '全部', en: 'ALL' },
    { key: 'touch', zh: '触感', en: 'TOUCH',  tone: 'cyan' },
    { key: 'light', zh: '光影', en: 'LIGHT',  tone: 'cyan' },
    { key: 'taste', zh: '味觉', en: 'TASTE',  tone: 'amber' },
    { key: 'sound', zh: '声响', en: 'SOUND',  tone: 'mint' },
    { key: 'ether', zh: '以太', en: 'AETHER', tone: 'cyan' },
  ];

  const SPECIAL_PLACE = {
    bud_insight: '星蕾顿悟',
    core_reunion: '晶核重逢',
  };

  const CLOSE_SCENE_LABEL = '合上手记';

  const ROOM_LABEL = {
    pool: '01 主水池',
    wetdeck: '01 浅水平台',
    bedroom: '04 人类生活区 · 卧室',
    office: '02 错层观察室',
    support: '03 维生与培育区',
    living: '04 人类生活区 · 客厅',
    dining: '04 人类生活区 · 餐厨',
    ...SPECIAL_PLACE,
  };

  const pad2 = (n) => String(n ?? 0).padStart(2, '0');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let leftEl = null;
  let rightSlot = null;
  let subtab = 'relics';
  let lastShelf = 'cabinet';
  let senseFilter = 'all';
  let selectedRelicId = null;
  let selectedSnapIdx = 0;
  let selectedLogIdx = 0;
  let lastDetailKey = '';
  let lastFilter;
  let lastInputs = [];
  let reliefObserver = null;
  let catalogKey = '';
  const catalogObserver = new ResizeObserver(entries => {
    for (const { target } of entries) updateCatalogFade(target);
  });
  const lenses = new Map();
  const nodes = new Map(catalogue.map(n => [n.id, n]));

  function pulseDetail() {
    const zone = rightSlot?.firstElementChild;
    if (!zone?.closest('.console-page.is-current')) return;
    zone.classList.remove('cslot-enter');
    void zone.offsetWidth;
    zone.classList.add('cslot-enter');
  }

  function senseMeta(kind) {
    return SENSES.find((s) => s.key === kind) || SENSES[1];
  }

  function renderSubtabs() {
    const hasVault = Boolean(shelves?.unlocked());
    const inVault = ['cabinet', 'canon', 'wild'].includes(subtab);
    return (
      `<div class="cslot-subtabs${hasVault ? ' has-vault' : ''}" role="tablist" aria-label="档案分类">` +
        SUBTABS.map((t, idx) =>
          (idx ? '<span class="cslot-subsep" aria-hidden="true"></span>' : '') +
          `<button type="button" class="cslot-subtab${subtab === t.key ? ' is-on' : ''}" role="tab" aria-selected="${subtab === t.key}" data-arch-tab="${t.key}">` +
            `<b>${t.zh}</b><i>${t.en}</i>` +
          '</button>'
        ).join('') +
        (hasVault
          ? '<span class="cslot-subsep cslot-subsep--vault" aria-hidden="true"></span>' +
            `<button type="button" class="cslot-subtab${inVault ? ' is-on' : ''}" role="tab" aria-selected="${inVault}" data-arch-tab="${lastShelf}">` +
              '<b>历代封存</b><i>PAST CYCLES</i>' +
            '</button>'
          : '') +
      '</div>'
    );
  }

  function updateCatalogFade(list) {
    const remaining = list.scrollHeight - list.clientHeight - list.scrollTop;
    list.toggleAttribute('data-more-below', remaining > 1);
    if (remaining > 1) list.style.setProperty('--catalog-fade', Math.min(28, remaining) + 'px');
  }

  function renderCatalog(header, rows) {
    const key = subtab === 'relics' ? subtab + '/' + senseFilter : subtab;
    const previous = leftEl.querySelector('.cslot-rows--scroll');
    const scrollTop = key === catalogKey && previous ? previous.scrollTop : 0;
    catalogObserver.disconnect();
    catalogKey = key;
    leftEl.innerHTML = renderSubtabs() + '<div class="cslot-catalog-plate">' + header + rows + '</div>';
    const list = leftEl.querySelector('.cslot-rows--scroll');
    if (!list) return;
    list.scrollTop = scrollTop;
    updateCatalogFade(list);
    list.addEventListener('scroll', () => updateCatalogFade(list), { passive: true });
    catalogObserver.observe(list);
  }

  /* ── Subtab 1: Sensorial Relics ───────────────────────── */

  function conceptLabel(id, fallback) {
    if (fallback && fallback !== id) return fallback;
    const resolved = nodeName(id);
    if (resolved && resolved !== id) return resolved;
    return nodes.get(id)?.zh || id;
  }

  function roomParts(roomKey) {
    const full = ROOM_LABEL[roomKey] || roomKey || '舱内';
    const match = full.match(/^(\d+)\s+(.+)$/);
    return match ? { num: match[1], name: match[2] } : { num: '', name: full };
  }

  function relicField(icon, label, value, { detail, state, nodeId } = {}) {
    const mark = state === 'lit'
      ? `<canvas class="relic-star" width="96" height="96" data-relic-node="${esc(nodeId)}" aria-hidden="true"></canvas>`
      : state === 'seed' ? '<i class="relic-star-seed" aria-hidden="true"></i>' : '';
    const extra = subtab === 'relics' && state === 'lit' && nodeId
      ? `<button type="button" class="relic-trace" data-arch-action="locate-node" data-node-id="${esc(nodeId)}">${esc(detail)} ↗</button>`
      : esc(detail);
    return `<div class="relic-field" ${state ? ` data-link-state="${state}"` : ''}>` +
      `<dt>${L.Icons.ui(icon)}${label}</dt>` +
      `<dd class="relic-field__val"><span class="relic-field__value">${mark}${esc(value)}</span></dd>` +
      `<dd class="relic-field__sub">${extra}</dd>` +
    '</div>';
  }

  function relicNote(icon, title, ...lines) {
    return `<div class="relic-note">${L.Icons.ui(icon)}<div><h4>${title}</h4><p>${lines.map(esc).join('<br>')}</p></div></div>`;
  }

  function mountLens(mount, size) {
    if (!lenses.has(size)) {
      const face = new Path2D();
      const k = size / 82;
      face.arc(size / 2, size / 2, size / 2 - 1, 0, 2 * Math.PI);
      const glass = L.ConsoleOptics.bakePlate({
        w: size, h: size, ratio: 2, outer: face,
        tint: ['rgba(103,158,177,.14)', 'rgba(6,31,46,.2)', 'rgba(41,83,99,.24)'],
        shadow: [5, 1, 3, .33], edgeWidth: 7, edgeAbsorb: .45, rimWidth: .9,
        innerEdgeLight: .16, sheenAlpha: .12,
        uniformBevel: { inset: 3, thickness: .6, alphaTop: .44, alphaMid: .09, alphaBot: .29 },
        hotspots: [{ x: 22*k, y: 6*k, r: 22*k, width: 1.3, alpha: .93, glow: .15 },
          { x: 63*k, y: 74*k, r: 17*k, width: 1, alpha: .56 }],
      });
      glass.className = 'relic-lens__glass';
      lenses.set(size, glass);
    }
    mount.prepend(lenses.get(size));
  }

  function mountRelicOptics() {
    const coreEl = rightSlot.querySelector('.console-reticle__core');
    if (coreEl) mountLens(coreEl, 72);
    const star = rightSlot.querySelector('[data-relic-node]');
    if (star) L.Web.paintSpecimen(star, star.dataset.relicNode, 0, 0, 0);
  }

  function relicDetail(run, active, counts, number) {
    const total = run.items.length;
    const sense = active ? senseMeta(active.kind) : senseFilter === 'all' ? null : senseMeta(senseFilter);
    const otherItems = !active && total > 0;
    const seeds = active ? matchingSeeds(run.web, { item: active }) : [];
    const title = active?.name || (sense ? `${sense.zh}信物待录` : '待录信物');
    const template = active && itemTemplate(active);
    const memory = active && run.history.findLast(entry => entry.itemId === active.id && entry.outing && entry.quote);
    const caption = active ? template?.note || (memory ? '「' + memory.quote + '」' : '')
      : otherItems ? '这一类还没有信物，其余藏品仍可翻阅。' : '从岸上带回的小物，和相处时留下的纪念，都收在这里。';
    const core = active ? L.Icons.forItem(active) : sense ? L.Icons.sense(sense.key) : '';
    const tone = active ? sense.tone : 'cyan';
    const stampHead = sense
      ? `<header class="archive-stamp"><span>${sense.zh}<i class="archive-stamp__en" lang="en">${sense.en}</i></span><small>${active ? pad2(number) + ' / ' + pad2(total) : total + ' 件'}</small></header>`
      : `<header class="archive-stamp"><span>感官信物<i class="archive-stamp__en" lang="en">RELICS</i></span><small>${total} 件</small></header>`;
    let fields, action, button, english;
    if (active) {
      const target = itemTarget(active);
      const known = active.source === 'scene' || run.recognitions?.some(r => r.templateId === active.templateId);
      const source = active.originLabel || DESTINATIONS[active.dest] || '舱内留念';
      const acquired = active.slice ? yearStamp(active.slice).replace(/^CYCLE 0?/, '第 ') + ' 年' : '';
      const room = ROOM_LABEL[active.room] || active.room;
      const zone = room.match(/^(\d+)\s+(.+)$/);
      const [area, place] = (zone?.[2] || room).split(' · ');
      const roomName = place || area;
      let linkVal = '静置收藏中', status = '', state = '';
      if (seeds.length) {
        linkVal = seeds.map(s => conceptLabel(s.targetKnowledgeId, s.name)).join('、');
        status = '相处可催化';
        state = 'seed';
      } else if (target) {
        linkVal = conceptLabel(target);
        if (run.web.litNodes.includes(target)) { state = 'lit'; status = '已点亮'; }
        else status = run.web.extinguishedNodes.includes(target) ? '已熄灭' : '待萌芽';
      }
      const sensation = active.sensory || template?.lutieSense || template?.sensory;
      const trace = active.memoryId && run.snapshots.some(m => m.id === active.memoryId)
        ? `<button class="relic-trace" type="button" data-arch-action="source-memory" data-memory-id="${esc(active.memoryId)}">第 ${active.evidenceTurn} 轮 · 查看留影 ↗</button>` : '';
      fields = '<dl class="relic-fields">' +
        relicField('door', '来历', source, {detail:acquired}) +
        relicField('locate', '摆放', roomName, {detail:zone && (place ? zone[1] + ' ' + area : '舱区 ' + zone[1])}) +
        relicField('cognition', '关联星', linkVal, {detail:status, state, nodeId:target}) + '</dl>' +
        `<section class="relic-voice${known ? ' is-known' : ''}"><header>她的感觉${trace}</header>` +
        `<p>${esc(known ? sensation || '她已经认得它了。' : run.cycle >= 7 ? '那时还没来得及一起认出它。' : '和她一起认出这件信物后解锁。')}</p></section>`;
      action = 'carry-relic';
      const rescue=L.Waning?.get()?.items.find(i=>i.itemId===active.id);
      button = rescue?.nodeId && ['brief','choose'].includes(run.phase) ? '带去水边' : run.cycle < 7 && ['brief', 'choose'].includes(run.phase) ? `携此物前往${roomName}` : `查看${roomName}`;
      english = 'GO TO ROOM';
    } else {
      const route = relicNote('door', '推门外出', '独自去岸上采买，每年最多两次。');
      if (otherItems) {
        const held = SENSES.filter(s => counts.has(s.key)).map(s => `${s.zh} ${counts.get(s.key)} 件`);
        fields = relicNote('archive', '已经带回', held.join('　·　')) + route;
      } else {
        fields = route + relicNote('cognition', '回舱相处', '到信物所在的房间，和露缇一起看看它。', '她认出信物后，这里就会记下她的感觉。');
      }
      fields = '<div class="relic-notes">' + fields + '</div>';
      action = otherItems ? 'show-all' : 'goto-map';
      button = otherItems ? '查看全部信物' : '前往空间调度';
      english = otherItems ? 'COLLECTION' : 'FACILITY';
    }
    return `<article class="relic-file" data-state="${active ? 'recorded' : 'standby'}" aria-label="信物详情">` +
      '<div class="relic-file__body">' +
        stampHead +
        '<header class="relic-hero">' +
          `<div class="relic-lens" aria-hidden="true">${L.Icons.reticle(core, { seed: active?.id || senseFilter, tone, partialScale: true })}</div>` +
          `<div class="relic-name"><h3>${esc(title)}</h3>${caption ? `<p>${esc(caption)}</p>` : ''}</div>` +
        '</header>' +
        fields +
      '</div>' + archiveAction(action, button, english, active ? 'enter' : otherItems ? 'archive' : 'facility',
        active ? ` data-relic-id="${esc(active.id)}"` : '') + '</article>';
  }

  function renderRelics(run) {
    const allItems = run.items || [];
    const counts = new Map(), numbers = new Map();
    allItems.forEach((item, index) => {
      counts.set(item.kind, (counts.get(item.kind) || 0) + 1);
      numbers.set(item.id, index + 1);
    });
    const list = senseFilter === 'all' ? allItems : allItems.filter((it) => it.kind === senseFilter);
    if (!list.some((it) => it.id === selectedRelicId)) {
      selectedRelicId = list[0]?.id ?? null;
    }
    const active = list.find((it) => it.id === selectedRelicId) || null;

    const filterHtml =
      '<div class="cslot-filter-groove" role="radiogroup" aria-label="感官类型筛选">' +
        SENSES.map((s) => {
          const count = s.key === 'all' ? allItems.length : counts.get(s.key) || 0;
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
        : '尚未收藏感官信物';
      rowsHtml =
        '<div class="cslot-empty">' +
          `<p>${esc(msg)}</p>` +
          '<span>外出采买和相处中留下的小物，会摆在各自的房间。</span>' +
          '<button type="button" class="cslot-empty__link" data-arch-action="goto-map">前往空间调度 →</button>' +
        '</div>';
    } else {
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll">' +
          list.map((it) => {
            const on = it.id === selectedRelicId;
            const spark = matchingSeeds(run.web, { item: it }).length > 0;
            const loc = roomParts(it.room);
            return (
              `<button type="button" class="cslot-row${on ? ' is-on' : ''}${spark ? ' has-spark' : ''}" data-relic-pick="${esc(it.id)}">` +
                L.Icons.forItem(it) +
                `<em>${pad2(numbers.get(it.id))}</em>` +
                `<span class="cslot-row__title">${esc(it.name)}</span>` +
                `<span class="cslot-row__loc">${loc.num ? `<small>${loc.num}</small>` : ''}<span>${esc(loc.name)}</span></span>` +
                `<i class="cslot-row__spark${spark ? ' is-lit' : ''}"${spark ? ' title="相处时可催化星种"' : ''} aria-hidden="true"></i>` +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    renderCatalog(filterHtml, rowsHtml);

    rightSlot.innerHTML = relicDetail(run, active, counts, numbers.get(active?.id));
    if (active) mountRelicOptics();
  }

  /* ── Subtab 2: Snapshots ──────────────────────────────── */

  function archiveAction(action, label, en, icon, attrs = '') {
    return `<div class="archive-cta-cradle"><button type="button" class="cslot-cta relic-file__action" data-arch-action="${action}"${attrs}>` +
      L.Icons.ui(icon) + `<span class="cslot-cta__stack"><span class="cslot-cta__zh">${esc(label)}</span>` +
      `<span class="cslot-cta__en" lang="en">${en}</span></span>` + L.Icons.ui('next') + '</button></div>';
  }

  function archiveStamp(kind, slice) {
    return `<header class="archive-stamp"><span>${kind}</span><small>${yearStamp(slice)}</small></header>`;
  }

  function archiveSheet(kind, body, action) {
    return `<article class="archive-sheet ${kind}"><div class="archive-sheet__body">${body}</div>${action}</article>`;
  }

  function logSnapshot(run, entry) {
    if (!entry) return null;
    const snaps = run.snapshots || [];
    return (entry.id && snaps.find(s => s.id === entry.id))
      || snaps.find(s => s.slice === entry.slice && s.room === entry.room)
      || snaps.find(s => s.slice === entry.slice)
      || null;
  }

  function logChoiceTitle(run, entry, snapshot = logSnapshot(run, entry)) {
    const raw = (entry?.choice || '').trim();
    if (raw && raw !== CLOSE_SCENE_LABEL) return raw;
    const decisions = snapshot?.replay?.decisions || [];
    for (let i = decisions.length - 1; i >= 0; i--) {
      const label = (decisions[i]?.label || '').trim();
      if (label && label !== CLOSE_SCENE_LABEL) return label;
    }
    const fallback = (snapshot?.replaySummary?.label || snapshot?.replay?.choice?.label || '').trim();
    if (fallback && fallback !== CLOSE_SCENE_LABEL) return fallback;
    return '观察记录';
  }

  function archivePlace(entry, snapshot = null) {
    const special = SPECIAL_PLACE[entry.room];
    if (entry.location && cameraPlace) {
      const base = cameraPlace(entry);
      return special ? { place: base.place || special, context: special } : base;
    }
    if (special && snapshot?.location && cameraPlace) {
      const base = cameraPlace({ ...entry, location: snapshot.location });
      return { place: base.place || special, context: special };
    }
    if (entry.outing) return { place: DESTINATIONS[entry.outing.dest] || entry.outing.dest, context: OUTING_MODES[entry.outing.mode] || '' };
    const full = ROOM_LABEL[entry.room] || entry.room || '舱内';
    const [, number, area] = full.match(/^(\d+)\s+(.+)$/) || [];
    if (!area) return { place: full, context: '' };
    const [zone, place] = area.split(' · ');
    return { place: place || zone, context: place ? number + ' ' + zone : '舱区 ' + number };
  }

  function outingKeepsake(run, entry) {
    const { dest, mode } = entry.outing;
    const report = run.history.findLast(log => log.slice === entry.slice && log.outing?.dest === dest && log.outing.mode === mode);
    return run.items.find(item => item.id === report?.itemId)
      || run.items.find(item => item.slice === entry.slice && item.dest === dest && item.mode === mode);
  }

  function renderMemoryDetail(run, entry) {
    const stamp = archiveStamp('快照记忆', entry?.slice ?? run.slice);
    const lit = entry?.nodeId && run.web.litNodes.includes(entry.nodeId);
    const photo = entry && (entry.location || !entry.outing) && L.ConsoleMap.roomPhoto(entry.location?.room ?? entry.location?.dest ?? (entry.location ? 'pool' : entry.room));
    const outing = entry?.outing;
    const keepsake = outing && outingKeepsake(run, entry);
    const { place, context: rawContext } = entry ? archivePlace(entry) : { place: '尚无留影', context: '' };
    const context = rawContext && rawContext.endsWith(' · ' + place)
      ? rawContext.slice(0, -(' · ' + place).length)
      : rawContext;
    const memory = entry && readMemory(entry, run, place);
    const caption = entry?.quote ? `<blockquote>「${esc(entry.quote)}」</blockquote>` : entry
      ? '<p class="archive-muted">这次没有留下原话。</p>' : '<blockquote>静候回声</blockquote><p>相处结束后，当时的话会记在这里。</p>';
    const tone = keepsake ? senseMeta(keepsake.kind).tone : 'cyan';
    const location = `<div class="memory-exposure__place">${context ? `<small>${esc(context)}</small>` : ''}<b>${esc(place)}</b></div>`;
    const reticle = photo ? '' : L.Icons.reticle(keepsake ? L.Icons.forItem(keepsake) : L.Icons.ui(outing ? 'door' : 'cognition'),
      { seed: keepsake?.id || place, tone, partialScale: true });
    const image = `<div class="memory-exposure${photo ? '' : ' memory-exposure--unpictured'}${outing && !photo ? ' memory-exposure--outing' : ''}">` +
      (outing && !photo ? `<div class="memory-outing__lens relic-lens">${reticle}</div><div class="memory-outing__reading">${location}` +
        (keepsake ? `<p class="memory-outing__item"><span>带回</span>${esc(keepsake.name)}</p>` : '') + '</div>' : reticle + location) +
      (memory ? `<button type="button" class="memory-replay-trigger">${L.Icons.ui('play')}<span>回放这一刻</span></button>` : '') + '</div>';
    const concept = entry?.nodeId ? relicField('cognition', '关联星辰', conceptLabel(entry.nodeId), {
      detail: lit ? '已点亮' : run.web.extinguishedNodes.includes(entry.nodeId) ? '已熄灭' : '未点亮',
      state: lit ? 'lit' : '', nodeId: entry.nodeId }) : '';
    const fields = concept || (!entry ? relicField('archive', '已录快照', '0 段', { detail: '周期 ' + pad2(run.cycle) }) : '');
    const action = !entry || !entry.nodeId ? archiveAction('goto-web', '前往认知概念网', 'COGNITION WEB', 'cognition')
      : archiveAction('locate-node', lit ? `在概念网中定位「${conceptLabel(entry.nodeId)}」` : '关联星辰未点亮',
        'LOCATE IN WEB', 'cognition', ` data-node-id="${esc(entry.nodeId)}"${lit ? '' : ' disabled'}`);
    rightSlot.innerHTML = archiveSheet('archive-memory', stamp + `<figure class="memory-exhibit">${image}<figcaption>${caption}</figcaption></figure>` +
      (fields ? `<dl class="memory-links">${fields}</dl>` : ''), action);
    rightSlot.querySelector('.memory-replay-trigger')?.addEventListener('click', async e => {
      const button = e.currentTarget;
      if (typeof memory !== 'function') return L.Theatre.replayMemory(memory, button);
      button.disabled = true;
      try {
        const loaded = await memory();
        if (loaded && button.isConnected && L.store.get('mode') === 'archive') L.Theatre.replayMemory(loaded, button);
      } catch {
        button.querySelector('span').textContent = '重试回放';
      } finally {
        button.disabled = false;
      }
    });
    const exposure = rightSlot.querySelector('.memory-exposure');
    if (outing && !photo) mountLens(exposure.querySelector('.console-reticle__core'), 70);
    if (photo) {
      photo.addEventListener('error', () => {
        photo.remove();
        exposure.classList.add('memory-exposure--unpictured');
        exposure.insertAdjacentHTML('afterbegin', L.Icons.reticle(L.Icons.ui('locate'), { seed: place, tone: 'cyan' }));
      }, { once: true });
      exposure.prepend(photo);
    }
    const star = rightSlot.querySelector('[data-relic-node]');
    if (star) L.Web.paintSpecimen(star, star.dataset.relicNode, 0, 0, 0);
  }

  function renderSnapshots(run) {
    const snaps = [...(run.snapshots || [])].reverse(); // newest first
    if (selectedSnapIdx >= snaps.length) selectedSnapIdx = 0;
    const active = snaps[selectedSnapIdx] || null;

    let rowsHtml;
    if (!snaps.length) {
      rowsHtml =
        '<div class="cslot-empty">' +
          '<p>尚未凝结对话快照</p>' +
          '<span>每次相处后，露缇留下的话语和当时的星辰会记在这里。</span>' +
          '<button type="button" class="cslot-empty__link" data-arch-action="goto-map">开始本季相处 →</button>' +
        '</div>';
    } else {
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll">' +
          snaps.map((sn, idx) => {
            const on = idx === selectedSnapIdx;
            const word = sn.nodeId ? conceptLabel(sn.nodeId) : '余韵';
            return (
              `<button type="button" class="cslot-row${on ? ' is-on' : ''}" data-snap-idx="${idx}">` +
                L.Icons.ui('cognition') +
                `<em>${yearStamp(sn.slice).replace('CYCLE ','C')}</em>` +
                `<span class="cslot-row__title">${esc(sn.quote || '（无声留影）')}</span>` +
                `<span class="cslot-row__loc">${esc(word)}</span>` +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    renderCatalog(snaps.length ? `<p class="archive-collection-count">已录快照 · ${snaps.length} 段</p>` : '', rowsHtml);

    renderMemoryDetail(run, active);
  }

  /* ── Subtab 3: Research Log ───────────────────────────── */

  function observationSubject(run, entry, born) {
    const snapshot = logSnapshot(run, entry);
    const findNode = ids => ids?.find(id => nodes.has(id));
    const gained = findNode(entry.gained), lost = findNode(entry.lost);
    const hosts = born.map(s => s.hostId);
    const id = gained || lost || (hosts.includes(snapshot?.nodeId) && nodes.has(snapshot.nodeId) && snapshot.nodeId)
      || findNode(hosts) || (nodes.has(snapshot?.nodeId) && snapshot.nodeId);
    if (!id) return null;
    return { node: nodes.get(id), status: gained ? '本季点亮' : lost ? '本季熄灭' : '关联星辰',
      satellites: born.filter(s => s.hostId === id), lost: !gained && Boolean(lost) };
  }

  function researchField(icon, label, valueHtml, detail = '', attrs = '') {
    const extra = subtab === 'relics' && state === 'lit' && nodeId
      ? `<button type="button" class="relic-trace" data-arch-action="locate-node" data-node-id="${esc(nodeId)}">${esc(detail)} ↗</button>`
      : esc(detail);
    return `<div class="relic-field" ${attrs}>` +
      `<dt>${L.Icons.ui(icon)}${label}</dt>` +
      `<dd class="relic-field__val"><span class="relic-field__value">${valueHtml}</span></dd>` +
      `<dd class="relic-field__sub">${extra}</dd>` +
    '</div>';
  }

  // Older saves retain journal strings. Only split formats actually emitted by settleSlice.
  function researchLedgerRows(entry, subject, born) {
    const grouped = new Map(), rows = [], gauges = [];
    const categories = new Set(['伴星萌发', '种子萌芽', '种子升职', '星蕾破茧', '点亮', '带回']);
    const gained = (entry.gained || []).map(id => conceptLabel(id)), lost = (entry.lost || []).map(id => conceptLabel(id));
    for (const change of entry.changes || []) {
      if (gained.some(name => change === '点亮 · ' + name) || (lost.length && change === '本季熄灭 · ' + lost.join('、'))) continue;
      const charge = /^(.+)　(\d+) → (\d+) \/ (\d+)$/u.exec(change);
      if (charge && +charge[4] > 0 && +charge[2] <= +charge[3] && +charge[3] <= +charge[4]) {
        const [, title, from, now, max] = charge;
        gauges.push(`<div class="research-charge"><div class="research-dial" style="--before:${270 * from / max}deg;--now:${270 * now / max}deg;--step:${270 / max}deg">` +
          `<span><b>${now}</b> / ${max}</span></div><div class="research-charge__copy"><small>星蕾充能</small><p>${esc(title)}</p><em>本季 ${from} → ${now}</em></div></div>`);
        continue;
      }
      const at = change.indexOf(' · '), key = change.slice(0, at);
      if (at > 0 && categories.has(key) && change.length > at + 3) {
        if (!grouped.has(key)) {
          const group = { title: key, names: [] };
          grouped.set(key, group);
          rows.push(group);
        }
        grouped.get(key).names.push(change.slice(at + 3));
      } else rows.push({ text: change });
    }
    for (const [title, ids] of [['点亮', entry.gained || []], ['熄灭', entry.lost || []]]) {
      const names = ids.filter(id => id !== subject?.node.id).map(id => conceptLabel(id));
      if (names.length) rows.unshift({ title, names });
    }
    const ambient = grouped.get('伴星萌发') || { title: '伴星萌发', names: [] };
    const printed = ambient.names.slice(), wordCounts = new Map();
    for (const sat of born) {
      wordCounts.set(sat.zh, (wordCounts.get(sat.zh) || 0) + 1);
      const at = printed.indexOf(sat.zh);
      if (at >= 0) printed.splice(at, 1);
      else ambient.names.push(sat.zh);
    }
    if (!grouped.has(ambient.title) && ambient.names.length) rows.push(ambient);
    const lensWords = new Map(subject?.satellites.filter(s => wordCounts.get(s.zh) === 1).map(s => [s.zh, s.id]));

    const extraFields = rows.map(row => {
      if (row.names) {
        if (row.title === '伴星萌发') {
          const list = `<ul class="research-sats">${row.names.map(name => {
            const satId = lensWords.get(name);
            return satId
              ? `<li><button type="button" class="research-sat" data-journal-sat="${esc(satId)}" aria-pressed="false" aria-label="在物镜中查看${esc(name)}">${esc(name)}</button></li>`
              : `<li>${esc(name)}</li>`;
          }).join('')}</ul>`;
          return researchField('satellites', '伴星萌发', list, row.names.length > 1 ? `${row.names.length} 颗` : '');
        }
        const label = row.title === '带回' ? '带回信物' : row.title;
        const icon = row.title === '带回' ? 'door' : 'cognition';
        return researchField(icon, label, esc(row.names.join('、')));
      }
      return researchField('archive', '季内记录', esc(row.text));
    }).join('');
    return { extraFields, gaugesHtml: gauges.join('') };
  }

  function renderResearchDetail(run, entry) {
    const stamp = archiveStamp('研究所记录', entry?.slice ?? run.slice);
    if (!entry) {
      const brief = '<header class="research-hero research-hero--empty"><h3>深湾生态观察舱</h3>' +
        '<p>露缇的相处记录、季内抉择与认知变化，会逐季归入这份档案。</p></header>';
      const litCount = run.web.litNodes.length;
      const webReading = litCount <= 8 ? '初现微光' : litCount <= 18 ? '渐成星脉' : litCount <= 30 ? '群星交织' : '星网繁密';
      const facts = relicField('archive', '观察周期', 'CYCLE ' + pad2(run.cycle), { detail: stageOf(run.cycle) ?? '观察舱 01' }) +
        relicField('cognition', '星图状态', webReading, { detail: run.cycle >= 7 ? '退潮守望中' : '持续延展' });
      rightSlot.innerHTML = archiveSheet('archive-research', stamp + brief + `<dl class="relic-fields research-brief">${facts}</dl>`,
        archiveAction('goto-map', '前往空间调度', 'FACILITY', 'facility'));
      return;
    }
    const snapshot = logSnapshot(run, entry);
    const { place, context } = archivePlace(entry, snapshot);
    const born = run.web.ambientSats.filter(s => s.bornSlice === entry.slice);
    const subject = observationSubject(run, entry, born);
    const loc = entry.location ?? snapshot?.location;
    const photoKey = loc?.room ?? loc?.dest ?? (loc?.kind === 'window' ? 'pool' : null)
      ?? entry.outing?.dest ?? (SPECIAL_PLACE[entry.room] ? 'pool' : entry.room) ?? 'pool';
    const roomImage = L.ConsoleMap.roomPhoto(photoKey);
    const { extraFields, gaugesHtml } = researchLedgerRows(entry, subject, born);

    const lens = `<div class="research-object__lens${subject ? '' : ' is-scene-only'}" data-state="${subject?.lost ? 'lost' : 'recorded'}">` +
      '<span class="research-object__glass" aria-hidden="true"></span>' +
      (subject ? '<canvas class="research-object__sky" width="368" height="368" aria-hidden="true"></canvas>' : '') +
    '</div>';
    const hero =
      '<header class="research-hero">' +
        lens +
        '<div class="relic-name">' +
          `<h3>${esc(logChoiceTitle(run, entry, snapshot))}</h3>` +
          (entry.quote ? `<p>「${esc(entry.quote)}」</p>` : '') +
        '</div>' +
      '</header>';

    const starField = subject
      ? relicField('cognition', subject.status, subject.node.zh, {
          detail: TIERS[subject.node.tier].zh,
          state: subject.lost ? '' : 'lit',
          nodeId: subject.node.id,
        })
      : '';
    const ledger =
      '<dl class="relic-fields research-ledger">' +
        relicField('locate', '观测地点', place, { detail: context }) +
        starField +
        extraFields +
      '</dl>' +
      (gaugesHtml ? `<section class="research-gauges" aria-label="星蕾充能">${gaugesHtml}</section>` : '');

    const focus = entry.gained?.length === 1 && nodes.has(entry.gained[0]) && run.web.litNodes.includes(entry.gained[0]) && entry.gained[0];
    const action = focus ? archiveAction('locate-node', `在概念网中定位「${conceptLabel(focus)}」`, 'LOCATE IN WEB', 'cognition', ` data-node-id="${esc(focus)}"`)
      : archiveAction('goto-web', '检视认知概念网', 'COGNITION WEB', 'cognition');
    rightSlot.innerHTML = archiveSheet('archive-research', stamp + hero + ledger, action);

    const mount = rightSlot.querySelector('.research-object__lens');
    if (roomImage && mount) {
      roomImage.className = 'research-scene';
      roomImage.addEventListener('error', () => roomImage.remove(), { once: true });
      mount.prepend(roomImage);
    }
    if (mount) {
      mountLens(mount.querySelector('.research-object__glass'), parseFloat(getComputedStyle(mount).width));
    }
    const miniStar = rightSlot.querySelector('[data-relic-node]');
    if (miniStar) L.Web.paintSpecimen(miniStar, miniStar.dataset.relicNode, 0, 0, 0);
    if (subject && mount) {
      const sky = mount.querySelector('.research-object__sky');
      const print = selected => L.Web.paintJournalSpecimen(sky, subject.node.id, subject.satellites, selected);
      print(null);
      rightSlot.querySelector('.research-ledger')?.addEventListener('click', e => {
        const word = e.target.closest('[data-journal-sat]');
        if (!word) return;
        const selected = word.getAttribute('aria-pressed') === 'true' ? null : word.dataset.journalSat;
        word.closest('ul').querySelectorAll('[data-journal-sat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.journalSat === selected)));
        print(selected);
      });
    }
  }
  function renderLog(run) {
    const logs = [...(run.history || [])].reverse(); // newest first
    if (selectedLogIdx >= logs.length) selectedLogIdx = 0;
    const active = logs[selectedLogIdx] || null;

    let rowsHtml;
    if (!logs.length) {
      rowsHtml =
        '<div class="cslot-empty">' +
          '<p>观测履历尚未写入</p>' +
          '<span>诺伦斯生物研究所 01 号观察舱运行正常。每完成一个季节切面，调度决策与认知演化记录都将自动归档。</span>' +
        '</div>';
    } else {
      let lastCycle = '';
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll cslot-rows--log">' +
          logs.map((entry, idx) => {
            const on = idx === selectedLogIdx;
            const cycleStamp = yearStamp(entry.slice);
            const groupHead = cycleStamp !== lastCycle
              ? `<div class="cslot-log-cycle" aria-hidden="true"><span>${esc(cycleStamp)}</span><i></i></div>`
              : '';
            lastCycle = cycleStamp;

            const snap = logSnapshot(run, entry);
            const { place, context } = archivePlace(entry, snap);
            const subline = SPECIAL_PLACE[entry.room] && context && place !== context
              ? `${context} · ${place}`
              : context && entry.outing ? `${place} · ${context}` : place;

            let outcomeHtml = '';
            if (entry.gained?.length) {
              outcomeHtml = `<span class="cslot-log-tag is-lit"><i aria-hidden="true"></i>${esc(entry.gained.map(id => conceptLabel(id)).join('、'))}</span>`;
            } else if (entry.lost?.length) {
              outcomeHtml = `<span class="cslot-log-tag is-lost"><i aria-hidden="true"></i>${esc(entry.lost.map(id => conceptLabel(id)).join('、'))}</span>`;
            } else {
              const specialNote = (entry.changes || []).find(c => !c.startsWith('带回 · '));
              const brought = (entry.changes || []).find(c => c.startsWith('带回 · '));
              if (specialNote) {
                outcomeHtml = `<span class="cslot-log-tag">${esc(specialNote)}</span>`;
              } else if (brought) {
                outcomeHtml = `<span class="cslot-log-tag is-ref">${esc(brought.slice(5))}</span>`;
              } else if (snap?.nodeId) {
                outcomeHtml = `<span class="cslot-log-tag is-ref"><i aria-hidden="true"></i>${esc(conceptLabel(snap.nodeId))}</span>`;
              } else {
                outcomeHtml = '<span class="cslot-log-tag is-muted">静潮留档</span>';
              }
            }

            return (
              groupHead +
              `<button type="button" class="cslot-row cslot-row--log${on ? ' is-on' : ''}" data-log-idx="${idx}">` +
                '<span class="cslot-log-main">' +
                  `<span class="cslot-log-choice">${esc(logChoiceTitle(run, entry, snap))}</span>` +
                  `<span class="cslot-log-place">${esc(subline)}</span>` +
                '</span>' +
                outcomeHtml +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    renderCatalog('', rowsHtml);

    renderResearchDetail(run, active);
  }

  function render() {
    if (L.store.get('mode') !== 'archive' || !leftEl || !rightSlot) return;
    if (shelves && !shelves.unlocked() && !['relics','snapshots','log'].includes(subtab)) subtab = 'relics';
    if (['cabinet', 'canon', 'wild'].includes(subtab)) lastShelf = subtab;
    if (shelves?.render(subtab, renderSubtabs())) {
      catalogObserver.disconnect();
      catalogKey = '';
      lastDetailKey = '';
      reliefObserver?.disconnect();
      reliefObserver = mountArchiveRelief(rightSlot.firstElementChild);
      return;
    }
    const run = game.get();
    for (const node of catalogue) if (!nodes.has(node.id)) nodes.set(node.id, node);
    const selection = () => `${subtab}:${selectedRelicId}:${selectedSnapIdx}:${selectedLogIdx}`;
    const inputs = subtab === 'relics' ? [run.items, run.web, run.history, run.phase, run.recognitions]
      : subtab === 'snapshots' ? [run.snapshots, run.history, run.items, run.web, run.slice, run.cycle]
      : [run.history, run.snapshots, run.web.litNodes, run.web.ambientSats, run.peakNodes, run.slice, run.cycle];
    inputs.push(shelves?.unlocked());
    if (selection() === lastDetailKey && senseFilter === lastFilter && inputs.every((v, i) => v === lastInputs[i])
      && leftEl.childElementCount && rightSlot.childElementCount) return;
    lastInputs = inputs;
    lastFilter = senseFilter;
    reliefObserver?.disconnect();
    if (subtab === 'relics') renderRelics(run);
    else if (subtab === 'snapshots') renderSnapshots(run);
    else renderLog(run);
    reliefObserver = mountArchiveRelief(rightSlot.firstElementChild);
    const key = selection();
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
        leftEl.querySelector('[data-arch-tab="'+CSS.escape(subtab)+'"]')?.focus({preventScroll:true});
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
        case 'show-all':
          senseFilter = 'all';
          render();
          leftEl.querySelector('[data-arch-sense="all"]')?.focus({ preventScroll: true });
          break;
        case 'goto-map':
          L.Console.open('map');
          break;
        case 'goto-web':
          L.Console.open('web');
          break;
        case 'carry-relic': {
          const id = act.dataset.relicId;
          L.Console.open('map');
          if (id) requestAnimationFrame(() => {
            const item = game.get().items.find(it => it.id === id);
            if (item) L.Rooms?.setRoom(L.Waning?.get()?'pool':item.room);
            if (L.Rooms?.selectedItem() !== id) L.Rooms?.selectItem(id);
          });
          break;
        }
        case 'source-memory': {
          const entries = game.get().snapshots;
          const index = entries.findIndex(m => m.id === act.dataset.memoryId);
          if (index < 0) break;
          subtab = 'snapshots';
          selectedSnapIdx = entries.length - index - 1;
          render();
          leftEl.querySelector('[data-snap-idx="' + selectedSnapIdx + '"]')?.scrollIntoView({block:'nearest'});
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
    shelves?.attach(leftEl,rightSlot,render,()=>subtab);
    game.subscribe(() => { if (L.store.get('mode') === 'archive') render(); });
  }

  L.ConsoleArchive = { attach, render, placeOf: archivePlace };
}
