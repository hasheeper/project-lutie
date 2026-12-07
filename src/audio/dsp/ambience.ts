import type { SoundEngine } from '../core/engine.ts';
import { clamp, setTargetSafe } from '../core/params.ts';
import { filter, level, mode, noise } from './excitation.ts';
import { heartbeat } from './sonar-bio.ts';
import type { SampleZone } from './sampler.ts';

/**
 * Single ultra-distant, deeply muffled speck of air drifting past the far glass.
 * Intentionally very quiet and sparse (once every 6–11s) so it feels like a quiet
 * deep-sea aquarium gallery rather than a noisy fish-tank bubbler.
 */
function distantSpeckBubble(engine: SoundEngine, at: number, hydration: number, random: () => number) {
  const radius = 0.0065 + random() * 0.0055;
  const hz = 3.26 / radius;
  const dur = clamp(radius * 7.2, 0.028, 0.095);
  const v = engine.voice(
    'ambience',
    at,
    dur + 0.06,
    0.006 + 0.008 * hydration,
    (random() - 0.5) * 0.72,
    { chamber: 0.48 },
  );
  const glass = filter(v, 'lowpass', 620 + 220 * hydration, 0.65);
  glass.connect(v.out);
  mode(v, at, hz * 0.95, hz * 1.05, dur, 0.55, 0.005, glass);
}

/**
 * Ultra-subtle, barely-there distant hydrostatic glass/water settle (once every 14–22s).
 */
function distantDepthSigh(engine: SoundEngine, at: number, random: () => number) {
  const dur = 1.2 + random() * 0.6;
  const v = engine.voice('ambience', at, dur, 0.012, (random() - 0.5) * 0.4, {
    chamber: 0.35,
  });
  const sub = filter(v, 'lowpass', 95, 0.8);
  sub.connect(v.out);
  mode(v, at, 58 + random() * 8, 46 + random() * 4, dur, 0.36, 0.32, sub);
}

/**
 * Serene Underwater Observation Chamber Room Tone (Film/AAA Room-Tone Principle:
 * "felt by its absence, never noisy, never windy, never a bubbling fish tank"):
 * - Rock-steady, whisper-quiet <72Hz deep hydrostatic cushion (ZERO wind sweep)
 * - Ultra-soft distant Norlens ecological chamber circulation stillness
 * - Sparse single distant muffled micro-bubble every 6–11s (poetic scale, zero clutter)
 * - Pressure-linked gelatinous heartbeat emerges only on overload warning/danger
 */
export function ambience(
  engine: SoundEngine,
  at: number,
  random: () => number,
  state: (at: number) => {
    hydration: number; pressure: number; pumpGain: number; heartbeatEnabled: boolean; windowBed: boolean;
  },
  hydrophone?: () => SampleZone | undefined,
) {
  // Whisper-quiet, rock-steady deep-water room floor (zero LFO wind sweep!)
  const bed = engine.voice('ambience', at, Infinity, 0.075);

  // 1. Stationary deep hydrostatic stillness (<72Hz cascaded)
  const sub1 = filter(bed, 'lowpass', 68, 0.55);
  const sub2 = filter(bed, 'lowpass', 78, 0.55);
  sub1.connect(sub2).connect(level(bed, 0.85, bed.out));
  noise(bed, at, Infinity, sub1, 'brown', random);

  // 2. Barely-audible distant submerged filtration column warmth (steady indoor comfort)
  const pump = level(bed, 0, bed.out);
  const colLow = filter(bed, 'bandpass', 82, 5.5);
  colLow.connect(level(bed, 0.65, pump));
  noise(bed, at, Infinity, colLow, 'brown', random);

  const colWarm = filter(bed, 'bandpass', 164, 7.5);
  colWarm.connect(level(bed, 0.24, pump));
  noise(bed, at, Infinity, colWarm, 'pink', random);

  // 3. Soft stereo indoor-glass stillness veil (extremely quiet, purely static room air)
  const airL = bed.own(bed.ctx.createStereoPanner());
  airL.pan.value = -0.25;
  airL.connect(bed.out);
  const quietL = filter(bed, 'lowpass', 240, 0.5);
  quietL.connect(level(bed, 0.045, airL));
  noise(bed, at, Infinity, quietL, 'brown', random);

  const airR = bed.own(bed.ctx.createStereoPanner());
  airR.pan.value = 0.25;
  airR.connect(bed.out);
  const quietR = filter(bed, 'lowpass', 240, 0.5);
  quietR.connect(level(bed, 0.045, airR));
  noise(bed, at, Infinity, quietR, 'brown', random);

  let nextSpeck = at + 3.2 + random() * 4.5;
  let nextSigh = at + 9.0 + random() * 8.0;
  let nextBeat = at;
  let cancel: () => void;
  let hydrophoneLevel: GainNode | undefined;
  let lastHydrophoneGain = 0;

  function tick(t: number) {
    const s = state(t);
    setTargetSafe(engine.waterFilter.frequency, 95 + 165 * s.hydration, t, 0.55);
    setTargetSafe(pump.gain, s.pumpGain * 0.42, t, 0.55);
    const layer = hydrophone?.();
    if (layer && s.windowBed && !hydrophoneLevel) {
      const source = bed.own(bed.ctx.createBufferSource());
      source.buffer = layer.buffer;
      source.loop = true;
      hydrophoneLevel = level(bed, 0, bed.out);
      source.connect(hydrophoneLevel);
      bed.start(source, t, Infinity);
    }
    if (layer && hydrophoneLevel) {
      const gain = s.windowBed ? 0.13 * clamp(layer.gain ?? 1) : 0;
      if (gain !== lastHydrophoneGain) {
        lastHydrophoneGain = gain;
        setTargetSafe(hydrophoneLevel.gain, gain, t, 0.55);
      }
    }

    if (t >= nextSpeck && s.windowBed && s.hydration > 0.25) {
      distantSpeckBubble(engine, t, s.hydration, random);
      nextSpeck = t + 6.0 + random() * (6.5 - 2.0 * s.hydration);
    }

    if (t >= nextSigh && s.pumpGain > 0.02) {
      distantDepthSigh(engine, t, random);
      nextSigh = t + 14.0 + random() * 9.0;
    }

    if (s.heartbeatEnabled && s.pressure >= 0.69 && t >= nextBeat) {
      heartbeat(engine.voice('ambience', t, 0.38, 0.068 + (s.pressure - 0.69) * 0.32), random);
      nextBeat = t + 1.14 - 0.44 * s.pressure;
    }

    cancel = engine.clock.at(t + 0.12, tick);
  }

  cancel = engine.clock.at(at, tick);
  return () => {
    cancel();
    bed.release(engine.ctx.currentTime, 0.22);
  };
}
