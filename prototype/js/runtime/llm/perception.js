import { NODES } from "../game/catalog.js";
import { eventBoundItem } from "../game/event-director.js";
import { itemTemplate } from "../game/outings.js";
import { hydBand, pressBand } from "../game/readings.js";
import { hydCues, pressureCues } from "./prompts.js";
export const airLabels = {
    still: '静水恒温（室内平稳安静）',
    mist: '水雾弥漫（空气湿润、视线微朦）',
    tide: '潮汐涌动（海流与以太波动较活跃）',
};
export function lostWords(run) {
    if (run.cycle < 7)
        return [];
    const nodes = Object.values(run.web.nodes), satellites = Object.values(run.web.satellites);
    const remembered = new Set([...nodes.filter(n => n.alive), ...satellites.filter(s => s.status === 'attached')].map(n => n.name));
    return [...new Set([...nodes.filter(n => !n.alive), ...satellites.filter(s => s.status === 'lost')]
            .map(n => n.name).filter(name => name && !remembered.has(name)))].sort((a, b) => b.length - a.length);
}
// A detached phrase can reappear with different word order. Only withdraw
// fragments that have no independent live support; leave the rest of the scene usable.
function fading(run) {
    const nodes = Object.values(run.web.nodes), satellites = Object.values(run.web.satellites);
    const edges = Object.values(run.web.edges);
    const live = [...nodes.filter(n => n.alive).map(n => n.name),
        ...satellites.filter(s => s.status === 'attached').map(s => s.name),
        ...edges.filter(e => e.status === 'live' && (!e.satelliteId || run.web.satellites[e.satelliteId]?.status !== 'lost'))
            .map(e => e.bridgeZh),
        ...run.items.filter(item => recognized(run, item)).map(item => item.name)].filter(Boolean).join('\n');
    const fragments = new Map();
    const lost = [...lostWords(run), ...edges.filter(e => e.status === 'broken' && e.bridgeZh).map(e => e.bridgeZh)];
    const shared = new Map();
    for (const word of lost)
        for (const ch of new Set(word))
            shared.set(ch, (shared.get(ch) ?? 0) + 1);
    const scenes = run.snapshots.map(m => [m.quote, ...m.replay?.beats.map(b => b.text) ?? []].join('\n'));
    const rare = new Set([...shared].filter(([ch, count]) => count > 1 && !live.includes(ch) &&
        scenes.filter(text => text.includes(ch)).length <= Math.max(1, scenes.length * .16)).map(([ch]) => ch));
    for (const word of lost) {
        const tokens = [word];
        for (let i = 0; i < word.length; i++) {
            const pair = word.slice(i, i + 2);
            if (pair.length === 2 && !/[的了一也又和着过个]/.test(pair) && !live.includes(pair))
                tokens.push(pair);
            if (rare.has(word[i]))
                tokens.push(word[i]);
        }
        if (!live.includes(word))
            fragments.set(word, tokens);
    }
    return fragments;
}
export function memoryBoundary(run) {
    if (run.cycle < 7)
        return () => false;
    const fragments = fading(run);
    return (text, paths = []) => {
        for (const path of paths) {
            const id = path.split('/').at(-1);
            const name = run.web.nodes[id]?.name ?? run.web.satellites[id]?.name ?? run.web.edges[id]?.bridgeZh;
            if (name && fragments.get(name)?.some(t => text.includes(t)))
                return true;
        }
        // Pre-ledger saves and independently retained copies of the same quotation.
        return [...fragments.values()].some(words => words.some(t => text.includes(t)));
    };
}
export function compilePhysiologyCue(run) {
    return [hydCues[hydBand(run.vitals)], pressureCues[pressBand(run.vitals)]];
}
const senses = {
    touch: '指腹能试出边缘和表面的纹理', light: '转过一点，映在水面的亮斑就挪了一点',
    taste: '靠近时，水里有一丝味道', sound: '轻轻碰一下，细小的振动顺着水传过来',
    ether: '靠近它，身体里有一处跟着微微发亮',
};
const conceptNames = new Map(NODES.map(n => [n.id, n.zh]));
export const recognized = (run, item) => run.recognitions?.some(r => r.templateId === item.templateId);
export function presentedUnrecognizedItem(run) {
    if (run.cycle >= 7 || run.turn?.finale || !run.turn?.presentedItemId)
        return undefined;
    const item = run.items.find(entry => entry.id === run.turn.presentedItemId);
    if (!item || recognized(run, item))
        return undefined;
    const lost = new Set(lostWords(run));
    if (lost.has(item.name))
        return undefined;
    return item;
}
export function compileItemSensory(item, run) {
    const sensation = itemTemplate(item.templateId)?.sensory ?? senses[item.kind] ?? '一件陌生的东西';
    return recognized(run, item) ? item.name + ' · ' + sensation : sensation;
}
// Director notes, replay lines and old whispers are input evidence. The current player's own words bypass this projection.
export function writerText(run, text) {
    return maskWriterWords(text, hiddenWords(run));
}
function eventFocusedUnrecognizedItem(run) {
    if (run.cycle >= 7 || run.turn?.finale)
        return undefined;
    const item = eventBoundItem(run);
    if (!item || recognized(run, item))
        return undefined;
    const lost = new Set(lostWords(run));
    return lost.has(item.name) ? undefined : item;
}
// Within a room scene where Yuma explicitly presents an item (or an item-bound event focuses a room item),
// Yuma's spoken/note perspective keeps that item's display name intact while still masking lost words,
// internal IDs, and other unseen items.
export function sceneDialogueText(run, text) {
    const active = presentedUnrecognizedItem(run) ?? eventFocusedUnrecognizedItem(run);
    if (!active)
        return writerText(run, text);
    return maskWriterWords(text, hiddenWords(run, active.id));
}
export function loreTextFilter(run) {
    const hidden = hiddenWords(run);
    const negative = hiddenWords(run, undefined, true);
    return (text, field) => maskWriterWords(text, field === '已经想不起的词' ? negative : hidden);
}
function hiddenWords(run, allowPresentedItemId, negative = false) {
    const concealed = new Set(negative ? [] : lostWords(run));
    if (!negative && run.cycle >= 7)
        for (const words of fading(run).values())
            for (const word of words)
                concealed.add(word);
    const lost = new Set(concealed);
    for (const item of run.items) {
        if (recognized(run, item))
            continue;
        const template = itemTemplate(item.templateId);
        const keepDisplayName = allowPresentedItemId !== undefined && item.id === allowPresentedItemId;
        if (keepDisplayName) {
            for (const internal of [item.templateId, item.id])
                if (internal)
                    concealed.add(internal);
            if (template && !run.web.nodes[template.target]?.alive && !run.recognitions?.some(r => itemTemplate(r.templateId)?.target === template.target)) {
                concealed.add(template.target);
            }
            continue;
        }
        for (const word of [item.name, template?.name, item.templateId, item.id])
            if (word)
                concealed.add(word);
        if (template) {
            for (const alias of template.aliases)
                concealed.add(alias);
            const concept = conceptNames.get(template.target);
            if (!run.web.nodes[template.target]?.alive && !run.recognitions?.some(r => itemTemplate(r.templateId)?.target === template.target)) {
                concealed.add(template.target);
                if (concept && !lost.has(concept))
                    concealed.add(concept);
                else if (concept)
                    concealed.add(concept);
            }
        }
    }
    return [...concealed].sort((a, b) => b.length - a.length);
}
function maskWriterWords(text, words) {
    for (const word of words) {
        if (/^[\w-]+$/u.test(word)) {
            text = text.replace(new RegExp('(?<![\\w-])' + word + '(?![\\w-])', 'giu'), '……');
        }
        else
            text = text.replaceAll(word, '……');
    }
    return text;
}
export function writerFields(run, fields) {
    const words = hiddenWords(run);
    function project(value) {
        if (typeof value === 'string')
            return maskWriterWords(value, words);
        if (Array.isArray(value))
            return value.map(project);
        if (value && typeof value === 'object')
            return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === '已经想不起的词' || k === '上次退潮刚失去的词' ? v : project(v)]));
        return value;
    }
    return project(fields);
}
