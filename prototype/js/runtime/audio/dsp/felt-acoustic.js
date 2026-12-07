import { linearFrom, rampExpSafe, seeded } from "../core/params.js";
import { envelope, filter, level, noise, osc } from "./excitation.js";
import { frequency } from "./sampler.js";
const warmPads = new WeakMap();
function analogWarmWave(ctx) {
    let wave = warmPads.get(ctx);
    if (!wave) {
        const imag = Float32Array.of(0, 1, 0.44, 0.17, 0.065, 0.022);
        wave = ctx.createPeriodicWave(new Float32Array(imag.length), imag);
        warmPads.set(ctx, wave);
    }
    return wave;
}
const celloWaves = new WeakMap();
function bowedCelloWave(ctx) {
    let wave = celloWaves.get(ctx);
    if (!wave) {
        // Helmholtz bowed-string harmonic profile: warm fundamental, singing 2nd–5th, silky high rolloff
        const imag = Float32Array.of(0, 1.0, 0.66, 0.42, 0.27, 0.17, 0.11, 0.068, 0.042, 0.025, 0.015, 0.009);
        wave = ctx.createPeriodicWave(new Float32Array(imag.length), imag);
        celloWaves.set(ctx, wave);
    }
    return wave;
}
const tapeCurve = Float32Array.from({ length: 1025 }, (_, i) => {
    const x = i / 512 - 1;
    return Math.tanh(1.22 * x);
});
function drift(v, n) {
    if (!n.flutter)
        return;
    const lfo = v.own(v.ctx.createOscillator());
    lfo.frequency.value = n.driftHz;
    const depth = v.own(v.ctx.createGain());
    depth.gain.value = n.flutter;
    lfo.connect(depth);
    v.start(lfo, v.at, v.at + n.duration);
    return depth;
}
/**
 * Close-mic intimate upright felt piano model (Nils Frahm / Ryuichi Sakamoto aesthetic):
 * - Coupled 3-string unison beating (2-string in deep bass) for living two-stage decay
 * - 7-partial steel-string inharmonicity f_n = n * f0 * sqrt(1 + B * n^2)
 * - Velocity-coupled wool-felt damping & upright wooden soundboard resonance EQ
 * - Warm muted wool-felt hammer cushion (strictly zero high-band static grit)
 */
export class FeltPianoSynth {
    play(v, n) {
        const t = v.at;
        const d = n.duration;
        const hz = frequency(n.midi);
        const vel = n.velocity;
        const rand = seeded(Math.round(n.midi * 131 + t * 997 + vel * 503));
        // Upright wooden soundboard resonance chain
        const chest = filter(v, 'peaking', 190, 0.95);
        chest.gain.value = 2.8;
        const bodyWarm = filter(v, 'peaking', 370, 1.1);
        bodyWarm.gain.value = 1.4;
        const boxCut = filter(v, 'peaking', 740, 1.45);
        boxCut.gain.value = -2.8;
        const air = filter(v, 'lowpass', 1800, 0.55);
        const brightStart = Math.min(4200, 1080 + 2350 * vel * (1.26 - 0.5 * n.warmth));
        const brightEnd = Math.max(hz * 1.45, 340);
        rampExpSafe(air.frequency, brightStart, brightEnd, t, d * 0.92);
        const masterOut = level(v, 0.86, v.out);
        chest.connect(bodyWarm).connect(boxCut).connect(air).connect(masterOut);
        const tape = drift(v, n);
        // Realistic upright steel-string stiffness coefficient
        const B = 0.0003 * (hz / 261.63) ** 0.48;
        const partialHz = (k) => hz * k * Math.sqrt(1 + B * k * k);
        // 1. Coupled unison fundamental (3-string trichord above C3, 2-string wound bass below)
        const unison = n.midi < 48 ? [-0.65, 0.72] : [-1.05, 0.0, 1.15];
        const perStr = (0.54 * vel) / unison.length;
        for (const cents of unison) {
            const env = level(v, 0, chest);
            linearFrom(env.gain, 0, perStr, t, 0.011);
            // Prompt attack bloom decaying into long warm pedaled aftersound
            rampExpSafe(env.gain, perStr, perStr * 0.44, t + 0.011, Math.min(0.42, d * 0.24));
            rampExpSafe(env.gain, perStr * 0.44, 0.000015, t + 0.011 + Math.min(0.42, d * 0.24), Math.max(0.08, d - 0.014 - Math.min(0.42, d * 0.24)));
            const s = osc(v, partialHz(1), t, d, env);
            s.detune.value = cents;
            tape?.connect(s.detune);
        }
        // 2–7. Inharmonic steel-string overtones, progressively wool-damped
        const brightScale = 1.18 - 0.36 * n.warmth;
        const overtones = [
            [2, 0.28 * vel * (0.72 + 0.34 * vel), 0.68, 0.01, 0.65],
            [3, 0.15 * vel * vel * brightScale, 0.44, 0.009, -1.05],
            [4, 0.078 * vel * vel * brightScale, 0.26, 0.008, 1.35],
            [5, 0.04 * vel * vel * brightScale, 0.16, 0.007, -1.55],
            [6, 0.02 * vel * vel * brightScale, 0.1, 0.006, 1.8],
            [7, 0.011 * vel * vel * brightScale, 0.07, 0.005, -2.0],
        ];
        for (const [k, amp, frac, atk, det] of overtones) {
            const f = partialHz(k);
            if (f > v.ctx.sampleRate * 0.4 || amp < 0.0012)
                continue;
            const pDur = Math.max(0.1, d * frac);
            const env = envelope(v, t, atk, pDur, amp, chest);
            const s = osc(v, f, t, pDur, env);
            s.detune.value = det;
            tape?.connect(s.detune);
        }
        // 3. Soft wool-felt hammer cushion + warm intimate wooden keybed thump (zero high scratch)
        const feltWool = filter(v, 'bandpass', 320 + 200 * vel, 1.45);
        feltWool.connect(envelope(v, t, 0.0045, 0.032, 0.85 * vel, masterOut));
        noise(v, t, 0.036, feltWool, 'pink', rand);
        const keybed = filter(v, 'lowpass', 150, 0.85);
        keybed.connect(envelope(v, t, 0.006, 0.044, 0.42 * vel, masterOut));
        noise(v, t, 0.048, keybed, 'brown', rand);
    }
}
/**
 * Expressive bowed chamber cello (physical body formants + delayed human vibrato + bow swell).
 * Gives genuine warm acoustic chamber weight and singing tenor counterpoint.
 */
