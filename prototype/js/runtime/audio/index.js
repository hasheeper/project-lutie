import { createPlaybackContext } from "./core/playback-context.js";
import preset from './recipes/lutie.v1.json' with { type: 'json' };
import sampleManifest from './recipes/lutie.samples.json' with { type: 'json' };
import { SoundEngine } from "./core/engine.js";
import { RtpcStore, seeded, clamp, gainOf, setTargetSafe } from "./core/params.js";
import { SnapshotStack } from "./core/snapshots.js";
import { analyse } from "./core/audit.js";
import { fluidic } from "./dsp/fluidic-ui.js";
import { sonar, DragFilamentVoice, heartbeat } from "./dsp/sonar-bio.js";
import { ambience } from "./dsp/ambience.js";
import { chamberMusic } from "./dsp/generative-bgm.js";
import { MusicDeck } from "./dsp/music-deck.js";
import { SampleLibrary, playSample } from "./dsp/sampler.js";
export { wav } from "./core/audit.js";
export const defaultPack = preset;
export async function createKomaSound(options = {}) {
    const pack = structuredClone(options.pack ?? defaultPack);
    const ctx = options.context ?? createPlaybackContext();
    const engine = await SoundEngine.create(ctx, pack.reverb, !options.context);
    const samples = options.sampleBase && new SampleLibrary(ctx, options.sampleBase);
    const deck = options.sampleBase ? new MusicDeck(engine, options.sampleBase) : undefined;
    const random = options.seed === undefined ? Math.random : seeded(options.seed);
    const macros = pack.macros, snapshots = new SnapshotStack(pack.snapshots, 'window', 'none');
    const rtpc = new RtpcStore();
    for (const key of ['hydration', 'pressure', 'decaySeverity', 'dragTension', 'pointerX']) {
        rtpc.register(key, key === 'hydration' ? 0.8 : key === 'pointerX' ? 0.5 : 0);
    }
    rtpc.register('cycle', 2, 1, 8, 0.18);
    rtpc.register('slice', 5, 1, 42, 0);
    rtpc.register('starCount', 6, 0, 42);
    let drag, stopBed;
    let score, bgmEnabled = false, cycle = 2, slice = 5, heartbeatEnabled = true, paneCutoffScale = 1;
    function mix(at = ctx.currentTime) {
        const space = snapshots.compose();
        const cutoff = macros.glassCutoffHz * (space.voiceGlassLpfHz < 5000 ? paneCutoffScale : 1);
        engine.mix(space, macros.echoDepth, cutoff, at);
        const c = pack.reverb.chamber;
        engine.reverb.set('decay', clamp(c.decay + 0.42 * (macros.echoDepth - 0.44), 0, 0.995), at);
        engine.reverb.set('damping', clamp(c.damping + macros.damping - 0.58, 0.01, 0.99), at);
        engine.reverb.set('bandwidth', clamp(c.bandwidth + 0.42 * (0.72 - macros.warmth), 0.1, 1), at);
        engine.reverb.set('excursion', clamp(c.excursion + macros.detuneFlutter * 0.55), at);
    }
    mix();
    const liveNow = (at) => at ?? ('startRendering' in ctx ? ctx.currentTime : ctx.currentTime + 0.008);
    function trigger(id, at, x = rtpc.read('pointerX', liveNow(at)), variant) {
        const startAt = liveNow(at);
        const cue = pack.cues[id];
        if (!engine.ready || !cue)
            return;
        if (snapshots.base === 'dormant' && id === 'nursery.orb.bloop')
            return;
        if (id === 'ui.sonar.confirm' || id === 'ui.focus.out' || id.startsWith('web.star.')) {
            engine.pool.releaseGroup('ui.sonar.hover', startAt, 0.008);
        }
        return engine.pool.admit(id, startAt, cue, random, (pitch, jitter) => {
            const pan = (clamp(x) * 2 - 1) * Math.min(0.35, macros.panWidth);
            const dead = cue.synth === 'sonar.deadPing';
            const alert = cue.synth === 'sonar.agentReady' || cue.synth === 'sonar.agentError';
            const sample = !dead && (cue.bus === 'sfx_world' || cue.bus === 'voice')
                ? (variant && samples?.zones(`cue:${id}.${variant}`)[0]) || samples?.zones(`cue:${id}`)[0]
                : undefined;
            const duration = sample ? Math.min(sample.buffer.duration, cue.bus === 'voice' ? 0.23 : 1.25) : cue.duration;
            const v = engine.voice(dead ? 'sfx_ui' : cue.bus, startAt, duration, gainOf(cue.gainDb) * jitter, pan, dead ? {} : { echo: cue.sendEcho, chamber: cue.sendChamber }, alert);
            v.pitch = pitch;
            const [family, model] = cue.synth.split('.');
            try {
                if (sample)
                    playSample(v, { midi: sample.rootMidi, velocity: 0.65, duration,
                        warmth: macros.warmth, driftHz: 0, flutter: 0 }, sample);
                else if (family === 'fluidic')
                    fluidic(model, v, macros.viscosity, macros.warmth, random, variant);
                else if (family === 'sonar') {
                    sonar(model, v, random);
                    if (model === 'mind') {
                        engine.reverb.set('decay', 0.92, startAt, 0.08);
                        engine.reverb.set('decay', clamp(pack.reverb.chamber.decay + 0.42 * (macros.echoDepth - 0.44), 0, 0.995), startAt + 0.55, 0.42);
                    }
                }
                else if (model === 'heartbeat')
                    heartbeat(v, random);
                else
                    throw Error('Unknown cue ' + cue.synth);
            }
            catch (e) {
                v.dispose();
                throw e;
            }
            return v;
        });
    }
    function setMacro(key, value) {
        if (!Number.isFinite(value))
            return;
        macros[key] =
            key === 'glassCutoffHz'
                ? clamp(value, 350, 4800)
                : key === 'panWidth'
                    ? clamp(value, 0, 0.35)
                    : clamp(value);
        mix();
    }
    function syncDeck(crossfadeSec = 2.1) {
        if (!bgmEnabled || !deck)
            return;
        deck.sync({ base: snapshots.base, overlay: snapshots.overlay, cycle, slice }, crossfadeSec);
    }
    function setSpace(base, overlay = 'none', view = false) {
        if (!Object.hasOwn(pack.snapshots.base, base) || !Object.hasOwn(pack.snapshots.overlay, overlay))
            throw Error('Unknown snapshot');
        snapshots.base = base;
        snapshots.overlay = overlay;
        if (base === 'dormant')
            engine.pool.releaseGroup('nursery.orb.bloop', ctx.currentTime);
        if (view)
            snapshots.modulators.add('sense_lutie');
        else
            snapshots.modulators.delete('sense_lutie');
        mix();
        syncDeck(2.1);
    }
    function setParam(key, value, at = ctx.currentTime) {
        rtpc.set(key, value, at);
        if (key === 'cycle') {
            const nextCycle = Math.round(clamp(value, 1, 8));
            const changed = nextCycle !== cycle;
            cycle = nextCycle;
            rtpc.set('decaySeverity', clamp((cycle - 6) / 2), at);
            if (changed)
                syncDeck(2.4);
        }
        if (key === 'slice') {
            const nextSlice = Math.round(clamp(value, 1, 42));
            const changed = nextSlice !== slice;
            slice = nextSlice;
            if (changed)
                syncDeck(2.4);
        }
        if (key === 'dragTension')
            drag?.tension(value, at);
        if (key === 'pointerX' && drag)
            setTargetSafe(drag.voice.pan.pan, (2 * clamp(value) - 1) * macros.panWidth, at, 0.05);
    }
    function startDrag(at) {
        if (!engine.ready)
            return;
        const startAt = liveNow(at);
        drag?.stop(startAt);
        drag = new DragFilamentVoice(engine.voice('sfx_ui', startAt, Infinity, 0.34, 0, { chamber: 0.22 }));
        drag.tension(rtpc.read('dragTension', startAt), startAt);
    }
    function stopDrag(connect, at, audible = true) {
        if (!drag)
            return;
        const stopAt = liveNow(at);
        drag.stop(stopAt);
        drag = undefined;
        if (audible)
            trigger(connect ? 'web.line.connect' : 'web.line.cancel', stopAt);
    }
    function bed(enabled) {
        stopBed?.();
        stopBed = undefined;
        if (enabled && engine.ready)
            stopBed = ambience(engine, ctx.currentTime, random, (t) => ({
                hydration: rtpc.read('hydration', t),
                pressure: rtpc.read('pressure', t),
                pumpGain: snapshots.compose().ambPumpGain,
                heartbeatEnabled: heartbeatEnabled && snapshots.base !== 'dormant',
                windowBed: snapshots.base === 'window' || snapshots.base === 'title',
            }), samples && (() => samples.zones('bed:hydrophone')[0]));
    }
    function music(enabled) {
        score?.stop();
        score = undefined;
        if (enabled) {
            bgmEnabled = false;
            deck?.stop(0.4);
            engine.setBgmWet(true);
        }
        if (enabled && engine.ready)
            score = chamberMusic(engine, ctx.currentTime + 0.04, random, (t) => {
                const scene = snapshots.compose();
                return {
                    cycle,
                    decay: rtpc.read('decaySeverity', t),
                    guitar: scene.guitarGain,
                    glass: scene.glassPadBoost,
                    warmth: macros.warmth,
                    flutter: macros.detuneFlutter,
                    stars: rtpc.read('starCount', t),
                };
            }, samples);
        return score;
    }
    function bgm(enabled) {
        bgmEnabled = enabled;
        if (enabled) {
            score?.stop();
            score = undefined;
            engine.setBgmWet(false);
            syncDeck(1.8);
        }
        else {
            deck?.stop(1.0);
        }
    }
    return {
        engine,
        pack,
        rtpc,
        snapshots,
        trigger,
        holdBackground() { return engine.holdBackground(); },
        triggerAlert(id) {
            engine.wakeForAlert(() => { trigger(id, undefined, 0.5); });
        },
        setMacro,
        setParam,
        setSpace,
        setHeartbeat(enabled) { heartbeatEnabled = enabled; },
        setPaneFilter(vivid) {
            const scale = vivid ? 0.62 : 1;
            if (paneCutoffScale === scale)
                return;
            paneCutoffScale = scale;
            mix();
        },
        startDrag,
        stopDrag,
        bed,
        music,
        bgm,
        get currentBgm() { return deck?.currentTrack ?? ''; },
        get bgmState() { return deck?.state ?? null; },
        nextBgm(crossfadeSec = 1.4) { return bgmEnabled && deck ? deck.next(crossfadeSec) : false; },
        onBgmChange(fn) { return deck ? deck.onTrackChange(fn) : () => { }; },
        loadSamples(manifest = sampleManifest) { return samples?.load(manifest); },
        dispose() {
            score?.stop();
            deck?.dispose();
            stopBed?.();
            samples?.dispose();
            engine.dispose();
        },
    };
}
export async function renderSound(id, pack = defaultPack, seed = 90210) {
    const cue = pack.cues[id];
    const musicLengths = {
        'music.space': 60,
        'music.cycle04': 45,
        'music.cycle08': 45,
        'music.living': 14,
    };
    const seconds = cue?.auditSeconds ?? musicLengths[id] ?? (id === 'drag' ? 2 : 8);
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * 44100), 44100);
    const sound = await createKomaSound({ context: ctx, pack, seed });
    try {
        let layers;
        if (cue)
            sound.trigger(id, 0.005);
        else if (Object.hasOwn(musicLengths, id)) {
            if (id === 'music.living')
                sound.setSpace('shore_living');
            sound.setParam('cycle', id === 'music.cycle08' ? 8 : 4);
            layers = sound.music(true)?.counts;
        }
        else if (id === 'drag') {
            sound.startDrag(0.01);
            sound.setParam('dragTension', 0.94, 0.18);
            sound.setParam('dragTension', 0.31, 0.52);
            sound.stopDrag(true, 0.87);
        }
        else if (id === 'ambience') {
            sound.setParam('pressure', 0.95);
            sound.bed(true);
        }
        else
            throw Error('Unknown audit item ' + id);
        sound.engine.clock.render(seconds);
        const pcm = await ctx.startRendering(), m = analyse(pcm);
        const passed = m.bad === 0 &&
            m.peakDb <= -1 &&
            m.peakDb > -70 &&
            m.dc < 0.002 &&
            (id !== 'music.space' || m.silence >= 0.4) &&
            (!cue || m.tailDb < -65) &&
            (cue?.bus !== 'sfx_ui' || m.fatigue <= 0.22) &&
            (id !== 'ui.sonar.hover' || m.warm >= 0.75);
        const row = {
            ...m,
            id,
            seconds,
            passed,
            mode: sound.engine.reverb.mode,
            ...(layers ? { layers, notes: Object.values(layers).reduce((sum, n) => sum + n, 0) } : {}),
        };
        return { pcm, row };
    }
    finally {
        sound.dispose();
    }
}
export async function runAudit(pack = defaultPack, progress) {
    const rows = [];
    for (const id of [
        ...Object.keys(pack.cues),
        'drag',
        'ambience',
        'music.space',
        'music.living',
        'music.cycle04',
        'music.cycle08',
    ]) {
        const { row } = await renderSound(id, pack);
        if (id === 'music.cycle08') {
            const early = rows.find((r) => r.id === 'music.cycle04');
            row.passed &&=
                !!early.notes &&
                    !!row.notes &&
                    row.notes <= early.notes * 0.75 &&
                    row.high <= early.high * 0.6 &&
                    early.layers.glass > 0 &&
                    row.layers.glass === 0;
        }
        if (id === 'music.living')
            row.passed &&= !!row.layers?.nylon;
        rows.push(row);
        progress?.(row);
    }
    return rows;
}
