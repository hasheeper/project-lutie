import {
  substrates, nurseryDecor, nurseryDecorIds, waterSamples, firstGestures, tuningAt,
} from './runtime/game/nursery.js';
import { mountNursery } from './nursery-motion.js';
import { surface } from './nursery-stage.js';
import { paintCrystal } from './nursery-orb.js';

const positions = [
  { x: .19, height: .108 }, { x: .77, height: .091 }, { x: .36, height: .073 },
];
const perShelf = 5;
const colours = {
  touch: '#ffdab2', light: '#fff5bf', sound: '#aedaff', taste: '#ffc1b6', ether: '#a1f7ec',
};
const feedHints = {
  bay: '看那圈水，绕过去又回来了。',
  shoal: '换一侧试滴，看她往哪边贴。',
  well: '等一等，里面还会再亮一次。',
  tide: '后一股水来了，她也跟着游了。',
};
const responses = {
  palm: '她把小小的伞贴进了掌影。',
  knock: '她转过来，吐出两颗小泡。',
  lamp: '她游到了那片暖光的边缘。',
  watch: '你安静地看着。她先靠了过来。',
};
const numerals = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];
const stops = [1, .75, .5, .25, 0];

function crystalName(core) {
  const name = core.name.trim();
  if (!name || /[\p{Number}\p{Script=Latin}%％]/u.test(name)) return core.isMind ? '心念晶核' : '记忆晶核';
  return name;
}