export class ChamberCelloSynth {
    play(v, n) {
        const t = v.at;
        const d = n.duration;
        const hz = frequency(n.midi);
        const vel = n.velocity;
        const rand = seeded(Math.round(n.midi * 193 + t * 733));
        // Physical cello wooden body formant chain: f-hole air + spruce plate - box dip + singing bridge
        const fHole = filter(v, 'peaking', 104, 1.5);
        fHole.gain.value = 3.4;
        const spruce = filter(v, 'peaking', 215, 1.3);
        spruce.gain.value = 3.0;
        const boxDip = filter(v, 'peaking', 580, 1.5);
        boxDip.gain.value = -3.4;
        const bridge = filter(v, 'peaking', 920, 1.4);
        bridge.gain.value = 1.8;
        // Dynamic bow-pressure lowpass filter (opens warmly into note peak, darkens softly at bow lift)
        const bowLp = filter(v, 'lowpass', Math.max(260, hz * 2.1), 0.65);
        const atk = Math.min(0.48, d * 0.26);
        const peakHz = Math.min(2200, Math.max(420, hz * (3.2 + 2.8 * vel) * (1.2 - 0.35 * n.warmth)));
        const startHz = Math.max(240, hz * 1.9);
        rampExpSafe(bowLp.frequency, startHz, peakHz, t, atk * 1.15);
        rampExpSafe(bowLp.frequency, peakHz, startHz * 0.85, t + atk * 1.15, Math.max(0.15, d - atk * 1.15));
        // Master expressive bow envelope (silky crescendo, sustained phrasing, tender bow release)
        const rel = Math.min(0.55, d * 0.28);
        const bowGain = level(v, 0, v.out);
        const target = 0.42 * vel;
        linearFrom(bowGain.gain, 0, target, t, atk);
        linearFrom(bowGain.gain, target, target * 0.82, t + atk, Math.max(0.05, d - atk - rel));
        rampExpSafe(bowGain.gain, target * 0.82, 0.000015, t + d - rel, rel);
        const sat = v.own(v.ctx.createWaveShaper());
        sat.curve = tapeCurve;
        sat.connect(fHole).connect(spruce).connect(boxDip).connect(bridge).connect(bowLp).connect(bowGain);
        // Delayed organic vibrato (fades in smoothly ~0.35s after bow onset — key to human string realism!)
        const vibLfo = v.own(v.ctx.createOscillator());
        vibLfo.frequency.value = 4.75 + 0.35 * rand();
        const vibDepth = v.own(v.ctx.createGain());
        vibDepth.gain.value = 0;
        const vibDelay = Math.min(0.36, d * 0.25);
        if (d > 0.7) {
            linearFrom(vibDepth.gain, 0, 8.5 + 3.5 * vel, t + vibDelay, Math.min(0.45, d * 0.25));
            linearFrom(vibDepth.gain, 8.5 + 3.5 * vel, 2.0, t + d - rel, rel);
        }
        vibLfo.connect(vibDepth);
        v.start(vibLfo, t, t + d);
        const tape = drift(v, n);
        const wave = bowedCelloWave(v.ctx);
        // Warm chamber pair (subtle unison chorus + natural fingerboard settle -11c -> 0c)
        for (const [cents, weight] of [
            [-1.8, 0.56],
            [2.1, 0.44],
        ]) {
            const s = osc(v, hz, t, d, level(v, weight, sat), wave);
            linearFrom(s.detune, cents - 11, cents, t, Math.min(0.14, atk * 0.6));
            vibDepth.connect(s.detune);
            tape?.connect(s.detune);
        }
        // Whisper-soft rosin-on-string air breath (only audible in the warm mid-band during bow peak)
        const rosin = filter(v, 'bandpass', Math.min(1800, Math.max(480, hz * 3.1)), 5.5);
        rosin.connect(envelope(v, t, atk * 0.9, d * 0.85, 0.14 * vel, bowGain));
        noise(v, t, d * 0.9, rosin, 'pink', rand);
    }
}
/**
 * Water-glass celesta & bowed crystal shimmer — zero harsh FM.
 * Combines a delicate velvet felt-mallet bell onset with luminous slow-shimmering crystal harmonics.
 */
