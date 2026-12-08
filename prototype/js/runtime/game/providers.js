import { waningScript, latePresentation } from "./waning-scenes.js";
import { drawOutingItem } from "./outings.js";
import { itemScene, outingScene, withOutingFrame, } from "./outing-scenes.js";
import { seasonalStudy, singularityScript } from "./studies.js";
import { ASSOCIATIONS, NODES } from "./catalog.js";
import { roomScript } from "./scripts.js";
export const EXPRESSIONS = [
    'calm',
    'happy',
    'sparkle',
    'curious',
    'squeeze',
    'yummy',
    'puzzled',
    'dizzy',
    'shock',
    'teary',
    'drowsy',
    'blank',
    'overload',
    'hollow',
];
export const BODY_CUES = [
    'rest',
    'open',
    'peek',
    'pause',
    'bounce',
    'nod',
    'double',
    'droop',
    'flinch',
    'sway',
    'nestle',
    'sleep',
    'shake',
    'brace',
];
export function validBeat(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    const b = value;
    const touch = b.glassTouch;
    return typeof b.text === 'string' && !!b.text.trim() && ['inner', 'yuma', 'lutie'].includes(b.speaker ?? '') &&
        !!b.expression && EXPRESSIONS.includes(b.expression) && (b.body === undefined || BODY_CUES.includes(b.body)) &&
        (b.glow === undefined || typeof b.glow === 'string') && (b.pulse === undefined || typeof b.pulse === 'boolean') &&
        (touch === undefined || typeof touch === 'boolean' || (!!touch && typeof touch === 'object' && !Array.isArray(touch) &&
            typeof touch.active === 'boolean' && (touch.press === undefined || Number.isFinite(touch.press))));
}
export class StaticContentProvider {
    async generateSlice(ctx) {
        const item = ctx.outing ? await this.resolveOutingItem(ctx.outing.dest, ctx.outing.mode, ctx) : null;
        let script;
        if (ctx.singularity)
            script = singularityScript(ctx.singularity);
        else if (ctx.cycle >= 7)
            script = waningScript(ctx);
        else if (ctx.catalyst)
            script = itemScene(ctx.catalyst.item, ctx.catalyst.seed);
        else if (ctx.outing && item)
            script = outingScene(ctx.outing, item);
        else
            script = seasonalStudy(ctx, roomScript(ctx));
        if (ctx.outing && item)
            script = withOutingFrame(script, ctx.outing, item);
        if (ctx.cycle >= 7)
            return latePresentation(script, ctx);
        if (ctx.singularity)
            return script;
        const fork = script.beats.at(-1);
        const choices = await Promise.all(fork.choices.map(async (choice) => {
            const effects = [...choice.effects];
            // New knowledge receives its first satellites here. When a study is
            // repeated, the neighbouring live stars can retain further impressions.
            const hosts = [...new Set([choice.nodeId, ctx.focus1HopSubgraph.focus, ...ctx.focus1HopSubgraph.nodes])];
            let written = 0;
            for (const hostId of hosts) {
                if (!hostId ||
                    (!ctx.knownWhitelist.includes(hostId) &&
                        !effects.some((e) => (e.kind === 'light' || e.kind === 'promote') && e.nodeId === hostId)))
                    continue;
                const pool = NODES.find((n) => n.id === hostId)?.ambientPool ?? [];
                const used = ctx.ambientSats.filter((a) => !a.lost && a.hostId === hostId).map((a) => a.zh);
                for (const e of effects)
                    if (e.kind === 'ambient' && e.hostId === hostId)
                        used.push(e.zh);
                while (written < 4 && pool.some((entry) => !used.includes(entry.zh))) {
                    const word = await this.generateAmbientSat(hostId, ctx.slice + ' ' + choice.snapshotQuote, used);
                    if (used.includes(word.zh))
                        break;
                    effects.push({ kind: 'ambient', hostId, ...word });
                    used.push(word.zh);
                    written++;
                }
                if (written === 4)
                    break;
            }
            return { ...choice, effects };
        }));
        return { ...script, beats: [...script.beats.slice(0, -1), { ...fork, choices }] };
    }
    async resolveLinkBridge(a, b, ctx) {
        const entry = ASSOCIATIONS.find(({ pair }) => pair.includes(a) && pair.includes(b));
        const first = NODES.find((n) => n.id === a), second = NODES.find((n) => n.id === b);
        if (!first || !second)
            throw new Error('无法题写未登记的概念');
        const [bridgeEn, bridgeZh] = entry?.bridge[0] ?? [
            first.en + ' beside ' + second.en,
            first.zh + '里认出了' + second.zh,
        ];
        const seed = first.seedDefs.find((s) => !ctx.knownWhitelist.includes(s.targetKnowledgeId));
        return { bridgeEn, bridgeZh, ...(seed ? { wakeSeedId: seed.targetKnowledgeId } : {}) };
    }
    async generateAmbientSat(hostId, summary, used = []) {
        const pool = NODES.find((n) => n.id === hostId)?.ambientPool;
        if (!pool?.length)
            throw new Error('该主星缺少观测词汇');
        const offset = Array.from(summary).reduce((sum, c) => sum + c.codePointAt(0), 0) % pool.length;
        for (let i = 0; i < pool.length; i++) {
            const word = pool[(offset + i) % pool.length];
            if (!used.includes(word.zh))
                return word;
        }
        return pool[offset];
    }
    async resolveOutingItem(dest, mode, ctx) {
        return drawOutingItem(dest, mode, ctx);
    }
}
