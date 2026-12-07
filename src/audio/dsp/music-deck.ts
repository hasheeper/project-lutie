import type { SoundEngine } from '../core/engine.ts';
import { linearFrom, rampLinear } from '../core/params.ts';

export interface MusicContext {
  base: string;
  overlay: string;
  cycle: number;
}

interface SlotPlan {
  slotKey: string;
  tracks: readonly string[];
  breathSec: number;
}

export function resolveMusicSlot({ base, overlay, cycle }: MusicContext): SlotPlan {
  if (base === 'title') {
    return { slotKey: 'title', tracks: ['title-raindrop'], breathSec: 4 };
  }
  if (overlay === 'terminal') {
    return { slotKey: 'terminal', tracks: ['terminal-quiet-ocean'], breathSec: 3 };
  }
  if (base === 'shore_living' || base === 'shore_other') {
    return { slotKey: 'living', tracks: ['living-elementary'], breathSec: 8 };
  }
  if (cycle >= 7) {
    return { slotKey: 'waning', tracks: ['waning-hiraeth'], breathSec: 10 };
  }
  return {
    slotKey: 'window',
    tracks: ['window-sleep', 'window-reverie'],
    breathSec: 12,
  };
}

interface ActiveTrack {
  slug: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  stopped: boolean;
}

export class MusicDeck {
  private readonly engine: SoundEngine;
  private readonly baseUrl: URL;
  private readonly cache = new Map<string, Promise<AudioBuffer | undefined>>();
  private readonly cursors = new Map<string, number>();
  private readonly abort = new AbortController();
  private active?: ActiveTrack;
  private fading = new Set<ActiveTrack>();
  private pendingTimer?: () => void;
  private currentSlotKey = '';
  private currentTrackSlug = '';
  private epoch = 0;
  private disposed = false;

  constructor(engine: SoundEngine, sampleBase: URL) {
    this.engine = engine;
    this.baseUrl = sampleBase;
  }

  get currentTrack() {
    return this.currentTrackSlug;
  }

  get currentSlot() {
    return this.currentSlotKey;
  }

  sync(context: MusicContext, crossfadeSec = 2.0) {
    if (this.disposed || !this.engine.ready) return;
    const plan = resolveMusicSlot(context);
    if (plan.slotKey === this.currentSlotKey && (this.active || this.pendingTimer)) return;
    this.currentSlotKey = plan.slotKey;
    const idx = this.cursors.get(plan.slotKey) ?? 0;
    const slug = plan.tracks[idx % plan.tracks.length];
    this.cursors.set(plan.slotKey, (idx + 1) % plan.tracks.length);
    if (this.active && !this.active.stopped && this.active.slug === slug) return;
    void this.playSlug(slug, plan, crossfadeSec);
  }

  stop(fadeSec = 1.2) {
    this.epoch++;
    this.clearPending();
    this.currentSlotKey = '';
    this.currentTrackSlug = '';
    if (this.active) {
      this.fadeOut(this.active, fadeSec);
      this.active = undefined;
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.epoch++;
    this.abort.abort();
    this.clearPending();
    if (this.active) {
      this.killNow(this.active);
      this.active = undefined;
    }
    for (const track of this.fading) this.killNow(track);
    this.fading.clear();
    this.cache.clear();
  }

  private clearPending() {
    this.pendingTimer?.();
    this.pendingTimer = undefined;
  }

  private async loadTrack(slug: string): Promise<AudioBuffer | undefined> {
    let pending = this.cache.get(slug);
    if (!pending) {
      pending = (async () => {
        for (const ext of ['.webm', '.m4a']) {
          if (this.disposed) return undefined;
          try {
            const url = new URL(`music/${slug}${ext}`, this.baseUrl).href;
            const res = await fetch(url, { signal: this.abort.signal });
            if (!res.ok) continue;
            const bytes = await res.arrayBuffer();
            if (this.disposed) return undefined;
            return await this.engine.ctx.decodeAudioData(bytes);
          } catch {
            // Try fallback format or keep ambience clean if offline.
          }
        }
        return undefined;
      })();
      this.cache.set(slug, pending);
    }
    return pending;
  }

  private async playSlug(slug: string, plan: SlotPlan, crossfadeSec: number) {
    const token = ++this.epoch;
    this.clearPending();
    const buffer = await this.loadTrack(slug);
    if (this.disposed || token !== this.epoch || this.currentSlotKey !== plan.slotKey || !buffer || !this.engine.ready) return;

    const ctx = this.engine.ctx;
    const now = ctx.currentTime + 0.04;
    const prev = this.active;
    if (prev) {
      this.fadeOut(prev, crossfadeSec);
      this.active = undefined;
    }

    // Real studio-mastered tracks carry their own acoustic space; keep BGM reverb send dry.
    this.engine.setBgmWet(false, now);

    const gain = ctx.createGain();
    gain.gain.value = 0;
    const fadeIn = prev ? crossfadeSec : Math.min(1.6, crossfadeSec);
    linearFrom(gain.gain, 0, 1, now, fadeIn);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain).connect(this.engine.buses.bgm);

    const track: ActiveTrack = { slug, source, gain, stopped: false };
    this.active = track;
    this.currentTrackSlug = slug;

    source.onended = () => {
      source.onended = null;
      source.disconnect();
      gain.disconnect();
      this.fading.delete(track);
      if (this.active !== track || this.disposed) return;
      this.active = undefined;
      if (this.currentSlotKey !== plan.slotKey) return;
      // Serene underwater breathing pause before rotating to the next track in this slot.
      const nextAt = ctx.currentTime + plan.breathSec;
      this.pendingTimer = this.engine.clock.at(nextAt, () => {
        this.pendingTimer = undefined;
        if (this.disposed || this.currentSlotKey !== plan.slotKey) return;
        const nextIdx = this.cursors.get(plan.slotKey) ?? 0;
        const nextSlug = plan.tracks[nextIdx % plan.tracks.length];
        this.cursors.set(plan.slotKey, (nextIdx + 1) % plan.tracks.length);
        void this.playSlug(nextSlug, plan, 2.2);
      });
    };

    source.start(now);
  }

  private fadeOut(track: ActiveTrack, fadeSec: number) {
    if (track.stopped) return;
    track.stopped = true;
    this.fading.add(track);
    const now = this.engine.ctx.currentTime;
    const dur = Math.max(0.08, fadeSec);
    rampLinear(track.gain.gain, 0, now, dur);
    try {
      track.source.stop(now + dur + 0.06);
    } catch {
      // Source may already be stopped.
    }
  }

  private killNow(track: ActiveTrack) {
    track.stopped = true;
    track.source.onended = null;
    try {
      track.source.stop();
    } catch {
      // Ignore already stopped sources during teardown.
    }
    track.source.disconnect();
    track.gain.disconnect();
  }
}
