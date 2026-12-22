import {coreCanvas, esc} from './ending-exhibit.js';

export function tideStatus(view,t) {
  if (!t) return '';
  if (view.pending===t.id) return '本场结束后生效';
  if (t.guarded) return '已护持 · 本潮安全';
  if (t.frozen) return view.canAct ? view.slice===42 ? '最后唤醒机会' : '已霜封 · 本季可唤醒' : '已霜封';
  if (!view.canAct && view.slice===42) return '终潮已过';
  if (t.risk<=1) return view.slice===42 || (!view.canAct && view.slice===41) ? '终潮将熄' : t.willFade ? '本潮将熄' : '结霜预警';
  return t.risk===2 ? '将受潮' : '本潮安稳';
}

export function tideTip(view,t) {
  if (view.pending === t.id) return '本场结束后生效。';
  if (!view.canAct && view.slice === 42) return '终潮已过。';
  if (t.frozen) return view.canAct
    ? '错过这次，'+t.name+'会在'+(view.slice===42?'终潮':'本潮')+'消散。'
    : '下一季可唤醒，逾期会随潮水消散。';
  if (t.knot) return t.anchored ? '续护只保本潮。直面时，可以挽留或解锚放生。' : '直面后挽留或释怀，心结的额外压力才会退去。';
  if (t.guarded) return '这颗星已经护住了。';
  if (!view.canAct) return '换季后可以重新选择。';
  if (t.anchored) return view.guardUsed?'本季已续护过一次。':'不占用本季相处的时间。';
  return '完成本场后立锚。';
}

function tideBadge(view, t) {
  if (t.frozen) return t.knot ? '霜封 · 心结' : view.slice === 42 ? '最后唤醒' : '已霜封';
  if (t.knot) return t.guarded ? '已护住 · 心结未解' : '心结 · 直面';
  if (t.guarded) return '已护住';
  if (t.risk <= 1) return view.slice === 42 ? '终潮将熄' : t.willFade ? '本潮将熄' : '结霜预警';
  return t.risk === 2 ? '将受潮' : '安稳';
}

function tideTone(t) {
  if (t.frozen) return 'is-frozen';
  if (t.knot) return 'is-knot';
  if (t.guarded) return 'is-guarded';
  if (t.risk <= 1) return 'is-danger';
  return t.risk === 2 ? 'is-warn' : 'is-calm';
}

export function tideMark(entry) {
  const strokes = entry.frozen
    ? '<path d="M10 1.8v16.4M2.9 5.9l14.2 8.2M2.9 14.1l14.2-8.2M7.8 3.5 10 5.7l2.2-2.2M7.8 16.5l2.2-2.2 2.2 2.2M3.2 8.6l3-.8-.8-3M14.6 15.2l-.8-3 3-.8M3.2 11.4l3 .8-.8 3M14.6 4.8l-.8 3 3 .8"/>'
    : '<path d="M10 2.3C8.6 5.1 4.4 8.1 4.4 11.8A5.6 5.6 0 0 0 15.6 11.8C15.6 8.1 11.4 5.1 10 2.3Z"/><path d="M2 14.5C1 10 18.6 6 18 10.9Q17.8 12.6 14 14"/><circle cx="7.3" cy="11.8" r="1.6" fill="currentColor" stroke="none"/>';
  return '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true">' + strokes + '</svg>';
}

const waterRoom = room => ['pool', 'wetdeck', 'office'].includes(room);
const canCarry = t => !t.anchored || t.knot;
const priority = (a, b) => Number(b.frozen) - Number(a.frozen) || Number(b.knot) - Number(a.knot) || a.risk - b.risk;

export function resolveTideTab(view, room, ui = {}) {
  if (ui.tab === 'guard' || ui.tab === 'thought') return ui.tab;
  if (ui.tab === 'relic' && view.items.length) return 'relic';
  if (ui.selectedItemId && view.items.some(i => i.itemId === ui.selectedItemId)) return 'relic';
  return !waterRoom(room) && view.targets.some(t => t.anchored) ? 'guard' : 'thought';
}

function readings(t) {
  return `护盾 ${t.shield}　伴星 ${t.attached}`;
}

function effectNote(view, t) {
  const effect = t.knot && !t.frozen && !t.anchored ? '带去水边，陪她一起面对。' : tideTip(view, t);
  const delta = t.changes.length ? `<span>护住后，${esc(t.changes.join('、'))}。</span>` : '';
  return `<p class="tide-effect">${esc(effect)}${delta}</p>`;
}

function selection(view, t, item, inRoom) {
  const title = item ? `${item.name} → ${t.name}` : t.name;
  const edit = inRoom ? `<button type="button" class="tide-link" data-map-action="open-tide" data-open-tab="${item ? 'relic' : 'thought'}">更换</button>` : '';
  return `<div class="tide-focus ${tideTone(t)}${item ? ' has-item' : ''}">
    <div class="tide-focus__head">
      <strong title="${esc(title)}">${esc(title)}</strong>
      <span>${readings(t)}</span>${edit}
      <button type="button" class="tide-focus__clear" data-tide-clear aria-label="取消选择">×</button>
    </div>
    ${effectNote(view, t)}
  </div>`;
}

