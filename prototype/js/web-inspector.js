import {tideStatus, tideTip} from './waning.js';
import { seasonStamp } from './season-brief.js';
import { chargeReading } from './runtime/game/readings.js';
import { TIERS, QUADRANTS } from './runtime/game/catalog.js';
import { THEMES, hasLink, readyBud, shieldOf } from './runtime/game/web-engine.js';
import { DESTINATIONS, OUTING_MODES } from './runtime/game/outings.js';

const L = window.Lutie;
let game;
const definitions = new Map();
const roomNames = { pool: '主水池', wetdeck: '浅水平台', bedroom: '卧室', office: '错层观察室', living: '客厅', dining: '餐厨', support: '培育区' };
const nameOf = id => definitions.get(id)?.zh ?? id;
const pad = n => String(n).padStart(2, '0');
let currentId = null, selectedEdge = null;
let mounted = false;
let card, record, notice, dismiss, lastWeb, lastMemories, lastTopology;
const openPanels = new Set();
let page = 'overview', guideFrom = 'overview', selectedSat = null;
const scrollPositions = new Map();

function updateScrollEdges(scroll) {
  const remaining = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop;
  scroll.toggleAttribute('data-above', scroll.scrollTop > 1);
  scroll.toggleAttribute('data-below', remaining > 1);
}
const sheetObserver = new ResizeObserver(([entry]) => updateScrollEdges(entry.target.closest('.insight__scroll')));

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function themeClue(theme, web) {
  if (theme.membrane) {
    if (theme.bud) return { text: `「${theme.bud.title}」的星蕾已在这圈连线间凝结。` };
    return { text: ({none: '连线已围合，水面仍然平静。', brewing: '连线之间，水膜正渐渐收紧。', ready: '水膜已经绷紧，回声在环内聚拢。'})[theme.membrane] };
  }
  const bud = web.starBuds.find(b => b.targetMindId === theme.targetMindId);
  if (bud?.hatched) {
    const name = nameOf(theme.targetMindId);
    return web.extinguishedNodes.includes(theme.targetMindId)
      ? { text: `${name}曾经觉醒，如今已熄灭。` }
      : { text: `${name}已经觉醒。`, awakened: `${name}已觉醒` };
  }
  const missing = theme.loopNodeIds.filter(id => web.extinguishedNodes.includes(id));
  if (missing.length) return { text: `${missing.map(nameOf).join('、')}已熄灭，${bud ? '这颗星蕾停止充能。' : '这一圈连线已经断开。'}` };
  if (bud && bud.charge >= bud.required) return { text: `${bud.title} · 奇点已就绪，下次相处时观察。` };
  if (bud) {
    const places = theme.rooms.map(room => roomNames[room] ?? room).join('、');
    return { title: bud.title, charge: chargeReading(bud.charge, bud.required), text: `在${places}相处可继续充能。` };
  }
  return { text: `${theme.loopNodeIds.map(nameOf).join(' → ')} → ${nameOf(theme.loopNodeIds[0])}` };
}

function control(text, key, panelId) {
  const button = element('button', text, 'insight__control');
  button.type = 'button';
  button.dataset.toggle = key;
  button.setAttribute('aria-controls', panelId);
  button.setAttribute('aria-expanded', String(openPanels.has(key)));
  return button;
}

function header(node, number, shield, ambient, seeds, reading) {
  const head = element('header', '', 'insight__head');
  const lens = element('div', '', 'insight__lens');
  lens.setAttribute('aria-hidden', 'true');
  lens.innerHTML = L.Icons.reticle('<canvas width="256" height="256"></canvas>', {
    seed: node.id, tone: node.tier === 'knowledge' ? 'amber' : 'cyan',
  });
  L.Web.paintSpecimen(lens.querySelector('canvas'), node.id, shield, ambient.length, seeds.length);
  const identity = element('div', '', 'insight__identity');
  const name = element('div', '', 'insight__name');
  const title = element('h3', node.zh);
  if (node.zh.length > 3) title.classList.add('insight__long-title');
  name.append(title);
  if (node.en) {
    const word = element('span', node.en, 'insight__word');
    word.lang = 'en';
    name.append(word);
  }
  const index = reading ? reading.texture.label : TIERS[node.tier].zh + '  /  ' + number;
  const origin = [QUADRANTS[node.quadrant], reading?.fullness.label].filter(Boolean).join(' · ');
  identity.append(element('p', index, 'insight__index'), name, element('p', origin, 'insight__quadrant'));
  head.append(lens, identity);
  return head;
}

function readings(shield, total, reading, target) {
  const group = element('div', '', 'insight__readings');
  const companions = element('button', '', 'insight__control');
  companions.type = 'button';
  companions.dataset.page = 'companions';
  companions.setAttribute('aria-controls', 'insight-sheet');
  if (reading) {
    const stability = element('div', '', 'insight__meter');
    stability.innerHTML = L.Icons.ui('shield');
    stability.append(element('span', target ? '护盾 '+target.shield : reading.stability.label));
    companions.classList.add('insight__meter');
    companions.innerHTML = L.Icons.ui('satellites');
    companions.append(element('span',target?'伴星 '+target.attached:'查看伴星'));
    group.append(stability, companions);
    return group;
  }
  for (const [item, icon, label, value] of [
    [element('div'), 'shield', '抗抹除护盾', shield], [companions, 'satellites', '伴星', total],
  ]) {
    item.classList.add('insight__meter');
    item.classList.toggle('is-empty', value === 0);
    item.innerHTML = L.Icons.ui(icon);
    item.append(element('span', label), element('b', String(value)));
    group.append(item);
  }
  return group;
}

