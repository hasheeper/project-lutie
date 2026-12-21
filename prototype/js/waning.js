import {esc} from './ending-exhibit.js';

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
  if (t.frozen) return view.canAct
    ? '错过这次，'+t.name+'会在'+(view.slice===42?'终潮':'本潮')+'消散。'
    : '下一季可唤醒，逾期会随潮水消散。';
  if (t.knot) return t.anchored ? '续护只保本潮。直面时，可以挽留或解锚放生。' : '带去水边，陪她一起面对。';
  if (t.guarded) return '这颗星已经护住了。';
  if (!view.canAct) return view.slice===42?'终潮已过。':'换季后可以重新选择。';
  if (t.anchored) return view.guardUsed?'本季已续护过一次。':'不占用本季相处的时间。';
  return '带去水边，完成本场后立锚。';
}

function tideBadge(view, t, guard = false) {
  if (t.guarded) return '已护住';
  if (t.knot && guard) return '心结未解';
  if (t.knot) return t.frozen ? '心结 · 已霜封' : '心结 · 直面';
  if (t.frozen) return view.slice === 42 ? '最后唤醒' : '已霜封';
  if (t.risk <= 1) return view.slice === 42 ? '终潮将熄' : t.willFade ? '本潮将熄' : '结霜预警';
  if (t.risk === 2) return '将受潮';
  return '安稳';
}

function tideTone(t) {
  if (t.guarded) return 'is-guarded';
  if (t.knot) return 'is-knot';
  if (t.frozen) return 'is-frozen';
  if (t.risk <= 1) return 'is-danger';
  if (t.risk === 2) return 'is-warn';
  return 'is-calm';
}

function tideMark(t) {
  if (t.guarded) {
    return '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2 13 4.2v3.6c0 3-2.1 5.1-5 6-2.9-.9-5-3-5-6V4.2L8 2.2Z"/><path d="m5.8 8.1 1.5 1.5 3-3.1"/></svg>';
  }
  if (t.knot) {
    return '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="5.3" stroke-dasharray="10 4"/><circle cx="8" cy="8" r="1.9" fill="currentColor" stroke="none"/></svg>';
  }
  if (t.frozen) {
    return '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.8 13.6 8 8 14.2 2.4 8 8 1.8Z"/><circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none"/></svg>';
  }
  if (t.risk <= 1) {
    return '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true"><path d="M8 2.2v11.6M2.2 8h11.6M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2"/></svg>';
  }
  if (t.risk === 2) {
    return '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="4.6" stroke-dasharray="14 6"/><circle cx="8" cy="8" r="1.3" fill="currentColor" stroke="none"/></svg>';
  }
  return '<svg class="ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="8" cy="8" r="3.6"/><circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/></svg>';
}

export function resolveTideTab(view, room, ui = {}) {
  const available = ['pool', 'wetdeck', 'office'].includes(room);
  const hasRelics = view.items.length > 0;
  const hasAnchors = view.targets.some(t => t.anchored);
  if (ui.tab === 'guard') return 'guard';
  if (ui.tab === 'relic' && hasRelics) return 'relic';
  if (ui.tab === 'thought') return 'thought';
  if (ui.selectedItemId && view.items.some(i => i.itemId === ui.selectedItemId)) return 'relic';
  if (!available && hasAnchors) return 'guard';
  return 'thought';
}

