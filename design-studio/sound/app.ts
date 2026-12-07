import {
  createKomaSound,
  defaultPack,
  renderSound,
  runAudit,
  wav,
  type Sound,
  type Macros,
} from '../../src/audio/index.ts';
import { dbfs } from '../../src/audio/core/audit.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const pack = structuredClone(defaultPack);
let audio: Sound | undefined,
  starting: Promise<Sound> | undefined,
  selected = 'ui.gel.down';
let view = false,
  bed = false,
  music = false,
  muted = false;
function simulation() {
  if (!audio) return;
  const scene = $<HTMLSelectElement>('scene').value;
  audio.setSpace(
    scene === 'terminal' || scene === 'system' ? 'window' : scene,
    scene === 'terminal' ? 'terminal' : scene === 'system' ? 'system_sheet' : 'none',
    view,
  );
  for (const key of ['hydration', 'pressure', 'cycle'])
    audio.setParam(key, Number($<HTMLInputElement>(key).value));
}
async function enable() {
  if (!starting) {
    const ctx = new AudioContext();
    const resumed = ctx.resume();
    starting = createKomaSound({ context: ctx, pack })
      .then(async (s) => {
        await resumed;
        await s.engine.unlock();
        audio = s;
        simulation();
        $('backend').textContent = s.engine.reverb.mode + ' · ' + ctx.sampleRate / 1000 + ' kHz';
        $('power').textContent = '静音监听';
        $('status').textContent = '监听中';
        meters(s);
        return s;
      })
      .catch((e) => {
        starting = undefined;
        void ctx.close();
        $('status').textContent = '启动失败 · ' + String(e);
        throw e;
      });
  }
  return starting;
}
$('power').onclick = async () => {
  if (!audio) {
    await enable();
    return;
  }
  muted = !muted;
  if (muted) audio.snapshots.modulators.add('muted_bg');
  else audio.snapshots.modulators.delete('muted_bg');
  simulation();
  $('power').textContent = muted ? '恢复监听' : '静音监听';
  $('status').textContent = muted ? '已静音' : '监听中';
};
const macroLabels: Record<keyof Macros, string> = {
  warmth: '暖度',
  viscosity: '黏度',
  echoDepth: '回声深度',
  damping: '高频阻尼',
  glassCutoffHz: '隔窗截止',
  detuneFlutter: '磁带微颤',
  panWidth: '声像宽度',
};
for (const key of Object.keys(pack.macros) as (keyof Macros)[]) {
  const label = document.createElement('label');
  label.className = 'macro';
  label.append(macroLabels[key]);
  const input = document.createElement('input'),
    value = document.createElement('output');
  input.type = 'range';
  input.min = key === 'glassCutoffHz' ? '350' : '0';
  input.max = key === 'glassCutoffHz' ? '4800' : key === 'panWidth' ? '.35' : '1';
  input.step = key === 'glassCutoffHz' ? '10' : '.01';
  input.setAttribute('aria-label', macroLabels[key]);
  input.value = String(pack.macros[key]);
  const dial = document.createElement('span');
  dial.className = 'dial';
  dial.title = '上下拖动调节，方向键微调';
  dial.append(input);
  const low = Number(input.min),
    span = Number(input.max) - low;
  const show = () => {
    const n = Number(input.value);
    pack.macros[key] = n;
    audio?.setMacro(key, n);
    value.textContent = key === 'glassCutoffHz' ? n + ' Hz' : n.toFixed(2);
    const sweep = (270 * (n - low)) / span;
    dial.style.setProperty('--sweep', sweep + 'deg');
    dial.style.setProperty('--angle', sweep - 135 + 'deg');
    input.setAttribute('aria-valuetext', value.textContent);
  };
  let origin: { id: number; x: number; y: number; value: number } | undefined;
  dial.onpointerdown = (e) => {
    if (origin || e.button !== 0) return;
    e.preventDefault();
    input.focus();
    dial.setPointerCapture(e.pointerId);
    origin = { id: e.pointerId, x: e.clientX, y: e.clientY, value: Number(input.value) };
  };
  dial.onpointermove = (e) => {
    if (origin?.id !== e.pointerId || !origin) return;
    const delta = (origin.y - e.clientY + e.clientX - origin.x) / (e.shiftKey ? 800 : 140);
    input.value = String(origin.value + span * delta);
    show();
  };
  dial.onlostpointercapture = () => {
    origin = undefined;
  };
  input.oninput = show;
  show();
  label.append(dial, value);
  $('macros').append(label);
}
const groups = new Map<string, HTMLElement>();
for (const [id, cue] of Object.entries(pack.cues)) {
  const family = cue.synth.split('.')[0];
  const group =
    family === 'fluidic'
      ? '流体胶质'
      : id.startsWith('web.')
        ? '认知星图'
        : family === 'bio'
          ? '生理律动'
          : '深海声纳';
  if (!groups.has(group)) {
    const row = document.createElement('div'),
      title = document.createElement('h3'),
      pads = document.createElement('div');
    row.className = 'group';
    pads.className = 'pads';
    title.textContent = group;
    row.append(title, pads);
    $('matrix').append(row);
    groups.set(group, pads);
  }
  const btn = document.createElement('button');
  btn.textContent = cue.label;
  btn.dataset.cue = id;
  groups.get(group)!.append(btn);
  btn.onclick = async (event) => {
    const sound = await enable();
    selected = id;
    document.querySelectorAll('[data-cue]').forEach((b) => b.classList.toggle('selected', b === btn));
    $('selected').textContent = id;
    if (id === 'ui.focus.in' || id === 'ui.focus.out') {
      $<HTMLSelectElement>('scene').value = id === 'ui.focus.in' ? 'terminal' : 'window';
      simulation();
    }
    const x = event.detail ? event.clientX / window.innerWidth : 0.5;
    sound.setParam('pointerX', x);
    sound.trigger(id, sound.engine.ctx.currentTime, x);
  };
}
$('selected').textContent = selected;
document.querySelector('[data-cue]')!.classList.add('selected');
for (const id of ['scene', 'hydration', 'pressure', 'cycle'])
  $(id).oninput = () => {
    $('year').textContent = 'CYCLE ' + $<HTMLInputElement>('cycle').value.padStart(2, '0');
    simulation();
  };
