import { game } from './runtime/browser/run.js';
import { NODES, TIERS, QUADRANTS } from './runtime/game/catalog.js';
import { THEMES, readyBud, shieldOf } from './runtime/game/web-engine.js';
import { DESTINATIONS, OUTING_MODES } from './runtime/game/outings.js';

const L = window.Lutie;
const definitions = new Map(NODES.map(node => [node.id, node]));
const roomNames = { pool: '亲水台', office: '观察室', living: '客厅', dining: '餐厨', support: '培育区' };
const nameOf = id => definitions.get(id)?.zh ?? id;
const pad = n => String(n).padStart(2, '0');
let currentId = null;
let mounted = false;
let card, record, helpButton, helpBody, clues, budget, toast, notice;
let notificationTimer;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function themeClue(theme, web) {
  const bud = web.starBuds.find(b => b.targetMindId === theme.targetMindId);
  if (bud?.hatched) return web.extinguishedNodes.includes(theme.targetMindId)
    ? `${nameOf(theme.targetMindId)}曾经觉醒，如今已熄灭。` : `${nameOf(theme.targetMindId)}已经觉醒。`;
  const missing = theme.loopNodeIds.filter(id => web.extinguishedNodes.includes(id));
  if (missing.length) return `${missing.map(nameOf).join('、')}已熄灭，${bud ? '这颗星蕾停止充能。' : '这一圈连线已经断开。'}`;
  if (bud && bud.charge >= bud.required) return `${bud.title} · 奇点已就绪，下次相处时观察。`;
  const places = theme.rooms.map(room => roomNames[room] ?? room).join('、');
  if (bud) return `${bud.title}　${bud.charge} / ${bud.required}。在${places}相处可继续充能。`;
  return `${theme.loopNodeIds.map(nameOf).join(' → ')} → ${nameOf(theme.loopNodeIds[0])}`;
}

function section(title, texts) {
  const box = element('section');
  box.append(element('h4', title));
  for (const text of texts) box.append(element('p', text));
  return box;
}

function drawCard(state) {
  const node = definitions.get(currentId);
  const web = state.web;
  card.hidden = !node || !web.litNodes.includes(currentId);
  const stageEl = document.querySelector('#stage');
  if (stageEl) stageEl.dataset.webFocus = card.hidden ? '' : 'open';
  if (card.hidden) return;
  const ambient = web.ambientSats.filter(s => !s.lost && s.hostId === node.id);
  const seeds = web.seedSats.filter(s => !s.promoted && s.hostId === node.id);
  const themes = THEMES.filter(t => t.loopNodeIds.includes(node.id) || t.targetMindId === node.id);
  const memories = state.snapshots.filter(s => s.nodeId === node.id);
  const number = pad(web.litNodes.indexOf(node.id) + 1);
  card.dataset.node = node.id;
  card.dataset.tier = node.tier;
  const heading = element('h3', node.zh);
  heading.append(element('small', node.en));

  const stats = element('div', '', 'insight__stats');
  const shieldBox = element('div', '', 'insight__stat');
  shieldBox.innerHTML = `<span class="insight__stat-label">抗抹除护盾</span><b>${shieldOf(web, node.id)}</b>`;
  const satBox = element('div', '', 'insight__stat');
  satBox.innerHTML = `<span class="insight__stat-label">伴星节点</span><b>${ambient.length + seeds.length}</b><em>氛围 ${ambient.length} · 种子 ${seeds.length}</em>`;
  stats.append(shieldBox, satBox);

  record.replaceChildren(
    element('p', `YUMA 推导 · ${number} / ${TIERS[node.tier].zh}`, 'insight__index'),
    heading,
    element('p', QUADRANTS[node.quadrant], 'insight__quadrant'),
    element('p', node.yumaHint, 'insight__hint'),
    stats,
  );
  if (ambient.length) record.append(section('氛围伴星', [ambient.map(s => s.zh).join(' · ')]));
  if (seeds.length) record.append(section('种子伴星', [seeds.map(s => `◎ ${s.zh}`).join('　')]));
  if (themes.length) record.append(section('闭环推导线索', themes.map(theme => themeClue(theme, web))));
  const snapshots = [...memories].reverse().map(s => {
    const place = s.outing ? [DESTINATIONS[s.outing.dest], OUTING_MODES[s.outing.mode]].filter(Boolean).join(' · ') : roomNames[s.room];
    return `切面 ${pad(s.slice)}${place ? ' · ' + place : ''}　「${s.quote}」`;
  });
  record.append(section('快照记忆', snapshots.length ? snapshots : ['尚未留下与这颗星有关的台词。']));
}