function sectionTitle(title, reading) {
  const h = element('h4', title, 'insight__section-title');
  if (reading) h.append(element('small', reading));
  return h;
}

// The miniature uses the same star print as the large lens, at its own pixel scale.
const starPrints = new Map();
function starPrint(id) {
  if (!starPrints.has(id)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    L.Web.paintSpecimen(canvas, id, 0, 0, 0);
    starPrints.set(id, canvas.toDataURL());
  }
  return starPrints.get(id);
}

function svgPart(parent, tag, attrs) {
  const part = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) part.setAttribute(key, value);
  parent.append(part);
  return part;
}

function loopRecord(theme, web, node, previousWeb) {
  const section = element('section', '', 'insight__loop');
  const ids = theme.loopNodeIds;
  const points = ids.map((id, i) => {
    const t = i / (ids.length - 1);
    return { id, x: 27 + 198 * t, y: 59 - 30 * Math.sin(t * Math.PI),
      tier: definitions.get(id).tier, lit: web.litNodes.includes(id), selected: id === node.id };
  });
  const edges = points.map((from, i) => {
    const to = points[(i + 1) % points.length];
    const bend = i === points.length - 1 ? 'C184 89 68 89'
      : `Q${(from.x + to.x) / 2} ${Math.min(from.y, to.y) + Math.abs(from.y - to.y) * .14}`;
    const segment = `${bend} ${to.x} ${to.y}`;
    return { from, to, segment, d: `M${from.x} ${from.y} ${segment}`, linked: hasLink(web, from.id, to.id) };
  });
  const count = edges.filter(edge => edge.linked).length;
  const hasClue = theme.membrane || web.starBuds.some(b => b.targetMindId === theme.targetMindId) ||
    ids.some(id => web.extinguishedNodes.includes(id));
  const clue = hasClue ? themeClue(theme, web) : null;
  const heading = sectionTitle('闭环推导');
  const showResult = count === edges.length && clue?.awakened;
  if (showResult) {
    heading.append(element('small', clue.awakened, 'insight__awakened'));
  } else {
    const tally = element('small', '', 'insight__connection-dots');
    tally.setAttribute('aria-hidden','true');
    for (const edge of edges) {
      const dot = element('i');
      dot.classList.toggle('is-linked', edge.linked);
      tally.append(dot);
    }
    heading.append(tally);
  }
  section.append(heading);
  const chart = svgPart(section, 'svg', {
    viewBox: '0 -6 252 104', role: 'img',
    'aria-label': edges.map(e => nameOf(e.from.id) + '与' + nameOf(e.to.id) + (e.linked ? '已连' : '待连')).join('，'),
  });
  const defs = svgPart(chart, 'defs', {});
  const prefix = 'insight-loop-' + (theme.targetMindId ?? 'current');
  // A thread meets the outside of the lens, leaving the glass pupil clear.
  const mask = svgPart(defs, 'mask', { id: prefix + '-ports', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 252, height: 95 });
  svgPart(mask, 'rect', { width: 252, height: 95, fill: 'white' });
  for (const p of points) svgPart(mask, 'circle', { cx: p.x, cy: p.y, r: p.selected ? 14.5 : 9.5, fill: 'black' });
  if (count === edges.length) {
    const sheen = svgPart(defs, 'linearGradient', { id: prefix + '-film', x2: '.25', y2: '1' });
    svgPart(sheen, 'stop', { offset: '0', 'stop-color': '#aad9e6', 'stop-opacity': '.13' });
    svgPart(sheen, 'stop', { offset: '1', 'stop-color': '#94cbd9', 'stop-opacity': '0' });
    const outline = edges.map(e => e.segment).join(' ');
    svgPart(chart, 'path', { d: `M${points[0].x} ${points[0].y} ${outline}Z`, fill: `url(#${prefix}-film)` });
  }
  const threads = svgPart(chart, 'g', { mask: `url(#${prefix}-ports)` });
  edges.forEach(({ from, to, d, linked }, i) => {
    const id = prefix + '-fibre-' + i;
    const gradient = svgPart(defs, 'linearGradient', {
      id, gradientUnits: 'userSpaceOnUse', x1: from.x, y1: from.y, x2: to.x, y2: to.y,
    });
    svgPart(gradient, 'stop', { offset: '0', 'data-tier': from.tier, class: 'insight__tint' });
    svgPart(gradient, 'stop', { offset: '.46', 'stop-color': '#d8eef2' });
    svgPart(gradient, 'stop', { offset: '1', 'data-tier': to.tier, class: 'insight__tint' });
    const ink = `url(#${id})`;
    if (linked) svgPart(threads, 'path', { d, class: 'insight__fibre', stroke: ink });
    else svgPart(threads, 'path', { d, class: 'insight__etch', transform: 'translate(0 .85)' });
    svgPart(threads, 'path', { d, class: 'insight__edge' + (linked ? ' is-linked' : ''), stroke: ink });
    if (linked && previousWeb && !hasLink(previousWeb, from.id, to.id) && !L.reducedMotion) {
      svgPart(threads, 'path', { d, pathLength: 100, class: 'insight__new-link' });
    }
  });
  points.forEach((p, i) => {
    const star = svgPart(chart, 'g', { 'data-tier': p.tier });
    const radius = p.selected ? 12.6 : 8.6;
    if (p.lit) {
      // The shared print's glass body occupies 40 of its 128 logical pixels.
      const size = (p.selected ? 10.2 : 7.2) * 128 / 20;
      svgPart(star, 'image', { x: p.x - size / 2, y: p.y - size / 2, width: size, height: size, href: starPrint(p.id) });
    }
    svgPart(star, 'circle', { cx: p.x, cy: p.y, r: radius, class: 'insight__rim' + (p.lit ? ' is-lit' : '') });
    if (p.selected) {
      svgPart(star, 'circle', { cx: p.x, cy: p.y, r: 15.7, pathLength: 100, class: 'insight__lock',
        transform: `rotate(-58 ${p.x} ${p.y})` });
    }
    const end = i === 0 || i === points.length - 1;
    svgPart(star, 'text', { x: p.x, y: end ? p.y + 32 : p.y - 20,
      'text-anchor': 'middle', class: p.selected ? 'is-current' : '' }).textContent = nameOf(p.id);
  });
  if (clue && !showResult) {
    const note = element('div', '', 'insight__clue');
    if (clue.title) {
      const charge = element('div', clue.title, 'insight__charge');
      charge.append(element('small', clue.charge));
      note.append(charge);
    }
    note.append(element('p', clue.text));
    section.append(note);
  }
  return section;
}