$('view').onclick = async () => {
  await enable();
  view = !view;
  $('view').setAttribute('aria-pressed', String(view));
  simulation();
};
$('bed').onclick = async () => {
  const s = await enable();
  bed = !bed;
  s.bed(bed);
  $('bed').setAttribute('aria-pressed', String(bed));
};
$('music').onclick = async () => {
  const s = await enable();
  music = !music;
  s.music(music);
  $('music').setAttribute('aria-pressed', String(music));
};
$('dead').onclick = async () => {
  const s = await enable();
  s.trigger('web.star.dead');
};
const pad = $('pad');
let pointer: number | undefined,
  dragging = false,
  x = 0;
function tension(n: number) {
  x = Math.max(0, Math.min(1, n));
  const value = Math.round(x * 100);
  pad.style.setProperty('--pos', 4 + x * 92 + '%');
  $('tension').textContent = '张力 ' + value + '%';
  pad.setAttribute('aria-valuenow', String(value));
  audio?.setParam('pointerX', x);
  audio?.setParam('dragTension', x);
}
async function start() {
  dragging = true;
  const s = await enable();
  if (dragging) {
    s.startDrag();
    tension(x);
  }
}
function end(connect: boolean) {
  dragging = false;
  pointer = undefined;
  audio?.stopDrag(connect);
  tension(0);
}
pad.onpointerdown = (e) => {
  if (pointer !== undefined) return;
  pointer = e.pointerId;
  pad.setPointerCapture(pointer);
  tension((e.clientX - pad.getBoundingClientRect().left) / pad.clientWidth);
  void start();
};
pad.onpointermove = (e) => {
  if (e.pointerId === pointer) tension((e.clientX - pad.getBoundingClientRect().left) / pad.clientWidth);
};
pad.onpointerup = (e) => {
  if (e.pointerId === pointer) end(true);
};
pad.onlostpointercapture = () => {
  if (dragging) end(false);
};
pad.onpointercancel = () => end(false);
pad.onkeydown = (e) => {
  if (e.key === 'Escape') end(false);
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) {
      if (dragging) end(true);
      else void start();
    }
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    if (!dragging) void start();
    tension(x + (e.key === 'ArrowRight' ? 0.05 : -0.05));
  }
};
pad.onblur = () => {
  if (dragging) end(false);
};
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
$('export').onclick = () =>
  download(new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }), 'lutie.v1.json');
