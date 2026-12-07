import { clamp, linearFrom } from "../core/params.js";
import { filter, level } from "./excitation.js";
export const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);
export class SampleLibrary {
    context;
    base;
    fetchSample;
    decoded = new Map();
    loaded = new Map();
    request = new AbortController();
    constructor(context, base, fetchSample = fetch.bind(globalThis)) {
        this.context = context;
        this.base = base;
        this.fetchSample = fetchSample;
    }
    zones(slot) {
        return this.loaded.get(slot) ?? [];
    }
    load(manifest) {
        if (manifest.version !== 1 || this.request.signal.aborted)
            return Promise.resolve([]);
        const entries = [
            ...Object.entries(manifest.instruments).flatMap(([id, zones]) => zones.map((zone) => [`instrument:${id}`, zone])),
            ...Object.entries(manifest.cues).map(([id, entry]) => [`cue:${id}`, entry]),
            ...Object.entries(manifest.beds).map(([id, entry]) => [`bed:${id}`, entry]),
        ];
        return Promise.all(entries.map(async ([slot, entry]) => {
            if (!Array.isArray(entry?.sources))
                return;
            for (const [index, path] of entry.sources.entries()) {
                const format = index === 0 ? '.webm' : '.m4a';
                if (typeof path !== 'string' || !path.endsWith(format) || !/^(?:[\w-]+\/)*[\w.-]+$/.test(path))
                    continue;
                const buffer = await this.decode(new URL(path, this.base).href);
                if (this.request.signal.aborted)
                    return;
                if (!buffer)
                    continue;
                const zones = this.loaded.get(slot) ?? [];
                const rootMidi = Number.isFinite(entry.rootMidi) ? clamp(entry.rootMidi, 0, 127) : 60;
                if (zones.some(zone => zone.buffer === buffer && zone.rootMidi === rootMidi))
                    return;
                zones.push({ rootMidi, buffer, gain: Number.isFinite(entry.gain) ? clamp(entry.gain) : undefined });
                zones.sort((a, b) => a.rootMidi - b.rootMidi);
                this.loaded.set(slot, zones);
                return;
            }
        }));
    }
    decode(url) {
        let pending = this.decoded.get(url);
        if (!pending) {
            pending = (async () => {
                try {
                    const response = await this.fetchSample(url, { signal: this.request.signal });
                    if (response.ok)
                        return await this.context.decodeAudioData(await response.arrayBuffer());
                }
                catch {
                    // The next format or the instrument's physical model takes over.
                }
            })();
            this.decoded.set(url, pending);
        }
        return pending;
    }
    dispose() {
        this.request.abort();
        this.decoded.clear();
        this.loaded.clear();
    }
}
export function playSample(v, note, zone, mix = 1) {
    const source = v.own(v.ctx.createBufferSource());
    const rate = 2 ** ((note.midi - zone.rootMidi) / 12) * v.pitch;
    source.buffer = zone.buffer;
    source.playbackRate.value = rate;
    const duration = Math.min(note.duration, zone.buffer.duration / rate);
    const velocity = clamp(note.velocity);
    const cutoff = 620 + (1300 + 1500 * velocity) * velocity * (1.25 - 0.45 * clamp(note.warmth));
    const tone = filter(v, 'lowpass', cutoff);
    const gain = level(v, 0, v.out);
    const attack = Math.min(0.012, duration / 3);
    const release = Math.min(0.12, duration / 3);
    const amplitude = velocity * mix * clamp(zone.gain ?? 1);
    linearFrom(gain.gain, 0, amplitude, v.at, attack);
    linearFrom(gain.gain, amplitude, 0, v.at + duration - release, release);
    source.connect(tone).connect(gain);
    if (note.flutter > 0) {
        const wow = v.own(v.ctx.createOscillator());
        wow.frequency.value = note.driftHz;
        wow.connect(level(v, note.flutter, source.detune));
        v.start(wow, v.at, v.at + duration);
    }
    v.start(source, v.at, v.at + duration);
}
export class Sampler {
    fallback;
    zones;
    layer;
    constructor(fallback, zones = [], layer = false) {
        this.fallback = fallback;
        this.zones = zones;
        this.layer = layer;
    }
    play(v, note) {
        const zones = typeof this.zones === 'function' ? this.zones() : this.zones;
        let nearest;
        let distance = Infinity;
        for (const zone of zones) {
            const delta = Math.abs(zone.rootMidi - note.midi);
            if (delta >= distance)
                continue;
            nearest = zone;
            distance = delta;
        }
        if (!nearest || distance > 6 || this.layer)
            this.fallback.play(v, note);
        if (nearest && distance <= 6)
            playSample(v, note, nearest, this.layer ? 0.26 : 1);
    }
}