function memoryRecord(memories, title = '相处手记') {
  const section = element('section', '', 'insight__memory');
  const latest = memories.at(-1);
  if (!latest) {
    section.classList.add('insight__memory--empty');
    section.innerHTML = L.Icons.forItem({ iconId: 'camera' });
    section.append(sectionTitle(title, '尚无记录'));
    return section;
  }
  const mark = element('div', '', 'insight__film');
  mark.setAttribute('aria-hidden', 'true');
  const photo = latest.photo ? new Image() : L.ConsoleMap?.roomPhoto(latest.room);
  if (latest.photo) { photo.alt = ''; photo.decoding = 'async'; photo.src = latest.photo; }
  if (photo) mark.append(photo);
  else mark.innerHTML = L.Icons.ui('door');
  const copy = element('div', '', 'insight__memory-copy');
  copy.append(sectionTitle(title));
  const placeOf = s => s.outing
    ? [DESTINATIONS[s.outing.dest], OUTING_MODES[s.outing.mode]].filter(Boolean).join(' · ')
    : roomNames[s.room];
  const sourceOf = s => {
    if (s.source && !game.stamp) return s.source;
    const time = s.slice && (game.stamp ?? seasonStamp)(s.slice);
    const where = s.source?.replace(/^\d{2}\s+/, '') || placeOf(s);
    return [time, where].filter(Boolean).join(' · ');
  };
  copy.append(element('p', sourceOf(latest), 'insight__stamp'));
  section.append(mark, copy);
  section.append(element('blockquote', latest.quote, 'insight__quote'));
  if (memories.length > 1) {
    const more = control('更早 ' + (memories.length - 1) + ' 篇', 'memories', 'insight-memories');
    more.setAttribute('aria-label', '更早的手记 · ' + (memories.length - 1) + ' 篇');
    copy.append(more);
    const list = element('div', '', 'insight__older');
    list.id = 'insight-memories';
    list.hidden = !openPanels.has('memories');
    for (const s of memories.slice(0, -1).reverse()) {
      list.append(element('p', sourceOf(s), 'insight__stamp'), element('blockquote', s.quote, 'insight__quote'));
    }
    section.append(list);
  }
  return section;
}

function locateCompanion(list, row) {
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  row?.setAttribute('aria-pressed', 'true');
  selectedSat = row?.dataset.sat ?? null;
  list.querySelector('.insight__memory')?.remove();
  if (!selectedSat) return;
  const state = game.get();
  const sat = state.topology?.satellites.find(s => s.id === selectedSat);
  const edge = sat?.attachment.kind === 'edge' && state.web.links.find(link => link.id === sat.attachment.edgeId);
  const slice = sat?.originSlice ?? edge?.bornSlice;
  const memory = slice && state.snapshots.find(m => m.slice === slice);
  if (memory) {
    const detail = memoryRecord([memory], '当季留影');
    if (sat.evidenceTurn && (memory.replay || memory.replaySummary)) {
      const show = element('button', '查看第 ' + sat.evidenceTurn + ' 轮原话');
      show.type = 'button';
      show.addEventListener('click', async () => {
        show.disabled = true;
        try {
          const line = await game.evidence(memory, sat);
          if (!detail.isConnected || selectedSat !== sat.id || game.get() !== state) return;
          if (line) {
            detail.querySelector('.insight__quote').textContent = line;
            detail.querySelector('.insight__section-title').textContent = '第 ' + sat.evidenceTurn + ' 轮原话';
          }
          show.remove();
        } catch {
          show.textContent = '重新读取原话';
        } finally {
          show.disabled = false;
        }
      });
      detail.append(show);
    }
    const parent = row.closest('li') ?? row.closest('.insight__trace-index');
    if (parent?.matches('li')) parent.append(detail);
    else parent?.after(detail);
  }
}