export class GlassHarmonicSynth {
    play(v, n) {
        const t = v.at;
        const d = n.duration;
        const hz = frequency(n.midi);
        const vel = n.velocity;
        const rand = seeded(Math.round(n.midi * 257 + t * 881));
        const air = filter(v, 'lowpass', 3800, 0.55);
        air.connect(v.out);
        // Delicate velvet celesta-bell onset chime (gives crystalline sunlight sparkle on water)
        const bellEnv = envelope(v, t, 0.008, Math.min(d * 0.65, 1.4), vel * 0.24, air);
        osc(v, hz, t, Math.min(d * 0.65, 1.4), level(v, 0.72, bellEnv));
        if (hz * 2 < 4200) {
            osc(v, hz * 2.001, t, Math.min(d * 0.42, 0.9), level(v, 0.26, bellEnv));
        }
        // Soft glass-rim breath + slow organic bowed shimmer
        const bow1 = filter(v, 'bandpass', Math.min(3400, hz), 16);
        bow1.connect(envelope(v, t, 0.34, Math.min(d * 0.7, 1.3), vel * 0.9, air));
        noise(v, t, Math.min(d * 0.72, 1.35), bow1, 'pink', rand);
        const swell = envelope(v, t, Math.min(0.46, d * 0.24), d, vel * 0.34, air);
        const shimmer = level(v, 0.88, swell);
        osc(v, 0.32, t, d, level(v, 0.12, shimmer.gain));
        const tape = drift(v, n);
        const partials = [
            [1, 0.62, -0.5],
            [1, 0.24, 1.5],
            [2.0012, 0.18, 0.8],
            [3.002, 0.05, -1.1],
        ];
        for (const [ratio, weight, cents] of partials) {
            if (hz * ratio > 3900)
                continue;
            const carrier = osc(v, hz * ratio, t, d, level(v, weight, shimmer));
            carrier.detune.value = cents;
            tape?.connect(carrier.detune);
        }
    }
}
/**
 * Warm analog tape mist drone — soft rolled-off harmonics + tuned pink-noise breath.
 */
