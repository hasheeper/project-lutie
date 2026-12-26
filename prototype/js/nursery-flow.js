import { rhythms } from './runtime/game/nursery-memory.js';
import {
  substrates, nurseryDecor, nurseryDecorIds, waterSamples, firstGestures, tuningAt,
} from './runtime/game/nursery.js';
import { mountNursery } from './nursery-motion.js';
import { installBalance } from './nursery-dials.js';
import './console-optics.js';
import './console.js';
import { printCores, tube } from './ending-exhibit.js';
import { submergedCore } from './nursery-orb.js';

const positions = [
  { x: .19, height: .108 }, { x: .77, height: .091 }, { x: .36, height: .073 },
];
const perShelf = 5;
const colours = {
  touch: '#ffdab2', light: '#fff5bf', sound: '#aedaff', taste: '#ffc1b6', ether: '#a1f7ec',
};
// The player sees what happened in the tank. The newborn's own vocabulary
// and the evidence available to the GM live in nursery-memory.
const decorHints = {
  pebble: '刚碰到就滑开了。',
  shard: '她在追那几片碎光。',
  ring: '嗡——她也跟着颤了两下。',
  'silver-spoon': '贴了一会儿，勺子也暖了。',
  'lamp-prism': '水里映出了一小段彩虹。',
  'picture-leaf': '每翻一页，她就动一下。',
  'music-box': '曲子慢下来了。',
  'moisture-blanket': '水珠还挂在她身上。',
  'ocean-shell': '听见海浪声，她转了个身。',
  'ether-sand': '星砂沉下去，她也亮了起来。',
  'glass-float': '一松手，浮球又弹了上来。',
  'drift-bottle': '她抱着瓶子往下沉了。',
  'nacre-shell': '贝壳上闪过一道蓝光。',
  'field-scope': '远处的灯也看得清了。',
  'storm-glass': '瓶子里下雪了！',
  'sound-box': '呜——是汽笛声。',
  'thermo-card': '她碰过的地方变色了。',
  'herbarium-press': '叶子一响，她就抖了一下。',
  'magnifying-glass': '光聚成了一个小亮点。',
  'waterproof-marker': '画的线没被水冲掉。',
};
const sampleEffects = {
  bay: '回池或去浅台，更快平静下来',
  shoal: '在浅台和生活区多补一点水',
  well: '凝润满时，上岸更省水',
  tide: '探索或等你回来时，少受些刺激',
};
const feedHints = {
  bay: '水绕了一圈，她不抖了。',
  shoal: '水珠在她身上铺开了。',
  well: '咦？里面又亮了一下。',
  tide: '第二波水一来，她就跟上了。',
};
const responses = {
  palm: '她也贴到玻璃上来了。',
  knock: '噗，噗。正好两颗泡泡。',
  lamp: '她追着灯光游了过去。',
  watch: '我还没动，她就先凑过来了。',
};
const numerals = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];
const stops = [1, .75, .5, .25, 0];
const gestureHint = '长按或双击缸壁，也可以点左灯。';

function difference(factor) {
  const value = Math.round((factor - 1) * 10000) / 100;
  if (value === 0) return '如常';
  return (value > 0 ? '+' : '−') + Math.abs(value) + '%';
}

function film(shape) {
  return `<i aria-hidden="true" class="glass nursery__film" data-glass="${shape}"></i>`;
}

function crystalName(core) {
  const name = core.name.trim();
  if (!name || /[\p{Number}\p{Script=Latin}%％]/u.test(name)) return core.isMind ? '心念晶核' : '记忆晶核';
  return name;
}