function companionGroup(group) {
  const { kind, title, stars } = group;
  const section = element('section', '', 'insight__sat-group');
  section.dataset.kind = kind;
  const heading = sectionTitle(title);
  const slice = stars[0]?.bornSlice;
  const sharedSlice = kind === 'ambient' && stars.length > 1 && Number.isFinite(slice) && stars.every(s => s.bornSlice === slice);
  if (!game.get().readings) heading.append(element('small', (sharedSlice ? seasonStamp(slice) + '　·　' : '') + pad(stars.length)));
  section.append(heading);
  if (!stars.length) {
    section.append(element('p', '尚未观测到' + title, 'insight__vacant'));
    return section;
  }
  const list = element('ul', '', 'insight__sat-list');
  stars.forEach(sat => {
    const item = element('li');
    const button = element('button', '', 'insight__sat-row');
    button.type = 'button';
    button.dataset.sat = sat.id;
    button.setAttribute('aria-pressed', 'false');
    const names = element('span', '', 'insight__sat-word');
    const kindDef = definitions.get(sat.targetKnowledgeId);
    names.append(element('span', sat.zh, 'insight__sat-name'));
    const en = kind === 'ambient' ? sat.en : kindDef?.en;
    if (en && en !== sat.zh) {
      const english = element('span', en, 'insight__sat-en');
      english.lang = 'en';
      names.append(english);
    }
    button.append(names);
    if (kind === 'ambient' && !sharedSlice && Number.isFinite(sat.bornSlice)) {
      const time = element('span', '', 'insight__sat-meta');
      time.textContent = (game.stamp ?? seasonStamp)(sat.bornSlice);
      button.append(time);
    } else if (kind === 'bridge') {
      button.append(element('span',sat.peer,'insight__sat-meta'));
    } else if (kind === 'seed') {
      const rooms = (sat.triggerRooms || []).map(id => roomNames[id]).filter(Boolean);
      button.append(element('span', rooms.length ? '可在' + rooms.join('、') + '培育' : '可萌发为知识', 'insight__sat-meta'));
    }
    item.append(button);
    list.append(item);
  });
  section.append(list);
  return section;
}

function companionSheet(node, ambient, seeds, scroll, previousName) {
  const bridges = game.get().bridges?.get(node.id);
  const groups = bridges ? [{kind:'ambient',title:'附于此星',stars:ambient},{kind:'bridge',title:'连接伴星',stars:bridges}] :
    [{kind:'ambient',title:'氛围伴星',stars:ambient},{kind:'seed',title:'种子伴星',stars:seeds}];
  const head = element('header', '', 'insight__companion-head');
  const back = element('button', '', 'insight__return');
  back.type = 'button'; back.dataset.page = 'overview';
  back.setAttribute('aria-label', '返回' + node.zh + '概念详情');
  back.innerHTML = L.Icons.ui('back');
  back.append(element('span', node.zh), element('small', node.en));
  const heading = element('div', '', 'insight__sheet-title');
  const title = element('h3', '伴星观测');
  heading.append(title);
  if (!bridges) heading.append(element('small',pad(ambient.length + seeds.length) + ' 颗'));
  const canvas = element('canvas', '', 'insight__cluster-view');
  canvas.width = 688;
  canvas.height = 394;
  canvas.setAttribute('aria-hidden', 'true');
  head.append(back, heading, canvas);
  const list = element('div', '', 'insight__sat-register');
  const index = element('section', '', 'insight__trace-index');
  const words = element('div', '', 'insight__trace-words');
  index.append(element('h4', '词片'), words);
  list.append(index);
  if (groups.some(g => g.stars.length)) {
    for (const group of groups) list.append(companionGroup(group));
  } else {
    list.append(element('p', '这颗主星还没有伴星。', 'insight__orbit-empty'));
  }
  list.addEventListener('click', e => {
    const row = e.target.closest('[data-sat]');
    if (row) locateCompanion(list, row);
  });
  scroll.append(list);
  L.Web.inspectCompanions(canvas, node.id, () => selectedSat, traces => {
    const active = words.contains(document.activeElement) ? document.activeElement.dataset.sat : null;
    index.hidden = traces.length === 0;
    words.replaceChildren(...traces.map(s => {
      const button = element('button', '', 'insight__trace');
      button.type = 'button';
      button.dataset.sat = s.id;
      button.setAttribute('aria-pressed', 'false');
      button.append(element('span', s.zh, 'insight__sat-name'));
      return button;
    }));
    const rows = [...list.querySelectorAll('[data-sat]')];
    const chosen = rows.find(row => row.dataset.sat === selectedSat)
      || rows.find(row => previousName && row.querySelector('.insight__sat-name').textContent === previousName)
      || list.querySelector('.insight__sat-row') || rows[0];
    locateCompanion(list, chosen);
    if (active) (rows.find(row => row.dataset.sat === active) || chosen)?.focus({ preventScroll: true });
  });
  return head;
}