export class WarmTapeDrone {
    play(v, n) {
        const t = v.at;
        const d = n.duration;
        const hz = frequency(n.midi);
        const vel = n.velocity;
        const rand = seeded(Math.round(n.midi * 73 + t * 613));
        const sat = v.own(v.ctx.createWaveShaper());
        sat.curve = tapeCurve;
        const body = filter(v, 'lowpass', Math.max(220, hz * 2.2), 0.65);
        sat.connect(body).connect(envelope(v, t, Math.min(0.65, d * 0.28), d, 0.32 * vel, v.out));
        osc(v, 0.11, t, d, level(v, hz * 0.35, body.frequency));
        const tape = drift(v, n);
        const wave = analogWarmWave(v.ctx);
        for (const [ratio, cents, gain] of [
            [1, -3.2, 0.32],
            [1, 3.6, 0.32],
            [1.5, 1.4, 0.12],
        ]) {
            const s = osc(v, hz * ratio, t, d, level(v, gain, sat), wave);
            s.detune.value = cents;
            tape?.connect(s.detune);
        }
        const mist = filter(v, 'bandpass', Math.max(120, hz * 2), 7);
        mist.connect(level(v, 0.95, sat));
        noise(v, t, d, mist, 'pink', rand);
    }
}
/**
 * Concert cedar-top fingerstyle nylon acoustic guitar (04 living room):
 * - Dual-polarization coupled fractional-delay Karplus-Strong string (vertical + horizontal
 *   planes gently coupled at the bridge for realistic blooming classical guitar sustain!)
 * - 3-pass smoothed warm thumb-flesh excitation
 * - Classical guitar body formants (104Hz Helmholtz air + 238Hz cedar top + 460Hz warmth)
 */
export class NylonPluckSynth {
    play(v, n) {
        const rate = v.ctx.sampleRate;
        const hz = frequency(n.midi);
        const exactPeriod = rate / hz;
        const size = Math.max(4, Math.floor(exactPeriod));
        const fracA = exactPeriod - size;
        const fracB = Math.min(0.98, fracA + 0.014); // subtle second polarization detune
        const length = Math.ceil(rate * n.duration);
        const buffer = v.ctx.createBuffer(1, length, rate);
        const samples = buffer.getChannelData(0);
        const rand = seeded(17 + n.midi * 971 + Math.round(v.at * 31));
        const exc = new Float32Array(size);
        for (let i = 0; i < size; i++)
            exc[i] = rand() * 2 - 1;
        // 3-pass smoothing simulates warm finger/thumb flesh rather than a hard plastic pick
        for (let pass = 0; pass < 3; pass++) {
            let prev = exc[size - 1];
            for (let i = 0; i < size; i++) {
                const cur = exc[i];
                exc[i] = 0.25 * prev + 0.5 * cur + 0.25 * exc[(i + 1) % size];
                prev = cur;
            }
        }
        const ringA = new Float32Array(size);
        const ringB = new Float32Array(size);
        const pick = Math.max(1, Math.round(size * 0.19));
        for (let i = 0; i < size; i++) {
            const s = 0.72 * (exc[i] - 0.84 * exc[(i + pick) % size]);
            ringA[i] = s;
            ringB[i] = s * 0.42;
        }
        const dampA = 0.9978 - Math.min(0.0022, (hz / 1800) * 0.0018);
        const dampB = 0.9986 - Math.min(0.0018, (hz / 1800) * 0.0015);
        const apA = (1 - fracA) / (1 + fracA);
        const apB = (1 - fracB) / (1 + fracB);
        let idx = 0;
        let inA = 0, outA = 0;
        let inB = 0, outB = 0;
        const couple = 0.0026;
        for (let i = 0; i < length; i++) {
            const next = (idx + 1) % size;
            const xa = ringA[idx];
            const xb = ringB[idx];
            const lpa = dampA * (0.54 * xa + 0.46 * ringA[next]) + couple * xb;
            const lpb = dampB * (0.56 * xb + 0.44 * ringB[next]) + couple * xa;
            const ta = apA * (lpa - outA) + inA;
            const tb = apB * (lpb - outB) + inB;
            inA = lpa;
            outA = ta;
            inB = lpb;
            outB = tb;
            samples[i] = 0.72 * xa + 0.28 * xb;
            ringA[idx] = ta;
            ringB[idx] = tb;
            idx = next;
        }
        const source = v.own(v.ctx.createBufferSource());
        source.buffer = buffer;
        // Warm classical cedar-top guitar body formants
        const cavity = filter(v, 'peaking', 104, 1.55);
        cavity.gain.value = 3.8;
        const topWood = filter(v, 'peaking', 238, 1.35);
        topWood.gain.value = 2.6;
        const warmthMid = filter(v, 'peaking', 460, 1.2);
        warmthMid.gain.value = 1.2;
        const topRoll = filter(v, 'lowpass', 1550 + 1350 * n.velocity, 0.65);
        const outEnv = envelope(v, v.at, 0.007, n.duration, 0.96 * n.velocity, v.out);
        source.connect(cavity).connect(topWood).connect(warmthMid).connect(topRoll).connect(outEnv);
        v.start(source, v.at, v.at + n.duration);
    }
}