export function tideTray(view, selected, items, room, ui = {}) {
  const available = ['pool', 'wetdeck', 'office'].includes(room);
  const anchors = view.targets.filter(t => t.anchored);
  const possible = view.targets.filter(t => !t.anchored || t.knot);
  const selectedItemId = ui.selectedItemId ?? window.Lutie?.Rooms?.selectedItem?.() ?? null;
  const tab = resolveTideTab(view, room, { ...ui, selectedItemId });
  const urgent = possible.filter(t => t.knot || t.frozen || t.risk <= 2);
  const calm = possible.filter(t => !t.knot && !t.frozen && t.risk >= 3);
  const calmSelected = !!(selected && !selectedItemId && calm.some(t => t.id === selected.id));
  const showCalm = Boolean(ui.showCalm || calmSelected || !urgent.length);
  const hasUrgentThought = possible.some(t => t.knot || t.frozen);
  const hasPendingGuard = !view.guardUsed && anchors.some(t => !t.guarded);
  const hasFrozenGuard = !view.guardUsed && anchors.some(t => t.frozen && !t.guarded);
  const itemIcon = (it) => ui.forItem ? ui.forItem(it) : (window.Lutie?.Icons?.forItem?.(it) ?? '');
  const sortedItems = [...view.items].sort((a, b) => {
    const ta = view.targets.find(t => t.id === a.nodeId);
    const tb = view.targets.find(t => t.id === b.nodeId);
    if (Boolean(ta) !== Boolean(tb)) return ta ? -1 : 1;
    if (!ta || !tb) return 0;
    return Number(tb.knot) - Number(ta.knot) || Number(tb.frozen) - Number(ta.frozen) || ta.risk - tb.risk;
  });

  const thoughtRow = (t) => {
    const on = !selectedItemId && selected?.id === t.id;
    const tone = tideTone(t);
    const badge = tideBadge(view, t, false);
    const full = `${t.name} · ${tideStatus(view, t)} · 护盾 ${t.shield} · 伴星 ${t.attached}`;
    return `<button type="button" class="tide-row ${tone}${on ? ' is-on' : ''}" data-thought="${esc(t.id)}" aria-pressed="${on}" title="${esc(full)}">` +
      `<span class="tide-row__ico">${tideMark(t)}</span>` +
      `<span class="tide-row__body"><b class="tide-row__name">${esc(t.name)}</b></span>` +
      `<span class="tide-row__state">${esc(badge)}</span>` +
      '<i class="cslot-tray__dot" aria-hidden="true"></i>' +
    '</button>';
  };

  const guardRow = (t) => {
    const tone = tideTone(t);
    const badge = tideBadge(view, t, true);
    const disabled = view.guardUsed || t.guarded;
    const action = t.guarded ? '已护住' : view.guardUsed ? '已用完' : t.frozen ? '唤醒' : '续护';
    const full = `${t.name} · ${tideStatus(view, t)} · 护盾 ${t.shield} · 伴星 ${t.attached}`;
    return `<button type="button" class="tide-row tide-row--guard ${tone}" data-guard="${esc(t.id)}"${disabled ? ' disabled' : ''} title="${esc(full)}">` +
      `<span class="tide-row__ico">${tideMark(t)}</span>` +
      `<span class="tide-row__body"><b class="tide-row__name">${esc(t.name)}</b><small class="tide-row__sub">${esc(badge)}</small></span>` +
      `<em class="tide-row__pill${t.guarded ? ' is-done' : ''}">${action}</em>` +
    '</button>';
  };

  const relicRow = (i) => {
    const item = items.find(m => m.id === i.itemId);
    const target = view.targets.find(t => t.id === i.nodeId);
    const on = Boolean(target && selectedItemId === i.itemId);
    const tone = target ? tideTone(target) : 'is-calm';
    const sub = i.reason || ((i.indirect ? '顺延 · ' : '牵挂 · ') + target.name + '（' + tideBadge(view, target, false) + '）');
    const full = target
      ? `${item?.name ?? ''} → ${target.name} · 护盾 ${target.shield} · 伴星 ${target.attached}`
      : `${item?.name ?? ''} · ${i.reason ?? ''}`;
    return `<button type="button" class="tide-row tide-row--relic ${tone}${on ? ' is-on' : ''}" data-relic-id="${esc(i.itemId)}"${target ? ` aria-pressed="${on}"` : ' disabled'} title="${esc(full)}">` +
      `<span class="tide-row__ico">${item ? itemIcon(item) : ''}</span>` +
      `<span class="tide-row__body"><b class="tide-row__name">${esc(item?.name ?? '')}</b><small class="tide-row__sub">${esc(sub)}</small></span>` +
      (target ? '<i class="cslot-tray__dot" aria-hidden="true"></i>' : '') +
    '</button>';
  };

  let body = '';
  if (tab === 'guard') {
    const quota = view.guardUsed ? '0 / 1' : '1 / 1';
    body = `<div class="tide-subbar"><span>场外续护 · 不占相处</span><em${view.guardUsed ? ' class="is-used"' : ''}>剩余 ${quota}</em></div>` +
      (anchors.length
        ? `<div class="tide-list tide-list--guard">${anchors.map(guardRow).join('')}</div>`
        : '<div class="tide-empty"><p>携念或携旧物相处一次后，该星会留在此处，往后每季可场外续护一次。</p>' +
          (available ? '<button type="button" class="tide-jump" data-tide-tab="thought">挑选本季携念</button>' : '') +
          '</div>');
  } else if (!available) {
    body = '<div class="tide-empty"><p>仅水边房间可携念或携旧物入场。</p>' +
      '<button type="button" class="tide-jump" data-tide-jump="pool">切至 01 主水池</button></div>';
  } else if (tab === 'relic') {
    body = `<div class="tide-list">${sortedItems.map(relicRow).join('')}</div>`;
  } else {
    const foldBtn = urgent.length && calm.length
      ? `<button type="button" class="tide-more" data-tide-more aria-expanded="${showCalm}"><span>其余 ${calm.length} 颗本潮安稳</span><i>${showCalm ? '收起 ▴' : '展开 ▾'}</i></button>`
      : '';
    body = possible.length
      ? `<div class="tide-list">${urgent.map(thoughtRow).join('')}${foldBtn}${showCalm && urgent.length ? calm.map(thoughtRow).join('') : (!urgent.length ? calm.map(thoughtRow).join('') : '')}</div>`
      : '<div class="tide-empty"><p>当前所有概念均已立锚，可在「续护」中直接护持。</p>' +
        '<button type="button" class="tide-jump" data-tide-tab="guard">查看已立锚</button></div>';
  }

  let focusHtml = '';
  if (selected && available) {
    const activeRelic = selectedItemId ? items.find(m => m.id === selectedItemId) : null;
    const title = activeRelic ? `${esc(activeRelic.name)} <i>→</i> ${esc(selected.name)}` : esc(selected.name);
    const effect = selected.knot || selected.frozen ? tideTip(view, selected) : '完成本场后立锚生效';
    const delta = selected.changes.length ? '护住后，' + selected.changes.join('、') + '。' : '';
    focusHtml = '<div class="tide-focus">' +
      '<div class="tide-focus__head">' +
        `<strong>${title}</strong>` +
        `<span class="tide-focus__meta">护盾 ${selected.shield} · 伴星 ${selected.attached}</span>` +
        '<button type="button" class="tide-focus__clear" data-tide-clear aria-label="取消选择">×</button>' +
      '</div>' +
      `<p class="tide-focus__note">${esc(effect)}${delta ? `<span class="tide-focus__delta">${esc(delta)}</span>` : ''}</p>` +
    '</div>';
  }

  const guardLabel = anchors.length ? `续护 ${view.guardUsed ? '0/1' : '1/1'}` : '续护';
  return '<div class="tide-tray">' +
    '<div class="tide-bar">' +
      '<div class="cslot-inline-seg tide-seg" role="tablist" aria-label="退潮护持分类">' +
        `<button type="button" role="tab" class="cslot-inline-seg__btn${tab === 'thought' ? ' is-on' : ''}${hasUrgentThought ? ' has-dot has-dot--amber' : ''}" aria-selected="${tab === 'thought'}" data-tide-tab="thought">携念${possible.length ? `<em>${possible.length}</em>` : ''}</button>` +
        (view.items.length
          ? `<button type="button" role="tab" class="cslot-inline-seg__btn${tab === 'relic' ? ' is-on' : ''}" aria-selected="${tab === 'relic'}" data-tide-tab="relic">旧物<em>${view.items.length}</em></button>`
          : '') +
        `<button type="button" role="tab" class="cslot-inline-seg__btn${tab === 'guard' ? ' is-on' : ''}${hasFrozenGuard ? ' has-dot has-dot--ice' : hasPendingGuard ? ' has-dot' : ''}" aria-selected="${tab === 'guard'}" data-tide-tab="guard">${guardLabel}</button>` +
      '</div>' +
      '<button type="button" class="tide-chart-link" data-map-action="goto-web">星图 ↗</button>' +
    '</div>' +
    `<div class="tide-well">${body}</div>` +
    focusHtml +
  '</div>';
}