function themesFor(node, state) {
  return (state.themes ?? THEMES).filter(theme => theme.targetMindId === node.id || theme.loopNodeIds.includes(node.id));
}

function threadMarker(node, edge, waiting) {
  const other = edge.from === node.id ? edge.to : edge.from;
  const marker = element('button', '', 'insight__thread');
  marker.type = 'button';
  marker.dataset.edgeDetail = edge.id;
  marker.dataset.tier = definitions.get(other)?.tier ?? node.tier;
  if (waiting) marker.dataset.pendingEdge = edge.id;
  marker.setAttribute('aria-pressed', String(edge.id === selectedEdge));

  const star = element('span', '', 'insight__thread-star');
  const print = new Image();
  print.alt = '';
  print.src = starPrint(other);
  star.append(print);
  marker.append(star, element('span', nameOf(other)));
  const caption = waiting ? '待印证' : edge.bridgeZh;
  if (caption) marker.append(element('small', caption));
  return marker;
}

function threadDetail(edge, state, waiting) {
  if (waiting) {
    if (!linkActions?.canEditLinks()) return;
    const release = element('button', '松开虚线', 'insight__control');
    release.type = 'button';
    release.dataset.withdrawLink = edge.id;
    release.addEventListener('click', () => linkActions.withdraw(edge));
    return release;
  }
  const memory = edge.memoryId && state.snapshots.find(m => m.id === edge.memoryId);
  if (memory) return memoryRecord([memory], '连线当季留影');
}

function threadList(node, state, guide) {
  const list = element('section', '', 'insight__threads');
  const touches = e => e.from === node.id || e.to === node.id;
  const pending = (state.web.pendingLinks ?? []).filter(touches);
  const live = state.web.links.filter(e => !e.broken && touches(e))
    .sort((a, b) => (b.bornSlice ?? 0) - (a.bornSlice ?? 0));
  const edges = [...pending, ...live];
  const count = pending.length ? live.length + ' 已连接 · ' + pending.length + ' 待印证' : String(live.length);
  const heading = sectionTitle('相连概念', edges.length ? count : '尚未连线');
  if (guide) {
    const row = element('div', '', 'insight__thread-head');
    row.append(heading, guide);
    list.append(row);
  } else list.append(heading);

  // Each path fans out from the inspected star. Its neighbours need not be linked to one another.
  const perRow = 3;
  for (let i = 0; i < edges.length; i += perRow) {
    const group = edges.slice(i, i + perRow);
    const row = element('div', '', 'insight__thread-row');
    const branches = svgPart(row, 'svg', {
      viewBox: '0 0 300 34', preserveAspectRatio: 'none', 'aria-hidden': 'true',
    });
    let detail;
    group.forEach((edge, index) => {
      const waiting = i + index < pending.length;
      const x = (index + .5) * 300 / group.length;
      const path = svgPart(branches, 'path', {
        d: 'M150 4 C150 15 ' + x + ' 8 ' + x + ' 34',
        class: waiting ? 'is-pending' : 'is-linked',
      });
      row.append(threadMarker(node, edge, waiting));
      if (edge.id === selectedEdge) {
        path.classList.add('is-selected');
        detail = threadDetail(edge, state, waiting);
      }
    });
    svgPart(branches, 'circle', { cx: 150, cy: 4, r: 2.5 });
    list.append(row);
    if (detail) list.append(detail);
  }
  return list;
}