function starIcon(t) {
  return `<span class="tide-star">${coreCanvas(t.id)}</span>`;
}

export function tideTray(view, selected, items, room, ui = {}) {
  const anchors = view.targets.filter(t => t.anchored).sort(priority);
  const possible = view.targets.filter(canCarry).sort(priority);
  const selectedItemId = ui.selectedItemId ?? window.Lutie.Rooms.selectedItem();
  const tab = resolveTideTab(view, room, ui);
  const short = tab === 'thought' && possible.length <= 3;
  const targets = new Map(view.targets.map(t => [t.id, t]));
  const relics = [...view.items].sort((a, b) => {
    const first = targets.get(a.nodeId);
    const second = targets.get(b.nodeId);
    return first && second ? priority(first, second) : Number(!!second) - Number(!!first);
  });

  function thoughtRow(t) {
    const on = !selectedItemId && selected?.id === t.id;
    const full = `${t.name} · ${tideStatus(view, t)} · ${readings(t)}`;
    const badge = !short && tideTone(t) === 'is-calm' ? '' : `<span class="tide-state">${tideBadge(view, t)}</span>`;
    const name = `<b>${esc(t.name)}</b>`;
    const label = short ? `<span class="tide-pair">${name}<small>${readings(t)}</small></span>` : name;
    return `<button type="button" class="tide-row ${tideTone(t)}${on ? ' is-on' : ''}" data-thought="${esc(t.id)}" aria-pressed="${on}" title="${esc(full)}">
      ${starIcon(t)}${label}${badge}
    </button>`;
  }

  function guardRow(t) {
    const disabled = view.guardUsed || t.guarded || !view.canAct;
    const action = t.guarded ? '已护住' : disabled ? '已用完' : t.frozen ? '唤醒' : '续护';
    const result = t.changes.length && !disabled ? `<small class="tide-cost">护住后，${esc(t.changes.join('、'))}。</small>` : '';
    if (anchors.length === 1) {
      const icons = window.Lutie.Icons;
      const lens = icons.reticle(coreCanvas(t.id), {seed: t.id, tone: t.knot ? 'amber' : 'cyan'});
      return `<div class="tide-anchor ${tideTone(t)}">
        <div class="tide-anchor__star">
          ${lens}
          <div class="tide-pair"><span class="tide-state">${tideStatus(view, t)}</span><b>${esc(t.name)}</b></div>
        </div>
        <div class="tide-anchor__readings">
          <span>${icons.ui('shield')}护盾 ${t.shield}</span>
          <span>${icons.ui('satellites')}伴星 ${t.attached}</span>
        </div>
        ${t.frozen || t.knot ? `<p class="tide-rule">${esc(tideTip(view, t))}</p>` : ''}
        ${result}
        <button type="button" class="cslot-cta" data-guard="${esc(t.id)}"${disabled ? ' disabled' : ''}>
          ${icons.ui('shield')}<span class="cslot-cta__label">${action} · ${esc(t.name)}</span>
        </button>
      </div>`;
    }
    const state = t.knot ? '心结未解' : t.guarded ? '' : tideBadge(view, t);
    return `<button type="button" class="tide-row tide-row--guard ${tideTone(t)}" data-guard="${esc(t.id)}"${disabled ? ' disabled' : ''}>
      ${starIcon(t)}
      <span class="tide-pair"><b>${esc(t.name)} <span class="tide-state">${state}</span></b><small>${readings(t)}</small></span>
      <span class="tide-guard-action">${action}${disabled ? '' : window.Lutie.Icons.ui('next')}</span>
      ${result}
    </button>`;
  }

  function relicRow(i) {
    const item = items.find(m => m.id === i.itemId);
    const t = targets.get(i.nodeId);
    const on = !!t && selectedItemId === i.itemId;
    const sub = t ? (i.indirect ? '顺延至 ' : '牵挂 ') + t.name : i.reason;
    const badge = t ? `<span class="tide-state">${tideBadge(view, t)}</span>` : '';
    return `<button type="button" class="tide-row tide-row--relic ${t ? tideTone(t) : ''}${on ? ' is-on' : ''}" data-relic-id="${esc(i.itemId)}"${t ? ` aria-pressed="${on}"` : ' disabled'}>
      ${item ? (ui.forItem ?? window.Lutie.Icons.forItem)(item) : ''}
      <span class="tide-pair"><b>${esc(item?.name)}</b><small>${esc(sub)}</small></span>${badge}
    </button>`;
  }

  let body;
  if (tab === 'guard') {
    body = anchors.length
      ? `<p class="tide-rule">${view.guardUsed ? '本季已续护' : '场外续护一次'}，不占用本季相处。</p>${anchors.map(guardRow).join('')}`
      : '<p class="tide-empty">携念或带旧物相处，立锚后每季可在这里续护一次。</p>';
  } else if (!waterRoom(room)) {
    body = '<p class="tide-empty">仅水边房间可携念或携旧物入场。</p><button type="button" class="tide-link" data-tide-jump="pool">前往主水池 ›</button>';
  } else if (tab === 'relic') {
    body = relics.map(relicRow).join('');
  } else if (short && possible.length) {
    body = possible.map(thoughtRow).join('');
  } else if (possible.length) {
    const urgent = possible.filter(t => tideTone(t) !== 'is-calm');
    const calm = possible.filter(t => tideTone(t) === 'is-calm');
    body = urgent.map(thoughtRow).join('');
    if (calm.length) {
      body += `<div class="cslot-index tide-calm"><b>本潮安稳</b><span>${calm.length} 颗</span></div>
        <div class="tide-stars" style="--rows:${Math.ceil(calm.length / 2)}">${calm.map(thoughtRow).join('')}</div>`;
    }
  } else {
    body = anchors.length
      ? '<p class="tide-empty">当前所有概念均已立锚。</p><button type="button" class="tide-link" data-tide-tab="guard">查看续护 ›</button>'
      : '<p class="tide-empty">本潮已没有可携的念头。</p>';
  }

  const showSelection = selected && waterRoom(room) && tab === (selectedItemId ? 'relic' : 'thought');
  const item = selectedItemId && items.find(i => i.id === selectedItemId);
  const tabs = [['thought', '携念', possible.length]];
  if (relics.length) tabs.push(['relic', '旧物', relics.length]);
  tabs.push(['guard', '续护', anchors.length ? (view.guardUsed ? '0/1' : '1/1') : '']);
  return `<div class="tide-tray">
    <div class="tide-seg" role="group" aria-label="退潮护持分类">
      ${tabs.map(([key, label, count]) => `<button type="button" data-tide-tab="${key}" aria-pressed="${tab === key}">${label}<em>${count}</em></button>`).join('')}
    </div>
    <div class="tide-list${short ? ' is-short' : ''}" data-list="${tab}">${body}</div>
    ${showSelection ? selection(view, selected, item, false) : ''}
  </div>`;
}

