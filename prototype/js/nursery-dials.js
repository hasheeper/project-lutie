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