function overview(node, state, { previousWeb, target, guide }) {
  const web = state.web;
  const themes = themesFor(node, state);
  const memories = state.snapshots.filter(s => s.nodeId === node.id);

  const log = element('div', '', 'insight__log');
  const lutie = document.querySelector('#stage').dataset.webPerspective === 'lutie';
  const loads = (state.topology?.unresolvedLoads ?? []).filter(l => l.anchorNodeId === node.id && l.source !== 'waning_knot');
  const reading = state.readings?.get(node.id);
  // During the ebb the status takes the texture's place in the header.
  const lutieHint = target ? reading?.texture.label : null;
  const hint = loads[0]?.reliefHint ?? (lutie ? lutieHint : reading?.yumaNote ?? node.yumaHint);
  if (hint) {
    const note = element('p', '', 'console-note insight__hint');
    note.innerHTML = L.Icons.sense('ether');
    note.append(element('span', hint));
    log.append(note);
  }
  if (loads.length) {
    const details=element('details','','insight__concerns');
    details.append(element('summary',loads.map(l=>l.label).join(' · ')));
    for (const load of loads) {
      details.append(element('p','底压权重 '+load.weight+(load===loads[0]?'':'　'+load.reliefHint)));
    }
    log.append(details);
  }
  const evidence = element('div', '', 'insight__evidence');
  // One plate on the overview. Other observed circuits stay in the same instrument's guide.
  for (const theme of state.themes ? themes.slice(0, 1) : themes) evidence.append(loopRecord(theme, web, node, previousWeb));
  if (state.readings) evidence.prepend(threadList(node, state, target && guide));
  else if (!themes.length) {
    const links = web.links.filter(l => !l.broken && (l.from === node.id || l.to === node.id));
    const related = links.map(l => nameOf(l.from === node.id ? l.to : l.from));
    const linksSection = element('section', '', 'insight__links');
    linksSection.append(sectionTitle('相连概念', state.readings ? '' : String(related.length)),
      element('p', related.join(' · ') || '尚未连线', 'insight__clue'));
    evidence.append(linksSection);
  }
  if (reading?.role === 'fruit' && reading.parentIds.length) {
    const section = element('section','','insight__links');
    section.append(sectionTitle('心智果实的亲星'),element('p',reading.parentIds.map(nameOf).join(' · '),'insight__clue'));
    evidence.prepend(section);
  }
  if (listenBud) for (const bud of state.topology.buds) {
    if (bud.status!=='pending' || !bud.parentIds.includes(node.id)) continue;
    const section=element('section','','insight__links');
    section.append(sectionTitle(bud.fruitId ? '心智果实 · 酝酿中' : '闭环晶蕾'));
    const word=element(bud.available ? 'button':'p',bud.title+(bud.available ? ' · 倾听' : ' · 静候'),'insight__control');
    if (bud.available) {word.type='button';word.addEventListener('click',()=>listenBud(bud.id));}
    section.append(word,element('p',bud.parentIds.map(nameOf).join(' · '),'insight__clue'));
    evidence.prepend(section);
  }
  if (lutie) evidence.prepend(memoryRecord(memories)); else evidence.append(memoryRecord(memories));
  log.append(evidence);

  return log;
}

function guidePage(state, node) {
  const web = state.web;
  const guide = element('section', '', 'insight__guide');
  guide.id = 'insight-guide';
  if (state.themes) {
    guide.append(sectionTitle('连线指南'),
      element('p', '循着一条亮线，可以找到与它相连的概念。线上的伴星由两端共有。'),
      sectionTitle(node.zh + '的闭环线索'));
    const themes = themesFor(node, state);
    for (const theme of themes) {
      const names = theme.loopNodeIds.map(nameOf);
      guide.append(element('p', [...names, names[0]].join(' → '), 'insight__guide-clue'));
    }
    if (!themes.length) guide.append(element('p', '这颗星周围还没有闭合的路径。'));
    return guide;
  }
  guide.append(sectionTitle('连线指南'),
    element('p', '从一颗亮星拖向另一颗，每牵起一条新连线，就会熄去一枚灵感。'),
    element('p', '在两颗星上依次按 Enter 即可连线，按 I 可查阅星点。'),
    sectionTitle('闭环线索'));
  for (const theme of THEMES) {
    const clue = themeClue(theme, web);
    guide.append(element('p', [clue.title, clue.charge, clue.text].filter(Boolean).join('　'), 'insight__guide-clue'));
  }
  return guide;
}

