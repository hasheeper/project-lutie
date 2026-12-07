export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const gainOf = (db) => 10 ** (db / 20);
const floor = 1e-5;
export function hold(param, time) {
    if (typeof param.cancelAndHoldAtTime === 'function') {
        try {
            param.cancelAndHoldAtTime(time);
            return;
        }
        catch (error) {
            if (!(error instanceof Error) || error.name !== 'NotSupportedError')
                throw error;
        }
    }
    const value = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(value, time);
}
export function rampLinear(param, to, at, seconds) {
    hold(param, at);
    param.linearRampToValueAtTime(to, at + Math.max(0.001, seconds));
}
export function rampExpSafe(param, from, to, at, seconds) {
    param.setValueAtTime(Math.max(floor, from), at);
    param.exponentialRampToValueAtTime(Math.max(floor, to), at + Math.max(0.001, seconds));
}
// New-source envelopes can be scheduled in advance without cancelling earlier segments.
export function linearFrom(param, from, to, at, seconds) {
    param.setValueAtTime(from, at);
    param.linearRampToValueAtTime(to, at + Math.max(0.001, seconds));
}
export function setTargetSafe(param, value, at, tau = 0.18) {
    hold(param, at);
    param.setTargetAtTime(value, at, Math.max(0.001, tau));
}
export class RtpcStore {
    channels = new Map();
    register(key, initial, min = 0, max = 1, tau = 0.12) {
        this.channels.set(key, { min, max, from: initial, target: initial, at: 0, tau: Math.max(0.001, tau) });
    }
    channel(key) {
        const channel = this.channels.get(key);
        if (!channel)
            throw new Error('Unknown RTPC ' + key);
        return channel;
    }
    read(key, time, curve = (x) => x) {
        const c = this.channel(key);
        return curve(c.target + (c.from - c.target) * Math.exp(-Math.max(0, time - c.at) / c.tau));
    }
    set(key, value, time) {
        if (!Number.isFinite(value))
            return;
        const c = this.channel(key);
        c.from = this.read(key, time);
        c.target = clamp(value, c.min, c.max);
        c.at = time;
    }
}
export function seeded(seed) {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}
