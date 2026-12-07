import { processorSource } from "./worklets/dattorro-reverb.js";
import { seeded, setTargetSafe, clamp } from "./params.js";
export function shortRoom(ctx, config, seed) {
    const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * config.duration), ctx.sampleRate);
    const start = Math.round((config.preDelayMs * ctx.sampleRate) / 1000), random = seeded(seed);
    const alpha = 1 - Math.exp((-2 * Math.PI * config.dampingHz) / ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let low = 0;
        for (let i = start; i < data.length; i++) {
            low += alpha * (2 * random() - 1 - low);
            data[i] = low * (1 - (i - start) / (data.length - start)) ** config.decay;
        }
    }
    const node = ctx.createConvolver();
    node.buffer = ir;
    return node;
}
const modules = new WeakMap();
function load(ctx) {
    let module = modules.get(ctx);
    if (!module) {
        const url = URL.createObjectURL(new Blob([processorSource], { type: 'text/javascript' }));
        module = Promise.resolve()
            .then(() => ctx.audioWorklet.addModule(url))
            .finally(() => URL.revokeObjectURL(url));
        modules.set(ctx, module);
    }
    return module;
}
export async function chamber(ctx, config) {
    try {
        await load(ctx);
        const node = new AudioWorkletNode(ctx, 'koma-dattorro-v1', {
            outputChannelCount: [2],
            parameterData: {
                preDelay: config.preDelayMs / 1000,
                bandwidth: config.bandwidth,
                decay: config.decay,
                damping: config.damping,
                excursion: config.excursion,
            },
        });
        return {
            node,
            mode: 'Dattorro Worklet',
            dispose() {
                node.port.postMessage('dispose');
                node.port.close();
            },
            set(key, value, at, tau = 0.24) {
                const p = node.parameters.get(key);
                if (p)
                    setTargetSafe(p, clamp(value, p.minValue, p.maxValue), at, tau);
            },
        };
    }
    catch {
        const node = shortRoom(ctx, { duration: 1.85, decay: 4.4, dampingHz: 2600, preDelayMs: config.preDelayMs }, 291);
        return {
            node,
            mode: 'Convolver IR',
            dispose() {
                node.buffer = null;
            },
            set(_key, _value, _at, _tau) { },
        };
    }
}