export function tideDock(view, selected, items, room, ui = {}) {
  const available = ['pool', 'wetdeck', 'office'].includes(room);
  const anchors = view.targets.filter(t => t.anchored);
  const possible = view.targets.filter(t => !t.anchored || t.knot);
  const selectedItemId = ui.selectedItemId ?? window.Lutie?.Rooms?.selectedItem?.() ?? null;
  const itemIcon = (it) => ui.forItem ? ui.forItem(it) : (window.Lutie?.Icons?.forItem?.(it) ?? '');

  const knot = possible.find(t => t.knot);
  const frozenCount = view.targets.filter(t => t.frozen).length;
  const dangerCount = possible.filter(t => !t.frozen && t.risk <= 1).length;
  const warnCount = possible.filter(t => t.risk === 2).length;
  const usableRelics = view.items.filter(i => i.nodeId).length;
  const hasPendingGuard = !view.guardUsed && anchors.some(t => !t.guarded);
  const hasFrozenGuard = !view.guardUsed && anchors.some(t => t.frozen && !t.guarded);

  const headRight = anchors.length
    ? `<button type="button" class="tide-dock__guard${hasFrozenGuard ? ' is-ice' : hasPendingGuard ? ' is-live' : ''}" data-map-action="open-tide" data-open-tab="guard">已立锚 · 续护 ${view.guardUsed ? '0/1' : '1/1'} ›</button>`
    : '<button type="button" class="tide-chart-link" data-map-action="goto-web">星图 ↗</button>';

  if (selected && available) {
    const activeRelic = selectedItemId ? items.find(m => m.id === selectedItemId) : null;
    const ico = activeRelic ? itemIcon(activeRelic) : tideMark(selected);
    const title = activeRelic ? `${esc(activeRelic.name)} <i>→</i> ${esc(selected.name)}` : esc(selected.name);
    const effect = selected.knot || selected.frozen ? tideTip(view, selected) : '完成本场后立锚生效';
    const delta = selected.changes.length ? '护住后，' + selected.changes.join('、') + '。' : '';
    return '<div class="tide-dock is-picked" aria-label="本季退潮护持">' +
      `<div class="cslot-tray__head"><span>退潮护持</span>${headRight}</div>` +
      '<div class="tide-dock__card is-on">' +
        '<div class="tide-dock__main">' +
          `<span class="tide-row__ico ${tideTone(selected)}">${ico}</span>` +
          `<div class="tide-dock__copy"><b>${title}</b><small>护盾 ${selected.shield} · 伴星 ${selected.attached}</small></div>` +
          `<button type="button" class="tide-dock__act" data-map-action="open-tide" data-open-tab="${activeRelic ? 'relic' : 'thought'}">更换 ›</button>` +
          '<button type="button" class="tide-focus__clear" data-tide-clear aria-label="取消选择">×</button>' +
        '</div>' +
        `<p class="tide-dock__note">${esc(effect)}${delta ? `<span class="tide-focus__delta">${esc(delta)}</span>` : ''}</p>` +
      '</div>' +
    '</div>';
  }

  let headline = '';
  let subline = '';
  let tone = 'is-calm';
  let mark = tideMark({ risk: 3 });
  if (!available) {
    headline = '仅水边房间可携念入场';
    subline = anchors.length ? `已立锚 ${anchors.length} 颗可场外续护，或前往主水池携念` : '前往主水池、浅水台或开放观察室携念';
  } else if (knot) {
    headline = `心结 · ${knot.name}`;
    subline = '带去水边陪她直面，决定挽留或释怀';
    tone = 'is-knot';
    mark = tideMark(knot);
  } else if (frozenCount) {
    headline = `${frozenCount} 颗概念已霜封`;
    subline = view.slice === 42 ? '最后唤醒机会，错过将在终潮消散' : '本季内可唤醒或带去水边护持';
    tone = 'is-frozen';
    mark = tideMark({ frozen: true });
  } else if (dangerCount) {
    const parts = [`本潮 ${dangerCount} 颗将熄`];
    if (usableRelics) parts.push(`${usableRelics} 件旧物可携`);
    headline = '携念或旧物入场';
    subline = parts.join(' · ');
    tone = 'is-danger';
    mark = tideMark({ risk: 1 });
  } else if (warnCount) {
    const parts = [`${warnCount} 颗将受潮`];
    if (usableRelics) parts.push(`${usableRelics} 件旧物可携`);
    headline = '携念或旧物入场';
    subline = parts.join(' · ');
    tone = 'is-warn';
    mark = tideMark({ risk: 2 });
  } else {
    const parts = [`${possible.length} 颗概念本潮安稳`];
    if (usableRelics) parts.push(`${usableRelics} 件旧物可携`);
    headline = '携念或旧物入场';
    subline = parts.join(' · ');
  }

  const openAction = !available
    ? (anchors.length ? 'data-map-action="open-tide" data-open-tab="guard"' : 'data-tide-jump="pool"')
    : 'data-map-action="open-tide"';
  const ctaText = !available ? (anchors.length ? '续护 ›' : '去水池 ›') : (knot ? '查看 ›' : '挑选 ›');

  return '<div class="tide-dock" aria-label="本季退潮护持">' +
    `<div class="cslot-tray__head"><span>退潮护持</span>${headRight}</div>` +
    `<button type="button" class="tide-dock__card tide-dock__btn ${tone}" ${openAction}>` +
      `<span class="tide-row__ico">${mark}</span>` +
      `<span class="tide-dock__copy"><b>${esc(headline)}</b><small>${esc(subline)}</small></span>` +
      `<em class="tide-dock__cta">${ctaText}</em>` +
    '</button>' +
  '</div>';
}
