export class SnapshotStack {
    layers;
    base;
    overlay;
    modulators = new Set();
    constructor(layers, base, overlay) {
        this.layers = layers;
        this.base = base;
        this.overlay = overlay;
    }
    compose() {
        const base = this.layers.base[this.base], focus = this.layers.overlay[this.overlay];
        const mod = {
            bandpassMix: 0,
            bandpassHz: 420,
            bandpassQ: 1,
            phaserDepth: 0,
            masterGain: 1,
        };
        for (const name of this.modulators)
            Object.assign(mod, this.layers.modulator[name]);
        const bgmLpfHz = this.base === 'title' ? base.bgmLpfHz : base.bgmLpfHz * focus.bgmLpfScale;
        return { ...base, ...focus, ...mod, bgmLpfHz };
    }
}
