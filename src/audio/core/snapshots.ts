export interface Space {
  bgmLpfHz: number;
  chamberSend: number;
  roomSend: number;
  guitarGain: number;
  voiceGlassLpfHz: number;
  ambPumpGain: number;
}
export interface Focus {
  bgmLpfScale: number;
  glassPadBoost: number;
  ambGainScale: number;
}
export interface Modulation {
  bandpassMix?: number;
  bandpassHz?: number;
  bandpassQ?: number;
  phaserDepth?: number;
  masterGain?: number;
}
export interface Layers {
  base: Record<string, Space>;
  overlay: Record<string, Focus>;
  modulator: Record<string, Modulation>;
}
export class SnapshotStack {
  readonly layers: Layers;
  base: string;
  overlay: string;
  modulators = new Set<string>();
  constructor(layers: Layers, base: string, overlay: string) {
    this.layers = layers;
    this.base = base;
    this.overlay = overlay;
  }
  compose() {
    const base = this.layers.base[this.base],
      focus = this.layers.overlay[this.overlay];
    const mod: Required<Modulation> = {
      bandpassMix: 0,
      bandpassHz: 420,
      bandpassQ: 1,
      phaserDepth: 0,
      masterGain: 1,
    };
    for (const name of this.modulators) Object.assign(mod, this.layers.modulator[name]);
    const bgmLpfHz = this.base === 'title' ? base.bgmLpfHz : base.bgmLpfHz * focus.bgmLpfScale;
    return { ...base, ...focus, ...mod, bgmLpfHz };
  }
}
