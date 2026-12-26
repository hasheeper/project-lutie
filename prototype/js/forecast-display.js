import { changeReading, hydBand, pressBand } from './runtime/game/readings.js';

const names = { hyd: '凝润', press: '心绪' };

export function beads(reading) {
  if (!reading.level) return '<i class="forecast-still" aria-hidden="true"></i>';
  const lights = [1,2,3].map(i => '<i' + (i <= reading.level ? ' class="lit"' : '') + '></i>').join('');
  return `<span class="forecast-beads" data-tone="${reading.tone}" aria-hidden="true">${lights}</span>`;
}

export function impactRows(impact) {
  return [['hydration','凝润','drop','critical','将干涸'],['pressure','心绪','pressure','overload','将过载']]
    .map(([key,label,icon,risk,warn]) => {
      const reading = impact[key], level = impact[key + 'Magnitude'];
      return `<span class="forecast-row" data-tone="${reading.kind}"><span class="forecast-name">${window.Lutie.Icons.ui(icon)}${label}</span><span class="forecast-word">${reading.label}</span>${beads({level,tone:reading.kind})}${[risk,'both'].includes(impact.risk) ? '<em class="forecast-risk">'+warn+'</em>' : ''}</span>`;
    }).join('') + [impact.constitutionHint, impact.sampleHint].filter(Boolean)
      .map(text => `<span class="forecast-constitution">${text}</span>`).join('');
}
export function forecastRows(v, { hydAt, pressAt, impact, allowed, reason }) {
  if (impact) return impactRows(impact);
  if (allowed === false) return '<span class="forecast-row">' + reason + '</span>';
  return [['hyd',hydAt],['press',pressAt]].map(([key, at]) => {
    const hyd = key === 'hyd';
    const reading = changeReading(key, at - v[key], hyd ? v.hydCap : v.pressCap);
    const risk = hyd && at < v.hyd && hydBand({hyd:at, hydCap:v.hydCap}) === 'critical'
      ? (at === 0 ? '将见底' : '将干涸') : !hyd && at > v.press && pressBand({press:at, pressCap:v.pressCap}) === 'overload' ? '将过载' : '';
    return `<span class="forecast-row" data-tone="${reading.tone}"><span class="forecast-name">${window.Lutie.Icons.ui(hyd ? 'drop' : 'pressure')}${names[key]}</span>` +
      `<span class="forecast-word">${reading.label}</span>${beads(reading)}${risk ? '<em class="forecast-risk">'+risk+'</em>' : ''}</span>`;
  }).join('');
}

// Hover and keyboard focus share one owner. A late leave from an old button
// cannot dismiss a newer selection, and detached controls cannot revive it.
let hovered = null, focused = null, current = null, timer;
function chooseIntent() {
  const next = [hovered, focused].find(entry => entry?.button.isConnected && !entry.button.disabled) || null;
  if (next === current) return;
  current = next;
  clearTimeout(timer);
  if (!next) { window.Lutie.Vitals.preview(null); return; }
  timer = setTimeout(() => {
    const { button, resolve } = next;
    const active = button.isConnected && !button.disabled && button.getClientRects().length;
    window.Lutie.Vitals.preview(active ? { anchor: button, resolve } : null);
  }, 120);
}
export function bindForecastIntent(root, selector, resolve) {
  const buttonAt = node => {
    const button = node?.closest?.(selector);
    return button && root.contains(button) && !button.disabled ? button : null;
  };
  for (const event of ['pointerover','pointerout','focusin','focusout']) root.addEventListener(event, e => {
    if (e.pointerType === 'touch') return;
    const focus = event.startsWith('focus');
    const entering = event === 'pointerover' || event === 'focusin';
    const button = buttonAt(entering ? e.target : e.relatedTarget);
    if (focus && entering && !button?.matches(':focus-visible')) return;
    const former = focus ? focused : hovered;
    if (button === former?.button || (!button && former?.root !== root)) return;
    const intent = button ? {button, root, resolve} : null;
    if (focus) focused = intent;
    else hovered = intent;
    chooseIntent();
  });
}

export function choiceHint(host, choice, vitals, projected) {
  host.replaceChildren();
  const words = choice.hint.split(/\s*·\s*/u);
  for (const word of words) {
    if (host.childNodes.length) host.append(' · ');
    const match = /^(压力|凝润)\s*[+−–-]\s*\d+/u.exec(word);
    if (!match) { host.append(word); continue; }
    const key = match[1] === '凝润' ? 'hyd' : 'press';
    const reading = changeReading(key, projected[key] - vitals[key], vitals[key+'Cap']);
    host.append(names[key] + reading.label);
    host.insertAdjacentHTML('beforeend',beads(reading));
  }
}

// A direction for the hover instrument while the second half is still unwritten.
export function tendencyPreview(vitals, tendency) {
  const shift = {gentle:-1,guide:0,bold:1}[tendency];
  return shift === undefined ? null : {hydAt:vitals.hyd, pressAt:Math.max(vitals.basePress,
    Math.min(vitals.pressCap,vitals.press + shift * vitals.pressCap * .05)), source:'choice'};
}
