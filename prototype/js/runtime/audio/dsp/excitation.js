import { linearFrom, rampExpSafe, seeded } from "../core/params.js";
export function filter(v, type, hz, q = 0.707) {
    const node = v.own(v.ctx.createBiquadFilter());
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    return node;
}
export function level(v, value, destination) {
    const g = v.own(v.ctx.createGain());
    g.gain.value = value;
    if ('setValueAtTime' in destination)
        g.connect(destination);
    else
        g.connect(destination);
    return g;
}
export function envelope(v, at, attack, duration, amplitude, dest) {
    const g = level(v, 0, dest);
    const atk = Math.min(attack, Math.max(0.001, duration * 0.45));
    linearFrom(g.gain, 0, amplitude, at, atk);
    rampExpSafe(g.gain, amplitude, 0.00001, at + atk, Math.max(0.004, duration - atk));
    return g;
}
export function osc(v, hz, at, duration, dest, wave) {
    const o = v.own(v.ctx.createOscillator());
    o.frequency.value = hz * v.pitch;
    if (wave)
        o.setPeriodicWave(wave);
    o.connect(dest);
    v.start(o, at, at + duration);
    return o;
}
const noises = new WeakMap();
/**
 * Generates a 6-second, zero-DC, equal-power crossfaded seamless noise buffer.
 * Eliminates periodic 2s boundary dips in continuous beds and provides varied slices for transients.
 */
export function noiseBuffer(ctx, color) {
    let pool = noises.get(ctx);
    if (!pool) {
        pool = new Map();
        noises.set(ctx, pool);
    }
    let buffer = pool.get(color);
    if (buffer)
        return buffer;
    const length = ctx.sampleRate * 6;
    const xfade = Math.min(Math.round(ctx.sampleRate * 0.25), Math.floor(length / 8));
    const total = length + xfade;
    const raw = new Float32Array(total);
    const seed = color === 'brown' ? 4836 : color === 'pink' ? 7919 : 1301;
    const random = seeded(seed);
    // Paul Kellet 7-pole pink approximation + smooth leaky-integrator brown
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, brown = 0;
    for (let i = 0; i < total; i++) {
        const w = random() * 2 - 1;
        if (color === 'white') {
            raw[i] = w * 0.65;
        }
        else if (color === 'brown') {
            brown = 0.994 * brown + 0.042 * w;
            raw[i] = brown;
        }
        else {
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.96900 * b2 + w * 0.1538520;
            b3 = 0.86650 * b3 + w * 0.3104856;
            b4 = 0.55000 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.0168980;
            raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
            b6 = w * 0.115926;
        }
    }
    buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let sum = 0;
    for (let i = 0; i < length; i++) {
        let sample = raw[i];
        if (i < xfade) {
            const t = i / xfade;
            const inGain = Math.sin(t * Math.PI * 0.5);
            const outGain = Math.cos(t * Math.PI * 0.5);
            sample = raw[i] * inGain + raw[length + i] * outGain;
        }
        data[i] = sample;
        sum += sample;
    }
    const mean = sum / length;
    for (let i = 0; i < length; i++)
        data[i] -= mean;
    pool.set(color, buffer);
    return buffer;
}
export function noise(v, at, duration, dest, color = 'pink', random) {
    const buf = noiseBuffer(v.ctx, color);
    const source = v.own(v.ctx.createBufferSource());
    source.buffer = buf;
    source.loop = true;
    source.connect(dest);
    const offset = random ? random() * (buf.duration - 0.3) : 0;
    v.start(source, at, at + duration, offset);
    return source;
}
export function mode(v, at, hz, to, duration, amp, attack = 0.003, dest = v.out) {
    const o = osc(v, hz, at, duration, envelope(v, at, attack, duration, amp, dest));
    if (Math.abs(hz - to) > 0.01)
        rampExpSafe(o.frequency, hz * v.pitch, to * v.pitch, at, duration);
    return o;
}
/**
 * Physical modal impact: a short noise micro-impulse exciting a bank of resonant
 * bandpass cavities, giving genuinely organic acoustic texture (acrylic, wood, liquid film).
 */
export function modalBurst(v, at, impulseSec, modes, dest, color = 'pink', random, attack = 0.0015) {
    const exc = v.own(v.ctx.createGain());
    exc.gain.value = 0;
    const atk = Math.min(attack, Math.max(0.001, impulseSec * 0.45));
    linearFrom(exc.gain, 0, 1, at, atk);
    rampExpSafe(exc.gain, 1, 0.00001, at + atk, Math.max(0.004, impulseSec - atk));
    noise(v, at, impulseSec + 0.005, exc, color, random);
    for (const [hz, q, gain] of modes) {
        const bp = filter(v, 'bandpass', Math.min(v.ctx.sampleRate * 0.42, hz * v.pitch), q);
        const g = level(v, gain, dest);
        exc.connect(bp).connect(g);
    }
}
