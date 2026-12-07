import { gainOf, rampLinear, clamp } from "./params.js";
export class Voice {
    ctx;
    out;
    pan;
    at;
    end;
    pitch = 1;
    nodes = [];
    sources = new Map();
    done;
    disposed = false;
    constructor(ctx, at, duration, level, pan, done) {
        this.ctx = ctx;
        this.at = at;
        this.end = at + duration;
        this.done = done;
        this.out = this.own(ctx.createGain());
        this.pan = this.own(ctx.createStereoPanner());
        this.out.gain.value = level;
        this.pan.pan.value = clamp(pan, -1, 1);
        this.out.connect(this.pan);
    }
    own(node) {
        this.nodes.push(node);
        return node;
    }
    start(source, at, until, offset) {
        this.sources.set(source, until);
        source.onended = () => {
            source.disconnect();
            source.onended = null;
            this.sources.delete(source);
            if (!this.sources.size)
                this.dispose();
        };
        if (offset !== undefined && 'buffer' in source)
            source.start(at, offset);
        else
            source.start(at);
        if (Number.isFinite(until))
            source.stop(until);
    }
    release(at, fade = 0.025) {
        if (this.disposed || this.end <= at)
            return;
        this.end = Math.min(this.end, at + fade);
        rampLinear(this.out.gain, 0, at, fade);
        for (const [source, until] of this.sources)
            source.stop(Math.min(this.end, until));
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        for (const source of this.sources.keys()) {
            source.onended = null;
            try {
                source.stop();
            }
            catch {
                // Source may already be stopped or unscheduled during teardown.
            }
            source.disconnect();
        }
        this.sources.clear();
        for (const node of this.nodes)
            node.disconnect();
        this.nodes.length = 0;
        this.done();
    }
}
export class VoicePool {
    groups = new Map();
    admit(id, at, budget, random, build) {
        const group = this.groups.get(id) ?? { last: -Infinity, active: [] };
        group.active = group.active.filter((v) => v.end > at);
        if ((at - group.last) * 1000 + 1e-6 < budget.cooldownMs)
            return;
        if (group.active.length >= budget.maxVoices) {
            if (budget.steal === 'reject')
                return;
            group.active.shift().release(at);
        }
        const pitch = 2 ** (((2 * random() - 1) * (budget.pitchJitterCents ?? 0)) / 1200);
        const voice = build(pitch, gainOf((2 * random() - 1) * (budget.gainJitterDb ?? 0)));
        group.last = at;
        group.active.push(voice);
        this.groups.set(id, group);
        return voice;
    }
    releaseGroup(id, at, fade = 0.008) {
        const group = this.groups.get(id);
        if (!group)
            return;
        for (const voice of group.active)
            voice.release(at, fade);
        group.active.length = 0;
    }
    forget(voice) {
        for (const group of this.groups.values()) {
            const i = group.active.indexOf(voice);
            if (i >= 0)
                group.active.splice(i, 1);
        }
    }
}
