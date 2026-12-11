import { findConcept, liveStar, nodeWord, linkPoints, validRatio, semanticKey, validName } from "../game/concept-graph.js";
import { itemTemplate } from "../game/outings.js";
import { applyGrowth, placeOf, resolveLive } from "../game/growth.js";
import { addBud } from "../game/loops.js";
import { clampPoints, totalPoints, validPoints } from "../game/spectrum.js";
import { validBrewingEntry } from "../game/save-v3.js";
import { validInspirationDelta } from "../game/season-v3.js";
import { isObject } from "./codec.js";
const name = (v) => validName(v) ? v.trim() : undefined;
function concept(entry, low, high, fallback) {
    const label = nodeWord(entry.name ?? fallback);
    if (!label || !validPoints(entry) || totalPoints(entry) === 0)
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
function guard(run, raw, game) {
    const auditLog = [];
    const audit = (field, why) => auditLog.push(field + ' · ' + why);
    const allowed = ['reinforce', 'satellites', 'links', 'newLinks', 'inspirationDelta', ...(game
            ? ['promote', 'rename', 'notes', 'brewingPool', 'bud', 'reunion', 'nextSeasonMemo']
            : ['focusStar', 'pressureDelta', 'gmNote', 'recognizedItemId', 'title', 'overview', 'episodes'])];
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
        values.forEach((v, i) => { if (!accept(v))
            audit(key + '[' + i + ']', '目标、数值或当前资格无效'); });
    }
    let web = run.web;
    const quota = { ...(run.turn?.growthQuota ?? { added: 0, promoted: Object.values(web.satellites)
                .some(s => s.status === 'promoted' && s.promotedTo && web.nodes[s.promotedTo]?.bornSlice === run.slice) }) };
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
    list('reinforce', v => {
        const id = resolve(v);
        if (!id)
            return false;
        reinforce.push(id);
        return apply({ kind: 'reinforce', nodeId: id });
    });
    list('satellites', v => {
        if (!isObject(v))
            return false;
        const nodeId = resolve(v.host), c = concept(v, 10, 15);
        if (!nodeId || !c)
            return false;
        const existing = findConcept(web, c.name);
        if (existing?.alive) {
            reinforce.push(existing.id);
            return apply({ kind: 'reinforce', nodeId: existing.id });
        }
        if (!apply({ kind: 'add_satellite', nodeId, concept: c }))
            return false;
        satellites.push({ nodeId, concept: c });
        return true;
    });
    if (game)
        list('promote', v => {
            if (!isObject(v) || quota.promoted)
                return false;
            const sat = satellite(web, v.satellite, v.host);
            if (!sat)
                return false;
            const c = concept(v, 25, 40, sat.name);
            if (!c)
                return false;
            const companions = [];
            if (Array.isArray(v.companions))
                for (const item of v.companions) {
                    const child = isObject(item) && concept(item, 10, 15);
                    if (child)
                        companions.push(child);
                    else
                        audit('promote.companions', '无效伴星');
                }
            const proposal = { kind: 'promote', satelliteId: sat.id, concept: c,
                ...(Array.isArray(v.companions) && { companions }), ...(nodeWord(v.bridgeZh) && { bridgeZh: nodeWord(v.bridgeZh) }) };
            if (!apply(proposal))
                return false;
            growth.push(proposal);
            return true;
        });
    for (const field of ['links', 'newLinks'])
        list(field, v => {
            if (!isObject(v))
                return false;
            const from = resolve(v.from), to = resolve(v.to), bridgeZh = nodeWord(v.bridgeZh);
            const ratio = 'points' in v ? v.points : ['p', 'k', 'm'].some(axis => axis in v) ? v : undefined;
            if (!from || !to || !bridgeZh || (ratio !== undefined && !validRatio(ratio)))
                return false;
            const link = { from, to, bridgeZh, ...(ratio !== undefined && { points: linkPoints(web, from, to, ratio) }) };
            if (!apply({ kind: 'add_link', ...link }))
                return false;
            links.push(link);
            return true;
        });
    const common = { ...(reinforce.length && { reinforce }), ...(satellites.length && { satellites }), ...(links.length && { links }),
        ...(validInspirationDelta(raw.inspirationDelta) && { inspirationDelta: raw.inspirationDelta }) };
    if (raw.inspirationDelta !== undefined && !validInspirationDelta(raw.inspirationDelta))
        audit('inspirationDelta', '需要非负整数');
    return { web, resolve, auditLog, audit, list, common, growth };
}
export function guardSceneSettlement(run, raw) {
    const { common, resolve, audit, auditLog } = guard(run, raw);
    const nodeId = resolve(raw.focusStar);
    if (raw.focusStar !== undefined && !nodeId)
        audit('focusStar', '焦点未点亮');
    if (raw.pressureDelta !== undefined && !Number.isFinite(raw.pressureDelta))
        audit('pressureDelta', '需要有限数');
    if (raw.gmNote !== undefined && (typeof raw.gmNote !== 'string' || !raw.gmNote.trim()))
        audit('gmNote', '需要非空文字');
    const selected = run.turn?.rules === 'narrative' && run.turn.presentedItemId
        ? run.items.find(i => i.id === run.turn.presentedItemId) : undefined;
    const recognized = selected && itemTemplate(selected.templateId) && selected.id === raw.recognizedItemId;
    if (raw.recognizedItemId !== undefined && !recognized)
        audit('recognizedItemId', '本场未展示此信物');
    const settlement = { ...common, ...(recognized && { recognizedItemId: selected.id }), ...(nodeId && { nodeId }), ...(Number.isFinite(raw.pressureDelta) && { pressureDelta: Number(raw.pressureDelta) }),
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
        if (!label || !sat || sat.catalyst || sat.attachment.kind !== 'star' || !['event', 'review', 'old_dream'].includes(sat.source))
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
    const settlement = { ...common, ...(growth.length && { growth }), ...(rename.length && { rename }), ...(notes.length && { notes }),
        ...(Array.isArray(raw.brewingPool) && (pool.length || raw.brewingPool.length === 0) && { brewingPool: pool }),
        ...(bud && { bud }), ...(reunion && { reunion }), ...(typeof raw.nextSeasonMemo === 'string' && raw.nextSeasonMemo.trim() && { nextSeasonMemo: raw.nextSeasonMemo.trim() }) };
    return { settlement, auditLog };
}
