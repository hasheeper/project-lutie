import { mountWellPlate } from './ending-exhibit.js';
import { rhythms } from './runtime/game/nursery-memory.js';

// The three contacts travel with the brass faceplate under parallax.
export function installTemperature(parent, lamp, change) {
  const strip = document.createElement('div');
  strip.className = 'nursery__temperatures';
  strip.setAttribute('role', 'radiogroup');
  strip.setAttribute('aria-label', '水温');
  Object.assign(strip.style, {
    left: lamp.cx * 100 + '%', top: lamp.cy * 100 + '%',
    width: lamp.width * 4.5 * 100 + '%', height: lamp.height * 14 * 100 + '%',
  });
  for (const [key, rhythm] of Object.entries(rhythms)) {
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'nursery-temperature';
    input.value = key;
    input.setAttribute('aria-label', rhythm.name);
    input.onchange = () => change(Number(key));
    strip.append(input);
  }
  parent.append(strip);
  return (step, temperature) => {
    strip.hidden = step !== 3;
    for (const input of strip.children) input.checked = Number(input.value) === temperature;
  };
}

// The marks, shortcuts and drag surface share one semicircle.
const sweep = Math.PI;
const centreX = 180;
const centreY = 164;
const radius = 138;
const angleAt = flow => (.5 - flow / 100) * sweep;

// A recessed channel runs just inside the graduations. Its light travels
// from the neutral notch to the pointer, toward either water or lamplight.
function paintScale(ctx, flow) {
  ctx.clearRect(-centreX, -centreY, 360, 196);
  const angle = angleAt(flow);
  const rim = ctx.createLinearGradient(-radius, 0, radius, 0);
  rim.addColorStop(0, '#83dcea');
  rim.addColorStop(.43, '#d9f5f7');
  rim.addColorStop(1, '#f4c585');
  function arc(r, width, ink, start = -sweep, end = 0) {
    ctx.beginPath();
    ctx.arc(0, 0, r, start, end);
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
  const channel = ctx.createRadialGradient(0, 0, 106, 0, 0, 151);
  channel.addColorStop(0, '#05172300');
  channel.addColorStop(.24, '#041522ad');
  channel.addColorStop(.85, '#0c283760');
  channel.addColorStop(1, '#04182700');
  arc(128, 44, channel);
  arc(148, 1, '#c5ebe93d');
  arc(114, 6, '#05141fd9');
  arc(111, 1, '#c6faff45');
  ctx.fillStyle = rim;
  for (let i = 1; i < 100; i++) {
    if (i % 25 === 0) continue;
    ctx.save();
    ctx.rotate(angleAt(i));
    const major = i % 5 === 0;
    ctx.globalAlpha = major ? .88 : .52;
    ctx.fillRect(-.8, -radius - 2, major ? 1.6 : 1.1, major ? 13 : 6);
    ctx.restore();
  }
  ctx.save();
  ctx.rotate(-sweep / 2);
  const light = flow > 50 ? '#89effa' : '#ffda9d';
  ctx.shadowColor = light;
  ctx.shadowBlur = 9;
  if (angle) arc(114, 2.5, light, Math.min(0, angle), Math.max(0, angle));
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(114, 0);
  ctx.lineTo(80, -5);
  ctx.lineTo(73, 0);
  ctx.lineTo(80, 5);
  ctx.closePath();
  ctx.fillStyle = flow === 50 ? '#dcffff' : light;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#25425680';
  ctx.beginPath();
  ctx.moveTo(114, 0);
  ctx.lineTo(80, 5);
  ctx.lineTo(73, 0);
  ctx.fill();
  ctx.restore();
}

export function installBalance(instrument, tune) {
  const scale = instrument.querySelector('input');
  const ctx = instrument.querySelector(':scope > canvas').getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(centreX, centreY);
  const trial = instrument.querySelector('.nursery__trial');
  trial.style.top = centreY + 'px';
  mountWellPlate(trial.querySelector('canvas'), trial.offsetWidth);
  const stops = instrument.querySelectorAll('[data-stop]');
  const label = trial.querySelector('b');
  stops.forEach(button => {
    const flow = Number(button.dataset.stop);
    const angle = angleAt(flow);
    button.style.left = centreX + radius * Math.sin(angle) + 'px';
    button.style.top = centreY - radius * Math.cos(angle) + 'px';
    button.style.rotate = angle + 'rad';
    button.onclick = () => tune(flow / 100);
  });
  scale.oninput = () => tune((100 - scale.valueAsNumber) / 100);
  function rotate(event) {
    const box = scale.getBoundingClientRect();
    const x = (event.clientX - box.left) * scale.offsetWidth / box.width - centreX;
    const y = (event.clientY - box.top) * scale.offsetHeight / box.height - centreY;
    if (Math.hypot(x, y) < 74 || y > 32) return;
    const lumen = .5 + Math.atan2(x, -y) / sweep;
    tune(1 - Math.min(1, Math.max(0, lumen)));
  }
  instrument.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest('.nursery__trial')) return;
    event.preventDefault();
    scale.focus({ preventScroll: true });
    scale.setPointerCapture(event.pointerId);
    const stop = event.target.closest('[data-stop]');
    if (stop) tune(Number(stop.dataset.stop) / 100);
    else rotate(event);
  };
  scale.onpointermove = event => {
    if (scale.hasPointerCapture(event.pointerId)) rotate(event);
  };
  return (flow, lumen, name) => {
    scale.value = lumen;
    scale.setAttribute('aria-valuetext', `流度 ${flow}，照度 ${lumen}，${name}`);
    paintScale(ctx, flow);
    label.textContent = name;
    stops.forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.stop) === flow));
    });
  };
}

