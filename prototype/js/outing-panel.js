import { bindForecastIntent, forecastRows } from './forecast-display.js';
import { yearStamp } from './season-brief.js';
import { DESTINATIONS, OUTING_MODES, checkOuting, instituteYear, outingForecast } from './runtime/game/outings.js';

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
    '<p class="outing-panel__route"></p><p class="outing-panel__cost"></p>' +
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
    const sealed = state.vitals.hydCap < 100;
    door.classList.toggle('is-shut', sealed);
    door.disabled = sealed || !selecting(state);
    door.querySelector('.rooms__door-sub').textContent = sealed ? '舱门已封' : '独行采买 / 提箱同行';
    if (door.disabled) close();
    if (pane.hidden) return;
    if (mode === 'carry' && !carry.allowed) mode = 'solo';
    for (const button of pane.querySelectorAll('[data-travel-mode]')) {
      const key = button.dataset.travelMode;
      const gate = key === 'carry' ? carry : solo;
      button.disabled = !gate.allowed;
      button.title = gate.reason;
      button.setAttribute('aria-pressed', String(key === mode));
    }
    for (const button of pane.querySelectorAll('[data-dest]'))
      button.setAttribute('aria-pressed', String(button.dataset.dest === dest));
    pane.querySelector('.outing-panel__description').textContent = mode === 'solo'
      ? '由 Yuma 独自出门，露缇留在舱内等候。' : '露缇藏进便携水箱，一起去看看舱门以外的世界。';
    const gate = pane.querySelector('.outing-panel__gate');
    gate.textContent = carry.allowed ? '' : `提箱同行 · ${carry.reason}`;
    gate.hidden = carry.allowed;
    const visit = instituteYear(state,{dest,mode});
    const route = pane.querySelector('.outing-panel__route');
    route.textContent = visit ? `第 ${visit} 年 · 研究所将询问露缇的认知表现。` : '';
    route.hidden = !visit;
    const total = estimate(state,dest,mode);
    pane.querySelector('.outing-panel__cost').innerHTML = forecastRows(state.vitals,total);
    window.Lutie.Vitals.paintPreview();
    pane.querySelector('.outing-panel__depart').disabled = !(mode === 'solo' ? solo : carry).allowed;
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

export function createInstituteDesk(head, receive) {
  const controls = document.createElement('div');
  controls.className = 'w institute-desk';
  controls.innerHTML = '<button class="institute-visit" type="button"></button>' +
    '<details class="room-ledger"><summary>往来记录</summary><div class="room-ledger__entries"></div></details>';
  head.append(controls);
  const visit = controls.querySelector('button'), ledger = controls.querySelector('details');
  const entries = controls.querySelector('.room-ledger__entries');
  let previousItems, previousInstitute;
  visit.addEventListener('click', receive);
  return state => {
    const year = instituteYear(state);
    visit.hidden = !year || !selecting(state);
    visit.textContent = year ? `在亲水台接待研究所来访 · 第 ${year} 年` : '';
    if (state.items === previousItems && state.institute === previousInstitute) return;
    previousItems = state.items; previousInstitute = state.institute;
    const reports = Object.entries(state.institute.reports).filter(([,choice]) => !!choice);
    ledger.hidden = !state.items.length && !reports.length;
    const lines = [];
    if (reports.length) {
      lines.push(`研究所支持 ${state.institute.supportLevel} · 关注度 ${state.institute.scrutiny}`);
      for (const [cycle, choice] of reports) lines.push(`第 ${cycle} 年　${choice === 'hide' ? '隐瞒了她的智慧' : '如实上报'}`);
    }
    for (const item of [...state.items].reverse()) {
      const origin = [item.slice && yearStamp(item.slice), DESTINATIONS[item.dest]].filter(Boolean).join(' · ');
      lines.push([origin, item.name].filter(Boolean).join('　'));
    }
    entries.replaceChildren(...lines.map(text => {
      const row = document.createElement('p');
      row.textContent = text;
      return row;
    }));
  };
}
