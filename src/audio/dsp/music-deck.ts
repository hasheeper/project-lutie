import type { SoundEngine } from '../core/engine.ts';
import { linearFrom, rampLinear } from '../core/params.ts';

export interface MusicContext {
  base: string;
  overlay: string;
  cycle: number;
  slice?: number;
}

export interface BgmTrackMeta {
  readonly slug: string;
  readonly title: string;
  readonly artist: string;
}

export interface BgmState {
  readonly slug: string;
  readonly title: string;
  readonly artist: string;
  readonly slotKey: string;
  readonly index: number;
  readonly total: number;
  readonly canSwitch: boolean;
  readonly playing: boolean;
}

export const BGM_META: Readonly<Record<string, BgmTrackMeta>> = {
  'title-raindrop': { slug: 'title-raindrop', title: 'RainDrop', artist: 'PeriTune' },
  'opening-childhood': { slug: 'opening-childhood', title: 'Childhood', artist: 'Scott Buckley' },
  'terminal-quiet-ocean': { slug: 'terminal-quiet-ocean', title: 'Quiet Ocean', artist: 'PeriTune' },
  'window-sleep': { slug: 'window-sleep', title: 'Sleep', artist: 'Scott Buckley' },
  'window-reverie': { slug: 'window-reverie', title: 'Reverie', artist: 'Scott Buckley' },
  'window-growing-up': { slug: 'window-growing-up', title: 'Growing Up', artist: 'Scott Buckley' },
  'living-elementary': { slug: 'living-elementary', title: 'Elementary', artist: 'Scott Buckley' },
  'waning-hiraeth': { slug: 'waning-hiraeth', title: 'Hiraeth', artist: 'Scott Buckley' },
};

interface SlotPlan {
  slotKey: string;
  tracks: readonly string[];
  breathSec: number;
}

export const OPENING_BGM_TRACKS: readonly string[] = ['opening-childhood'];