// The scene and the clock belong to the caller. Only the completed draft
// crosses the game boundary. The owner disposes the stage after its dissolve.
export function mountNurseryFlow(stage, scene, L, { mode, view, onComplete, onBack, signal, preview = false, container = stage, arriving = false }) {
  signal?.throwIfAborted();
  const dormant = mode === 'dormant';
  const ngplus = !dormant;
  const record = dormant ? view.nurseryTank : null;
  const draft = record ? { ...record } : { version: 2, substrate: substrates[0].id, flow: .5, lumen: .5, temperature: 20 };
  const cabinet = view.cabinet;
  const selected = dormant ? view.cradle.map(slot => slot.coreId) : [];
  const available = ngplus && view.nurseryDecorIds ? view.nurseryDecorIds : nurseryDecorIds();
  const decor = available.map(id => nurseryDecor.find(item => item.id === id)).filter(Boolean);
  const titles = ['铺底与埋核', '置入旧物', '第一次补液', '调谐与定型', '打个招呼'];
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
  const plate = root.querySelector('.nursery__plate');
  const panel = root.querySelector('.nursery__panel');
  if (ngplus) {
    const wing = document.createElement('div');
    wing.className = 'nursery__wing';
    root.append(wing);
    L.Console.mountWing(wing, 'right', { w: 518, h: 844 }, 'map');
    wing.append(panel);
  }
  let content;
  let readBalance;
  let step = 0;
  let shelf = 0;
  let page = 0;
  const trace = { touched: false, absorbed: false, answered: false };
  let locked = false;
  let stopIdle;
  let meeting = false;
  const display = mountNursery(root, scene, L, {
    dormant, arriving, initial: draft, tint: waterSamples.find(item => item.id === draft.sampleId)?.tint,
    onDials(values) {
      if (dormant || locked || step !== 3) return;
      Object.assign(draft, values);
      describe();
      reflect();
    },
    onTemperature(value) {
      draft.temperature = value;
      describeTrial('temperature');
    },
    onLightReturn(returned) {
      if (returned) trace.lightReturn = true;
      else delete trace.lightReturn;
      describeTrial();
    },
    onFollow() {
      if (locked || trace.answered || !meeting) return;
      trace.followed = true;
      answer('手一动，她也跟了过来。');
    },
    onGesture: greet,
    onContact() { trace.touched = true; },
    onDrop() {
      trace.absorbed = false;
      showNote('她转向了水滴。');
    },
    onAbsorb() {
      if (locked) return;
      trace.absorbed = true;
      showNote(feedHints[draft.sampleId]);
    },
    onTrial: describeTrial,
    onWatch(idle) {
      if (step !== 4 || meeting || locked || panel.inert) return;
      showNote(idle ? '她探出头来了。' : gestureHint);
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
        crystals.set(id, submergedCore(scene.height * positions[0].height, core));
      }
      return { id, image: crystals.get(id), ...positions[index] };
    }).filter(Boolean);
    display.show('cores', sand, buried);
    reflect();
  }

  function showNote(text) {
    content.querySelector('.nursery__note span').textContent = text;
  }

  function addNote(text) {
    content.insertAdjacentHTML('beforeend', `
      <p class="console-note nursery__note" role="status">${sense('ether')}<span></span></p>`);
    showNote(text);
  }

  function describeTrial(phase = '') {
    const tuning = panel.querySelector('.nursery__tuning');
    if (!tuning) return;
    tuning.dataset.phase = phase;
    const lines = draft.flow === .5
      ? ['水珠停了一下才滑落。', '星心颤了一下。']
      : draft.flow > .5
        ? ['膜收紧了，水珠还挂着。', '星心还在颤。']
        : ['水珠一下就滑落了。', '星心只动了一点。'];
    const rhythm = rhythms[draft.temperature];
    tuning.querySelector('[data-temperature]').textContent = rhythm.name;
    if (phase === 'temperature') {
      const reactions = { 19: '她先缩了一下，才探出头。', 20: '她马上就转过来了。', 21: '这次她多待了一会儿。' };
      return showNote(reactions[draft.temperature]);
    }
    if (phase === 'stimulus') return showNote(lines[1]);
    if (!phase && draft.lumen > .9) return showNote('太亮了，她躲开了。');
    if (!phase && trace.lightReturn) return showNote('她又探出头来了。');
    showNote(lines[0]);
  }

  function describe() {
    const body = tuningAt(draft.flow);
    const flow = Math.round(draft.flow * 100);
    const lumen = 100 - flow;
    readBalance(flow, lumen, body.label);
    panel.querySelector('[data-reading="flow"]').textContent = flow;
    panel.querySelector('[data-reading="lumen"]').textContent = lumen;
    for (const key of ['hydration', 'stimulus']) {
      const metric = panel.querySelector(`[data-reading="${key}"]`);
      metric.textContent = difference(body[key]);
      metric.classList.toggle('is-good', body[key] < 1);
      metric.classList.toggle('is-warn', body[key] > 1);
    }
    panel.querySelector('.nursery__continue').setAttribute('aria-label', '确认定型 · ' + body.label);
    describeTrial();
  }

  function tuningStep() {
    content.insertAdjacentHTML('beforeend', `
      <div class="nursery__tuning">
        <div class="nursery__instrument">
          <canvas width="720" height="392" aria-hidden="true"></canvas>
          <input class="nursery__balance" type="range" min="0" max="100" step="1"
            aria-label="调谐体质" title="沿刻度拖动，或转动底座旋钮">
          ${stops.map(flow => {
            const name = tuningAt(flow).label;
            return `<button type="button" data-stop="${flow * 100}" aria-label="${name}" title="${name}"></button>`;
          }).join('')}
          <button type="button" class="nursery__trial" aria-label="试一次回流">
            <canvas aria-hidden="true"></canvas>
            <b></b><span>${ui('tide')}试回流</span>
          </button>
        </div>
        <div class="nursery__supply">
          <span>流度 <b data-reading="flow"></b></span>
          <span>照度 <b data-reading="lumen"></b></span>
        </div>
        <dl aria-label="相对均衡的变化">
          <div><dt>${ui('drop')}干区耗水</dt><dd class="cslot-telem__val" data-reading="hydration"></dd></div>
          <div><dt>${ui('pressure')}初始刺激</dt><dd class="cslot-telem__val" data-reading="stimulus"></dd></div>
          <div><dt>${ui('still')}底座水温</dt><dd data-temperature></dd></div>
        </dl>
      </div>`);
    addNote('');
    readBalance = installBalance(content.querySelector('.nursery__instrument'), display.tune);
    panel.querySelector('.nursery__trial').onclick = display.trial;
  }

  function toggle(id) {
    const index = selected.indexOf(id);
    if (index >= 0) selected.splice(index, 1);
    else if (selected.length < positions.length) selected.push(id);
    else {
      showNote('已经放满了，最多三颗。');
      return;
    }
    const buttons = panel.querySelectorAll('.nursery__cores button');
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(selected.includes(cabinet[shelf * perShelf + i].id)));
    });
    const core = cabinet.find(item => item.id === id);
    showNote((index >= 0 ? '已取回「' : '已埋入「') + crystalName(core) + '」。');
    furnish();
  }

  function fillShelf() {
    const prev = panel.querySelector('.nursery__prev');
    const next = panel.querySelector('.nursery__next');
    const row = panel.querySelector('.nursery__cores');
    const start = shelf * perShelf;
    prev.disabled = !shelf;
    next.disabled = start + perShelf >= cabinet.length;
    row.replaceChildren();
    const reset = () => showNote(cabinet.length ? '点选晶核埋入，再点一次取回。' : '静置柜里还没有晶核。');
    reset();
    const visible = cabinet.slice(start, start + perShelf);
    for (const [slot, core] of visible.entries()) {
      const name = crystalName(core);
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-pressed', String(selected.includes(core.id)));
      button.innerHTML = tube(core, slot);
      const caption = document.createElement('span');
      caption.className = 'nursery__core-name';
      caption.textContent = name;
      button.append(caption);
      button.onclick = () => toggle(core.id);
      button.onpointerenter = button.onfocus = () => showNote(name);
      button.onpointerleave = button.onblur = reset;
      row.append(button);
    }
    printCores(row, visible);
  }

  function sandStep() {
    content.insertAdjacentHTML('beforeend', `<div class="nursery__sands">
      ${substrates.map(item => `<label><input type="radio" name="substrate" value="${item.id}"
        ${draft.substrate === item.id ? 'checked' : ''}>${film('choice')}
        <span class="nursery__specimen">${film('voiceKey')}</span>${item.name}</label>`).join('')}
    </div>`);
    content.querySelectorAll('.nursery__specimen').forEach((sample, index) => {
      sample.prepend(display.sandSample(index));
    });
    panel.querySelector('.nursery__sands').onchange = event => {
      draft.substrate = event.target.value;
      trace.touched = false;
      L.Audio?.nurserySubmerge(tankGlass.cx, 'sand');
      furnish();
    };
    content.insertAdjacentHTML('beforeend', '<p class="nursery__sand-hint">轻点砂面，看看她的反应。</p>');
    if (!ngplus) return;
    content.insertAdjacentHTML('beforeend', `
      <div class="nursery__shelf">
        <h2>前世晶核
          <span ${cabinet.length <= perShelf ? 'hidden' : ''}>
            <button type="button" class="nursery__prev" aria-label="上一架">${ui('back')}</button>
            <button type="button" class="nursery__next" aria-label="下一架">${ui('next')}</button>
          </span>
        </h2>
        <div class="nursery__cores"></div>
      </div>`);
    addNote('');
    function turn(direction) {
      shelf += direction;
      fillShelf();
      panel.querySelector('.nursery__cores button').focus({ preventScroll: true });
    }
    panel.querySelector('.nursery__prev').onclick = () => turn(-1);
    panel.querySelector('.nursery__next').onclick = () => turn(1);
    fillShelf();
  }

  function choices(items, key, icon, choose, details) {
    const rows = document.createElement('div');
    rows.className = 'nursery__choices';
    for (const item of items) {
      const row = document.createElement('button');
      row.type = 'button';
      row.innerHTML = film('choice') + icon(item);
      row.append(item.name);
      if (details) {
        const detail = document.createElement('small');
        detail.textContent = details[item.id];
        row.append(detail);
        row.setAttribute('aria-label', item.name);
        row.setAttribute('aria-description', detail.textContent);
      }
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
    content.prepend(rows);
    L.Glass.mountAll(rows);
  }

  function decorStep() {
    const pages = Math.ceil(decor.length / perShelf);
    let pager;
    if (pages > 1) {
      pager = document.createElement('nav');
      pager.className = 'nursery__pages';
      pager.setAttribute('aria-label', '旧物翻页');
      pager.innerHTML = `
        <button type="button" aria-label="上一页旧物">${ui('back')}</button>
        ${Array.from({ length: pages }, (_, index) => {
          const label = '第' + (index + 1).toLocaleString('zh-Hans-u-nu-hanidec') + '页';
          return `<button type="button" class="nursery__page" aria-label="${label}" title="${label}">${sense('ether')}</button>`;
        }).join('')}
        <button type="button" aria-label="下一页旧物">${ui('next')}</button>`;
      pager.firstElementChild.onclick = event => turn(page - 1, event);
      pager.lastElementChild.onclick = event => turn(page + 1, event);
      pager.querySelectorAll('.nursery__page').forEach((button, index) => {
        button.onclick = event => turn(index, event);
      });
      content.append(pager);
    }
    addNote('');
    function turn(target, event) {
      if (event && target === page) return;
      page = target;
      if (pager) {
        pager.firstElementChild.disabled = page === 0;
        pager.lastElementChild.disabled = page + 1 === pages;
        pager.querySelectorAll('.nursery__page').forEach((button, index) => {
          button.ariaCurrent = index === page ? 'page' : null;
        });
      }
      panel.querySelector('.nursery__choices')?.remove();
      const start = page * perShelf;
      const visible = decor.slice(start, start + perShelf);
      const selected = decor.find(item => item.id === draft.decorId);
      if (!selected) showNote('选一件旧物放在缸边。');
      else showNote(visible.includes(selected) ? decorHints[selected.id] : '已选「' + selected.name + '」');
      choices(visible, 'decorId',
        item => `<span style="color:${colours[item.kind]}">${forItem(item)}</span>`,
        item => {
          display.imprint(item, colours[item.kind]);
          showNote(decorHints[item.id]);
        });
      if (event?.detail === 0) content.querySelector('.nursery__choices button').focus({ preventScroll: true });
    }
    turn(page);
  }

  function answer(line) {
    trace.answered = true;
    content.querySelector('.nursery__reply').remove();
    const reaction = document.createElement('span');
    reaction.textContent = line;
    content.querySelector('.nursery__response').append(reaction);
    content.querySelector('.nursery__guide')?.remove();
    const enter = panel.querySelector('.nursery__continue');
    enter.disabled = false;
    if (document.activeElement === panel.querySelector('h1')) enter.focus({ preventScroll: true });
  }

  function greet(gesture, point) {
    if (step !== 4 || meeting || locked) return;
    meeting = true;
    draft.firstGesture = gesture;
    reflect();
    for (const child of root.children) child.inert = child !== plate;
    if (container !== stage) container.focus({ preventScroll: true });
    display.hatchBell(gesture, image => {
      if (events.signal.aborted || locked) return;
      for (const child of root.children) child.inert = false;
      panel.querySelector('h1').textContent = '初见';
      const hint = { palm: '按住缸壁，左右拖动', lamp: '拖动缸里的光斑' }[gesture];
      content.classList.add('nursery__meeting');
      content.innerHTML = `
        <div class="nursery__portrait" aria-hidden="true">
          <canvas width="530" height="500"></canvas>
        </div>
        <div class="nursery__greeting">
          <p class="nursery__response" role="status">${responses[gesture]}</p>
          ${hint ? `<p class="nursery__guide">${hint}</p>` : ''}
        </div>
        <div class="nursery__choices">
          <button class="nursery__reply" type="button">${film('choice')}${ui('tide')}${gesture === 'knock' ? '再敲一下' : '轻敲玻璃'}</button>
          <button class="nursery__again" type="button">${film('choice')}${ui('back')}再试一次</button>
        </div>`;
      // Keep the pose from this greeting while she swims on in the tank.
      const portrait = content.querySelector('canvas');
      portrait.getContext('2d').drawImage(image, 0, 0, portrait.width, portrait.height);
      panel.querySelector('.nursery__locked').outerHTML =
        `<button class="nursery__continue" type="button">${film('confirmAccept')}带她去观察舱 ${ui('next')}</button>`;
      L.Glass.mountAll(panel);
      const reply = panel.querySelector('.nursery__reply');
      const enter = panel.querySelector('.nursery__continue');
      reply.onclick = () => {
        if (locked || trace.answered) return;
        reply.disabled = enter.disabled = true;
        panel.querySelector('h1').focus({ preventScroll: true });
        display.reply(() => {
          if (locked || !reply.isConnected) return;
          answer('咚。她转过来了。');
        });
      };
      panel.querySelector('.nursery__again').onclick = () => changeStep(step);
      enter.onclick = () => finish(draft);
      panel.querySelector('h1').focus({ preventScroll: true });
    }, point);
  }

  function changeStep(target) {
    if (locked || panel.inert) return;
    plate.inert = panel.inert = true;
    root.classList.add('is-changing');
    display.settle(target, () => {
      if (locked || events.signal.aborted) return;
      const replay = target === step;
      step = target;
      plate.inert = panel.inert = false;
      root.classList.remove('is-changing');
      render(replay);
    });
  }

  function render(replay = false) {
    meeting = false;
    delete draft.firstGesture;
    trace.answered = false;
    delete trace.followed;
    if (step <= 3) delete trace.lightReturn;
    root.dataset.step = numerals[step];
    readBalance = undefined;
    panel.innerHTML = `
      <header>
        <div class="nursery__progress" role="img" aria-label="第${'一二三四五'[step]}步，共五步">
          ${L.Icons.reticle(numerals[step], { seed: 'nursery', tone: 'cyan' })}
        </div>
        <h1 tabindex="-1">${titles[step]}</h1>
      </header>
      <div class="nursery__body"></div>`;
    content = panel.querySelector('.nursery__body');
    if (step === 0) sandStep();
    if (step === 1) decorStep();
    if (step === 2) {
      choices(waterSamples, 'sampleId', item => `<span class="nursery__tint" style="color:${item.tint}">${film('voiceKey')}${ui('drop')}</span>`,
        item => display.drop(undefined, item), sampleEffects);
      addNote(feedHints[draft.sampleId] ?? '选一支试滴。点水面换位置。');
    }
    if (step === 3) tuningStep();
    if (step === 4) {
      choices(firstGestures, null, item => gestures[item.id], item => greet(item.id));
      addNote(gestureHint);
    }
    const nextText = step === 3 ? '确认定型' : step === 2 ? '开始调谐' : '继续';
    panel.insertAdjacentHTML('beforeend', `
      <div class="nursery__nav">
        ${step > 0 ? `<button type="button" class="nursery__back">${ui('back')}${step === 4 ? '重新调谐' : '上一步'}</button>` : ''}
        ${step < 4 ? `<button type="button" class="nursery__continue">${film('confirmAccept')}${nextText} ${ui('next')}</button>` : ''}
        ${step === 4 ? `<span class="nursery__locked">${tuningAt(draft.flow).label} · ${rhythms[draft.temperature].name}</span>` : ''}
      </div>`);
    if (step) panel.querySelector('.nursery__back').onclick = () => changeStep(step - 1);
    const next = panel.querySelector('.nursery__continue');
    if (next) {
      next.disabled = (step === 1 && !draft.decorId) || (step === 2 && !draft.sampleId);
      next.onclick = () => changeStep(step + 1);
    }
    L.Glass.mountAll(panel);
    if (step === 3) describe();
    display.stage(step, draft, replay);
    reflect();
    if (step === 2 && draft.sampleId && !trace.absorbed) {
      display.drop(undefined, waterSamples.find(item => item.id === draft.sampleId));
    }
    panel.querySelector('h1').focus({ preventScroll: true });
  }

  function finish(selection) {
    if (locked || events.signal.aborted) return;
    locked = true;
    stopIdle?.();
    root.classList.remove('is-changing');
    panel.inert = false;
    for (const child of root.children) child.inert = !child.contains(panel);
    const payload = dormant ? undefined : {
      draft: { ...selection }, coreIds: [...selected], ...(selection.version === 2 && { trace: { ...trace } }),
    };
    async function submit() {
      if (events.signal.aborted) return;
      root.inert = true;
      if (container !== stage) container.focus({ preventScroll: true });
      let pending;
      const wait = setTimeout(() => {
        if (events.signal.aborted || preview || container.inert) return;
        pending = document.createElement('p');
        pending.className = 'nursery__pending';
        pending.setAttribute('role', 'status');
        pending.textContent = '正在准备观察舱……';
        container.append(pending);
      }, 1500);
      try {
        const result = await onComplete(payload);
        if (result === false) throw new Error('未完成塑形');
      } catch {
        if (events.signal.aborted) return;
        root.inert = false;
        root.classList.add('is-retrying');
        panel.innerHTML = `
          <p role="alert">保存失败，请重试。</p>
          <div class="nursery__nav">
            <button class="nursery__continue" type="button">${film('confirmAccept')}重试 ${ui('next')}</button>
          </div>`;
        L.Glass.mountAll(panel);
        const retry = panel.querySelector('button');
        retry.onclick = submit;
        retry.focus({ preventScroll: true });
      } finally {
        clearTimeout(wait);
        pending?.remove();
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
      ${ngplus ? `<button class="nursery__return" type="button" aria-label="返回归档" title="返回归档">${ui('return')}</button>` : ''}
      <div class="nursery__actions">
        ${preview ? `<button type="button" aria-label="切换界面缩放">${ui('settings')}</button>` : ''}
        <button class="nursery__skip" type="button" aria-label="跳过" title="跳过">${ui('skip')}</button>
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
    arrive() {
      display.arrive();
      panel.querySelector('h1').focus({ preventScroll: true });
    },
    depart: display.depart,
    resize() {
      if (!events.signal.aborted) display.resize();
    },
    dispose,
  };
}