function drawCard(state, switching = false) {
  const node = definitions.get(currentId), web = state.web;
  const open = !!node && web.litNodes.includes(currentId);
  // The shared wing takes its last rendered page with it on the way out.
  card.hidden = !open && !card.classList.contains('web-insight--winged');
  card.inert = !open;
  document.querySelector('#stage').dataset.webFocus = open ? 'open' : '';
  if (!open) { L.Web.inspectCompanions(null); return; }
  if (selectedEdge && ![...web.links,...(web.pendingLinks ?? [])].some(e=>e.id===selectedEdge && !e.broken)) {
    selectedEdge=null;
    L.Web.traceEdge(null);
  }
  const previousId = card.dataset.node;
  const sameNode = previousId === node.id;
  if (sameNode && !switching && lastWeb === web && lastMemories === state.snapshots && lastTopology === state.topology) return;
  const active = document.activeElement;
  const focusKey = active?.dataset.toggle || active?.dataset.page;
  const focusSat = active?.dataset.sat;
  if (!sameNode) {
    page = 'overview'; guideFrom = 'overview'; selectedSat = null;
    openPanels.clear(); scrollPositions.clear();
  }
  const scrollTop = switching ? scrollPositions.get(page) || 0
    : sameNode ? record.querySelector('.insight__scroll')?.scrollTop || 0 : 0;
  const previousWeb = sameNode ? lastWeb : null;
  lastWeb = web;
  lastMemories = state.snapshots;
  lastTopology = state.topology;
  card.dataset.node = node.id;
  card.dataset.tier = node.tier;
  card.dataset.page = page;
  const ambient = web.ambientSats.filter(s => !s.lost && s.hostId === node.id)
    .sort((a, b) => (a.bornSlice ?? Infinity) - (b.bornSlice ?? Infinity));
  const seeds = web.seedSats.filter(s => !s.promoted && s.hostId === node.id);
  const reading = state.readings?.get(node.id);
  const shield = reading?.halo ?? shieldOf(web, node.id);
  const scroll = element('div', '', 'insight__scroll');
  scroll.id = 'insight-sheet';
  const action = control(state.themes && page === 'guide' ? '返回观测' : '连线指南', 'guide', scroll.id);
  action.setAttribute('aria-expanded', String(page === 'guide'));
  const tide = state.topology;
  const view = tide?.waning;
  const target = view?.targets.find(t => t.id === node.id);
  let head;
  if (page === 'companions') {
    const previousName = sameNode && record.querySelector('[aria-pressed="true"] .insight__sat-name')?.textContent;
    head = companionSheet(node, ambient, seeds, scroll, previousName);
  } else {
    L.Web.inspectCompanions(null);
    head = header(node, pad(web.litNodes.indexOf(node.id) + 1), shield, ambient, state.bridges?.get(node.id) ?? seeds, reading);
    if (page === 'guide') scroll.append(guidePage(state, node));
    else {
      head.append(readings(shield, ambient.length + seeds.length, reading, target));
      scroll.append(overview(node, state, { previousWeb, target, guide: action }));
    }
  }
  const footer = element('footer', '', 'insight__foot');
  const hint = page === 'companions' ? '点选名称可定位' : state.readings ? '拖动空白处可移动视野' : '拖动亮星可连线';
  const protectedHere = tide?.decay?.protectedId === node.id;
  const hit = tide?.decay?.hitNodeIds.includes(node.id);
  if (target && page==='overview') {
    const status=tideStatus(view,target);
    const index = head.querySelector('.insight__index');
    index.textContent = target.knot ? (target.anchored ? '已立锚 · 心结未解' : '心结未解') : status;
    if (target.knot) head.querySelector('.insight__quadrant').textContent = status;
    index.classList.toggle('is-knot', target.knot);
    index.classList.toggle('is-frozen', target.frozen && !target.knot);
    footer.classList.add('insight__tide');
    footer.append(element('p',tideTip(view,target)));
    if (view.canAct && target.anchored && !target.guarded) {
      const stay=element('button',view.guardUsed?'续护 · 0/1':target.frozen?'唤醒并护住':'续护 · 1/1','insight__guard');
      stay.insertAdjacentHTML('afterbegin', L.Icons.ui('shield'));
      stay.type='button';
      stay.disabled=view.guardUsed;
      stay.dataset.review=node.id;
      stay.onclick=async()=>{
        stay.disabled=true;
        try { await L.Waning.guard(node.id); }
        finally { stay.disabled=!!L.Waning.get()?.guardUsed; }
      };
      footer.append(stay);
    }
    if (view.canAct && (!target.anchored || target.knot)) {
      const carry=element('button',target.knot?'直面':'带去水边','insight__guard');
      carry.insertAdjacentHTML('beforeend', L.Icons.ui('next'));
      carry.type='button';
      carry.dataset.thought=node.id;
      carry.onclick=()=>L.Waning.carry(node.id);
      footer.append(carry);
    }
  } else if (!view && reviewNode && (state.reviewed === node.id || protectedHere || hit) && page === 'overview') {
    const threatened = state.reviewed === node.id ? '已温习 · 暖意留存' : tide.decay.extinguishedNodeIds.includes(node.id) ? '潮至将熄' :
      tide.decay.resetInstinctIds.includes(node.id) ? '潮至回幼' : '结霜预告';
    const protection = tide.decay?.automatic ? '空过将用保护' : '已蓄一次保护';
    footer.append(element('small', protectedHere && !tide.decay.extinguishedNodeIds.includes(node.id) ? protection : threatened));
    if (hit && tide.reviewAvailable && state.reviewed !== node.id) {
      const stay = element('button','驻留温习','insight__disclose');
      stay.type = 'button'; stay.dataset.review = node.id;
      stay.addEventListener('click', async () => {
        stay.disabled = true;
        stay.textContent = '温习中…';
        try { await reviewNode(node.id); }
        finally { stay.disabled = false; stay.textContent = '驻留温习'; }
      });
      footer.append(stay);
    } else footer.append(action);
  } else footer.append(element('small', hint), action);
  sheetObserver.disconnect();
  record.replaceChildren(head, scroll, footer);
  scroll.addEventListener('scroll', () => updateScrollEdges(scroll), { passive: true });
  sheetObserver.observe(scroll);
  sheetObserver.observe(scroll.firstElementChild);
  if (switching || (previousId && !sameNode)) (switching ? scroll : head).classList.add('insight__enter');
  scroll.scrollTop = scrollTop;
  if (sameNode && !switching) {
    if (active?.dataset.edgeDetail) {
      record.querySelector('[data-edge-detail="'+CSS.escape(active.dataset.edgeDetail)+'"]')?.focus({preventScroll:true});
    } else if (focusSat) {
      const row = record.querySelector('[data-sat="' + CSS.escape(focusSat) + '"]');
      (row || record.querySelector('[aria-pressed="true"]') || record.querySelector('[data-page="overview"]'))?.focus({ preventScroll: true });
    } else if (focusKey) {
      record.querySelector('[data-toggle="' + CSS.escape(focusKey) + '"], [data-page="' + CSS.escape(focusKey) + '"]')?.focus({ preventScroll: true });
    }
  }
}

