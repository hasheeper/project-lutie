import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, keys } from '../src/browser/store-v3.ts';
import { SampleLibrary, Sampler } from '../src/audio/dsp/sampler.ts';
import { SnapshotStack } from '../src/audio/core/snapshots.ts';
import { BGM_META, resolveMusicSlot } from '../src/audio/dsp/music-deck.ts';
import { installAudio, soundSpace, soundVitals } from '../src/audio/lutie-bridge.ts';

const audio = {
  audioMaster: 0.8, audioBgm: 0.7, audioAmbience: 0.6, audioSfx: 0.75, audioVoice: 0.7,
  heartbeatEcho: true, paneFilterVivid: false,
};
const preferences = settings => Object.fromEntries(Object.keys(audio).map(key => [key, settings[key]]));

test('old saves acquire the audio defaults and valid settings survive a reload', () => {
  const disk = new Map([[keys.settings, JSON.stringify({ raster: false, pace: 0.3 })]]);
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value),
    removeItem: key => disk.delete(key) };
  let game = createGame({ storage });
  assert.deepEqual(preferences(game.settings), audio);
  const chosen = { audioMaster: 0, audioBgm: 1, audioAmbience: 0.31, audioSfx: 0.41, audioVoice: 0.51,
    heartbeatEcho: false, paneFilterVivid: true };
  for (const [key, value] of Object.entries(chosen)) assert.ok(game.setSetting(key, value));
  assert.equal(game.setSetting('audioBgm', 1.01), false);
  assert.equal(game.setSetting('audioVoice', NaN), false);
  assert.equal(game.setSetting('heartbeatEcho', 1), false);
  game = createGame({ storage });
  assert.deepEqual(preferences(game.settings), chosen);
  assert.equal(game.settings.raster, false);
  assert.equal(game.settings.pace, 0.3);
});

test('stored malformed audio values fall back independently', () => {
  const game = createGame({ storage: {
    getItem: key => key === keys.settings ? '{"audioMaster":0,"audioSfx":-1,"heartbeatEcho":"off","paneFilterVivid":true}' : null,
  } });
  assert.deepEqual(preferences(game.settings), { ...audio, audioMaster: 0, paneFilterVivid: true });
});

test('the bridge composes title, window and shore with independently selected focus and VIEW', () => {
  assert.deepEqual(soundSpace('open', 'living', 'system', 'human'),
    { base: 'title', overlay: 'system_sheet', sense: false });
  assert.deepEqual(soundSpace('leaving', '', 'observe', 'human'),
    { base: 'title', overlay: 'none', sense: false });
  assert.deepEqual(soundSpace('dismissed', '', 'observe', 'sense'),
    { base: 'window', overlay: 'none', sense: true });
  for (const tab of ['map', 'web', 'archive']) assert.equal(soundSpace(undefined, '', tab, 'human').overlay, 'terminal');
  assert.equal(soundSpace(undefined, 'living', 'observe', 'human').base, 'shore_living');
  for (const room of ['office','wetdeck']) assert.equal(soundSpace(undefined, room, 'observe', 'human').base, 'shore_other');
  assert.equal(soundSpace(undefined, 'bedroom', 'observe', 'human').base, 'shore_living');
  assert.equal(soundSpace(undefined, 'dining', 'observe', 'human').base, 'shore_other');
  assert.deepEqual(soundSpace('dismissed', 'support', 'observe', 'human', 'scene'),
    { base: 'opening', overlay: 'none', sense: false });
  assert.deepEqual(soundSpace('dismissed', '', 'observe', 'human', 'knock'),
    { base: 'window', overlay: 'none', sense: false });
  assert.equal(resolveMusicSlot({ base: 'opening', overlay: 'none', cycle: 2 }).slotKey, 'opening');
});

test('title owns music, VIEW and cutoff through terminal saves and title settings', () => {
  assert.deepEqual(resolveMusicSlot({base:'title',overlay:'terminal',cycle:4}).tracks,['title-raindrop']);
  for (const view of ['human','sense']) {
    assert.deepEqual(soundSpace('open','','web',view),{base:'title',overlay:'none',sense:false});
    assert.deepEqual(soundSpace('folio','living','folio',view),{base:'title',overlay:'system_sheet',sense:false});
    assert.deepEqual(soundSpace('dismissed','living','folio','human'),{base:'shore_living',overlay:'system_sheet',sense:false});
    assert.deepEqual(soundSpace('system','living','system',view),{base:'title',overlay:'system_sheet',sense:false});
  }
  const stack = new SnapshotStack({base:{title:{bgmLpfHz:11000}},overlay:{system_sheet:{bgmLpfScale:.52}},modulator:{}},'title','system_sheet');
  assert.equal(stack.compose().bgmLpfHz,11000);
});

