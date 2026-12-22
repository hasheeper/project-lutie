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
    'pout',
    'deadpan',
    'serious',
    'weary',
    'closed',
    'shy',
    'wink',
    'humble',
    'sheepish',
    'stunned',
    'cry_panic',
];
// Accept archived IDs without rewriting a checkpoint or advertising them to Writer.
const archivedFaces = {
    gentle: 'humble', cat_plump: 'happy', huff: 'pout', sleepy: 'drowsy', closed_chill: 'closed',
    hollow: 'blank', heart: 'squeeze', drool: 'yummy', chu: 'pout',
};
export function activeExpression(value) {
    if (typeof value !== 'string')
        return;
    if (Object.hasOwn(archivedFaces, value))
        return archivedFaces[value];
    return EXPRESSIONS.find(name => name === value);
}
export const BEAT_GLOWS = ['steady', 'warm', 'bright', 'soft', 'pulse', 'flicker'];
export const fleetingFace = (name) => name === 'wink' || name === 'stunned' || name === 'cry_panic';
const fleetingLight = (glow) => glow === 'pulse' || glow === 'flicker';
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
    'agree',
    'hands_back',
    'turn_away',
    'freeze',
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
    // Restore sustained channels from the script, even when jumping straight to an accent.
    let expression;
    let glow;
    for (let i = at; i >= 0 && (!expression || !glow); i--) {
        const frame = beats[i];
        if (!fleetingFace(frame.expression))
            expression ??= activeExpression(frame.expression);
        if (!fleetingLight(frame.glow))
            glow ??= frame.glow;
        if (frame.expression === 'hollow')
            glow ??= 'soft';
    }
    const held = {
        expression: expression ?? 'calm',
        glow: glow ?? 'steady',
        ...(fleetingFace(beat.expression) && { accent: beat.expression }),
        ...(fleetingLight(beat.glow) && { flash: beat.glow }),
    };
    const body = beat.body ?? (beat.expression === 'sleepy' ? 'sleep' : undefined);
    if ((beat.speaker === 'yuma' || beat.speaker === 'npc') &&
        (body === 'nod' || body === 'agree' || body === 'shake')) {
        return { ...held, afterLine: body };
    }
    return { ...held, body };
}
export function validBeat(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return false;
    const b = value;
    const touch = b.glassTouch;
    return typeof b.text === 'string' && !!b.text.trim() && ['inner', 'yuma', 'lutie', 'npc'].includes(b.speaker ?? '') &&
        (b.name === undefined || (typeof b.name === 'string' && !!b.name.trim() && [...b.name.trim()].length <= 24)) &&
        (b.silhouette === undefined || GUEST_SILHOUETTE_STATES.includes(b.silhouette)) &&
        (b.expression === undefined || !!activeExpression(b.expression)) && (b.body === undefined || BODY_CUES.includes(b.body)) &&
        (b.glow === undefined || typeof b.glow === 'string') && (b.pulse === undefined || typeof b.pulse === 'boolean') &&
        (touch === undefined || typeof touch === 'boolean' || (!!touch && typeof touch === 'object' && !Array.isArray(touch) &&
            typeof touch.active === 'boolean' && (touch.press === undefined || Number.isFinite(touch.press))));
}
export const THINK_MODES = ['calm', 'excited', 'sad'];
export const MAX_SCENE_CHOICES = 3;
export function isSceneExitChoice({ intent, knot, label, hint }) {
    if (knot)
        return false;
    return intent === 'close' || /合上手记|结束(?:本场|场景|这次相处|桌旁的尝试)|离开(?:餐厨|客厅|卧室|(?:错层)?观察室|(?:维生与)?培育区|浅水平台|主水池|房间|现场)|(?:向她|轻声|和她|与她)道别|说声(?:再见|晚安)|送她回(?:水里|池边|水池)|去水池边(?:[。！!]|$)|今天就(?:先)?到这里/.test(label + '\n' + hint) || label.trim() === '道别';
}
export function sceneChoiceIndices(choices, ritual = false) {
    if (ritual)
        return choices.slice(0, 2).map((_, i) => i);
    return choices.flatMap((choice, index) => isSceneExitChoice(choice) ? [] : [index]).slice(0, MAX_SCENE_CHOICES);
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