function render() {
  if (!mounted) return;
  const state = game.get();
  budget.textContent = String(state.inspiration);
  budget.parentElement.classList.toggle('is-empty', !state.inspiration);
  const bud = readyBud(state.web);
  notice.hidden = !bud || !['brief', 'choose'].includes(state.phase);
  notice.textContent = notice.hidden ? '' : `❖ 奇点就绪 · ${bud.title}　选房相处时将触发。`;
  clues.replaceChildren(...THEMES.map(t => element('li', themeClue(t, state.web))));
  drawCard(state);
}

function toggleGuide(open) {
  helpButton.setAttribute('aria-expanded', String(open));
  helpBody.hidden = !open;
}

function focus(id) {
  currentId = id;
  if (!mounted) return;
  if (id) {
    toggleGuide(false);
    L.Console?.prepareWebWing?.();
  }
  drawCard(game.get());
  card.scrollTop = 0;
}

function notify(message) {
  if (!mounted) return;
  toast.textContent = message;
  toast.hidden = !message;
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

function init(webEl) {
  if (mounted) return;
  mounted = true;
  const meter = element('span', '', 'web-budget');
  budget = element('b');
  meter.append(budget, element('small', '连线灵感'));
  meter.setAttribute('aria-label', '本季剩余连线灵感');
  webEl.querySelector('.web__foot').append(meter);

  const help = element('div', '', 'w web-guide');
  helpButton = document.querySelector('#webViews button');
  helpButton.title = 'YUMA · 连线推导';
  helpBody = element('div', '', 'web-guide__body');
  helpBody.id = 'web-guide-clues';
  helpButton.setAttribute('aria-controls', helpBody.id);
  helpButton.addEventListener('click', () => toggleGuide(helpBody.hidden));
  toggleGuide(false);
  clues = element('ul');
  helpBody.append(element('p', '点击亮星查阅，或将焦点移至星点后按 I。拖向另一颗亮星即可连线；也可依次在两颗星上按 Enter。每条新连线消耗 1 灵感。'), clues);
  help.append(helpBody);

  card = element('aside', '', 'w web-insight');
  card.setAttribute('aria-label', 'YUMA 推导卡');
  const dismiss = element('button', '×', 'insight__dismiss');
  dismiss.type = 'button';
  dismiss.setAttribute('aria-label', '收起推导卡');
  dismiss.addEventListener('click', () => {
    const node = currentId && webEl.querySelector(`[data-concept="${CSS.escape(currentId)}"]`);
    L.Web.focus(null);
    node?.focus({ preventScroll: true });
  });
  record = element('div', '', 'insight__record');
  card.append(dismiss, record);
  card.hidden = true;
  toast = element('p', '', 'web-notice');
  toast.setAttribute('role', 'status');
  toast.hidden = true;
  webEl.append(help, card, toast);

  notice = element('p', '', 'singularity-notice');
  notice.setAttribute('role', 'status');
  document.querySelector('#airNote').after(notice);
  document.querySelector('#stage').addEventListener('keydown', e => {
    if (e.key === 'Escape' && !helpBody.hidden) {
      e.stopPropagation();
      toggleGuide(false);
      helpButton.focus({ preventScroll: true });
      return;
    }
    if (!webEl.contains(e.target) || e.key.toLowerCase() !== 'i' || e.altKey || e.metaKey || e.ctrlKey) return;
    const node = e.target.closest('.web__node[data-state="lit"]');
    if (node) { e.preventDefault(); L.Web.focus(node.dataset.concept); }
  });
  L.store.on('mode', (mode, previous) => {
    if (mode !== 'web' && previous === 'web') { focus(null); toggleGuide(false); toast.hidden = true; }
  }, true);
  game.subscribe(render);
  render();
}

/** Mount the concept card inside the Console's shared 3D Right Wing shell. */
function attach(slot) {
  if (!slot || !card) return;
  card.classList.add('web-insight--winged');
  slot.append(card);
}

L.WebInspector = { init, attach, focus, notify, render };
