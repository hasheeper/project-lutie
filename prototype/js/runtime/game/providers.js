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
    'pout',
    'deadpan',
    'serious',
    'huff',
    'weary',
    'closed',
    'gentle',
    'shy',
    'sleepy',
    'wink',
    'humble',
    'sheepish',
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
export const GUEST_SILHOUETTES = [
    'researcher',
    'courier',
    'vendor',
    'felinid',
    'envoy',
];
export const GUEST_SILHOUETTE_STATES = [...GUEST_SILHOUETTES, 'none'];
// Resolve from the script so loading, skipping and replay agree with linear playback.
export function lutiePerformance(beats, at) {
    const beat = beats[at];
    let { expression, glow } = beat;
    for (let i = at - 1; i >= 0 && (!expression || !glow); i--) {
        expression ??= beats[i].expression;
        const previousGlow = beats[i].glow;
        if (previousGlow !== 'pulse' && previousGlow !== 'flicker')
            glow ??= previousGlow;
    }
    const { speaker, body } = beat;
    // A reply written on the other person's line lands when that line finishes.
    if ((speaker === 'yuma' || speaker === 'npc') && (body === 'nod' || body === 'shake')) {
        return { expression, glow, afterLine: body };
    }
    return { expression, glow, body };
}
export function validBeat(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    const b = value;
    const touch = b.glassTouch;
    return typeof b.text === 'string' && !!b.text.trim() && ['inner', 'yuma', 'lutie', 'npc'].includes(b.speaker ?? '') &&
        (b.name === undefined || (typeof b.name === 'string' && !!b.name.trim() && [...b.name.trim()].length <= 24)) &&
        (b.silhouette === undefined || GUEST_SILHOUETTE_STATES.includes(b.silhouette)) &&
        (b.expression === undefined || EXPRESSIONS.includes(b.expression)) && (b.body === undefined || BODY_CUES.includes(b.body)) &&
        (b.glow === undefined || typeof b.glow === 'string') && (b.pulse === undefined || typeof b.pulse === 'boolean') &&
        (touch === undefined || typeof touch === 'boolean' || (!!touch && typeof touch === 'object' && !Array.isArray(touch) &&
            typeof touch.active === 'boolean' && (touch.press === undefined || Number.isFinite(touch.press))));
}
export const THINK_MODES = ['calm', 'excited', 'sad'];
export const MAX_SCENE_CHOICES = 3;
export function isSceneExitChoice({ intent, label, hint }) {
    return intent === 'close' || /合上手记|结束(?:本场|场景|这次相处|桌旁的尝试)|离开(?:餐厨|客厅|卧室|(?:错层)?观察室|(?:维生与)?培育区|浅水平台|主水池|房间|现场)|(?:向她|轻声|和她|与她)道别|说声(?:再见|晚安)|送她回(?:水里|池边|水池)|去水池边(?:[。！!]|$)|今天就(?:先)?到这里/.test(label + '\n' + hint) || label.trim() === '道别';
}
export function sceneChoiceIndices(choices) {
    return choices.flatMap((choice, index) => isSceneExitChoice(choice) ? [] : [index]).slice(0, MAX_SCENE_CHOICES);
}
export function requestsSceneClose(text) {
    const command = text.trim().replace(/[。！!…]+$/u, '').trim().replace(/[吧了]$/u, '').trim()
        .replace(/^(?:请|我想|我们|现在)?(?:就|先)?/u, '');
    if (/^(?:(?:结束|收束)(?:这(?:一)?幕|本场|这场(?:戏|相处)?|这次相处|当前场景|这个场景)|合上手记|离开(?:餐厨|客厅|卧室|(?:错层)?观察室|(?:维生与)?培育区|浅水平台|主水池|房间|现场)|(?:今天|这次)(?:就|先|就先)?到这里)$/u.test(command))
        return true;
    return /^(?:我)?(?:先)?(?:收拾[^。！？?!]*)?(?:送(?:她|露缇|你)|把(?:她|露缇|你)送)回(?:到)?(?:池边|水池[边里]?|水里|去休息)(?:休息)?$/u.test(command);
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
            script = itemScene(ctx.catalyst.item, ctx.catalyst.seed, ctx.actionTarget === 'outing' ? undefined : ctx.actionTarget);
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
