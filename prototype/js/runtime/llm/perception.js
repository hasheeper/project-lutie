import { allEndingRecords, chronicleOfRecord } from "../game/chronicle.js";
import { activeEdge, activeSatellite, activeStar, currentName } from "../game/concept-graph.js";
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
    const liveEdges = Object.values(run.web.edges).filter(e => activeEdge(run.web, e) && e.bridgeZh).map(e => e.bridgeZh);
    const remembered = new Set([
        ...nodes.filter(activeStar).map(n => n.name),
        ...satellites.filter(s => activeSatellite(run.web, s)).map(s => s.name),
        ...liveEdges,
    ]);
    return [...new Set([...nodes.filter(n => !activeStar(n)), ...satellites.filter(s => s.status === 'lost' || (s.status === 'attached' && !activeSatellite(run.web, s)))]
            .map(n => n.name).filter(name => name && !remembered.has(name)))].sort((a, b) => b.length - a.length);
}
// Everyday stage, habitat, anatomy and prose bigrams that must not be collateral-masked
// merely because a lost multi-word satellite happened to contain them as a substring.
// Explicit lost star/satellite full names in lostWords(run) are still masked unconditionally.
const STAGE_SAFE_BIGRAMS = new Set([
    '浅水', '静水', '温水', '池水', '水面', '水汽', '水波', '水声', '水痕', '水柱', '水里', '水边', '水下', '水膜', '水母',
    '伞盖', '伞缘', '伞影', '伞帽', '触须', '胶质', '凝胶', '荧光', '微光', '发光', '暖光', '光影', '光球', '圆圈', '影子', '倒影',
    '手指', '指尖', '指缝', '手心', '手背', '手腕', '掌心', '掌影', '双掌', '胸口', '颈侧', '肩头', '贴肩', '贴手',
    '平台', '石阶', '玻璃', '观察', '隔窗', '贴窗', '窗前', '窗边', '窗外', '车窗', '恒温', '室内', '微风', '白雾', '暖风',
    '街灯', '暗灯', '暖灯', '灯下', '纸袋', '炉温', '封皮', '便签', '手记', '门框', '门外', '脚步', '桌沿', '桌面', '杯里',
    '焦糖', '银勺', '勺窝', '勺柄', '勺面', '小勺', '茶壁', '伴星', '共同', '感官', '相伴', '彼此', '安心', '安稳', '一起',
    '回音', '低语', '翻开', '身边', '第一', '另一', '小圆', '圆圆', '轻轻', '慢慢', '软软', '温温', '凉凉', '热汽', '余温',
    '呼吸', '停顿', '抬头', '低头', '靠近', '松手', '收好', '留着', '回来', '白雪', '海雾', '潮水', '退潮', '暖流',
    '慢拍', '随水', '分辨', '辨水', '水痕', '窗沿',
]);
// A detached phrase can reappear with different word order. Only withdraw
// fragments that have no independent live support; leave the rest of the scene usable.
function fading(run, broad = true) {
    const nodes = Object.values(run.web.nodes), satellites = Object.values(run.web.satellites);
    const edges = Object.values(run.web.edges);
    const live = [...nodes.filter(activeStar).map(n => n.name),
        ...satellites.filter(s => activeSatellite(run.web, s)).map(s => s.name),
        ...edges.filter(e => activeEdge(run.web, e) && (!broad || !e.satelliteId || run.web.satellites[e.satelliteId]?.status !== 'lost'))
            .map(e => e.bridgeZh),
        ...run.items.filter(item => recognized(run, item)).map(item => item.name)].filter(Boolean).join('\n');
    const fragments = new Map();
    const lost = broad
        ? [...lostWords(run), ...edges.filter(e => (e.status === 'broken' || e.status === 'live' && !activeEdge(run.web, e)) && e.bridgeZh).map(e => e.bridgeZh)]
        : lostWords(run);
    const shared = new Map();
    if (broad)
        for (const word of lost)
            for (const ch of new Set(word))
                shared.set(ch, (shared.get(ch) ?? 0) + 1);
    const scenes = broad ? run.snapshots.map(m => [m.quote, ...m.replay?.beats.map(b => b.text) ?? []].join('\n')) : [];
    const rare = broad ? new Set([...shared].filter(([ch, count]) => count > 1 && !live.includes(ch) &&
        scenes.filter(text => text.includes(ch)).length <= Math.max(1, scenes.length * .16)).map(([ch]) => ch)) : new Set();
    for (const word of lost) {
        const tokens = [word];
        for (let i = 0; i < word.length; i++) {
            const pair = word.slice(i, i + 2);
            if (pair.length === 2 && !/[的了一也又和着过个]/.test(pair) && !live.includes(pair) && (broad || !STAGE_SAFE_BIGRAMS.has(pair))) {
                tokens.push(pair);
            }
            if (broad && rare.has(word[i]))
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
export const recognized = (run, item) => item.source === 'scene' || !!run.recognitions?.some(r => r.templateId === item.templateId);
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
export function guardPrompt(run) {
    const id = run.review.nodeId;
    const anchor = run.waningAnchors?.find(a => a.nodeId === id);
    const item = run.items.find(i => i.id === anchor?.itemId);
    const cue = item ? compileItemSensory(item, run) : run.web.nodes[id].name;
    return '[现场情境] Yuma 刚刚护住了「' + writerText(run, cue) + '」。依当下阶位与失词，轻轻回应一声即可。';
}
export function compileItemSensory(item, run) {
    const sensation = item.sensory ?? itemTemplate(item)?.sensory ?? senses[item.kind] ?? '一件陌生的东西';
    return writerText(run, recognized(run, item) && !run.web.nodes[run.turn?.anchor?.nodeId ?? '']?.frozenSlice ? item.name + ' · ' + sensation : sensation);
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
// A public direction may describe this room. The source of Yuma's déjà vu stays with the GM.
function collectPriorLines(run, profile, includeCoreWords = false, drafts = []) {
    const known = new Set(Object.values(run.web.nodes).filter(activeStar).map(n => currentName(n.name)));
    const currentQuotes = new Set();
    for (const snap of run.snapshots) {
        if (snap.quote)
            currentQuotes.add(snap.quote);
        for (const beat of snap.replay?.beats ?? [])
            currentQuotes.add(beat.text);
    }
    const locked = new Set(includeCoreWords ? run.cradle.map(slot => slot.coreId) : []);
    for (const core of profile?.cabinet ?? []) {
        if (includeCoreWords) {
            for (const word of [core.name, ...core.parentAnchors]) {
                if (known.has(currentName(word)))
                    continue;
                locked.add(word);
                locked.add(currentName(word));
            }
            locked.add(core.id);
        }
        if (core.snapshot.quote && !currentQuotes.has(core.snapshot.quote))
            locked.add(core.snapshot.quote);
    }
    for (const entry of profile ? allEndingRecords(profile) : []) {
        if (entry.runIndex >= run.runIndex && run.ending)
            continue;
        if (entry.gmNote)
            locked.add(entry.gmNote);
        if (entry.snapshotQuote && !currentQuotes.has(entry.snapshotQuote))
            locked.add(entry.snapshotQuote);
        const ch = entry.runChronicle ?? chronicleOfRecord(entry);
        if (ch.headline)
            locked.add(ch.headline);
        for (const item of ch.entries)
            if (item.story.length >= 5)
                locked.add(item.story);
        for (const beat of entry.beats)
            if (beat.text.length >= 5 && !currentQuotes.has(beat.text))
                locked.add(beat.text);
    }
    for (const draft of drafts)
        locked.add(draft);
    return [...locked].flatMap(s => {
        const sentences = s.split(/[。！？；\n]/u);
        const clauses = s.split(/[。！？；，、：\n]/u).filter(part => part.length >= 6);
        return [...new Set([...sentences, ...clauses])].filter(part => part && (part === s || part.length >= 5) && !currentQuotes.has(part));
    });
}
const privateMetaText = /前世|上辈子|上[一个]*周目|第?[二三四五六七八九十0-9]+周目|上一世|上次观察|前一局|前世纪事|轮回|晶核|摇篮|柜藏|编剧室|私密|旧对话|writersRoom|privateHook|rejectedDraft|twoSides/iu;
export function reunionFilter(run, profile, drafts = []) {
    const protectedLines = collectPriorLines(run, profile, true, drafts);
    const privateText = new RegExp(privateMetaText.source + '|档案', 'iu');
    const clean = loreTextFilter(run);
    return (text) => text.split(/(?<=[。！？；\n])/u).filter(line => !privateText.test(line) && !protectedLines.some(word => line.includes(word))).map(line => clean(line)).join('').trim();
}
export function priorRunFilter(run, profile, drafts = []) {
    const hasPast = !!profile && (allEndingRecords(profile).length > 0 || profile.cabinet.length > 0);
    if (run.runIndex <= 1 && !hasPast)
        return (text) => text;
    const protectedLines = collectPriorLines(run, profile, false, drafts);
    return (text) => text.split(/(?<=[。！？；\n])/u).filter(line => !privateMetaText.test(line) && !protectedLines.some(word => line.includes(word))).join('').trim();
}
export function loreTextFilter(run) {
    const hidden = hiddenWords(run);
    const negative = hiddenWords(run, undefined, true);
    return (text, field) => maskWriterWords(text, field === '已经想不起的词' ? negative : hidden);
}
function hiddenWords(run, allowPresentedItemId, negative = false) {
    const concealed = new Set(negative ? [] : lostWords(run));
    if (!negative && run.cycle >= 7)
        for (const words of fading(run, false).values())
            for (const word of words)
                concealed.add(word);
    if (concealed.has('我是谁') && run.web.nodes.identity?.name === '我是谁')
        concealed.add('自我');
    const lost = new Set(concealed);
    for (const item of run.items) {
        if (recognized(run, item)) {
            if (!negative && run.cycle >= 7 && item.source === 'scene' && item.linkedNodeId && !activeStar(run.web.nodes[item.linkedNodeId]))
                concealed.add(item.name);
            continue;
        }
        const template = itemTemplate(item);
        const keepDisplayName = allowPresentedItemId !== undefined && item.id === allowPresentedItemId;
        if (keepDisplayName) {
            for (const internal of [item.templateId, item.id])
                if (internal)
                    concealed.add(internal);
            if (template && !activeStar(run.web.nodes[template.target]) && !run.recognitions?.some(r => itemTemplate(run.items.find(i => i.id === r.itemId))?.target === template.target)) {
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
            if (!activeStar(run.web.nodes[template.target]) && !run.recognitions?.some(r => itemTemplate(run.items.find(i => i.id === r.itemId))?.target === template.target)) {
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
export function yumaPerspectiveText(run, text) {
    return maskWriterWords(text, hiddenWords(run, undefined, true));
}
export function yumaPerspectiveFields(run, fields) {
    const words = hiddenWords(run, undefined, true);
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