export function resolveMusicSlot({ base, overlay, slice }: MusicContext): SlotPlan {
  if (base === 'title') {
    return { slotKey: 'title', tracks: ['title-raindrop'], breathSec: 4 };
  }
  if (base === 'opening') {
    return { slotKey: 'opening', tracks: OPENING_BGM_TRACKS, breathSec: 4 };
  }
  if (overlay === 'terminal') {
    return { slotKey: 'terminal', tracks: ['terminal-quiet-ocean'], breathSec: 3 };
  }
  if (base === 'shore_living' || base === 'shore_other') {
    return { slotKey: 'living', tracks: ['living-elementary'], breathSec: 8 };
  }
  if (base === 'dormant' || (slice !== undefined && slice >= 42)) {
    return { slotKey: 'window-last', tracks: ['window-sleep'], breathSec: 12 };
  }
  if (slice !== undefined && slice >= 40) {
    return { slotKey: 'waning', tracks: ['waning-hiraeth'], breathSec: 10 };
  }
  return {
    slotKey: 'window',
    tracks: ['window-sleep', 'window-reverie', 'window-growing-up'],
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
  private readonly loading = new Map<string, Promise<AudioBuffer | undefined>>();
  private readonly cursors = new Map<string, number>();
  private readonly listeners = new Set<(state: BgmState) => void>();
  private readonly abort = new AbortController();
  private active?: ActiveTrack;
  private fading = new Set<ActiveTrack>();
  private pendingTimer?: () => void;
  private currentPlan?: SlotPlan;
  private currentSlotKey = '';
  private currentTrackSlug = '';
  private pendingTrackSlug = '';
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

  get state(): BgmState {
    const slug = this.currentTrackSlug;
    const meta = BGM_META[slug];
    const tracks = this.currentPlan?.tracks ?? [];
    const idx = slug ? tracks.indexOf(slug) : -1;
    return {
      slug,
      title: meta?.title ?? slug,
      artist: meta?.artist ?? '',
      slotKey: this.currentSlotKey,
      index: idx >= 0 ? idx : 0,
      total: tracks.length,
      canSwitch: tracks.length > 1,
      playing: Boolean(this.active && !this.active.stopped),
    };
  }

  onTrackChange(fn: (state: BgmState) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    const snapshot = this.state;
    for (const fn of this.listeners) fn(snapshot);
  }

  sync(context: MusicContext, crossfadeSec = 2.0) {
    if (this.disposed) return;
    const plan = resolveMusicSlot(context);
    if (plan.slotKey === this.currentSlotKey && (this.active || this.pendingTimer || this.pendingTrackSlug)) return;
    this.currentPlan = plan;
    this.currentSlotKey = plan.slotKey;
    const idx = this.cursors.get(plan.slotKey) ?? 0;
    const slug = plan.tracks[idx % plan.tracks.length];
    this.cursors.set(plan.slotKey, (idx + 1) % plan.tracks.length);
    if (this.active && !this.active.stopped && this.active.slug === slug) {
      this.epoch++;
      this.pendingTrackSlug = '';
      this.clearPending();
      this.emit();
      return;
    }
    void this.playSlug(slug, plan, crossfadeSec);
  }

  next(crossfadeSec = 1.4): boolean {
    if (this.disposed || !this.currentPlan || this.currentPlan.tracks.length <= 1) return false;
    const plan = this.currentPlan;
    const refSlug = this.pendingTrackSlug || this.currentTrackSlug;
    const currentPos = plan.tracks.indexOf(refSlug);
    const nextIdx = ((currentPos >= 0 ? currentPos : 0) + 1) % plan.tracks.length;
    const nextSlug = plan.tracks[nextIdx];
    this.cursors.set(plan.slotKey, (nextIdx + 1) % plan.tracks.length);
    void this.playSlug(nextSlug, plan, crossfadeSec);
    return true;
  }

  stop(fadeSec = 1.2) {
    this.epoch++;
    this.clearPending();
    this.currentPlan = undefined;
    this.currentSlotKey = '';
    this.currentTrackSlug = '';
    this.pendingTrackSlug = '';
    if (this.active) {
      this.fadeOut(this.active, fadeSec);
      this.active = undefined;
    }
    this.emit();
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
    this.loading.clear();
    this.listeners.clear();
  }

  private clearPending() {
    this.pendingTimer?.();
    this.pendingTimer = undefined;
  }

  private async loadTrack(slug: string): Promise<AudioBuffer | undefined> {
    // The two source nodes own the decoded PCM. Share only in-flight decodes.
    if (this.active?.slug === slug && this.active.source.buffer) return this.active.source.buffer;
    for (const track of this.fading) {
      if (track.slug === slug && track.source.buffer) return track.source.buffer;
    }
    let pending = this.loading.get(slug);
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
      this.loading.set(slug, pending);
      void pending.finally(() => this.loading.delete(slug));
    }
    return pending;
  }

  private async playSlug(slug: string, plan: SlotPlan, crossfadeSec: number) {
    const token = ++this.epoch;
    this.clearPending();
    this.pendingTrackSlug = slug;
    const buffer = await this.loadTrack(slug);
    // Web Audio freezes currentTime while suspended. Schedule on that same clock,
    // so the latest selection starts exactly once on resume.
    if (this.disposed || token !== this.epoch || this.currentSlotKey !== plan.slotKey || !buffer) {
      if (token === this.epoch) this.pendingTrackSlug = '';
      return;
    }
    this.pendingTrackSlug = '';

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
    this.currentPlan = plan;
    this.currentTrackSlug = slug;

    source.onended = () => {
      source.onended = null;
      source.disconnect();
      gain.disconnect();
      this.fading.delete(track);
      if (this.active !== track || this.disposed) return;
      this.active = undefined;
      if (this.pendingTrackSlug || !this.currentPlan) return;
      const plan = this.currentPlan;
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
    this.emit();
  }

  private fadeOut(track: ActiveTrack, fadeSec: number) {
    if (track.stopped) return;
    track.stopped = true;
    for (const previous of this.fading) this.killNow(previous);
    this.fading.clear();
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
