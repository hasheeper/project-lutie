import { bindForecastIntent, forecastRows } from './forecast-display.js';
import { yearStamp } from './season-brief.js';
import { hasUncollectedOutingItem, DESTINATIONS, OUTING_MODES, checkOuting, outingForecast } from './runtime/game/outings.js';

export function outingNote(run) {
  if (run.cycle >= 7) return '新带回的信物仅供收藏。她认得的旧物，仍能护持关联星。';
  const deadline = run.slice === 32 ? '本季结束前' : '第 32 切面结束前';
  const ready = run.items.some(item=>item.mode === 'solo' && item.dest === 'shoal' && run.recognitions?.some(r=>r.itemId === item.id));
  const start = ready ? '她已认出浅滩信物。' : deadline + '，和她一起认出浅滩信物。';
  return start + '「远方」或「边界」成熟并留到最后，才可选择《放归》。';
}

export function soloRoute(run, dest) {
  const available = id => hasUncollectedOutingItem(id,'solo',run.items);
  return available(dest) ? dest : Object.keys(DESTINATIONS).find(available) ?? dest;
}

const selecting = state => state.phase === 'brief' || state.phase === 'choose';

function options(entries, attribute) {
  return Object.entries(entries).map(([id, label]) =>
    `<button type="button" data-${attribute}="${id}" aria-pressed="false">${label}</button>`
  ).join('');
}

export function createOutingPanel(rim, door, read, depart, estimate = outingForecast) {
  const pane = document.createElement('section');
  pane.className = 'w outing-panel';
  pane.id = 'outingPanel';
  pane.hidden = true;
  pane.setAttribute('aria-label', '舱门外出');
  pane.innerHTML = '<header><h3>舱门外出</h3><button class="outing-panel__close" type="button" aria-label="收起外出面板">×</button></header>' +
    `<fieldset><legend>同行方式</legend>${options(OUTING_MODES, 'travel-mode')}</fieldset>` +
    '<p class="outing-panel__description"></p><p class="outing-panel__gate"></p>' +
    `<fieldset><legend>去向</legend>${options(DESTINATIONS, 'dest')}</fieldset>` +
    '<p class="outing-panel__cost"></p>' +
    '<button class="outing-panel__depart" type="button">出发</button>';
  rim.append(pane);
  door.setAttribute('aria-controls', pane.id);
  let mode = 'solo', dest = 'street';

  function close(restoreFocus = false) {
    const wasOpen = !pane.hidden;
    pane.hidden = true;
    door.setAttribute('aria-expanded','false');
    if (wasOpen) window.Lutie.Vitals.preview(null);
    if (restoreFocus) door.focus({preventScroll:true});
  }
  function render(state = read()) {
    const solo = checkOuting(state, 'solo');
    const carry = checkOuting(state, 'carry');
    const sealed = !('runIndex' in state) && state.vitals.hydCap < 100;
    door.classList.toggle('is-shut', sealed);
    door.disabled = sealed || !selecting(state);
    door.querySelector('.rooms__door-sub').textContent = sealed ? '舱门已封' : carry.allowed ? '独行采买 / 提箱同行' : '独行采买';
    if (door.disabled) close();
    if (pane.hidden) return;
    if (mode === 'carry' && !carry.allowed) mode = 'solo';
    else if (mode === 'solo' && !solo.allowed && carry.allowed) mode = 'carry';
    for (const button of pane.querySelectorAll('[data-travel-mode]')) {
      const key = button.dataset.travelMode;
      const gate = key === 'carry' ? carry : solo;
      button.hidden = key === 'carry' && 'runIndex' in state;
      button.disabled = !gate.allowed;
      button.title = gate.reason;
      button.setAttribute('aria-pressed', String(key === mode));
    }
    const current = 'runIndex' in state;
    if (current) dest = soloRoute(state,dest);
    for (const button of pane.querySelectorAll('[data-dest]')) {
      button.disabled = current && !hasUncollectedOutingItem(button.dataset.dest,'solo',state.items);
      button.setAttribute('aria-pressed', String(button.dataset.dest === dest));
    }
    pane.querySelector('.outing-panel__description').textContent = current ? '每年最多两次，不占本季切面。' + outingNote(state) : mode === 'solo'
      ? '由 Yuma 顺路独自采买，不占本季切面；带回后可当季携物相处。' : '露缇藏进便携水箱，一起去看看舱门以外的世界。';
    const gate = pane.querySelector('.outing-panel__gate');
    const total = estimate(state,dest,mode);
    const gateLine = current ? total.reason : !carry.allowed && !solo.allowed ? `独行采买 · ${solo.reason}；提箱同行 · ${carry.reason}`
      : !carry.allowed ? `提箱同行 · ${carry.reason}`
      : !solo.allowed ? `独行采买 · ${solo.reason}` : '';
    gate.textContent = gateLine;
    gate.hidden = !gateLine;
    pane.querySelector('.outing-panel__cost').innerHTML = forecastRows(state.vitals,total);
    window.Lutie.Vitals.paintPreview();
    pane.querySelector('.outing-panel__depart').disabled = total.allowed === false || !(mode === 'solo' ? solo : carry).allowed;
  }
  door.addEventListener('click', () => {
    if (!pane.hidden) return close(true);
    pane.hidden = false;
    door.setAttribute('aria-expanded','true');
    render();
    pane.querySelector('[data-travel-mode][aria-pressed="true"]')?.focus({preventScroll:true});
  });
  bindForecastIntent(pane, '.outing-panel__depart', () => ({...estimate(read(),dest,mode),source:'outing'}));
  pane.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.classList.contains('outing-panel__close')) return close(true);
    if (button.classList.contains('outing-panel__depart')) {
      if (!selecting(read()) || !checkOuting(read(),mode).allowed) return render();
      if (await depart(dest,mode)) close();
      return;
    }
    if (button.dataset.travelMode) mode = button.dataset.travelMode;
    if (button.dataset.dest) dest = button.dataset.dest;
    render();
  });
  pane.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.stopPropagation(); close(true); }
  });
  close();
  return { render, close, forecast: state => pane.hidden ? null : { ...estimate(state, dest, mode), source: 'outing' } };
}

export function createItemLedger(head) {
  const controls = document.createElement('div');
  controls.className = 'w institute-desk';
  controls.innerHTML = '<details class="room-ledger"><summary>往来记录</summary><div class="room-ledger__entries"></div></details>';
  head.append(controls);
  const ledger = controls.querySelector('details');
  const entries = controls.querySelector('.room-ledger__entries');
  let previousItems;
  return state => {
    if (state.items === previousItems) return;
    previousItems = state.items;
    ledger.hidden = !state.items.length;
    const lines = [];
    for (const item of [...state.items].reverse()) {
      const origin = [item.slice && yearStamp(item.slice), item.originLabel || DESTINATIONS[item.dest] || '舱内留念'].filter(Boolean).join(' · ');
      lines.push([origin, item.name].filter(Boolean).join('　'));
    }
    entries.replaceChildren(...lines.map(text => {
      const row = document.createElement('p');
      row.textContent = text;
      return row;
    }));
  };
}
