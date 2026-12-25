import { AudioClock } from "./clock.js";
import { clamp, rampLinear, setTargetSafe } from "./params.js";
import { chamber, shortRoom } from "./reverb.js";
import { Voice, VoicePool } from "./voices.js";
export class SoundEngine {
    ctx;
    clock;
    pool = new VoicePool();
    active = new Set();
    buses;
    analyser;
    master;
    musicFilter;
    voiceFilter;
    waterFilter;
    roomLevel;
    chamberLevel;
    bgmChamberSend;
    voiceChamberSend;
    bgmRoomSend;
    paneLevel;
    reverb;
    synthMix;
    bgmWet = true;
    spaceMix;
    outputFade;
    notifyBus;
    notifyMaster;
    ambienceFocus;
    dry;
    wet;
    sense;
    phaserDepth;
    phaseLfo;
    aux;
    sends = new Map();
    volumes = new Map();
    owned = [];
    events = new AbortController();
    sleepTimer;
    backgroundHolds = 0;
    epoch = 0;
    unlocked = false;
    disposed = false;
    ownsContext;
    static async create(ctx, rooms, ownsContext = false) {
        return new SoundEngine(ctx, rooms, await chamber(ctx, rooms.chamber), ownsContext);
    }
    constructor(ctx, rooms, reverb, owns) {
        this.ctx = ctx;
        this.ownsContext = owns;
        this.reverb = reverb;
        const own = (node) => {
            this.owned.push(node);
            return node;
        };
        const gain = (value = 1) => {
            const g = own(ctx.createGain());
            g.gain.value = value;
            return g;
        };
        const filter = (type, hz) => {
            const f = own(ctx.createBiquadFilter());
            f.type = type;
            f.frequency.value = hz;
            return f;
        };
        this.clock = new AudioClock(() => ctx.currentTime);
        this.synthMix = gain();
        this.spaceMix = gain();
        this.master = gain();
        this.outputFade = gain(0);
        this.notifyBus = gain();
        this.notifyMaster = gain();
        this.ambienceFocus = gain();
        this.buses = { sfx_ui: gain(), sfx_world: gain(), bgm: gain(), voice: gain(), ambience: gain() };
        this.musicFilter = filter('lowpass', 14000);
        this.voiceFilter = filter('lowpass', 1150);
        this.waterFilter = filter('lowpass', 190);
        this.buses.bgm.connect(this.musicFilter).connect(this.synthMix);
        this.buses.voice.connect(this.voiceFilter).connect(this.synthMix);
        this.buses.ambience.connect(this.ambienceFocus).connect(this.waterFilter).connect(this.synthMix);
        this.buses.sfx_ui.connect(this.synthMix);
        this.buses.sfx_world.connect(this.synthMix);
        const room = own(shortRoom(ctx, rooms.room, 215)), pane = own(shortRoom(ctx, rooms.pane, 301));
        this.chamberLevel = gain(0.44);
        this.bgmChamberSend = gain(1);
        this.voiceChamberSend = gain(1);
        this.bgmRoomSend = gain(1);
        this.roomLevel = gain(0);
        this.paneLevel = gain(0.1);
        own(reverb.node).connect(this.chamberLevel).connect(this.synthMix);
        room.connect(this.roomLevel).connect(this.synthMix);
        pane.connect(this.paneLevel).connect(this.synthMix);
        this.voiceFilter.connect(pane);
        this.musicFilter.connect(this.bgmChamberSend).connect(reverb.node);
        this.voiceFilter.connect(this.voiceChamberSend).connect(reverb.node);
        this.voiceFilter.connect(room);
        this.musicFilter.connect(this.bgmRoomSend).connect(room);
        const echo = own(ctx.createDelay(0.1));
        echo.delayTime.value = 0.035;
        echo.connect(filter('lowpass', 450)).connect(gain(0.43)).connect(this.synthMix);
        this.aux = { chamber: reverb.node, room, pane, echo };
        this.dry = gain();
        this.wet = gain(0);
        this.sense = filter('bandpass', 420);
        this.synthMix.connect(this.dry).connect(this.spaceMix);
        const phase = filter('allpass', 640);
        this.phaseLfo = own(ctx.createOscillator());
        this.phaseLfo.frequency.value = 0.13;
        this.phaserDepth = gain(0);
        this.phaseLfo.connect(this.phaserDepth).connect(phase.frequency);
        this.phaseLfo.start();
        this.synthMix.connect(this.sense).connect(this.wet);
        this.sense.connect(phase).connect(gain(0.38)).connect(this.wet);
        this.wet.connect(this.spaceMix);
        this.spaceMix.connect(this.master);
        const limiter = own(ctx.createDynamicsCompressor());
        limiter.threshold.value = -3;
        limiter.knee.value = 6;
        limiter.ratio.value = 12;
        limiter.attack.value = 0.002;
        limiter.release.value = 0.12;
        // Catch sub-attack-time peaks when several cues arrive on the same sample.
        const ceiling = own(ctx.createWaveShaper()), knee = 0.76, headroom = 10 ** (-1 / 20) - knee;
        ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
            const x = i / 2048 - 1, a = Math.abs(x);
            return a <= knee ? x : Math.sign(x) * (knee + headroom * Math.tanh((a - knee) / headroom));
        });
        this.analyser = own(ctx.createAnalyser());
        this.analyser.fftSize = 4096;
        this.master.connect(this.outputFade).connect(limiter).connect(ceiling).connect(this.analyser).connect(ctx.destination);
        this.notifyBus.connect(this.notifyMaster).connect(limiter);
        if ('startRendering' in ctx) {
            this.unlocked = true;
            this.outputFade.gain.value = 1;
        }
        else {
            const opts = { signal: this.events.signal, capture: true };
            for (const type of ['pointerdown', 'keydown'])
                document.addEventListener(type, this.gesture, opts);
            document.addEventListener('visibilitychange', this.visibility, opts);
            if (ctx.state === 'running')
                void this.unlock();
        }
    }
    gesture = (event) => {
        if (event.isTrusted && !this.ready)
            void this.unlock();
    };
    get ready() {
        return this.unlocked && !this.disposed && ('startRendering' in this.ctx || this.ctx.state === 'running');
    }
    async unlock(returning = false) {
        const ctx = this.ctx, epoch = this.epoch;
        if (this.disposed || 'startRendering' in ctx || document.hidden)
            return;
        try {
            if (returning || ctx.state !== 'running')
                await ctx.resume();
        }
        catch {
            return;
        }
        if (epoch !== this.epoch || this.disposed || document.hidden || ctx.state !== 'running')
            return;
        if (!this.unlocked)
            this.clock.start();
        this.unlocked = true;
        rampLinear(this.outputFade.gain, 1, ctx.currentTime, 0.12);
    }
    scheduleHiddenSuspend(delayMs) {
        const ctx = this.ctx;
        if (!this.unlocked || 'startRendering' in ctx || this.disposed)
            return;
        const epoch = this.epoch;
        clearTimeout(this.sleepTimer);
        this.sleepTimer = setTimeout(() => {
            if (epoch === this.epoch && !this.disposed && document.hidden && this.backgroundHolds === 0) {
                void ctx.suspend().catch(() => { });
            }
        }, delayMs);
    }
    visibility = () => {
        const ctx = this.ctx;
        if (!this.unlocked || 'startRendering' in ctx || this.disposed)
            return;
        ++this.epoch;
        clearTimeout(this.sleepTimer);
        if (document.hidden) {
            rampLinear(this.outputFade.gain, 0, ctx.currentTime, 0.18);
            if (this.backgroundHolds === 0)
                this.scheduleHiddenSuspend(195);
        }
        else {
            void this.unlock(true);
        }
    };
    holdBackground() {
        if (this.disposed || 'startRendering' in this.ctx)
            return () => { };
        this.backgroundHolds += 1;
        clearTimeout(this.sleepTimer);
        if (this.unlocked && document.hidden && this.ctx.state === 'suspended') {
            void this.ctx.resume().then(() => {
                if (!this.disposed && document.hidden)
                    this.outputFade.gain.setValueAtTime(0, this.ctx.currentTime);
            }).catch(() => { });
        }
        let released = false;
        return () => {
            if (released)
                return;
            released = true;
            this.backgroundHolds = Math.max(0, this.backgroundHolds - 1);
            if (this.backgroundHolds === 0 && !this.disposed && this.unlocked && document.hidden) {
                this.scheduleHiddenSuspend(850);
            }
        };
    }
    wakeForAlert(play, tailMs = 850) {
        if (this.disposed || !this.unlocked)
            return;
        const ctx = this.ctx;
        if ('startRendering' in ctx || !document.hidden) {
            play();
            return;
        }
        if (ctx.state === 'running') {
            this.outputFade.gain.setValueAtTime(0, ctx.currentTime);
            play();
            if (this.backgroundHolds === 0)
                this.scheduleHiddenSuspend(tailMs);
            return;
        }
        const epoch = this.epoch;
        void ctx.resume().then(() => {
            if (this.disposed || epoch !== this.epoch)
                return;
            if (document.hidden)
                this.outputFade.gain.setValueAtTime(0, ctx.currentTime);
            play();
            if (document.hidden && this.backgroundHolds === 0)
                this.scheduleHiddenSuspend(tailMs);
        }).catch(() => { });
    }
    setVolume(bus, value, duration = 0.12) {
        if (!Number.isFinite(value))
            return;
        const gain = clamp(value);
        if (gain === (this.volumes.get(bus) ?? 1))
            return;
        this.volumes.set(bus, gain);
        const at = this.ctx.currentTime;
        const apply = (param) => {
            if (duration === 0)
                param.setValueAtTime(gain, at);
            else
                rampLinear(param, gain, at, duration);
        };
        apply((bus === 'master' ? this.master : this.buses[bus]).gain);
        if (bus === 'master')
            apply(this.notifyMaster.gain);
        if (bus === 'sfx_ui')
            apply(this.notifyBus.gain);
        if (bus !== 'master') {
            for (const send of this.sends.get(bus)?.values() ?? [])
                rampLinear(send.gain, gain, at, duration);
        }
    }
    sendBus(bus, key) {
        let outputs = this.sends.get(bus);
        if (!outputs)
            this.sends.set(bus, outputs = new Map());
        let gain = outputs.get(key);
        if (!gain) {
            gain = this.ctx.createGain();
            gain.gain.value = this.volumes.get(bus) ?? 1;
            gain.connect(this.aux[key]);
            this.owned.push(gain);
            outputs.set(key, gain);
        }
        return gain;
    }
    voice(bus, at, duration, gain, pan = 0, sends = {}, bypassFade = false) {
        const v = new Voice(this.ctx, at, duration, gain, pan, () => {
            this.active.delete(v);
            this.pool.forget(v);
        });
        this.active.add(v);
        v.pan.connect(bypassFade ? this.notifyBus : this.buses[bus]);
        for (const key of Object.keys(sends)) {
            if (!sends[key])
                continue;
            const send = v.own(this.ctx.createGain());
            send.gain.value = sends[key];
            v.pan.connect(send).connect(this.sendBus(bus, key));
        }
        return v;
    }
    setBgmWet(wet, at = this.ctx.currentTime) {
        this.bgmWet = wet;
        if (!wet) {
            setTargetSafe(this.bgmChamberSend.gain, 0, at, 0.12);
            setTargetSafe(this.bgmRoomSend.gain, 0, at, 0.12);
        }
        else {
            setTargetSafe(this.bgmRoomSend.gain, 1, at, 0.12);
        }
    }
    mix(s, echoDepth, glassHz, at = this.ctx.currentTime) {
        const smooth = (p, v) => setTargetSafe(p, v, at, 0.18);
        smooth(this.musicFilter.frequency, s.bgmLpfHz);
        smooth(this.voiceFilter.frequency, clamp((s.voiceGlassLpfHz * glassHz) / 1150, 180, 19000));
        smooth(this.chamberLevel.gain, clamp(echoDepth * 1.15, 0, 1.2));
        const chamberRatio = clamp(s.chamberSend / 0.44, 0, 1.5);
        smooth(this.bgmChamberSend.gain, this.bgmWet ? chamberRatio : 0);
        smooth(this.voiceChamberSend.gain, chamberRatio);
        smooth(this.bgmRoomSend.gain, this.bgmWet ? 1 : 0);
        smooth(this.roomLevel.gain, s.roomSend);
        smooth(this.paneLevel.gain, s.voiceGlassLpfHz < 5000 ? 0.13 : 0);
        smooth(this.ambienceFocus.gain, s.ambGainScale);
        smooth(this.dry.gain, 1 - s.bandpassMix);
        smooth(this.wet.gain, s.bandpassMix);
        smooth(this.sense.frequency, s.bandpassHz);
        smooth(this.sense.Q, s.bandpassQ);
        smooth(this.phaserDepth.gain, 400 * s.phaserDepth);
        smooth(this.spaceMix.gain, s.masterGain);
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        this.backgroundHolds = 0;
        this.epoch++;
        this.events.abort();
        clearTimeout(this.sleepTimer);
        this.clock.stop();
        for (const v of this.active)
            v.dispose();
        this.phaseLfo.stop();
        this.reverb.dispose();
        this.owned.forEach((n) => n.disconnect());
        this.owned.length = 0;
        this.sends.clear();
        if (this.ownsContext && 'close' in this.ctx)
            void this.ctx.close();
    }
}