$('download').onclick = async () => {
  const id = selected;
  const { pcm } = await renderSound(id, structuredClone(pack));
  download(wav(pcm), id + '.wav');
};
$('audit').onclick = async () => {
  const button = $<HTMLButtonElement>('audit');
  button.disabled = true;
  const table = document.querySelector('table')!,
    body = table.tBodies[0];
  body.replaceChildren();
  table.hidden = false;
  try {
    const rows = await runAudit(structuredClone(pack), (r) => {
      const cue = pack.cues[r.id];
      const near =
        r.peakDb > -2 ||
        r.dc >= 0.0018 ||
        (cue && r.tailDb >= -70) ||
        (cue?.bus === 'sfx_ui' && r.fatigue >= 0.2) ||
        (r.id === 'ui.sonar.hover' && r.warm < 0.8) ||
        (r.id === 'music.space' && r.silence < 0.45);
      const row = body.insertRow();
      row.className = !r.passed ? 'fail' : near ? 'marginal' : 'pass';
      for (const value of [
        r.id,
        r.peakDb.toFixed(1),
        r.dc.toExponential(1),
        cue ? r.tailDb.toFixed(1) : '—',
        pct(r.fatigue),
        pct(r.warm),
        pct(r.high),
        pct(r.silence),
        String(r.notes ?? '—'),
        !r.passed ? '超限' : near ? '临界' : '通过',
      ])
        row.insertCell().textContent = value;
      $('auditStatus').textContent = '已测 ' + r.id;
    });
    $('auditStatus').textContent = rows.filter((r) => r.passed).length + ' / ' + rows.length + ' 通过';
  } catch (e) {
    $('auditStatus').textContent = '体检失败 · ' + String(e);
  } finally {
    button.disabled = false;
  }
};
const pct = (x: number) => (100 * x).toFixed(1) + '%';
const canvas = $<HTMLCanvasElement>('fft'),
  g = canvas.getContext('2d')!;
let scale = 1;
function draw(bins?: Float32Array, rate = 48000) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const pixelsW = Math.round(w * scale),
    pixelsH = Math.round(h * scale);
  if (pixelsW !== canvas.width || pixelsH !== canvas.height) {
    canvas.width = pixelsW;
    canvas.height = pixelsH;
  }
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, w, h);
  const left = 29,
    right = w - 9,
    top = 15,
    bottom = h - 19;
  const pos = (hz: number) => left + (Math.log(hz / 20) / Math.log(800)) * (right - left);
  const y = (db: number) => bottom - ((Math.max(-85, Math.min(0, db)) + 85) / 85) * (bottom - top);
  g.font = '10px monospace';
  g.fillStyle = '#a4bdaf';
  g.strokeStyle = '#325049';
  g.lineWidth = 1;
  for (const db of [-12, -36, -60]) {
    g.fillText(String(db), 0, y(db) + 3);
    g.beginPath();
    g.moveTo(left, y(db));
    g.lineTo(right, y(db));
    g.stroke();
  }
  for (const hz of [20, 100, 450, 1000, 4000, 16000]) {
    const x = pos(hz);
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x, bottom);
    g.stroke();
    g.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), Math.min(right - 16, x - 4), h - 4);
  }
  g.fillStyle = 'rgba(214,164,85,.11)';
  g.fillRect(pos(1000), top, pos(4000) - pos(1000), bottom - top);
  g.strokeStyle = '#a78b62';
  g.setLineDash([3, 4]);
  g.strokeRect(pos(1000), top, pos(4000) - pos(1000), bottom - top);
  g.setLineDash([]);
  g.fillStyle = '#d0b48c';
  g.fillText('疲劳敏感区', pos(1000) + 4, top + 12);
  g.strokeStyle = '#9de9d0';
  g.beginPath();
  for (let x = left; x <= right; x++) {
    const hz = 20 * 800 ** ((x - left) / (right - left));
    const bin = bins?.[Math.min(bins.length - 1, Math.round((hz / (rate / 2)) * bins.length))] ?? -85;
    if (x === left) g.moveTo(x, y(bin));
    else g.lineTo(x, y(bin));
  }
  g.stroke();
}
new ResizeObserver(() => {
  scale = Math.min(2, devicePixelRatio);
  draw();
}).observe(canvas);
function meters(sound: Sound) {
  const analyser = sound.engine.analyser,
    bins = new Float32Array(analyser.frequencyBinCount),
    wave = new Float32Array(analyser.fftSize);
  let last = 0;
  function frame(now: number) {
    if (sound.engine.ctx.state === 'closed') return;
    if (!document.hidden && now - last > 40) {
      last = now;
      analyser.getFloatFrequencyData(bins);
      analyser.getFloatTimeDomainData(wave);
      let peak = 0,
        sum = 0;
      for (const x of wave) {
        peak = Math.max(peak, Math.abs(x));
        sum += x * x;
      }
      for (const [id, value] of [
        ['peak', dbfs(peak)],
        ['rms', dbfs(Math.sqrt(sum / wave.length))],
      ] as const) {
        $(id).textContent = value <= -100 ? '−∞' : value.toFixed(1);
        $<HTMLMeterElement>(id + 'Bar').value = value;
      }
      draw(bins, sound.engine.ctx.sampleRate);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
addEventListener('pagehide', (event) => {
  if (!event.persisted && audio) {
    const ctx = audio.engine.ctx;
    audio.dispose();
    if ('close' in ctx) void ctx.close();
  }
});
