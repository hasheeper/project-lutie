import test from 'node:test';
import assert from 'node:assert/strict';
import { RtpcStore, rampExpSafe, setTargetSafe } from '../src/audio/core/params.ts';
import { AudioClock } from '../src/audio/core/clock.ts';
import { VoicePool } from '../src/audio/core/voices.ts';
import { SnapshotStack } from '../src/audio/core/snapshots.ts';
import { analyse, wav } from '../src/audio/core/audit.ts';
import { runInNewContext } from 'node:vm';
import { seeded } from '../src/audio/core/params.ts';
import { processorSource } from '../src/audio/core/worklets/dattorro-reverb.ts';
import { phrase } from '../src/audio/dsp/generative-bgm.ts';
import { minnaertHz } from '../src/audio/dsp/fluidic-ui.ts';
import recipes from '../src/audio/recipes/lutie.v1.json' with { type: 'json' };
test('safe exponential ramps stay positive and older AudioParams cancel before retargeting', () => {
  const events = [];
  const param = {
    value: 0.4,
    setValueAtTime: (v) => events.push(v),
    exponentialRampToValueAtTime: (v) => events.push(v),
    cancelScheduledValues: () => events.push('cancel'),
    setTargetAtTime: (v) => events.push(v),
  };
  rampExpSafe(param, 0, 0, 0, 0.1);
  setTargetSafe(param, 0, 0.1);
  assert.deepEqual(events, [1e-5, 1e-5, 'cancel', 0.4, 0]);
});
test('RTPC retargets from the current smoothed value and clamps inputs', () => {
  const r = new RtpcStore();
  r.register('x', 0, 0, 1, 1);
  r.set('x', 5, 0);
  const mid = r.read('x', 1);
  assert.ok(Math.abs(mid - (1 - 1 / Math.E)) < 1e-8);
  r.set('x', -1, 1);
  assert.equal(r.read('x', 1), mid);
  assert.ok(r.read('x', 2) < mid);
});
test('offline scheduling preserves sample times, recursive events and cancellation', () => {
  const clock = new AudioClock(() => 0),
    seen = [];
  clock.at(0.8, (t) => seen.push(t));
  clock.at(0.2, (t) => {
    seen.push(t);
    clock.at(0.3, (s) => seen.push(s));
  });
  clock.at(0.5, () => assert.fail())();
  clock.render(0.7);
  assert.deepEqual(seen, [0.2, 0.3]);
  clock.render(1);
  assert.deepEqual(seen, [0.2, 0.3, 0.8]);
});
test('voice budgets debounce, steal oldest or reject, and free offline slots on logical completion', () => {
  const pool = new VoicePool(),
    released = [];
  const voice = (at, steal) =>
    pool.admit(
      'hover',
      at,
      { maxVoices: 1, cooldownMs: 42, steal },
      () => 0.5,
      (pitch, gain) => ({ end: at + 0.2, release: (t) => released.push(t), pitch, gain }),
    );
  assert.equal(voice(0).pitch, 1);
  assert.equal(voice(0.01), undefined);
  assert.equal(voice(0.08, 'reject'), undefined);
  assert.ok(voice(0.09, 'oldest'));
  assert.deepEqual(released, [0.09]);
  assert.ok(voice(1, 'reject'));
});
test('snapshots combine independently without mutating the base', () => {
  const stack = new SnapshotStack(
    {
      base: { pool: { bgmLpfHz: 14000 } },
      overlay: { near: { bgmLpfScale: 0.22 } },
      modulator: { view: { bandpassMix: 0.82 }, mute: { masterGain: 0 } },
    },
    'pool',
    'near',
  );
  stack.modulators.add('view');
  stack.modulators.add('mute');
  assert.equal(stack.compose().bgmLpfHz, 3080);
  assert.equal(stack.compose().masterGain, 0);
  stack.modulators.delete('mute');
  assert.equal(stack.compose().bandpassMix, 0.82);
  assert.equal(stack.compose().masterGain, 1);
});
test('PCM audit uses per-channel power, short-term silence and the actual final 50 ms', async () => {
  const rate = 16000,
    left = Float32Array.from({ length: rate }, (_, i) =>
      i < rate / 2 ? 0.2 * Math.sin((2 * Math.PI * 200 * i) / rate) : 0,
    );
  const right = left.map((x) => -x);
  const pcm = {
    length: rate,
    sampleRate: rate,
    numberOfChannels: 2,
    getChannelData: (c) => (c ? right : left),
  };
  const m = analyse(pcm);
  assert.ok(m.warm > 0.99 && m.fatigue < 0.01);
  assert.equal(m.silence, 0.5);
  assert.ok(m.tailDb < -65 && m.peakDb > -15 && m.dc < 0.00001);
  const file = new DataView(await wav(pcm).arrayBuffer());
  assert.equal(file.getUint16(22, true), 2);
  assert.equal(file.byteLength, 44 + rate * 4);
  right[400] = Infinity;
  assert.equal(analyse(pcm).bad, 1);
});
test('Minnaert resonance scales inversely with bubble radius; cue budgets preserve both interaction tempos', () => {
  assert.equal(minnaertHz(0.01), 326);
  assert.equal(minnaertHz(0.02), 163);
  assert.ok(recipes.cues['voice.vowel'].cooldownMs >= 1000 / 4.2);
  assert.ok(recipes.cues['ui.sonar.hover'].cooldownMs >= 38);
  assert.equal(recipes.cues['web.star.dead'].sendEcho + recipes.cues['web.star.dead'].sendChamber, 0);
  for (const id of ['ui.agent.ready', 'ui.agent.error']) {
    const cue = recipes.cues[id];
    assert.ok(cue, `missing ${id}`);
    assert.equal(cue.bus, 'sfx_ui');
    assert.equal(cue.maxVoices, 1);
    assert.ok(cue.cooldownMs >= 400);
  }
});
test('seeded phrases leave the complete breath after release, gate shore strings and lose the glass layer', () => {
  const state = { cycle: 4, decay: 0, guitar: 0, glass: 1, warmth: 0.7, flutter: 0, stars: 20 };
  const play = (s) => {
    const random = seeded(43);
    return Array.from({ length: 16 }, (_, i) => phrase(i, s, random));
  };
  const early = play(state),
    late = play({ ...state, cycle: 8, decay: 1 });
  assert.deepEqual(early, play(state));
  for (const p of early) {
    assert.ok(p.notes.length <= 3 && p.notes.length > 0 && p.breath >= 4 && p.breath <= 6.5);
    assert.ok(p.notes.every((n) => n.offset + n.duration <= p.end && n.instrument !== 'nylon'));
  }
  assert.ok(early.some((p) => p.notes.some((n) => n.instrument === 'glass')));
  assert.ok(late.every((p) => p.notes.length === 1 && p.notes[0].instrument === 'piano'));
  assert.ok(play({ ...state, guitar: 0.36 }).some((p) => p.notes[0].instrument === 'nylon'));
});
test('the actual chamber processor delays, diffuses to stereo, decays and terminates at two sample rates', () => {
  for (const sampleRate of [32000, 48000]) {
    let Processor;
    runInNewContext(processorSource, {
      sampleRate,
      AudioWorkletProcessor: class {
        port = {};
      },
      registerProcessor: (name, ctor) => {
        assert.equal(name, 'koma-dattorro-v1');
        Processor = ctor;
      },
    });
    const processor = new Processor(),
      input = new Float32Array(128),
      left = new Float32Array(128),
      right = new Float32Array(128);
    const params = Object.fromEntries(Processor.parameterDescriptors.map((d) => [d.name, [d.defaultValue]]));
    let first = Infinity,
      early = 0,
      late = 0,
      difference = 0;
    for (let offset = 0; offset < 3 * sampleRate; offset += 128) {
      input.fill(0);
      if (offset === 0) input[0] = 1;
      processor.process([[input]], [[left, right]], params);
      for (let i = 0; i < 128; i++) {
        assert.ok(Number.isFinite(left[i]) && Number.isFinite(right[i]));
        if (Math.abs(left[i]) > 1e-5) first = Math.min(first, offset + i);
        const power = left[i] ** 2 + right[i] ** 2;
        if (offset < sampleRate) early += power;
        if (offset > 2 * sampleRate) late += power;
        difference += (left[i] - right[i]) ** 2;
      }
    }
    assert.ok(first >= 0.018 * sampleRate && first < 0.1 * sampleRate);
    assert.ok(early > 0.001 && late < early * 0.01 && difference > early * 0.2);
    processor.port.onmessage();
    assert.equal(processor.process([], [], params), false);
  }
});