test('music deck maps the locked official OST across title, opening, window, terminal, settings, living and waning slots', () => {
  assert.deepEqual(resolveMusicSlot({ base: 'title', overlay: 'none', cycle: 2 }).tracks, ['title-raindrop']);
  assert.deepEqual(resolveMusicSlot({ base: 'title', overlay: 'system_sheet', cycle: 2 }).tracks, ['title-raindrop']);
  assert.deepEqual(resolveMusicSlot({ base: 'opening', overlay: 'none', cycle: 2 }).tracks, ['opening-childhood']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 4 }).tracks, ['window-sleep', 'window-reverie', 'window-growing-up']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'system_sheet', cycle: 4 }).tracks, ['window-sleep', 'window-reverie', 'window-growing-up']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'terminal', cycle: 4 }).tracks, ['terminal-quiet-ocean']);
  assert.deepEqual(resolveMusicSlot({ base: 'shore_living', overlay: 'none', cycle: 4 }).tracks, ['living-elementary']);
  assert.deepEqual(resolveMusicSlot({ base: 'shore_other', overlay: 'none', cycle: 4 }).tracks, ['living-elementary']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 7, slice: 33 }).tracks, ['window-sleep', 'window-reverie', 'window-growing-up']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 8, slice: 39 }).tracks, ['window-sleep', 'window-reverie', 'window-growing-up']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 8, slice: 40 }).tracks, ['waning-hiraeth']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 8, slice: 41 }).tracks, ['waning-hiraeth']);
  assert.deepEqual(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 8, slice: 42 }).tracks, ['window-sleep']);
  assert.equal(resolveMusicSlot({ base: 'window', overlay: 'none', cycle: 8, slice: 42 }).slotKey, 'window-last');
  for (const slug of ['title-raindrop', 'opening-childhood', 'terminal-quiet-ocean', 'window-sleep', 'window-reverie', 'window-growing-up', 'living-elementary', 'waning-hiraeth']) {
    assert.ok(BGM_META[slug]?.title && BGM_META[slug]?.artist, `missing BGM_META for ${slug}`);
  }
});

test('only overload bands cross the heartbeat threshold and extinguished stars are excluded', () => {
  const adapt = (hydration, pressure, hydrationFill, pressureFill) => soundVitals({
    cycle: 8, nodes: [{ alive: true }, { alive: false }],
    vitals: { hydration: { kind: hydration }, pressure: { kind: pressure }, hydrationFill, pressureFill },
  });
  assert.deepEqual(adapt('critical', 'strained', 0.26, 0.58),
    { cycle: 8, starCount: 1, hydration: 0.25, pressure: 0.73 });
  assert.ok(adapt('parched', 'lively', 0.38, 0.74).pressure < 0.69);
  assert.equal(adapt('brim', 'overload', 0.84, 1).pressure, 1);
  assert.equal(adapt('critical', 'calm', 0, 0).hydration, 0);
});

test('preview installation skips subscriptions and a synthetic gesture cannot create an audio context', t => {
  const doc = new EventTarget();
  const stage = new EventTarget();
  stage.dataset = {};
  stage.hasAttribute = () => false;
  doc.querySelector = () => stage;
  const win = new EventTarget();
  let contexts = 0, subs = 0;
  Object.assign(globalThis, {
    document: doc, window: win, location: { search: '?preview=' },
    MutationObserver: class { observe() {} disconnect() {} },
    AudioContext: class { constructor() { contexts++; } },
  });
  t.after(() => {
    for (const name of ['document', 'window', 'location', 'MutationObserver', 'AudioContext']) delete globalThis[name];
  });
  const subscribe = () => { subs++; return () => { subs--; }; };
  const host = {};
  const game = { settings: audio, subscribe };
  const store = { get: () => 'observe', on: subscribe };
  let handle = installAudio(host, game, store);
  doc.dispatchEvent(new Event('keydown'));
  assert.equal(contexts, 0);
  assert.equal(subs, 0);
  assert.equal(host.Audio, handle);
  handle.dispose();

  location.search = '';
  handle = installAudio(host, game, store);
  assert.equal(subs, 3);
  doc.dispatchEvent(new Event('keydown'));
  assert.equal(contexts, 0);
  handle.dispose();
  assert.equal(subs, 0);
  assert.equal(host.Audio, undefined);
});

const base = new URL('https://example.invalid/game/references/audio/');
const manifest = (instruments = {}, cues = {}, beds = {}) => ({ version: 1, instruments, cues, beds });
const zone = (name, rootMidi) => ({ rootMidi, sources: [name + '.webm', name + '.m4a'] });

