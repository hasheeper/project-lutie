import { knotChoice, knotCandidates } from "../game/waning.js";
import { assessSceneItem } from "../game/scene-items.js";
import { settlePromises } from "../game/promises.js";
import { sceneBeats, sceneSelection } from "../game/scenes-v3.js";
import { gmReliefLimit, incidentLoad } from "../game/cognitive-load.js";
import { clamp } from "../game/state.js";
import { canProposePersona, isPersonaSignal } from "../game/cognitive-tier.js";
import { companionLine, connect, currentName, findConcept, lightSeed, liveStar, nodeWord, linkPoints, occupied, reinforce, validRatio, semanticKey, validName } from "../game/concept-graph.js";
import { itemTemplate } from "../game/outings.js";
import { recognizableSceneItem } from "../game/event-director.js";
import { applyGrowth, placeOf, resolveLive } from "../game/growth.js";
import { addBud, budCadenceStatus, companionOrigin } from "../game/loops.js";
import { isFruitName } from "../game/fruits.js";
import { clampPoints, totalPoints, validPoints } from "../game/spectrum.js";
import { validBrewingEntry } from "../game/save-v3.js";
import { isObject } from "./codec.js";
import { writerText } from "./context.js";
const ACRONYM_OR_CODE = /[A-Z]{2,}|[A-Za-z]+\d/;
const JARGON_WORD = /(?:Felinid|Umbragel|Gelumbria|Sorcerer|Aqua-?Pelt|Ether(?:ology)?|Norrens|Arcadia|Elmia|Tudath)|生命场|稳态|频谱|抑制剂|谐波|耦合|水螅|碟状体|足囊|芽球|拓扑|过荷|潜能|阈值|魔刻|以太学/iu;
const MAIN_STAR_MAX_CHARS = 3;
const isTooLongMainStar = (word) => [...word].length > MAIN_STAR_MAX_CHARS;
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
function companions(value, parent, field, audit) {
    const result = [];
    const names = new Set([semanticKey(parent.name)]);
    if (value !== undefined && !Array.isArray(value))
        audit(field, '需要列表');
    if (Array.isArray(value))
        for (const item of value) {
            if (result.length === 2) {
                audit(field, '新主星最多伴生两颗伴星');
                break;
            }
            const child = isObject(item) && concept(item, 10, 15);
            if (!child || names.has(semanticKey(child.name))) {
                audit(field, '无效或重复伴星');
                continue;
            }
            names.add(semanticKey(child.name));
            result.push(child);
        }
    return result;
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
        directEnds: new Set(), episode: true, multiPart: episodeCount > 1, episodeTurns: turns,
        reinforced: new Set(), recognized: new Set(run.recognitions?.map(r => r.templateId)),
    };
}
function guard(run, raw, game, scene) {
    const auditLog = [];
    const audit = (field, why) => auditLog.push(field + ' · ' + why);
    const allowed = ['reinforce', 'satellites', 'links', 'newLinks', ...(game
            ? ['inspirationDelta', 'waningKnot', 'promote', 'rename', 'notes', 'brewingPool', 'bud', 'reunion', 'nextSeasonMemo', 'directorSeeds', 'personaSignal']
            : ['knotDecision', 'focusStar', 'pressureDelta', 'hydDelta', 'resolveLoadIds', 'flagAcuteLoad', 'gmNote', 'recognizedItemId', 'newItem', 'insightCompanions', 'promises', 'title', 'overview', 'episodes'])];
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
            const rawName = nodeWord(v.name ?? sat.name);
            if (rawName && isTooLongMainStar(rawName))
                return '主星名须为 1～3 字凝练词（首选 1～2 字），勿用四字短语';
            const c = concept(v, 25, 40, sat.name);
            if (!c)
                return false;
            if (isFruitName(c.name) && !findConcept(web, c.name))
                return '心智果实须经专属倾听事件成熟';
            const children = companions(v.companions, c, 'promote.companions', audit);
            const bridge = nodeWord(v.bridgeZh);
            const proposal = { kind: 'promote', satelliteId: sat.id, concept: c,
                ...(children.length && { companions: children }), ...(bridge && !isJargonConcept(bridge) && { bridgeZh: bridge }) };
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
    const common = { ...(reinforce.length && { reinforce }), ...(satellites.length && { satellites }), ...(links.length && { links }) };
    if (scene)
        scene.web = web;
    return { web, resolve, auditLog, audit, list, common, growth };
}
export function guardSceneSettlement(run, raw, scene) {
    const { common, resolve, audit, auditLog, list, web } = guard(run, raw, undefined, scene);
    const nodeId = resolve(raw.focusStar);
    if (raw.focusStar !== undefined && !nodeId)
        audit('focusStar', '焦点未点亮');
    if (raw.pressureDelta !== undefined && !Number.isFinite(raw.pressureDelta))
        audit('pressureDelta', '需要有限数');
    if (raw.hydDelta !== undefined && !Number.isFinite(raw.hydDelta))
        audit('hydDelta', '需要有限数');
    const ids = new Set(Array.isArray(raw.resolveLoadIds) ? raw.resolveLoadIds : []);
    const resolveLoadIds = run.unresolvedLoads.filter(load => load.source !== 'waning_knot' && ids.has(load.id)).map(load => load.id);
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
    let recognizedWeb = web;
    const shown = itemTemplate(selected);
    const recognizedItemId = selected && shown && !run.recognitions?.some(r => r.templateId === shown.templateId) && !scene?.recognized.has(shown.templateId) ? selected.id : undefined;
    if (shown && recognizedItemId) {
        scene?.recognized.add(shown.templateId);
        if (run.cycle < 7) {
            const grown = lightSeed(web, shown.target, run.slice, placeOf(run.turn?.target));
            recognizedWeb = grown !== web
                ? (liveStar(grown, shown.hostId) ? connect(grown, shown.hostId, shown.target, undefined, undefined, run.slice) : grown)
                : (liveStar(web, shown.target) ? reinforce(web, shown.target) : web);
            if (scene)
                scene.web = recognizedWeb;
        }
    }
    if (raw.recognizedItemId !== undefined && !recognizedItemId)
        audit('recognizedItemId', shown ? '此信物已经认识' : '本场未展示此信物');
    const maxRelief = run.turn?.loadPlan?.reliefCap ?? gmReliefLimit(run.vitals);
    const turn = run.turn;
    const promises = !scene?.episode && raw.promises && turn?.script && !turn.finale ? settlePromises(run, {
        beats: sceneBeats(turn.script, sceneSelection(turn.script, turn.choice)), decisions: turn.decisions,
    }, raw.promises, auditLog).accepted : [];
    const insightCompanions = [];
    const special = turn?.special;
    const bud = special?.kind === 'bud' && run.web.buds.find(b => b.id === special.budId && b.status === 'reserved');
    if (!scene?.episode && raw.insightCompanions !== undefined) {
        const beats = turn?.script && sceneBeats(turn.script, sceneSelection(turn.script, turn.choice));
        const picks = turn?.decisions ?? [];
        const used = (scene?.quota.added ?? turn?.growthQuota?.added ?? 0) + (scene ? 0 : common.satellites?.length ?? 0);
        const limit = picks.length + 1 > ordinaryTurns ? 3 : 2;
        const names = new Set(bud ? [bud.concept, ...bud.companions ?? []].map(c => semanticKey(c.name)) : []);
        list('insightCompanions', item => {
            if (!bud || !turn?.script || turn.script.id !== bud.eventId || !beats || turn.choice === null)
                return '仅限本场预留星蕾的顿悟';
            if (!isObject(item))
                return false;
            const child = concept(item, 10, 15);
            const n = item.evidenceTurn;
            if (!child || names.has(semanticKey(child.name)) || findConcept(run.web, child.name))
                return '无效、已点亮或重复的短词';
            if (names.size >= 3 || used + insightCompanions.length >= limit)
                return '新主星或本场伴星已满';
            if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > picks.length + 1)
                return '证据轮次无效';
            if (!companionLine(child.name, beats, picks, n))
                return '短词未出现在该轮实演或实选中';
            names.add(semanticKey(child.name));
            insightCompanions.push({ ...child, evidenceTurn: n });
            return true;
        });
    }
    const gift = raw.newItem !== undefined && !scene?.episode && turn?.script &&
        assessSceneItem(run, recognizedWeb, { beats: sceneBeats(turn.script, sceneSelection(turn.script, turn.choice)),
            decisions: turn.decisions }, raw.newItem, nodeId);
    if (typeof gift === 'string')
        audit('newItem', gift);
    const request = raw.knotDecision;
    let knotDecision;
    if (isObject(request) && (request.choice === 'release' || request.choice === 'keep') &&
        typeof request.quote === 'string' && typeof request.turn === 'number' && Number.isInteger(request.turn)) {
        const proposal = { choice: request.choice, quote: request.quote, turn: request.turn };
        if (knotChoice(run, proposal) === proposal.choice)
            knotDecision = proposal;
    }
    if (request !== undefined && !knotDecision)
        audit('knotDecision', '缺少玩家明确选择或原句');
    const settlement = { ...common, ...(knotDecision && { knotDecision }), ...(gift && typeof gift !== 'string' && { newItem: gift }), ...(insightCompanions.length && { insightCompanions }), ...(promises.length && { promises }), ...(recognizedItemId && { recognizedItemId }), ...(nodeId && { nodeId }),
        ...(Number.isFinite(raw.pressureDelta) && { pressureDelta: clamp(Number(raw.pressureDelta), -maxRelief, 12) }),
        ...(Number.isFinite(raw.hydDelta) && { hydDelta: clamp(Number(raw.hydDelta), -10, 10) }),
        ...(resolveLoadIds.length && { resolveLoadIds }), ...(incident && { flagAcuteLoad: flag }),
        ...(typeof raw.gmNote === 'string' && raw.gmNote.trim() && { gmNote: raw.gmNote.trim() }) };
    return { settlement, auditLog };
}
export function guardSeasonSettlement(game, raw) {
    const { run, profile } = game;
    const { common, growth, web, resolve, list, audit, auditLog } = guard(run, raw, game);
    if (raw.inspirationDelta !== undefined && raw.inspirationDelta !== 0 && raw.inspirationDelta !== 1)
        audit('inspirationDelta', '仅重大转折可奖励一点灵感');
    const rename = [], notes = [];
    list('rename', v => {
        if (!isObject(v))
            return false;
        const sat = satellite(web, v.satellite ?? v.satelliteId, v.host), label = nodeWord(v.name);
        if (!label || isJargonConcept(label) || !sat || sat.id === run.nurseryMemory?.satelliteId || sat.catalyst || sat.attachment.kind !== 'star' || !['event', 'review', 'old_dream'].includes(sat.source))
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
                const budObj = isObject(v.concept) ? v.concept : v;
                const budWord = nodeWord(budObj.name);
                if (budWord && isTooLongMainStar(budWord)) {
                    audit('bud', '星蕾名须为 1～3 字凝练词（首选 1～2 字），勿用四字短语');
                }
                else {
                    const parentIds = parents(v.parents ?? v.parentIds), c = concept(budObj, 25, 40);
                    if (parentIds && c && validName(v.theme)) {
                        const children = companions(v.companions, c, 'bud.companions', audit).filter(child => {
                            if (companionOrigin(run, child) && !findConcept(web, child.name))
                                return true;
                            audit('bud.companions', '短词已点亮或未见于本局实演');
                            return false;
                        });
                        const candidate = { parentIds, concept: c, theme: v.theme, ...(children.length && { companions: children }) };
                        const preview = { ...game, run: { ...run, web } };
                        if (addBud(preview, candidate) !== preview)
                            bud = candidate;
                    }
                    if (!bud)
                        audit('bud', '星蕾或亲星无效');
                }
            }
            else {
                audit('bud', '星蕾或亲星无效');
            }
        }
    }
    let reunion;
    if (raw.reunion != null) {
        const v = raw.reunion;
        const cores = isObject(v) ? profile.cabinet.filter(c => (c.id === (v.core ?? v.coreId) || currentName(c.name) === (v.core ?? v.coreId) || c.name === (v.core ?? v.coreId)) && c.isMind &&
            run.cradle.some(s => s.coreId === c.id && s.status !== 'awakened')) : [];
        if (isObject(v) && typeof v.ready === 'boolean' && run.cycle >= 4 && cores.length === 1)
            reunion = { coreId: cores[0].id, ready: v.ready };
        else
            audit('reunion', '晶核未满足重逢条件');
    }
    if (raw.nextSeasonMemo !== undefined && (typeof raw.nextSeasonMemo !== 'string' || !raw.nextSeasonMemo.trim()))
        audit('nextSeasonMemo', '需要非空文字');
    let directorSeeds;
    if (raw.directorSeeds !== undefined) {
        if (!Array.isArray(raw.directorSeeds))
            audit('directorSeeds', '需要非空短句数组');
        else {
            const cleaned = raw.directorSeeds
                .filter((s) => typeof s === 'string' && !!s.trim())
                .map(s => s.trim());
            if (cleaned.length !== raw.directorSeeds.length)
                audit('directorSeeds', '包含空项或非文本项');
            if (cleaned.length > 3)
                audit('directorSeeds', '超出至多 3 条上限，已截断');
            directorSeeds = cleaned.slice(0, 3);
        }
    }
    const personaSignal = canProposePersona(run) && isPersonaSignal(raw.personaSignal) ? raw.personaSignal : undefined;
    if (raw.personaSignal !== undefined && !personaSignal)
        audit('personaSignal', '倾向无效或本季不适用');
    const waningKnot = knotCandidates({ ...run, web }).find(k => k.nodeId === raw.waningKnot)?.nodeId;
    if (raw.waningKnot !== undefined && !waningKnot)
        audit('waningKnot', '不在下一季合格集合中');
    const settlement = { ...common, ...(waningKnot && { waningKnot }), ...(personaSignal && { personaSignal }), ...(growth.length && { growth }), ...(rename.length && { rename }), ...(notes.length && { notes }),
        ...(raw.inspirationDelta === 1 && { inspirationDelta: 1 }),
        ...(Array.isArray(raw.brewingPool) && (pool.length || raw.brewingPool.length === 0) && { brewingPool: pool }),
        ...(bud && { bud }), ...(reunion && { reunion }), ...(typeof raw.nextSeasonMemo === 'string' && raw.nextSeasonMemo.trim() && { nextSeasonMemo: raw.nextSeasonMemo.trim() }),
        ...(directorSeeds !== undefined && { directorSeeds }) };
    return { settlement, auditLog };
}
