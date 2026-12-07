import type { SoundEngine } from '../core/engine.ts';
import type { Voice } from '../core/voices.ts';
import { clamp } from '../core/params.ts';
import { FeltPianoSynth, GlassHarmonicSynth, WarmTapeDrone, NylonPluckSynth } from './felt-acoustic.ts';
import { Sampler, type SampleLibrary } from './sampler.ts';

type Instrument = 'piano' | 'glass' | 'drone' | 'nylon';

export interface ScoreState {
  cycle: number;
  decay: number;
  warmth: number;
  flutter: number;
  guitar: number;
  glass: number;
  stars: number;
}

interface Event {
  offset: number;
  duration: number;
  midi: number;
  velocity: number;
  instrument: Instrument;
}

/**
 * 8-bar post-classical chamber progression (Dorian / Lydian / suspended modal voicings;
 * explicitly avoids cliché pentatonic plucks). Voices stay open and move gently by step.
 *   Dm(add9) → Bbmaj7(#11) → Fmaj9 → Csus2 → Am11 → Dm9 → Gsus2 → Asus4/E
 */
const voicings = [
  [50, 57, 62, 64, 69],
  [46, 53, 60, 62, 69],
  [53, 60, 64, 67, 72],
  [48, 55, 62, 64, 67],
  [45, 52, 59, 60, 67],
  [50, 57, 60, 64, 69],
  [43, 50, 57, 62, 67],
  [52, 57, 62, 64, 69],
];

export function phrase(index: number, state: ScoreState, random: () => number) {
  const chord = voicings[index % voicings.length];
  const decay = state.cycle >= 7 ? clamp(state.decay) : 0;
  const count = state.cycle >= 8 ? 1 : Math.max(1, Math.ceil((1.6 + random() * 1.4) * (1 - decay * 0.74)));
  const notes: Event[] = [];
  let offset = 0;

  for (let i = 0; i < count; i++) {
    const instrument: Instrument =
      i === 0
        ? state.guitar > 0 && index % 2 === 0
          ? 'nylon'
          : 'piano'
        : i === 1 && state.cycle < 7 && index % 3 !== 2
          ? 'glass'
          : i === 2 && index % 2 === 0
            ? 'drone'
            : 'piano';

    const pitch =
      instrument === 'glass'
        ? chord[3 + Number(random() > 0.5)] + 12
        : instrument === 'drone'
          ? chord[0] - 12
          : chord[i === 0 ? Number(index % 4 === 2) : 1 + Math.floor(random() * 4)];

    // Pedaled felt piano sustain (2.8–3.8s) so neighboring notes bloom together inside the chamber
    const baseDur =
      instrument === 'glass'
        ? 2.85
        : instrument === 'drone'
          ? 3.25
          : instrument === 'nylon'
            ? 2.15
            : 2.75;
    const duration = baseDur + random() * 0.85;

    // Gentle rubato phrase velocity arc (softer opening/closing, intimate upright touch)
    const arc = i === 1 ? 1.05 : i === 2 ? 0.86 : 0.94;
    notes.push({
      instrument,
      offset,
      duration,
      midi: pitch,
      velocity: clamp((0.46 + 0.24 * random()) * arc * (1 - 0.16 * decay), 0.25, 0.82),
    });

    // Organic human rubato: mix delicate rolled-chord spreads (0.16–0.32s) with contemplative pauses
    const rolled = i === 0 && count >= 2 && random() < 0.55;
    offset += rolled
      ? 0.16 + random() * 0.16
      : 0.48 + random() * 0.62 + clamp(state.stars / 42) * 0.14;
  }

  const end = Math.max(...notes.map((n) => n.offset + n.duration));
  // Generous 4.1–6.4s negative-space breathing window (≥ 40% silence rule)
  const breath = 4.1 + random() * 2.3;
  return { notes, end, breath };
}

export function chamberMusic(
  engine: SoundEngine,
  start: number,
  random: () => number,
  read: (at: number) => ScoreState,
  samples?: SampleLibrary,
) {
  const zones = (key: Instrument) => samples && (() => samples.zones(`instrument:${key}`));
  const instruments = {
    piano: new Sampler(new FeltPianoSynth(), zones('piano'), true),
    glass: new Sampler(new GlassHarmonicSynth(), zones('glass')),
    drone: new Sampler(new WarmTapeDrone(), zones('drone')),
    nylon: new Sampler(new NylonPluckSynth(), zones('nylon')),
  };
  const counts = { piano: 0, glass: 0, drone: 0, nylon: 0 };
  const playing = new Set<Voice>();
  const scheduled = new Set<() => void>();
  let index = 0;

  function schedule(t: number, fn: (at: number) => void) {
    const cancel = engine.clock.at(t, (at) => {
      scheduled.delete(cancel);
      fn(at);
    });
    scheduled.add(cancel);
  }

  function perform(at: number, event: Event) {
    const state = read(at);
    if (
      (event.instrument === 'glass' && state.cycle >= 7) ||
      (event.instrument === 'nylon' && state.guitar === 0)
    ) {
      return;
    }
    for (const voice of playing) if (voice.end <= at) playing.delete(voice);
    const gain =
      event.instrument === 'glass'
        ? 0.54 * state.glass
        : event.instrument === 'nylon'
          ? state.guitar * 1.55
          : event.instrument === 'drone'
            ? 0.62
            : 0.82;
    const v = engine.voice('bgm', at, event.duration, gain, (random() - 0.5) * 0.36);
    playing.add(v);
    counts[event.instrument]++;
    const flutter = state.cycle >= 7 ? 4.5 + 10.5 * state.decay : state.flutter * 4.5;
    instruments[event.instrument].play(v, {
      ...event,
      warmth: state.warmth,
      flutter,
      driftHz: 0.16 + random() * 0.22,
    });
  }

  function next(at: number) {
    const p = phrase(index++, read(at), random);
    for (const event of p.notes) schedule(at + event.offset, (t) => perform(t, event));
    schedule(at + p.end + p.breath, next);
  }

  schedule(start, next);
  return {
    counts,
    stop() {
      for (const cancel of scheduled) cancel();
      scheduled.clear();
      for (const voice of playing) voice.release(engine.ctx.currentTime, 0.18);
      playing.clear();
    },
  };
}