function turnPage(next) {
  const from = page;
  scrollPositions.set(from, record.querySelector('.insight__scroll').scrollTop);
  if (next === 'guide') guideFrom = from;
  page = next;
  if (selectedEdge) {
    selectedEdge=null;
    L.Web.traceEdge(null);
  }
  drawCard(game.get(), true);
  const target = from === 'guide' || next === 'guide' ? '[data-toggle="guide"]'
    : next === 'overview' ? '[data-page="companions"]' : '[data-page="overview"]';
  record.querySelector(target)?.focus({ preventScroll: true });
}

function togglePanel(button) {
  const key = button.dataset.toggle;
  if (key === 'guide') { turnPage(page === 'guide' ? guideFrom : 'guide'); return; }
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  const opening = panel.hidden;
  if (opening) openPanels.add(key);
  else openPanels.delete(key);
  panel.hidden = !opening;
  button.setAttribute('aria-expanded', String(opening));
  if (opening) panel.closest('.insight__memory')?.scrollIntoView({ block: 'nearest' });
}

function render() {
  if (!mounted) return;
  const state = game.get();
  definitions.clear();
  for (const node of nodeCatalogue) definitions.set(node.id,node);
  if (state.readings && lastWeb !== state.web) starPrints.clear();
  const bud = readyBud(state.web);
  notice.hidden = !bud || !['brief', 'choose'].includes(state.phase);
  notice.textContent = notice.hidden ? '' : `❖ 奇点就绪 · ${bud.title}　选房相处时将触发。`;
  drawCard(state);
}

function focus(id) {
  if (currentId !== id) selectedEdge = null;
  currentId = id;
  if (!mounted) return;
  drawCard(game.get());
  if (!id) {
    delete card.dataset.node;
    openPanels.clear();
  }
}

function selectEdge(id) {
  page='overview';
  selectedEdge=id;
  L.Web.traceEdge(id);
  lastWeb=null;
  drawCard(game.get());
  const selected = record.querySelector('.insight__thread[aria-pressed="true"]');
  const detail = selected?.closest('.insight__thread-row').nextElementSibling;
  if (detail?.matches('.insight__memory, [data-withdraw-link]')) {
    detail.scrollIntoView({block:'nearest'});
  }
  selected?.scrollIntoView({block:'nearest'});
}
function notify(message) {
  if (message) L.Feedback?.banner('web', 'cognition', message);
}

function init(webEl) {
  if (mounted) return;
  mounted = true;
  const stage = document.querySelector('#stage');
  if (game.get().readings) {
    const group = element('div','','web-perspective');
    group.setAttribute('role','group'); group.setAttribute('aria-label','星图视角');
    const buttons = ['yuma','lutie'].map(id => {
      const button = element('button',id.toUpperCase());
      button.type='button'; button.dataset.perspective=id;
      button.addEventListener('click',()=>selectPerspective(id));
      group.append(button);return button;
    });
    function selectPerspective(id) {
      stage.dataset.webPerspective=id;
      for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.perspective===id));
      if(card) drawCard(game.get(),true);
    }
    selectPerspective('yuma'); webEl.querySelector('.web__status')?.prepend(group);
    if (!group.isConnected) webEl.append(group);
  }
  card = element('aside', '', 'w web-insight');
  card.setAttribute('aria-label', '概念推导卡');
  dismiss = element('button', '', 'insight__dismiss');
  dismiss.type = 'button';
  dismiss.setAttribute('aria-label', '收起推导卡');
  dismiss.addEventListener('click', () => {
    const node = currentId && webEl.querySelector(`[data-concept="${CSS.escape(currentId)}"]`);
    L.Web.focus(null);
    node?.focus({ preventScroll: true });
  });
  record = element('div', '', 'insight__record');
  card.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    if (page === 'guide') turnPage(guideFrom);
    else if (page === 'companions') turnPage('overview');
    else dismiss.click();
  });
  record.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button?.dataset.edgeDetail) selectEdge(button.dataset.edgeDetail === selectedEdge ? null : button.dataset.edgeDetail);
    else if (button?.dataset.page) turnPage(button.dataset.page);
    else if (button?.dataset.toggle) togglePanel(button);
  });
  card.append(dismiss, record);
  card.hidden = true;
  webEl.append(card);

  notice = element('p', '', 'singularity-notice');
  notice.setAttribute('role', 'status');
  document.querySelector('#airNote').after(notice);
  document.querySelector('#stage').addEventListener('keydown', e => {
    if (!webEl.contains(e.target) || e.key.toLowerCase() !== 'i' || e.altKey || e.metaKey || e.ctrlKey) return;
    const node = e.target.closest('.web__node[data-state="lit"]');
    if (node) {
      e.preventDefault();
      L.Web.focus(node.dataset.concept);
      dismiss.focus({ preventScroll: true });
    }
  });
  game.subscribe(render);
  render();
}

/** Mount the concept card inside the Console's shared 3D Right Wing shell. */
function attach(slot) {
  if (!slot || !card) return;
  card.classList.add('web-insight--winged');
  slot.append(card);
}

let reviewNode, listenBud, nodeCatalogue, linkActions;
export function installInspector(source, nodes, review, listen, actions) {
  linkActions = actions;
  reviewNode = review; listenBud = listen;
  nodeCatalogue = nodes;
  game = source;
  for (const node of nodes) definitions.set(node.id,node);
  L.WebInspector = { init, attach, focus, selectEdge, notify, render };
}