// Keep the input surface in the same near-plane coordinates as the engraved
// scale. A drag that starts on the cap is linear, the outer scale is angular.
export function installDials(parent, scene, change, signal, initial, linked = false) {
  const values = { flow: initial?.flow ?? .5, lumen: initial?.lumen ?? .5 };
  let captured = null;
  let locked = false;
  const elements = [];
  const describeAll = [];
  function adjust(key, value, x) {
    if (locked) return;
    const tick = Math.round(Math.min(1, Math.max(0, value)) * 100);
    if (tick / 100 === values[key]) return;
    const previous = values[key];
    values[key] = tick / 100;
    if (linked) values[key === 'flow' ? 'lumen' : 'flow'] = (100 - tick) / 100;
    describeAll.forEach(describe => describe());
    const crossed = [0, .25, .5, .75, 1].some(stop =>
      previous < stop && values[key] >= stop || previous > stop && values[key] <= stop);
    change(values, key, x, !linked || crossed);
  }
  function add(key, title, anchor) {
    const hit = document.createElement('div');
    hit.className = 'nursery__dial';
    hit.tabIndex = 0;
    hit.setAttribute('role', 'slider');
    hit.setAttribute('aria-label', title);
    hit.setAttribute('aria-valuemin', '0');
    hit.setAttribute('aria-valuemax', '100');
    const stops = key === 'flow'
      ? ['近乎静止', '轻缓', '平稳', '湍急', '奔涌']
      : ['昏暗', '微光', '柔和', '明亮', '通明'];
    function describe() {
      hit.setAttribute('aria-valuenow', String(Math.round(values[key] * 100)));
      hit.setAttribute('aria-valuetext', stops[Math.round(values[key] * (stops.length - 1))]);
    }
    describe();
    describeAll.push(describe);
    hit.title = title + ' · 拖动或滚轮调节';
    const r = anchor.arcRadiusY * 1.17;
    Object.assign(hit.style, {
      left: anchor.cx * 100 + '%', top: anchor.cy * 100 + '%',
      width: 200 * r * scene.height / scene.width + '%', height: 200 * r + '%',
    });
    parent.append(hit);
    elements.push(hit);

    function set(value) {
      adjust(key, value, anchor.cx);
    }
    function turn(event) {
      const { box, x, y, start, angular } = captured;
      if (!angular) {
        set(start + (event.clientX - x - event.clientY + y) / (box.height * 1.6));
        return;
      }
      const dx = event.clientX - box.left - box.width / 2;
      const dy = event.clientY - box.top - box.height / 2;
      if (Math.hypot(dx, dy) < box.width * .09) return;
      const value = .5 + Math.atan2(dx, -dy) / (Math.PI * 1.42);
      // Keep the pointer on the current side while crossing the lower gap.
      if (value < 0 && values[key] === 1 || value > 1 && values[key] === 0) return;
      set(value);
    }
    hit.addEventListener('pointerdown', event => {
      if (locked || event.button !== 0 || captured) return;
      event.preventDefault();
      hit.focus({ preventScroll: true });
      const box = hit.getBoundingClientRect();
      const x = event.clientX, y = event.clientY;
      const radius = Math.hypot(x - box.left - box.width / 2, y - box.top - box.height / 2);
      captured = { hit, id: event.pointerId, box, x, y, start: values[key], angular: radius > box.width * .32 };
      hit.setPointerCapture(event.pointerId);
      if (captured.angular && linked) {
        const angle = Math.atan2(x - box.left - box.width / 2, box.top + box.height / 2 - y);
        const value = .5 + angle / (Math.PI * 1.42);
        const stop = Math.round(value * 4) / 4;
        if (Math.abs(value - stop) < .045) return set(stop);
      }
      turn(event);
    }, { signal });
    hit.addEventListener('pointermove', event => {
      if (captured && hit.hasPointerCapture(event.pointerId)) turn(event);
    }, { signal });
    hit.addEventListener('lostpointercapture', () => { captured = null; }, { signal });
    hit.addEventListener('wheel', event => {
      event.preventDefault();
      set(values[key] - .03 * Math.sign(event.deltaY));
    }, { signal, passive: false });
    hit.addEventListener('keydown', event => {
      const step = event.shiftKey ? .1 : .01;
      const v = values[key];
      const next = { ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step, Home: 0, End: 1 };
      if (!Object.hasOwn(next, event.key)) return;
      event.preventDefault();
      set(next[event.key]);
    }, { signal });
  }
  add('flow', '流度', scene.anchors.dialFlow);
  add('lumen', '照度', scene.anchors.dialLumen);
  function release() {
    if (captured?.hit.hasPointerCapture(captured.id)) captured.hit.releasePointerCapture(captured.id);
    captured = null;
  }
  signal.addEventListener('abort', release, { once: true });
  return {
    values,
    tune(flow) { adjust('flow', flow, scene.anchors.dialFlow.cx); },
    lock(disabled, draft) {
      release();
      locked = disabled;
      values.flow = draft.flow;
      values.lumen = draft.lumen;
      for (const element of elements) {
        element.inert = disabled;
        element.setAttribute('aria-disabled', String(disabled));
      }
      describeAll.forEach(describe => describe());
    },
    get dragging() { return !!captured; },
    show(visible) {
      for (const element of elements) element.hidden = !visible;
      if (!visible) release();
    },
  };
}
