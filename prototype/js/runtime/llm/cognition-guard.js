import { settlePromises } from "../game/promises.js";
import { sceneBeats, sceneSelection } from "../game/scenes-v3.js";
import { gmReliefLimit, incidentLoad } from "../game/cognitive-load.js";
import { clamp } from "../game/state.js";
import { canProposePersona, isPersonaSignal } from "../game/cognitive-tier.js";
import { connect, findConcept, lightSeed, liveStar, nodeWord, linkPoints, occupied, reinforce, validRatio, semanticKey, validName } from "../game/concept-graph.js";
import { itemTemplate } from "../game/outings.js";
import { recognizableSceneItem } from "../game/event-director.js";
import { applyGrowth, placeOf, resolveLive } from "../game/growth.js";
import { addBud, budCadenceStatus } from "../game/loops.js";
import { isFruitName } from "../game/fruits.js";
import { clampPoints, totalPoints, validPoints } from "../game/spectrum.js";
import { validBrewingEntry } from "../game/save-v3.js";
import { validInspirationDelta } from "../game/season-v3.js";
import { isObject } from "./codec.js";
import { writerText } from "./context.js";
const ACRONYM_OR_CODE = /[A-Z]{2,}|[A-Za-z]+\d/;
const JARGON_WORD = /(?:Felinid|Umbragel|Gelumbria|Sorcerer|Aqua-?Pelt|Ether(?:ology)?|Norrens|Arcadia|Elmia|Tudath)|生命场|稳态|频谱|抑制剂|谐波|耦合|水螅|碟状体|足囊|芽球|拓扑|过荷|潜能|阈值|魔刻|以太学/iu;
export function isJargonConcept(word) {
    return ACRONYM_OR_CODE.test(word) || JARGON_WORD.test(word);
}
export function reviewWord(run, value) {
    const word = nodeWord(value);
    if (!word || !/^\p{L}{2,5}$/u.test(word) || isJargonConcept(word) || writerText(run, word) !== word)
        return;
    return word;
}
const name = (v) => validName(v) ? v.trim() : undefined;
function concept(entry, low, high, fallback) {
    const label = nodeWord(entry.name ?? fallback);
    if (!label || isJargonConcept(label) || !validPoints(entry) || totalPoints(entry) === 0)
        return;
    return { name: label, points: clampPoints(entry, low, high) };
}
function satellite(web, ref, host) {
    if (isObject(ref))
        return satellite(web, ref.id ?? ref.name, ref.host);
    if (!validName(ref))
        return;
    const direct = Object.hasOwn(web.satellites, ref) ? web.satellites[ref] : undefined;
    const hostId = resolveLive(web, name(host));
    if (host !== undefined && !hostId)
        return;
    const matches = (direct ? [direct] : Object.values(web.satellites).filter(s => s.semanticKey === semanticKey(ref))).filter(s => {
        if (s.status !== 'attached')
            return false;
        const at = s.attachment;
        if (at.kind === 'star')
            return liveStar(web, at.starId) && (!hostId || hostId === at.starId);
        const edge = web.edges[at.edgeId];
        return edge?.status === 'live' && edge.ends.every(id => liveStar(web, id)) && (!hostId || edge.ends.includes(hostId));
    });
    if (matches.length === 1)
        return matches[0];
}
// Most complete conversations span four to six turns. A long exchange
// can hold one more impression, independent of how the GM partitions it.
const ordinaryTurns = 6;
export function sceneGuardContext(run, episodeCount = 1) {
    const turns = (run.turn?.decisions?.length ?? 0) + 1;
    return {
        web: run.web, quota: { ...(run.turn?.growthQuota ?? { added: 0, promoted: false }) },
        directEnds: new Set(), multiPart: episodeCount > 1, episodeTurns: turns,
        reinforced: new Set(), recognized: new Set(run.recognitions?.map(r => r.templateId)),
    };
}
function guard(run, raw, game, scene) {
    const auditLog = [];
    const audit = (field, why) => auditLog.push(field + ' · ' + why);
    const allowed = ['reinforce', 'satellites', 'links', 'newLinks', 'inspirationDelta', ...(game
            ? ['promote', 'rename', 'notes', 'brewingPool', 'bud', 'reunion', 'nextSeasonMemo', 'personaSignal']
            : ['focusStar', 'pressureDelta', 'hydDelta', 'resolveLoadIds', 'flagAcuteLoad', 'gmNote', 'recognizedItemId', 'title', 'overview', 'episodes'])];
    for (const field of Object.keys(raw))
        if (!allowed.includes(field))
            audit(field, '此阶段不接收此字段');
    function list(key, accept) {
        const values = raw[key];
        if (values === undefined)
            return;
        if (!Array.isArray(values)) {
            audit(key, '需要列表');
            return;
        }
        values.forEach((v, i) => {
            const res = accept(v);
            if (res !== true)
                audit(key + '[' + i + ']', typeof res === 'string' ? res : '目标、数值或当前资格无效');
        });
    }
    let web = scene?.web ?? run.web;
    const quota = scene?.quota ?? { ...(run.turn?.growthQuota ?? { added: 0, promoted: Object.values(web.satellites)
                .some(s => s.status === 'promoted' && s.promotedTo && web.nodes[s.promotedTo]?.bornSlice === run.slice) }) };
    const satelliteLimit = (run.turn?.decisions?.length ?? 0) + 1 > ordinaryTurns ? 3 : 2;
    const resolve = (value) => resolveLive(web, name(value));
    const reinforce = [], satellites = [];
    const links = [], growth = [];
    // Simulate the same ordered engine operations on immutable data. Later references may name a newly promoted star.
    function apply(proposal) {
        const next = applyGrowth({ run }, web, placeOf(run.turn?.target), [proposal], quota, 'external', () => { });
        if (next === web)
            return false;
        web = next;
        return true;
    }
    function strengthen(id) {
        if (!id)
            return false;
        if (scene?.reinforced.has(id))
            return '本场已巩固此活星';
        if (!apply({ kind: 'reinforce', nodeId: id }))
            return false;
        reinforce.push(id);
        scene?.reinforced.add(id);
        return true;
    }
    list('reinforce', v => strengthen(resolve(v)));
    list('satellites', v => {
        if (!isObject(v))
            return false;
        const nodeId = resolve(v.host);
        if (!nodeId)
            return '宿主活星未点亮';
        const word = nodeWord(v.name);
        if (!word)
            return '伴星名须为凝练短词（2～5 字优先，≤16 字且无长句标点）';
        if (isJargonConcept(word))
            return '星图仅收露缇可感知的日常短词，不录入科研术语、缩写或代号';
        const c = concept(v, 10, 15);
        if (!c)
            return '光谱数值无效';
        const existing = findConcept(web, c.name);
        if (existing?.alive)
            return strengthen(existing.id);
        if (quota.added >= satelliteLimit)
            return '本场新伴星已满，其余细节留在分幕';
        if (scene?.multiPart && scene.episodeTurns <= ordinaryTurns && satellites.length)
            return '本幕已选过一颗伴星';
        if (!apply({ kind: 'add_satellite', nodeId, concept: c }))
            return '宿主已有同名伴星';
        satellites.push({ nodeId, concept: c });
        return true;
    });
    if (game)
        list('promote', v => {
            if (run.cycle >= 7)
                return '退潮期伴星不再升职';
            if (!isObject(v) || quota.promoted)
                return false;
            const sat = satellite(web, v.satellite, v.host);
            if (!sat)
                return false;
            const c = concept(v, 25, 40, sat.name);
            if (!c)
                return false;
            if (isFruitName(c.name) && !findConcept(web, c.name))
                return '心智果实须经专属倾听事件成熟';
            const companions = [];
            if (Array.isArray(v.companions))
                for (const item of v.companions) {
                    if (companions.length >= 2) {
                        audit('promote.companions', '新主星最多伴生两颗伴星');
                        break;
                    }
                    const child = isObject(item) && concept(item, 10, 15);
                    if (child)
                        companions.push(child);
                    else
                        audit('promote.companions', '无效伴星');
                }
            const bridge = nodeWord(v.bridgeZh);
            const proposal = { kind: 'promote', satelliteId: sat.id, concept: c,
                ...(Array.isArray(v.companions) && { companions }), ...(bridge && !isJargonConcept(bridge) && { bridgeZh: bridge }) };
            if (!apply(proposal))
                return false;
            growth.push(proposal);
            return true;
        });
    // Keep a single decision across both wire spellings. A season review
    // can fill a quiet scene, but cannot present it as another episode.
    let direct = !!game && Object.values(web.edges).some(edge => edge.bornSlice === run.slice && edge.createdSlice === run.slice && !edge.confirmedFromPending);
    for (const field of ['links', 'newLinks'])
        list(field, v => {
            if (!isObject(v))
                return false;
            const from = resolve(v.from), to = resolve(v.to), bridgeZh = nodeWord(v.bridgeZh);
            const ratio = 'points' in v ? v.points : ['p', 'k', 'm'].some(axis => axis in v) ? v : undefined;
            if (!from || !to)
                return '起点或终点活星未点亮';
            if (!bridgeZh)
                return 'bridgeZh 须为凝练短词（2～5 字优先，≤16 字且无长句标点）';
            if (isJargonConcept(bridgeZh))
                return '星线连接词仅收露缇可感知的日常短词，不录入科研术语、缩写或代号';
            if (ratio !== undefined && !validRatio(ratio))
                return '光谱数值无效';
            if (from === to)
                return '星线需要两颗不同的活星';
            const prior = occupied(web, from, to);
            if (prior?.status === 'live')
                return '已有实线，旧事可记入高光或巩固';
            if (!prior) {
                if (direct)
                    return '这段经历已有新关系';
                const ends = scene?.directEnds;
                if (ends && ends.size >= 4)
                    return '本场已有两条独立新关系';
                if (ends?.has(from) || ends?.has(to))
                    return '与前幕新线共享端点，细节留在分幕';
            }
            const link = { from, to, bridgeZh, ...(ratio !== undefined && { points: linkPoints(web, from, to, ratio) }) };
            if (!apply({ kind: 'add_link', ...link }))
                return '星线未能生效';
            if (!prior) {
                direct = true;
                scene?.directEnds.add(from);
                scene?.directEnds.add(to);
            }
            links.push(link);
            return true;
        });
    const common = { ...(reinforce.length && { reinforce }), ...(satellites.length && { satellites }), ...(links.length && { links }),
        ...(validInspirationDelta(raw.inspirationDelta) && { inspirationDelta: raw.inspirationDelta }) };
    if (raw.inspirationDelta !== undefined && !validInspirationDelta(raw.inspirationDelta))
        audit('inspirationDelta', '需要非负整数');
    if (scene)
        scene.web = web;
    return { web, resolve, auditLog, audit, list, common, growth };
}
export function guardSceneSettlement(run, raw, scene) {
    const { common, resolve, audit, auditLog } = guard(run, raw, undefined, scene);
    const nodeId = resolve(raw.focusStar);
    if (raw.focusStar !== undefined && !nodeId)
        audit('focusStar', '焦点未点亮');
    if (raw.pressureDelta !== undefined && !Number.isFinite(raw.pressureDelta))
        audit('pressureDelta', '需要有限数');
    if (raw.hydDelta !== undefined && !Number.isFinite(raw.hydDelta))
        audit('hydDelta', '需要有限数');
    const ids = new Set(Array.isArray(raw.resolveLoadIds) ? raw.resolveLoadIds : []);
    const resolveLoadIds = run.unresolvedLoads.filter(load => ids.has(load.id)).map(load => load.id);
    if (raw.resolveLoadIds !== undefined && (!Array.isArray(raw.resolveLoadIds) || ids.size !== resolveLoadIds.length)) {
        audit('resolveLoadIds', '仅可化解已有心事');
    }
    const flag = raw.flagAcuteLoad;
    const incident = incidentLoad(run, flag);
    if (raw.flagAcuteLoad !== undefined && !incident)
        audit('flagAcuteLoad', '未授权的事件、轮次无效或已有余悸');
    if (raw.gmNote !== undefined && (typeof raw.gmNote !== 'string' || !raw.gmNote.trim()))
        audit('gmNote', '需要非空文字');
    const selected = run.turn?.rules === 'narrative' && typeof raw.recognizedItemId === 'string'
        ? recognizableSceneItem(run, raw.recognizedItemId)
        : undefined;
    const shown = itemTemplate(selected?.templateId);
    const recognizedItemId = selected && shown && !scene?.recognized.has(shown.templateId) ? selected.id : undefined;
    if (shown && recognizedItemId) {
        scene?.recognized.add(shown.templateId);
        if (scene && run.cycle < 7) {
            const grown = lightSeed(scene.web, shown.target, run.slice, placeOf(run.turn?.target));
            scene.web = grown !== scene.web
                ? (liveStar(grown, shown.hostId) ? connect(grown, shown.hostId, shown.target, undefined, undefined, run.slice) : grown)
                : (liveStar(scene.web, shown.target) ? reinforce(scene.web, shown.target) : scene.web);
        }
    }
    if (raw.recognizedItemId !== undefined && !recognizedItemId)
        audit('recognizedItemId', shown ? '此信物已经认识' : '本场未展示此信物');
    const maxRelief = run.turn?.loadPlan?.reliefCap ?? gmReliefLimit(run.vitals);
    const turn = run.turn;
    const promises = raw.promises && turn?.script && !scene && !turn.finale ? settlePromises(run, {
        beats: sceneBeats(turn.script, sceneSelection(turn.script, turn.choice)), decisions: turn.decisions,
    }, raw.promises, auditLog).accepted : [];
    const settlement = { ...common, ...(promises.length && { promises }), ...(recognizedItemId && { recognizedItemId }), ...(nodeId && { nodeId }),
        ...(Number.isFinite(raw.pressureDelta) && { pressureDelta: clamp(Number(raw.pressureDelta), -maxRelief, 12) }),
        ...(Number.isFinite(raw.hydDelta) && { hydDelta: clamp(Number(raw.hydDelta), -10, 10) }),
        ...(resolveLoadIds.length && { resolveLoadIds }), ...(incident && { flagAcuteLoad: flag }),
        ...(typeof raw.gmNote === 'string' && raw.gmNote.trim() && { gmNote: raw.gmNote.trim() }) };
    return { settlement, auditLog };
}
export function guardSeasonSettlement(game, raw) {
    const { run, profile } = game;
    const { common, growth, web, resolve, list, audit, auditLog } = guard(run, raw, game);
    const rename = [], notes = [];
    list('rename', v => {
        if (!isObject(v))
            return false;
        const sat = satellite(web, v.satellite ?? v.satelliteId, v.host), label = nodeWord(v.name);
        if (!label || isJargonConcept(label) || !sat || sat.catalyst || sat.attachment.kind !== 'star' || !['event', 'review', 'old_dream'].includes(sat.source))
            return false;
        if (sat.source === 'review' && !reviewWord(run, label))
            return false;
        rename.push({ satelliteId: sat.id, name: label });
        return true;
    });
    list('notes', v => {
        if (!isObject(v))
            return false;
        const nodeId = resolve(v.star ?? v.nodeId), text = v.text;
        if (!nodeId || typeof text !== 'string' || !text.trim())
            return false;
        notes.push({ nodeId, text: text.trim() });
        return true;
    });
    const parents = (value) => {
        if (!Array.isArray(value) || value.length < 2)
            return;
        const ids = value.map(resolve);
        if (ids.every((id) => !!id) && new Set(ids).size === ids.length)
            return ids;
    };
    const pool = [];
    list('brewingPool', v => {
        if (!isObject(v))
            return false;
        const nodeIds = parents(v.nodeIds ?? v.parents), id = name(v.id);
        if (!nodeIds || !id || typeof v.note !== 'string' || !v.note.trim() || pool.some(p => p.id === id))
            return false;
        const entry = { id, nodeIds, note: v.note.trim() };
        if (!validBrewingEntry(entry, id => !!liveStar(web, id)))
            return false;
        pool.push(entry);
        return true;
    });
    let bud;
    if (raw.bud != null) {
        const budGate = budCadenceStatus(run);
        if (budGate === 'full')
            audit('bud', '待倾听星蕾已满两颗，本季暂不新增');
        else if (budGate === 'cooling')
            audit('bud', '星蕾尚在沉淀冷却中，本季暂不新增');
        else {
            const v = raw.bud;
            if (isObject(v)) {
                const parentIds = parents(v.parents ?? v.parentIds), c = concept(isObject(v.concept) ? v.concept : v, 25, 40);
                if (parentIds && c && validName(v.theme)) {
                    const candidate = { parentIds, concept: c, theme: v.theme };
                    const preview = { ...game, run: { ...run, web } };
                    if (addBud(preview, candidate) !== preview)
                        bud = candidate;
                }
            }
            if (!bud)
                audit('bud', '星蕾或亲星无效');
        }
    }
    let reunion;
    if (raw.reunion != null) {
        const v = raw.reunion;
        const cores = isObject(v) ? profile.cabinet.filter(c => (c.id === (v.core ?? v.coreId) || c.name === (v.core ?? v.coreId)) && c.isMind &&
            run.cradle.some(s => s.coreId === c.id && s.status !== 'awakened')) : [];
        if (isObject(v) && typeof v.ready === 'boolean' && run.cycle >= 4 && cores.length === 1)
            reunion = { coreId: cores[0].id, ready: v.ready };
        else
            audit('reunion', '晶核未满足重逢条件');
    }
    if (raw.nextSeasonMemo !== undefined && (typeof raw.nextSeasonMemo !== 'string' || !raw.nextSeasonMemo.trim()))
        audit('nextSeasonMemo', '需要非空文字');
    const personaSignal = canProposePersona(run) && isPersonaSignal(raw.personaSignal) ? raw.personaSignal : undefined;
    if (raw.personaSignal !== undefined && !personaSignal)
        audit('personaSignal', '倾向无效或本季不适用');
    const settlement = { ...common, ...(personaSignal && { personaSignal }), ...(growth.length && { growth }), ...(rename.length && { rename }), ...(notes.length && { notes }),
        ...(Array.isArray(raw.brewingPool) && (pool.length || raw.brewingPool.length === 0) && { brewingPool: pool }),
        ...(bud && { bud }), ...(reunion && { reunion }), ...(typeof raw.nextSeasonMemo === 'string' && raw.nextSeasonMemo.trim() && { nextSeasonMemo: raw.nextSeasonMemo.trim() }) };
    return { settlement, auditLog };
}