export function tideDock(view, selected, items, room, ui = {}) {
  const icons = window.Lutie.Icons;
  const anchors = view.targets.filter(t => t.anchored);
  const possible = view.targets.filter(canCarry);
  const knot = possible.find(t => t.knot);
  const frozen = view.targets.filter(t => t.frozen);
  const danger = possible.filter(t => t.risk <= 1);
  const warn = possible.filter(t => t.risk === 2);
  const guard = anchors.length
    ? `<button type="button" class="tide-link tide-dock__guard" data-map-action="open-tide" data-open-tab="guard">${icons.ui('shield')}续护 ${view.guardUsed ? '0/1' : '1/1'}${icons.ui('next')}</button>`
    : `<button type="button" class="tide-link" data-map-action="goto-web">${icons.ui('cognition')}星图</button>`;
  const head = `<div class="cslot-index"><b>退潮护持</b>${guard}</div>`;

  function prompt(t, title, hint, tab) {
    const action = tab ? `data-map-action="open-tide" data-open-tab="${tab}"` : 'data-tide-jump="pool"';
    const mark = t.frozen || t.knot ? tideMark(t) : icons.ui('cognition');
    return `<button type="button" class="tide-dock__btn ${tideTone(t)}" ${action}>
      ${mark}<b>${esc(title)}</b><span>${esc(hint)}</span>${icons.ui('next')}
    </button>`;
  }

  let body = '';
  if (selected && waterRoom(room)) {
    body = selection(view, selected, items.find(i => i.id === ui.selectedItemId), true);
  } else if (!waterRoom(room)) {
    body = prompt({risk:3}, '前往主水池', '在水边携念入场', null);
  } else {
    if (frozen.length) {
      const title = frozen.length === 1 ? frozen[0].name + ' · 霜封' : frozen.length + ' 颗已霜封';
      const guardOnly = frozen.every(t => t.anchored && !t.knot);
      const hint = guardOnly && view.guardUsed ? '续护已用完' : view.slice === 42 ? '最后唤醒机会' : '本季可唤醒';
      body += prompt(frozen[0], title, hint, guardOnly ? 'guard' : 'thought');
    }
    if (knot) body += prompt({knot:true}, '心结 · ' + knot.name, '挽留或释怀', 'thought');
    if (!knot && !frozen.some(canCarry)) {
      const hint = danger.length ? danger.length + ' 颗待护持' : warn.length ? warn.length + ' 颗将受潮' : '本潮安稳';
      body += prompt(danger[0] ?? warn[0] ?? {risk:3}, view.items.length ? '携念或带旧物' : '携念入场', hint, 'thought');
    }
  }
  return `<div class="tide-dock" aria-label="本季退潮护持">${head}${body}</div>`;
}