// The scene and the clock belong to the caller. Only the completed draft
// crosses the game boundary. The owner disposes the stage after its dissolve.
export function mountNurseryFlow(stage, scene, L, { mode, view, onComplete, onBack, signal, preview = false, container = stage }) {
  signal?.throwIfAborted();
  const dormant = mode === 'dormant';
  const ngplus = !dormant;
  const record = dormant ? view.nurseryTank : null;
  const draft = record ? { ...record } : { version: 2, substrate: substrates[0].id, flow: .5, lumen: .5 };
  const cabinet = view.cabinet;
  const selected = dormant ? view.cradle.map(slot => slot.coreId) : [];
  const available = ngplus && view.nurseryDecorIds ? view.nurseryDecorIds : nurseryDecorIds();
  const decor = available.map(id => nurseryDecor.find(item => item.id === id)).filter(Boolean);
  const titles = ['铺底与埋核', '置入旧物', '第一次补液', '调谐与定型', '破壳与初见'];
  const { rightPanel, tankGlass } = scene.anchors;
  const { ui, sense, forItem } = L.Icons;
  const gestures = { palm: sense('touch'), knock: ui('tide'), lamp: sense('light'), watch: ui('still') };
  const beds = {
    white: { icon: ui('still'), colour: '#ffeed2' },
    basalt: { icon: forItem({ name: '石子' }), colour: '#a6c7ef' },
    ether: { icon: forItem({ name: '以太砂' }), colour: '#b9ffeb' },
  };
  const previousFocus = document.activeElement;
  const previousSpace = stage.dataset.nursery;
  const events = new AbortController();
  const root = document.createElement('section');
  root.className = 'nursery nursery--flow';
  root.dataset.mode = mode;
  root.setAttribute('aria-label', '桌面生态缸');
  root.style.setProperty('--panel-edge', (1 - rightPanel.x1) * 100 + '%');
  root.style.setProperty('--panel-width', (rightPanel.x1 - rightPanel.x0) * 82 + '%');
  root.innerHTML = `
    <div class="nursery__plate" role="group" aria-label="生态缸与黄铜旋钮"></div>
    <div class="nursery__panel"></div>`;
  stage.dataset.nursery = dormant ? 'dormant' : 'sculpt';
  container.append(root);
  const panel = root.querySelector('.nursery__panel');
  let step = 0;
  let shelf = 0;
  let locked = false;
  let stopIdle;
  let meeting = false;
  const display = mountNursery(root, scene, L, {
    dormant, initial: draft, tint: waterSamples.find(item => item.id === draft.sampleId)?.tint,
    onDials(values) {
      if (dormant || locked || step !== 3) return;
      Object.assign(draft, values);
      describe();
      reflect();
    },
    onGesture: greet,
    onWatch(idle) {
      if (step !== 4 || meeting || locked) return;
      panel.querySelector('[role="status"]').textContent = idle
        ? '她探出头来。想静静看着她吗？' : '长按缸壁、双敲，或轻触左灯。';
    },
    onCore(id) {
      if (!ngplus || step !== 0 || locked) return false;
      toggle(id);
      return true;
    },
  });

  const crystals = new Map();
  // The crystal layer owns the markings above the buried cores.
  function reflect() {
    const marks = {};
    const stage = dormant ? 4 : step;
    if (!draft.skipped) {
      marks.bed = { ...beds[draft.substrate], id: draft.substrate };
      const item = nurseryDecor.find(d => d.id === draft.decorId);
      if (stage >= 1 && item) marks.decor = { id: item.id, icon: forItem(item), colour: colours[item.kind] };
      const water = waterSamples.find(w => w.id === draft.sampleId);
      if (stage >= 2 && water) marks.sample = { id: water.id, icon: ui('drop'), colour: water.tint };
      if (stage >= 3) {
        const colour = draft.flow > .5 ? '#aedaff' : draft.flow < .5 ? '#ffe2aa' : '#cdffef';
        marks.tuning = { icon: ui('pressure'), flow: draft.flow, colour };
      }
      if (draft.firstGesture) {
        const id = draft.firstGesture;
        marks.gesture = { id, icon: gestures[id], colour: id === 'lamp' || id === 'palm' ? '#ffdfaf' : '#b7f9ff' };
      }
    }
    display.reflect(marks, stage);
  }

  function furnish() {
    const sand = substrates.findIndex(item => item.id === draft.substrate);
    const buried = selected.map((id, index) => {
      const core = cabinet.find(item => item.id === id);
      if (!core) return null;
      if (!crystals.has(id)) {
        const size = scene.height * positions[0].height;
        const ctx = surface(size, size);
        paintCrystal(ctx, core, true);
        crystals.set(id, ctx.canvas);
      }
      return { id, image: crystals.get(id), ...positions[index] };
    }).filter(Boolean);
    display.show('cores', sand, buried);
    reflect();
  }

  function describe() {
    const body = tuningAt(draft.flow);
    const dense = draft.flow > .5;
    const neutral = draft.flow === .5;
    panel.querySelector('[role="status"]').textContent = neutral ? '均衡 · 水珠和星心都很平稳。'
      : body.label + (dense ? ' · 膜收紧，挂水久，余颤更大。' : ' · 膜舒展，挂水短，余颤更轻。');
    panel.querySelector('.nursery__continue').textContent = '确认定型 · ' + body.label;
    panel.querySelectorAll('.nursery__stops button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(draft.flow === stops[i]));
    });
    for (const key of ['hydration', 'stimulus']) {
      const band = panel.querySelector('[data-band="' + key + '"]');
      const difference = body[key] - 1;
      const span = key === 'hydration' ? .15 : difference > 0 ? .08 : .10;
      band.style.setProperty('--reading', (50 + difference / span * 48) + '%');
      band.querySelector('em').textContent = neutral ? '如常' : difference > 0 ? '增加' : '减少';
    }
  }

  function tuningStep() {
    panel.insertAdjacentHTML('beforeend', `
      <div class="nursery__tuning">
        <p>流度与照度共用一份供能。<br>转动底座旋钮，或点选刻线。</p>
        <div class="nursery__stops">${stops.map(flow =>
          `<button type="button">${tuningAt(flow).label}</button>`).join('')}</div>
        <div data-band="hydration">干区耗水<i></i><em></em></div>
        <div data-band="stimulus">初始刺激<i></i><em></em></div>
        <button type="button" class="nursery__trial">${ui('tide')}试一次</button>
        <p role="status"></p>
      </div>`);
    panel.querySelectorAll('.nursery__stops button').forEach((button, i) => {
      button.onclick = () => display.tune(stops[i]);
    });
    panel.querySelector('.nursery__trial').onclick = display.trial;
  }

  function toggle(id) {
    const index = selected.indexOf(id);
    if (index >= 0) selected.splice(index, 1);
    else if (selected.length < positions.length) selected.push(id);
    else {
      panel.querySelector('[role="status"]').textContent = '砂里已经放满了。';
      return;
    }
    const buttons = panel.querySelectorAll('.nursery__cores button');
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(selected.includes(cabinet[shelf * perShelf + i].id)));
    });
    const core = cabinet.find(item => item.id === id);
    panel.querySelector('[role="status"]').textContent = crystalName(core) + (index >= 0 ? '已取回。' : '已放入砂里。');
    furnish();
  }

  function fillShelf() {
    const prev = panel.querySelector('.nursery__prev');
    const next = panel.querySelector('.nursery__next');
    const row = panel.querySelector('.nursery__cores');
    const hint = panel.querySelector('[role="status"]');
    const start = shelf * perShelf;
    prev.disabled = !shelf;
    next.disabled = start + perShelf >= cabinet.length;
    row.replaceChildren();
    const reset = () => { hint.textContent = cabinet.length ? '轻点晶核，放入或取回' : '静置柜里还没有晶核。'; };
    reset();
    for (const core of cabinet.slice(start, start + perShelf)) {
      const name = crystalName(core);
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-pressed', String(selected.includes(core.id)));
      const icon = surface(scene.height * .064, scene.height * .11);
      paintCrystal(icon, core, false);
      button.append(icon.canvas);
      button.onclick = () => toggle(core.id);
      button.onpointerenter = button.onfocus = () => { hint.textContent = name; };
      button.onpointerleave = button.onblur = reset;
      row.append(button);
    }
  }

  function sandStep() {
    panel.insertAdjacentHTML('beforeend', `<div class="nursery__sands">
      ${substrates.map(item => `<label><input type="radio" name="substrate" value="${item.id}"
        ${draft.substrate === item.id ? 'checked' : ''}>${item.name}</label>`).join('')}
    </div>`);
    panel.querySelector('.nursery__sands').onchange = event => {
      draft.substrate = event.target.value;
      L.Audio?.nurserySubmerge(tankGlass.cx, 'sand');
      furnish();
    };
    panel.insertAdjacentHTML('beforeend', '<p class="nursery__feeling">轻拨砂面，试试它怎样托住她。</p>');
    if (!ngplus) return;
    panel.insertAdjacentHTML('beforeend', `
      <div class="nursery__shelf">
        <h2>前世晶核
          <span ${cabinet.length <= perShelf ? 'hidden' : ''}>
            <button type="button" class="nursery__prev" aria-label="上一架">${ui('back')}</button>
            <button type="button" class="nursery__next" aria-label="下一架">${ui('next')}</button>
          </span>
        </h2>
        <div class="nursery__cores"></div>
        <p role="status"></p>
      </div>`);
    function turn(direction) {
      shelf += direction;
      fillShelf();
      panel.querySelector('.nursery__cores button').focus({ preventScroll: true });
    }
    panel.querySelector('.nursery__prev').onclick = () => turn(-1);
    panel.querySelector('.nursery__next').onclick = () => turn(1);
    fillShelf();
  }

  function choices(items, key, icon, choose) {
    const rows = document.createElement('div');
    rows.className = 'nursery__choices';
    for (const item of items) {
      const row = document.createElement('button');
      row.type = 'button';
      row.innerHTML = icon(item);
      row.append(item.name);
      if (key) row.setAttribute('aria-pressed', String(draft[key] === item.id));
      row.onclick = () => {
        if (locked) return;
        if (key) {
          draft[key] = item.id;
          reflect();
          for (const other of rows.children) other.setAttribute('aria-pressed', String(other === row));
          panel.querySelector('.nursery__continue').disabled = false;
        }
        choose(item);
      };
      rows.append(row);
    }
    panel.append(rows);
  }

  function greet(gesture, point) {
    if (step !== 4 || meeting || locked) return;
    meeting = true;
    draft.firstGesture = gesture;
    reflect();
    root.inert = true;
    if (container !== stage) container.focus({ preventScroll: true });
    root.classList.add('is-hatching');
    display.hatchBell(gesture, () => {
      if (events.signal.aborted || locked) return;
      root.classList.remove('is-hatching');
      root.inert = false;
      panel.innerHTML = `<h1 tabindex="-1">初见</h1>
        <p class="nursery__response" role="status">${responses[gesture]}</p>
        <button class="nursery__continue" type="button">带她去观察舱 ${ui('next')}</button>
        <button class="nursery__again" type="button">再试一次</button>
        <button class="nursery__back" type="button">${ui('back')}重新调谐</button>`;
      panel.querySelector('.nursery__again').onclick = () => render(true);
      panel.querySelector('.nursery__back').onclick = back;
      panel.querySelector('.nursery__continue').onclick = () => finish(draft);
      panel.querySelector('h1').focus({ preventScroll: true });
    }, point);
  }

  function back() {
    step--;
    render();
  }

  function render(replay = false) {
    meeting = false;
    delete draft.firstGesture;
    root.dataset.step = numerals[step];
    const steps = numerals.map((n, i) => i === step ? `<span aria-current="step">${n}</span>` : n);
    panel.innerHTML = `
      <div class="nursery__steps" aria-label="第${'一二三四五'[step]}步，共五步">${steps.join('<i></i>')}</div>
      <h1 tabindex="-1">${titles[step]}</h1>`;
    display.stage(step, draft, replay);
    reflect();
    if (step === 0) sandStep();
    if (step === 1) {
      choices(decor, 'decorId', item => `<span style="color:${colours[item.kind]}">${forItem(item)}</span>`,
        item => display.imprint(item, colours[item.kind]));
    }
    if (step === 2) {
      choices(waterSamples, 'sampleId', item => `<span class="nursery__tint" style="color:${item.tint}">${ui('drop')}</span>`,
        item => {
          display.drop(undefined, item);
          panel.querySelector('[role="status"]').textContent = feedHints[item.id];
        });
      panel.insertAdjacentHTML('beforeend', `<p class="nursery__feeling" role="status">${feedHints[draft.sampleId] ?? '选一支试滴。轻点水面可换落点。'}</p>`);
    }
    if (step === 3) tuningStep();
    if (step === 4) {
      choices(firstGestures, null, item => gestures[item.id], item => greet(item.id));
      panel.insertAdjacentHTML('beforeend', '<p class="nursery__response" role="status">长按缸壁、双敲，或轻触左灯。</p>');
    }
    const nextText = step === 2 ? '用这支，开始调谐' : '继续';
    panel.insertAdjacentHTML('beforeend', `
      <div class="nursery__nav">
        ${step > 0 ? `<button type="button" class="nursery__back">${ui('back')}${step === 4 ? '重新调谐' : '上一步'}</button>` : ''}
        ${step < 4 ? `<button type="button" class="nursery__continue">${nextText} ${ui('next')}</button>` : ''}
        ${step === 4 ? `<span class="nursery__locked">${tuningAt(draft.flow).label} · 已定型</span>` : ''}
      </div>`);
    if (step) panel.querySelector('.nursery__back').onclick = back;
    const next = panel.querySelector('.nursery__continue');
    if (next) {
      next.disabled = (step === 1 && !draft.decorId) || (step === 2 && !draft.sampleId);
      next.onclick = () => {
        step++;
        render();
      };
    }
    if (step === 3) describe();
    panel.querySelector('h1').focus({ preventScroll: true });
  }

  function finish(selection) {
    if (locked || events.signal.aborted) return;
    locked = true;
    root.inert = true;
    if (container !== stage) container.focus({ preventScroll: true });
    stopIdle?.();
    const payload = dormant ? undefined : { draft: { ...selection }, coreIds: [...selected] };
    async function submit() {
      if (events.signal.aborted) return;
      try {
        const result = await onComplete(payload);
        if (result === false) throw new Error('未完成塑形');
      } catch {
        if (events.signal.aborted) return;
        root.inert = false;
        root.classList.add('is-retrying');
        for (const child of root.children) child.inert = child !== panel;
        panel.innerHTML = `
          <p role="alert">刚才没能记下这一次。</p>
          <button class="nursery__continue" type="button">重试 ${ui('next')}</button>`;
        const retry = panel.querySelector('button');
        retry.onclick = () => {
          retry.disabled = true;
          root.inert = true;
          submit();
        };
        retry.focus({ preventScroll: true });
      }
    }
    submit();
  }

  function remember() {
    panel.innerHTML = `
      <p class="nursery__inscription">水还在流。</p>
      <button class="nursery__archive" type="button">继续归档 ${ui('next')}</button>`;
    panel.querySelector('button').onclick = () => finish();
    // Count only visible, unoccupied time. Holding a dial pauses the countdown.
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let last = performance.now();
    const reset = () => { last = performance.now(); };
    const active = new Set();
    const opts = { signal: events.signal, capture: true };
    root.addEventListener('pointerdown', e => active.add(e.pointerId), opts);
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, e => { active.delete(e.pointerId); reset(); }, opts);
    }
    window.addEventListener('blur', () => { active.clear(); reset(); }, opts);
    document.addEventListener('visibilitychange', reset, opts);
    for (const type of ['keydown', 'wheel', 'focusin']) root.addEventListener(type, reset, opts);
    stopIdle = L.loop.add(() => {
      if (active.size || document.hidden || reduced.matches || stage.hasAttribute('data-reduced-motion')) reset();
      else if (performance.now() - last >= 8000) finish();
    });
  }

  function dispose() {
    if (events.signal.aborted) return;
    events.abort();
    stopIdle?.();
    display.dispose();
    root.remove();
    if (previousSpace === undefined) delete stage.dataset.nursery;
    else stage.dataset.nursery = previousSpace;
    previousFocus?.focus({ preventScroll: true });
  }

  signal?.addEventListener('abort', dispose, { once: true, signal: events.signal });
  furnish();
  if (dormant) remember();
  else {
    root.insertAdjacentHTML('beforeend', `
      ${ngplus ? `<button class="nursery__return" type="button">${ui('back')}返回归档</button>` : ''}
      <div class="nursery__actions">
        ${preview ? `<button type="button" aria-label="切换界面缩放">${ui('settings')}</button>` : ''}
        <button class="nursery__skip" type="button">跳过</button>
      </div>`);
    if (ngplus) root.querySelector('.nursery__return').onclick = () => {
      dispose();
      onBack();
    };
    if (preview) root.querySelector('.nursery__actions button').onclick = () => {
      stage.dataset.fontScale = stage.dataset.fontScale === 'large' ? 'normal' : 'large';
    };
    root.querySelector('.nursery__skip').onclick = () => finish({ skipped: true });
    render();
  }
  return {
    resize() {
      if (!events.signal.aborted) display.resize();
    },
    dispose,
  };
}
