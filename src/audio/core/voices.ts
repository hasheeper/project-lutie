import { gainOf, rampLinear, clamp } from './params.ts';

export type Budget = {
  maxVoices: number;
  cooldownMs: number;
  steal?: 'reject' | 'oldest';
  pitchJitterCents?: number;
  gainJitterDb?: number;
};
export type Bus = 'sfx_ui' | 'sfx_world' | 'bgm' | 'ambience' | 'voice';
export type Sends = { chamber?: number; room?: number; pane?: number; echo?: number };
export class Voice {
  readonly ctx: BaseAudioContext;
  readonly out: GainNode;
  readonly pan: StereoPannerNode;
  readonly at: number;
  end: number;
  pitch = 1;
  private nodes: AudioNode[] = [];
  private sources = new Map<AudioScheduledSourceNode, number>();
  private done: () => void;
  private disposed = false;
  constructor(
    ctx: BaseAudioContext,
    at: number,
    duration: number,
    level: number,
    pan: number,
    done: () => void,
  ) {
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
  own<T extends AudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }
  start(source: AudioScheduledSourceNode, at: number, until: number, offset?: number) {
    this.sources.set(source, until);
    source.onended = () => {
      source.disconnect();
      source.onended = null;
      this.sources.delete(source);
      if (!this.sources.size) this.dispose();
    };
    if (offset !== undefined && 'buffer' in source) (source as AudioBufferSourceNode).start(at, offset);
    else source.start(at);
    if (Number.isFinite(until)) source.stop(until);
  }
  release(at: number, fade = 0.025) {
    if (this.disposed || this.end <= at) return;
    this.end = Math.min(this.end, at + fade);
    rampLinear(this.out.gain, 0, at, fade);
    for (const [source, until] of this.sources) source.stop(Math.min(this.end, until));
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const source of this.sources.keys()) {
      source.onended = null;
      try {
        source.stop();
      } catch {
        // Source may already be stopped or unscheduled during teardown.
      }
      source.disconnect();
    }
    this.sources.clear();
    for (const node of this.nodes) node.disconnect();
    this.nodes.length = 0;
    this.done();
  }
}
type Timed = { end: number; release: (at: number, fade?: number) => void };
export class VoicePool {
  private groups = new Map<string, { last: number; active: Timed[] }>();
  admit<T extends Timed>(
    id: string,
    at: number,
    budget: Budget,
    random: () => number,
    build: (pitch: number, gain: number) => T,
  ): T | undefined {
    const group = this.groups.get(id) ?? { last: -Infinity, active: [] };
    group.active = group.active.filter((v) => v.end > at);
    if ((at - group.last) * 1000 + 1e-6 < budget.cooldownMs) return;
    if (group.active.length >= budget.maxVoices) {
      if (budget.steal === 'reject') return;
      group.active.shift()!.release(at);
    }
    const pitch = 2 ** (((2 * random() - 1) * (budget.pitchJitterCents ?? 0)) / 1200);
    const voice = build(pitch, gainOf((2 * random() - 1) * (budget.gainJitterDb ?? 0)));
    group.last = at;
    group.active.push(voice);
    this.groups.set(id, group);
    return voice;
  }
  releaseGroup(id: string, at: number, fade = 0.008) {
    const group = this.groups.get(id);
    if (!group) return;
    for (const voice of group.active) voice.release(at, fade);
    group.active.length = 0;
  }
  forget(voice: Timed) {
    for (const group of this.groups.values()) {
      const i = group.active.indexOf(voice);
      if (i >= 0) group.active.splice(i, 1);
    }
  }
}
