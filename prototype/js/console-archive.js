import { stageOf, yearStamp } from './season-brief.js';
import { DESTINATIONS, OUTING_MODES, itemTarget, itemTemplate } from './runtime/game/outings.js';
import { NODES, TIERS } from './runtime/game/catalog.js';
import { mountArchiveRelief } from './archive-relief.js';

/* The journal pairs each season's observations with its replay. */
export function installConsoleArchive(L, game, {nodeName, matchingSeeds, readMemory, cameraPlace, shelves, catalogue = NODES}) {

  const SUBTABS = [
    { key: 'relics', zh: '感官信物', en: 'SENSORIAL RELICS' },
    { key: 'log', zh: '相处手记', en: 'JOURNAL' },
    { key: 'institute', zh: '研究所记录', en: 'RESEARCH LOG' },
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
  let relicInfoId = null;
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

  function relicField(icon, label, value, { detail, state, nodeId, locate = false } = {}) {
    const mark = state === 'lit'
      ? `<canvas class="relic-star" width="96" height="96" data-relic-node="${esc(nodeId)}" aria-hidden="true"></canvas>`
      : state === 'seed' ? '<i class="relic-star-seed" aria-hidden="true"></i>' : '';
    const extra = locate && state === 'lit' && nodeId
      ? `<button type="button" class="relic-trace" data-arch-action="locate-node" data-node-id="${esc(nodeId)}" aria-label="在概念网中定位「${esc(value)}」">${esc(detail)}${L.Icons.ui('next')}</button>`
      : esc(detail);
    return fieldMarkup(icon, label, mark + esc(value), extra, state);
  }

  function fieldMarkup(icon, label, valueHtml, detailHtml = '', state = '') {
    return `<div class="relic-field"${state ? ` data-link-state="${state}"` : ''}>` +
      `<dt>${L.Icons.ui(icon)}${label}</dt>` +
      `<dd class="relic-field__val"><div class="relic-field__value">${valueHtml}</div></dd>` +
      (detailHtml ? `<dd class="relic-field__sub">${detailHtml}</dd>` : '') +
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
    if (coreEl) mountLens(coreEl, 92);
    const star = rightSlot.querySelector('[data-relic-node]');
    if (star) L.Web.paintSpecimen(star, star.dataset.relicNode, 0, 0, 0);
  }

  function relicAssociation(run, item) {
    const target = itemTarget(item);
    const seeds = matchingSeeds(run.web, { item });
    if (!seeds.length && !target) return '';
    let link, status, state;
    if (seeds.length) {
      link = seeds.map(s => conceptLabel(s.targetKnowledgeId, s.name)).join('、');
      status = '相处可催化';
      state = 'seed';
    } else {
      link = conceptLabel(target);
      if (run.web.litNodes.includes(target)) { state = 'lit'; status = '已点亮'; }
      else status = run.web.extinguishedNodes.includes(target) ? '已熄灭' : '待萌芽';
    }

    return relicField('cognition', '关联星', link, { detail: status, state, nodeId: target, locate: true });
  }

  function relicInfo(run, item, recognition, description, association) {
    const source = item.originLabel || DESTINATIONS[item.dest] || '舱内留念';
    const acquired = item.source === 'nursery' ? '第 1 年' :
      item.slice ? yearStamp(item.slice).replace(/^CYCLE 0?/, '第 ') + ' 年' : '';
    const zone = roomParts(item.room);
    const [area, place] = zone.name.split(' · ');
    const areaLabel = place ? zone.num + ' ' + area : zone.num && '舱区 ' + zone.num;
    const memoryId = item.memoryId || (recognition?.itemId === item.id && recognition.memoryId);
    const turn = item.evidenceTurn ? '第 ' + item.evidenceTurn + ' 轮 · ' : '';
    const trace = memoryId && run.snapshots.some(m => m.id === memoryId)
      ? `<button class="relic-trace" type="button" data-arch-action="source-memory" data-memory-id="${esc(memoryId)}">${L.Icons.ui('archive')}${esc(turn)}查看手记${L.Icons.ui('next')}</button>` : '';
    return '<section class="relic-info">' +
      `<header class="relic-name"><h3>${esc(item.name)}</h3>${description ? `<p>${esc(description)}</p>` : ''}</header>` +
      '<dl class="relic-fields">' +
        relicField('door', '来历', source, { detail: acquired }) +
        relicField('locate', '摆放', place || area, { detail: areaLabel }) +
        (association || relicField('cognition', '关联星', '静置收藏中')) +
      '</dl>' + trace + '</section>';
  }

  function relicDetail(run, active, counts) {
    const total = run.items.length;
    const sense = active ? senseMeta(active.kind) : senseFilter === 'all' ? null : senseMeta(senseFilter);
    const otherItems = !active && total > 0;
    const title = active?.name || (sense ? `${sense.zh}信物待录` : '待录信物');
    const infoOpen = active && relicInfoId === active.id;
    const switchPage = infoOpen ? L.Icons.ui('back') + '返回信物' : '信物资料' + L.Icons.ui('next');
    const stamp = '<header class="archive-stamp">' +
      `<span>${sense?.zh ?? '感官信物'}<i class="archive-stamp__en" lang="en">${sense?.en ?? 'RELICS'}</i></span>` +
      (active ? `<button class="relic-trace" type="button" data-arch-action="relic-info">${switchPage}</button>` : `<small>${total} 件</small>`) +
      '</header>';

    let body, action, button, english;
    if (active) {
      const template = itemTemplate(active);
      const recognition = run.recognitions?.find(r => r.templateId === active.templateId);
      const known = active.source === 'scene' || recognition;
      const memory = run.history.findLast(entry => entry.itemId === active.id && entry.outing && entry.quote);
      const description = template?.note || (memory ? '「' + memory.quote + '」' : '');
      const feeling = active.sensory || template?.lutieSense || template?.sensory;
      const association = relicAssociation(run, active);
      if (infoOpen) {
        body = relicInfo(run, active, recognition, known && feeling ? description : '', association);
      } else {
        const text = (known && feeling) || description || (known ? '她已经认得它了。' : '和她一起看看这件信物吧。');
        body = relicPortrait(title, text, L.Icons.forItem(active), active.id, sense.tone, Boolean(known && feeling));
        if (association) body += `<dl class="relic-resonance">${association}</dl>`;
      }
      const roomName = roomParts(active.room).name.split(' · ').at(-1);
      const rescue = L.Waning?.get()?.items.find(i => i.itemId === active.id);
      const canCarry = ['brief', 'choose'].includes(run.phase);
      action = 'carry-relic';
      button = canCarry && rescue?.nodeId ? '带去水边' : canCarry && run.cycle < 7 ? `带去${roomName}` : `查看${roomName}`;
      english = 'GO TO ROOM';
    } else {
      const caption = otherItems ? '这一类还没有信物，其余藏品仍可翻阅。' : '从岸上带回的小物，和相处时留下的纪念，都收在这里。';
      body = relicPortrait(title, caption, sense ? L.Icons.sense(sense.key) : '', senseFilter, 'cyan');
      const route = relicNote('door', '推门外出', '独自去岸上采买，每年最多两次。');
      const held = SENSES.filter(s => counts.has(s.key)).map(s => `${s.zh} ${counts.get(s.key)} 件`);
      const notes = otherItems ? relicNote('archive', '已经带回', held.join('　·　')) + route
        : route + relicNote('cognition', '回舱相处', '到信物所在的房间，和露缇一起看看它。', '她认出信物后，这里就会记下她的感觉。');
      body += '<div class="relic-notes">' + notes + '</div>';
      action = otherItems ? 'show-all' : 'goto-map';
      button = otherItems ? '查看全部信物' : '前往空间调度';
      english = otherItems ? 'COLLECTION' : 'FACILITY';
    }
    return `<article class="relic-file" data-state="${active ? 'recorded' : 'standby'}" aria-label="信物详情">` +
      `<div class="relic-file__body">${stamp}${body}</div>` +
      archiveAction(action, button, english, active ? 'enter' : otherItems ? 'archive' : 'facility',
        active ? ` data-relic-id="${esc(active.id)}"` : '') + '</article>';
  }

  function relicPortrait(title, text, icon, seed, tone, feeling = false) {
    return '<header class="relic-hero">' +
      `<div class="relic-lens" aria-hidden="true">${L.Icons.reticle(icon, { seed, tone, partialScale: true })}</div>` +
      `<div class="relic-name"><h3>${esc(title)}</h3>` +
        `<p${feeling ? ' title="她的感觉"' : ''}>${esc(text)}</p>` +
      '</div></header>';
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

    rightSlot.innerHTML = relicDetail(run, active, counts);
    if (active) mountRelicOptics();
  }

  /* ── Journal and memory playback ─────────────────── */

  function archiveAction(action, label, en, icon, attrs = '') {
    const replay = action === 'replay-memory' ? ' memory-replay-trigger' : '';
    return `<div class="archive-cta-cradle"><button type="button" class="cslot-cta relic-file__action${replay}" data-arch-action="${action}"${attrs}>` +
      L.Icons.ui(icon) + `<span class="cslot-cta__stack"><span class="cslot-cta__zh">${esc(label)}</span>` +
      `<span class="cslot-cta__en" lang="en">${en}</span></span>` + L.Icons.ui('next') + '</button></div>';
  }

  function journalStamp(slice) {
    return `<header class="archive-stamp"><span>相处手记</span><small>${yearStamp(slice)}</small></header>`;
  }

  function archiveSheet(kind, body, action) {
    return `<article class="archive-sheet ${kind}"><div class="archive-sheet__body">${body}</div>${action}</article>`;
  }

  function archiveRecords(run) {
    const remaining = [...(run.snapshots || [])];
    const records = (run.history || []).map(entry => {
      let index = entry.id ? remaining.findIndex(s => s.id === entry.id) : -1;
      if (index < 0) {
        // Early saves predate memory IDs. Each settlement produced one scene per slice.
        const sameSeason = s => (!entry.id || !s.id) && s.slice === entry.slice;
        index = remaining.findIndex(s => sameSeason(s) && s.room === entry.room);
        if (index < 0) index = remaining.findIndex(sameSeason);
      }
      const snapshot = index < 0 ? null : remaining.splice(index, 1)[0];
      return { entry, snapshot };
    });
    for (const snapshot of remaining) records.push({ entry: snapshot, snapshot });
    return records.sort((a, b) => b.entry.slice - a.entry.slice);
  }

  function logChoiceTitle(entry, snapshot) {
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

  function bindReplay(memory) {
    rightSlot.querySelector('.memory-replay-trigger')?.addEventListener('click', async e => {
      const button = e.currentTarget;
      if (typeof memory !== 'function') return L.Theatre.replayMemory(memory, button);
      button.disabled = true;
      try {
        const loaded = await memory();
        if (loaded && button.isConnected && L.store.get('mode') === 'archive') L.Theatre.replayMemory(loaded, button);
      } catch {
        button.querySelector('.cslot-cta__zh').textContent = '重试回放';
      } finally {
        button.disabled = false;
      }
    });
  }

  function observationSubject(entry, snapshot, born) {
    const findNode = ids => ids?.find(id => nodes.has(id));
    const gained = findNode(entry.gained), lost = findNode(entry.lost);
    const hosts = born.map(s => s.hostId);
    const id = gained || lost || (hosts.includes(snapshot?.nodeId) && nodes.has(snapshot.nodeId) && snapshot.nodeId)
      || findNode(hosts) || (nodes.has(snapshot?.nodeId) && snapshot.nodeId);
    if (!id) return null;
    return { node: nodes.get(id), status: gained ? '本季点亮' : lost ? '本季熄灭' : '关联星辰',
      satellites: born.filter(s => s.hostId === id), lost: !gained && Boolean(lost) };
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
              ? `<li><button type="button" class="research-sat" data-journal-sat="${esc(satId)}" aria-pressed="false" aria-label="在留影中查看${esc(name)}">${esc(name)}</button></li>`
              : `<li>${esc(name)}</li>`;
          }).join('')}</ul>`;
          return fieldMarkup('satellites', '伴星萌发', list, row.names.length > 1 ? `${row.names.length} 颗` : '');
        }
        const label = row.title === '带回' ? '带回信物' : row.title;
        const icon = row.title === '带回' ? 'door' : 'cognition';
        return relicField(icon, label, row.names.join('、'));
      }
      return relicField('archive', '季内记录', row.text);
    }).join('');
    return { extraFields, gaugesHtml: gauges.join('') };
  }

  function renderJournalDetail(run, record) {
    const { entry, snapshot } = record ?? {};
    if (!entry) {
      const brief = '<header class="research-hero research-hero--empty"><h3>深湾生态观察舱</h3>' +
        '<p>和露缇相处后，就能在这里回看当时的对话。</p></header>';
      const litCount = run.web.litNodes.length;
      const webReading = litCount <= 8 ? '初现微光' : litCount <= 18 ? '渐成星脉' : litCount <= 30 ? '群星交织' : '星网繁密';
      const facts = relicField('archive', '观察周期', 'CYCLE ' + pad2(run.cycle), { detail: stageOf(run.cycle) ?? '观察舱 01' }) +
        relicField('cognition', '星图状态', webReading, { detail: run.cycle >= 7 ? '退潮守望中' : '持续延展' });
      rightSlot.innerHTML = archiveSheet('archive-research', journalStamp(run.slice) + brief + `<dl class="relic-fields research-brief">${facts}</dl>`,
        archiveAction('goto-map', '前往空间调度', 'FACILITY', 'facility'));
      return;
    }
    const { place, context } = archivePlace(entry, snapshot);
    const born = run.web.ambientSats.filter(s => s.bornSlice === entry.slice);
    const subject = observationSubject(entry, snapshot, born);
    const memory = snapshot && readMemory(snapshot, run, place);
    const quote = snapshot?.quote || entry.quote;
    const loc = entry.location ?? snapshot?.location;
    const photoKey = loc?.room ?? loc?.dest ?? (loc?.kind === 'window' ? 'pool' : null)
      ?? entry.outing?.dest ?? (SPECIAL_PLACE[entry.room] ? 'pool' : entry.room) ?? 'pool';
    const roomImage = L.ConsoleMap.roomPhoto(photoKey);
    const { extraFields, gaugesHtml } = researchLedgerRows(entry, subject, born);

    const scene = `<figure class="journal-scene" data-state="${subject?.lost ? 'lost' : 'recorded'}" aria-hidden="true">` +
      (subject ? '<canvas width="368" height="368"></canvas>' : '') +
    '</figure>';
    const where = (SPECIAL_PLACE[entry.room] || entry.outing) && context && context !== place
      ? place + ' · ' + context : place;
    const hero = scene +
      '<header class="research-hero">' +
        '<div class="relic-name">' +
          `<h3>${esc(logChoiceTitle(entry, snapshot))}</h3>` +
          `<p class="research-place">${L.Icons.ui('locate')}${esc(where)}</p>` +
        '</div>' +
      '</header>' + (quote ? `<blockquote class="journal-quote">${esc(quote)}</blockquote>` : '');

    const starField = subject
      ? relicField('cognition', subject.status, subject.node.zh, {
          detail: TIERS[subject.node.tier].zh,
          state: subject.lost ? '' : 'lit',
          nodeId: subject.node.id, locate: run.web.litNodes.includes(subject.node.id),
        })
      : '';
    const snapshotId = snapshot?.nodeId;
    const lit = snapshotId && run.web.litNodes.includes(snapshotId);
    const link = snapshotId && snapshotId !== subject?.node.id
      ? relicField('cognition', '手记关联', conceptLabel(snapshotId), {
          detail: lit ? '已点亮' : run.web.extinguishedNodes.includes(snapshotId) ? '已熄灭' : '未点亮',
          state: lit ? 'lit' : '', nodeId: snapshotId, locate: true,
        })
      : '';
    const keepsake = entry.outing && outingKeepsake(run, entry);
    const itemField = keepsake && !entry.changes?.some(c => c === '带回 · ' + keepsake.name)
      ? relicField('door', '带回信物', keepsake.name) : '';
    const changes = link + itemField + extraFields;
    const ledger = '<section class="research-ledger">' +
      (starField ? `<dl>${starField}</dl>` : '') +
      (changes || gaugesHtml ? '<details class="journal-changes"><summary>本季变化</summary>' +
        (changes ? `<dl>${changes}</dl>` : '') +
        (gaugesHtml ? `<section class="research-gauges" aria-label="星蕾充能">${gaugesHtml}</section>` : '') +
        '</details>' : '') +
      '</section>';
    const action = memory ? archiveAction('replay-memory', '回放这一刻', 'REPLAY', 'play')
      : archiveAction('goto-web', '检视认知概念网', 'COGNITION WEB', 'cognition');
    rightSlot.innerHTML = archiveSheet('archive-research', journalStamp(entry.slice) + hero + ledger, action);
    if (memory) bindReplay(memory);
    rightSlot.querySelector('.journal-changes')?.addEventListener('toggle', e => {
      const details = e.currentTarget;
      if (details.open) details.scrollIntoView({ block: 'nearest' });
    });

    const mount = rightSlot.querySelector('.journal-scene');
    if (roomImage && mount) {
      roomImage.addEventListener('error', () => roomImage.remove(), { once: true });
      mount.prepend(roomImage);
    }
    for (const star of rightSlot.querySelectorAll('[data-relic-node]')) {
      L.Web.paintSpecimen(star, star.dataset.relicNode, 0, 0, 0);
    }
    if (subject && mount) {
      const sky = mount.querySelector('canvas');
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
    const logs = archiveRecords(run);
    if (selectedLogIdx >= logs.length) selectedLogIdx = 0;
    const active = logs[selectedLogIdx] || null;

    let rowsHtml;
    if (!logs.length) {
      rowsHtml =
        '<div class="cslot-empty">' +
          '<p>还没有相处记录</p>' +
        '</div>';
    } else {
      let lastCycle = '';
      rowsHtml =
        '<div class="cslot-rows cslot-rows--scroll cslot-rows--log">' +
          logs.map(({ entry, snapshot }, idx) => {
            const on = idx === selectedLogIdx;
            const cycleStamp = yearStamp(entry.slice);
            const groupHead = cycleStamp !== lastCycle
              ? `<div class="cslot-log-cycle" aria-hidden="true"><span>${esc(cycleStamp)}</span><i></i></div>`
              : '';
            lastCycle = cycleStamp;

            const { place, context } = archivePlace(entry, snapshot);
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
              } else if (snapshot?.nodeId) {
                outcomeHtml = `<span class="cslot-log-tag is-ref"><i aria-hidden="true"></i>${esc(conceptLabel(snapshot.nodeId))}</span>`;
              } else {
                outcomeHtml = '<span class="cslot-log-tag is-muted">静潮留档</span>';
              }
            }

            return (
              groupHead +
              `<button type="button" class="cslot-row cslot-row--log${on ? ' is-on' : ''}" data-log-idx="${idx}">` +
                '<span class="cslot-log-main">' +
                  `<span class="cslot-log-choice">${esc(logChoiceTitle(entry, snapshot))}</span>` +
                  `<span class="cslot-log-place">${esc(subline)}</span>` +
                '</span>' +
                outcomeHtml +
              '</button>'
            );
          }).join('') +
        '</div>';
    }

    renderCatalog('', rowsHtml);

    renderJournalDetail(run, active);
  }

  function render() {
    if (L.store.get('mode') !== 'archive' || !leftEl || !rightSlot) return;
    if (shelves && !shelves.unlocked() && !SUBTABS.some(t => t.key === subtab)) subtab = 'relics';
    if (['cabinet', 'canon', 'wild'].includes(subtab)) lastShelf = subtab;
    if (shelves?.render(subtab, renderSubtabs()) || subtab === 'institute') {
      if (subtab === 'institute') {
        leftEl.innerHTML = renderSubtabs() + '<p class="archive-unavailable" role="status">暂未开放</p>';
        rightSlot.innerHTML = '';
      }
      catalogObserver.disconnect();
      catalogKey = '';
      lastDetailKey = '';
      reliefObserver?.disconnect();
      reliefObserver = mountArchiveRelief(rightSlot.firstElementChild);
      return;
    }
    const run = game.get();
    for (const node of catalogue) if (!nodes.has(node.id)) nodes.set(node.id, node);
    const selection = () => `${subtab}:${selectedRelicId}:${relicInfoId}:${selectedLogIdx}`;
    const inputs = [run.items, run.history, run.snapshots, run.web, run.slice, run.cycle];
    if (subtab === 'relics') inputs.push(run.phase, run.recognitions);
    inputs.push(shelves?.unlocked());
    if (selection() === lastDetailKey && senseFilter === lastFilter && inputs.every((v, i) => v === lastInputs[i])
      && leftEl.childElementCount && rightSlot.childElementCount) return;
    lastInputs = inputs;
    lastFilter = senseFilter;
    reliefObserver?.disconnect();
    if (subtab === 'relics') renderRelics(run);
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
      if (e.target.closest('[data-arch-tab], [data-arch-sense], [data-relic-pick]')) relicInfoId = null;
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
        case 'relic-info':
          relicInfoId = relicInfoId === selectedRelicId ? null : selectedRelicId;
          render();
          rightSlot.querySelector('[data-arch-action="relic-info"]')?.focus({ preventScroll: true });
          break;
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
          const entries = archiveRecords(game.get());
          const index = entries.findIndex(({ snapshot }) => snapshot?.id === act.dataset.memoryId);
          if (index < 0) break;
          subtab = 'log';
          relicInfoId = null;
          selectedLogIdx = index;
          render();
          leftEl.querySelector('[data-log-idx="' + index + '"]')?.scrollIntoView({block:'nearest'});
          rightSlot.querySelector('.memory-replay-trigger')?.focus({preventScroll:true});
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