test('sample library prefers Opus, falls back to AAC and deduplicates concurrent decodes', async () => {
  const taken = [], decoded = [];
  const piano = zone('piano/d4', 62);
  const other = zone('piano/a3', 57);
  const bank = new SampleLibrary({ async decodeAudioData(bytes) {
    decoded.push(bytes);
    if (bytes.endsWith('d4.webm')) throw Error('Opus decoder unavailable');
    return { duration: 1, tag: bytes };
  }}, base, async url => {
    taken.push(url);
    return { ok: true, arrayBuffer: async () => url };
  });
  const loading = bank.load(manifest({ piano: [piano, other] }, { 'voice.vowel': piano }));
  assert.deepEqual(bank.zones('instrument:piano'), []);
  await loading;
  assert.deepEqual(bank.zones('instrument:piano').map(z => z.rootMidi), [57, 62]);
  assert.equal(bank.zones('cue:voice.vowel')[0].buffer, bank.zones('instrument:piano')[1].buffer);
  assert.deepEqual(taken.map(url => url.slice(base.href.length)), ['piano/d4.webm', 'piano/a3.webm', 'piano/d4.m4a']);
  assert.deepEqual(decoded, taken);
});

test('empty, absent, offline and undecodable samples keep all optional slots empty', async () => {
  const requests = [];
  const bank = new SampleLibrary({ async decodeAudioData() { throw Error('corrupt decode'); }}, base, async url => {
    requests.push(url);
    if (url.includes('/bed/')) throw Error('offline');
    return { ok: url.endsWith('webm'), arrayBuffer: async () => new ArrayBuffer(1) };
  });
  await bank.load(manifest());
  assert.deepEqual(requests, []);
  await bank.load(manifest({ piano: [zone('no-file', 60)] }, { unsafe: zone('../elsewhere', 60) },
    { hydrophone: zone('bed/night') }));
  assert.equal(requests.length, 4);
  assert.ok(requests.every(url => url.startsWith(base.href)));
  assert.deepEqual(bank.zones('instrument:piano'), []);
  assert.deepEqual(bank.zones('cue:unsafe'), []);
  assert.deepEqual(bank.zones('bed:hydrophone'), []);
});

test('a slow sample never blocks ready slots and disposal ignores late decode results', async () => {
  let finish;
  const deferred = new Promise(resolve => { finish = resolve; });
  const bank = new SampleLibrary({ async decodeAudioData(url) {
    if (url.includes('/slow')) await deferred;
    return { duration: 1 };
  }}, base, async url => ({ ok: true, arrayBuffer: async () => url }));
  const loading = bank.load(manifest({ piano: [zone('slow', 60)] }, { 'world.dew': zone('fast') }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(bank.zones('cue:world.dew').length, 1);
  assert.deepEqual(bank.zones('instrument:piano'), []);
  bank.dispose();
  finish();
  await loading;
  assert.deepEqual(bank.zones('instrument:piano'), []);
  assert.deepEqual(bank.zones('cue:world.dew'), []);
});

test('sampler uses the nearest ready zone with velocity lowpass and flutter, with physical fallback outside its range', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = props => ({ ...props, connect: target => target });
  const makeVoice = () => {
    const made = {};
    const ctx = {
      createBufferSource: () => made.source = node({ playbackRate: param(), detune: param() }),
      createBiquadFilter: () => made.filter = node({ frequency: param(), Q: param() }),
      createGain: () => node({ gain: param() }),
      createOscillator: () => made.lfo = node({ frequency: param() }),
    };
    const started = [];
    const voice = { ctx, own: node => node, at: 1, pitch: 1, out: node({}),
      start: (source, at, end) => started.push({ source, at, end }) };
    return { made, started, voice };
  };
  let modeled = 0, available = [];
  const fallback = { play: () => { modeled++; } };
  const sampler = new Sampler(fallback, () => available);
  const note = { midi: 62, velocity: 0.7, duration: 1, warmth: 0.7, flutter: 11, driftHz: 0.24 };
  sampler.play(makeVoice().voice, note);
  assert.equal(modeled, 1);
  const near = { rootMidi: 60, buffer: { duration: 2 } }, far = { rootMidi: 65, buffer: { duration: 3 } };
  available = [far, near];
  const { voice, made, started } = makeVoice();
  sampler.play(voice, note);
  assert.equal(modeled, 1);
  assert.equal(made.source.buffer, near.buffer);
  assert.equal(made.source.playbackRate.value, 2 ** (2 / 12));
  assert.equal(made.lfo.frequency.value, 0.24);
  assert.equal(started.length, 2);
  const softer = makeVoice();
  sampler.play(softer.voice, { ...note, velocity: 0.3, flutter: 0 });
  assert.ok(softer.made.filter.frequency.value < made.filter.frequency.value);
  assert.equal(softer.made.lfo, undefined);
  sampler.play(makeVoice().voice, { ...note, midi: 78 });
  assert.equal(modeled, 2);
  new Sampler(fallback, available, true).play(makeVoice().voice, note);
  assert.equal(modeled, 3);
});
