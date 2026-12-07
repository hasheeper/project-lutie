export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const gainOf = (db: number) => 10 ** (db / 20);
const floor = 1e-5;

export function hold(param: AudioParam, time: number) {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    try {
      param.cancelAndHoldAtTime(time);
      return;
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'NotSupportedError') throw error;
    }
  }
  const value = param.value;
  param.cancelScheduledValues(time);
  param.setValueAtTime(value, time);
}
export function rampLinear(param: AudioParam, to: number, at: number, seconds: number) {
  hold(param, at);
  param.linearRampToValueAtTime(to, at + Math.max(0.001, seconds));
}
export function rampExpSafe(param: AudioParam, from: number, to: number, at: number, seconds: number) {
  param.setValueAtTime(Math.max(floor, from), at);
  param.exponentialRampToValueAtTime(Math.max(floor, to), at + Math.max(0.001, seconds));
}
// New-source envelopes can be scheduled in advance without cancelling earlier segments.
export function linearFrom(param: AudioParam, from: number, to: number, at: number, seconds: number) {
  param.setValueAtTime(from, at);
  param.linearRampToValueAtTime(to, at + Math.max(0.001, seconds));
}
export function setTargetSafe(param: AudioParam, value: number, at: number, tau = 0.18) {
  hold(param, at);
  param.setTargetAtTime(value, at, Math.max(0.001, tau));
}

type Channel = { min: number; max: number; from: number; target: number; at: number; tau: number };
export class RtpcStore {
  private channels = new Map<string, Channel>();
  register(key: string, initial: number, min = 0, max = 1, tau = 0.12) {
    this.channels.set(key, { min, max, from: initial, target: initial, at: 0, tau: Math.max(0.001, tau) });
  }
  private channel(key: string) {
    const channel = this.channels.get(key);
    if (!channel) throw new Error('Unknown RTPC ' + key);
    return channel;
  }
  read(key: string, time: number, curve = (x: number) => x) {
    const c = this.channel(key);
    return curve(c.target + (c.from - c.target) * Math.exp(-Math.max(0, time - c.at) / c.tau));
  }
  set(key: string, value: number, time: number) {
    if (!Number.isFinite(value)) return;
    const c = this.channel(key);
    c.from = this.read(key, time);
    c.target = clamp(value, c.min, c.max);
    c.at = time;
  }
}
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
