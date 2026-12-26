import { durableItems, validNurseryMemory } from "./nursery-memory.js";
import { oldItem } from "./waning.js";
import { validChronicleProposal, validRunChronicle } from "./chronicle.js";
import { itemTarget } from "./outings.js";
import { validItemProposal, validSceneItems } from "./scene-items.js";
import { validChanges, validPromises } from "./promises.js";
import { rebase } from "./cognitive-load.js";
import { originalCard, recognitionEvidence, rollSliceCue } from "./event-director.js";
import { isPersonaSignal, sceneVoice } from "./cognitive-tier.js";
import { isInstinct, nodeWord, semanticKey, validName } from "./concept-graph.js";
import { endingSheet, previewEnding, twoBeat, validEndingBeats } from "./endings.js";
import { fruitName, isFruitId } from "./fruits.js";
import { auditSettlement, validLinkProposal, validSatelliteProposal } from "./growth.js";
import { DESTINATIONS, OUTING_MODES, canCarryItem, soloStock, SENSE_GLYPHS } from "./outings.js";
import { validBeat } from "./providers.js";
import { SOIL_AXES } from "./soil.js";
import { EPS, validPoints } from "./spectrum.js";
import { constitutionFactors, deriveConstitution, validNurseryTank } from "./nursery.js";
import { cycleOfV3, DEMO_START_SLICE, inspirationSupply, validInspirationDelta } from "./season-v3.js";
import { AIR, ROOMS, capOf, cycleOf } from "./state.js";
// A pre-source save only stored the rendered situation. Resolve it once on load.
const legacyGreetings = new Map([
    ['（新的观测切面开始，Yuma 走回观察窗前）', 'season'],
    ['（Yuma 把手静静停在观察窗玻璃外侧没有移开）', 'hover_glass'],
    ['（Yuma 独自出门带回新信物，回到观察窗前）', 'outing_return'],
    ['（本季相处刚结束，Yuma 回到观察窗前）', 'after_scene'],
]);
const whisperSources = new Set(['player', 'anchor_guard', ...legacyGreetings.values()]);
const phases = ['brief', 'choose', 'prelude', 'theatre', 'settle', 'web_step', 'summary'];
const stages = ['STILL_WATER', 'LETTING_GO', 'PRIVATE_GARDEN', 'NORLENS', 'FOG_SEA', 'REVERSAL'];
const facts = ['dried_out', 'outing_strain', 'cycle_7_decay'];
const instruments = ['soundproof_carrier', 'local_mist_seat', 'ether_tuning_fork'];
const record = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const safeId = (value) => typeof value === 'string' && !!value &&
    value !== '__proto__' && value !== 'constructor' && value !== 'prototype';
const integer = (value, min = 0) => typeof value === 'number' && Number.isSafeInteger(value) && value >= min;
const strings = (value) => Array.isArray(value) && value.every(safeId);
const unique = (values) => new Set(values).size === values.length;
export { validBeat };
const includesOnly = (value, allowed) => strings(value) && unique(value) && value.every(item => allowed.includes(item));
const gene = (value) => record(value) &&
    SOIL_AXES.every(axis => typeof value[axis] === 'number' && value[axis] >= 0 && value[axis] <= 1) &&
    Math.abs(SOIL_AXES.reduce((sum, axis) => sum + Number(value[axis]), 0) - 1) <= EPS;
function validCompanions(value, scene, slice = 42) {
    if (value === undefined)
        return true;
    return Array.isArray(value) && value.length <= 2 && value.every(child => record(child) && nodeWord(child.name) && validPoints(child.points) &&
        (scene ? integer(child.evidenceTurn, 1) && child.originSlice === undefined
            : integer(child.originSlice, 1) && child.originSlice <= slice &&
                (child.evidenceTurn === undefined || integer(child.evidenceTurn, 1)))) &&
        unique(value.map(child => semanticKey(child.name)));
}
function validWeb(input, slice) {
    if (!record(input) || !record(input.nodes) || !record(input.edges) || !record(input.satellites) ||
        !record(input.loopCooldowns) || !record(input.loopCooldownDimensions) || !record(input.fruitMaturedAt) ||
        !Array.isArray(input.buds) || !strings(input.completedLoops) || !strings(input.pendingReveal) ||
        !integer(input.nextId, 1))
        return false;
    const { nodes, edges, satellites, fruitMaturedAt } = input;
    for (const [id, node] of Object.entries(nodes)) {
        if (!safeId(id) || !record(node) || node.id !== id || typeof node.alive !== 'boolean' ||
            node.isInstinctBase !== isInstinct(id) || !validName(node.name) || node.semanticKey !== semanticKey(node.name) ||
            !['seed', 'dynamic', 'fruit'].includes(String(node.role)) || !integer(node.bornSlice) ||
            !validPoints(node.intrinsic) || !integer(node.repeatCount) || !gene(node.soilGene) ||
            !strings(node.parentIds) || !node.parentIds.every(parent => Object.hasOwn(nodes, parent)) ||
            !['pool', 'office', 'support', 'living', 'outing'].includes(String(node.place)) ||
            (node.yumaNote !== undefined && !text(node.yumaNote)) ||
            (node.bodyShield !== undefined && !integer(node.bodyShield)))
            return false;
    }
    if (!['water', 'light', 'touch'].every(id => nodes[id]?.alive === true))
        return false;
    const known = (id) => safeId(id) && Object.hasOwn(nodes, id);
    const alive = (id) => known(id) && nodes[id].alive;
    if (!input.pendingReveal.every(alive))
        return false;
    const livePairs = new Set();
    for (const [id, edge] of Object.entries(edges)) {
        if (!safeId(id) || !record(edge) || edge.id !== id || !strings(edge.ends) || edge.ends.length !== 2 ||
            (edge.confirmedFromPending !== undefined && (edge.confirmedFromPending !== true || edge.bornSlice === undefined)) ||
            (edge.bornSlice !== undefined && (!integer(edge.bornSlice) || edge.bornSlice > slice)) ||
            (edge.createdSlice !== undefined && (!integer(edge.createdSlice, 1) || edge.createdSlice > slice ||
                (typeof edge.bornSlice === 'number' && edge.createdSlice > edge.bornSlice))) ||
            edge.ends[0] >= edge.ends[1] || !edge.ends.every(known) || !['pending', 'expired', 'live', 'split', 'broken'].includes(String(edge.status)))
            return false;
        if (edge.status === 'pending' || edge.status === 'expired') {
            if (edge.createdSlice === undefined || ['bornSlice', 'satelliteId', 'bridgeZh', 'bridgeEn'].some(k => edge[k] !== undefined))
                return false;
            if (edge.status === 'expired' && edge.ends.every(alive))
                return false;
        }
        else if (edge.createdSlice !== undefined && edge.bornSlice === undefined)
            return false;
        if (edge.status === 'live' || edge.status === 'pending') {
            if (!edge.ends.every(alive) || livePairs.has(JSON.stringify(edge.ends)))
                return false;
            livePairs.add(JSON.stringify(edge.ends));
        }
        if (edge.satelliteId !== undefined) {
            if (!safeId(edge.satelliteId) || !Object.hasOwn(satellites, edge.satelliteId))
                return false;
            const satellite = satellites[edge.satelliteId];
            if (!record(satellite) || !record(satellite.attachment) || satellite.attachment.kind !== 'edge' ||
                satellite.attachment.edgeId !== id)
                return false;
        }
    }
    for (const [id, sat] of Object.entries(satellites)) {
        if (!safeId(id) || !record(sat) || sat.id !== id || !validName(sat.name) || sat.semanticKey !== semanticKey(sat.name) ||
            (sat.originSlice !== undefined && (!integer(sat.originSlice, 1) || sat.originSlice > slice)) ||
            (sat.evidenceTurn !== undefined && (!integer(sat.evidenceTurn, 1) || !sat.originSlice)) ||
            !validPoints(sat.contribution) || !integer(sat.shield) ||
            !['attached', 'lost', 'promoted'].includes(String(sat.status)) ||
            (sat.status === 'attached' && sat.shield === 0) || !record(sat.attachment))
            return false;
        const attachment = sat.attachment;
        if (attachment.kind === 'star') {
            if (!known(attachment.starId) || (sat.status === 'attached' && !alive(attachment.starId)))
                return false;
        }
        else {
            if (attachment.kind !== 'edge' || !safeId(attachment.edgeId) || !Object.hasOwn(edges, attachment.edgeId))
                return false;
            const edge = edges[attachment.edgeId];
            if (edge.satelliteId !== id || (sat.status === 'attached' && edge.status !== 'live'))
                return false;
        }
        if (sat.promotedTo !== undefined && !known(sat.promotedTo))
            return false;
        if (sat.catalyst !== undefined && (!record(sat.catalyst) || !safeId(sat.catalyst.targetId) ||
            !strings(sat.catalyst.rooms) || !strings(sat.catalyst.itemTags)))
            return false;
    }
    let waiting = false;
    const seen = new Set();
    for (const bud of input.buds) {
        if (!record(bud) || !safeId(bud.id) || !safeId(bud.loopKey) || !safeId(bud.eventId) ||
            !strings(bud.parentIds) || !bud.parentIds.every(known) || !gene(bud.soilGene) ||
            !['pool', 'office', 'support', 'living', 'outing'].includes(String(bud.place)) ||
            !['pending', 'reserved', 'crystallized'].includes(String(bud.status)) ||
            !validCompanions(bud.companions, false, slice) ||
            !record(bud.concept) || !validName(bud.concept.name) || !validPoints(bud.concept.points) || !validName(bud.theme))
            return false;
        if (bud.fruitId === undefined && !bud.id.startsWith('fruit-'))
            continue;
        const id = bud.fruitId;
        if (!isFruitId(id) || seen.has(id) || bud.id !== 'fruit-' + id || bud.eventId !== 'insight-' + bud.id ||
            bud.loopKey !== bud.id || (bud.concept.name !== fruitName(id) && !(id === 'identity' && bud.concept.name === '我是谁')) || !unique(bud.parentIds) ||
            bud.parentIds.length < 2 || bud.parentIds.length > 3)
            return false;
        seen.add(id);
        const node = nodes[id];
        if (bud.status === 'crystallized') {
            if (!record(node) || node.role !== 'fruit' || node.name !== bud.concept.name || node.bornSlice !== fruitMaturedAt[id] ||
                !strings(node.parentIds) || node.parentIds.length !== bud.parentIds.length || !includesOnly(bud.parentIds, node.parentIds))
                return false;
        }
        else {
            if (waiting || node || fruitMaturedAt[id] !== undefined || cycleOfV3(slice) < 4 || cycleOfV3(slice) >= 7)
                return false;
            waiting = true;
        }
    }
    return true;
}
const knownKey = (value, keys) => safeId(value) && Object.hasOwn(keys, value);
function validOuting(outing) {
    return record(outing) && knownKey(outing.dest, DESTINATIONS) && knownKey(outing.mode, OUTING_MODES);
}
function validLocation(location) {
    return record(location) && (location.kind === 'window' ||
        (location.kind === 'room' && location.room !== 'pool' && knownKey(location.room, ROOMS)) ||
        (location.kind === 'outing' && knownKey(location.dest, DESTINATIONS)));
}
function validSpectrum(value) {
    return record(value) && ['p', 'k', 'm', 'empty'].every(key => typeof value[key] === 'number' && value[key] >= 0 && value[key] <= 1 + EPS) &&
        Math.abs(Number(value.p) + Number(value.k) + Number(value.m) + Number(value.empty) - 1) <= EPS;
}
function validMemory(memory) {
    if (!record(memory) || !safeId(memory.id) || !safeId(memory.nodeId) ||
        !integer(memory.slice, 1) || typeof memory.quote !== 'string' || !strings(memory.anchorKeys) ||
        (memory.gmNote !== undefined && !text(memory.gmNote)) ||
        (memory.outing !== undefined && !validOuting(memory.outing)))
        return false;
    const { location, replay } = memory;
    if (location !== undefined && !validLocation(location))
        return false;
    return replay === undefined || (record(replay) && safeId(replay.sceneId) && typeof replay.where === 'string' &&
        record(replay.choice) && integer(replay.choice.index) && typeof replay.choice.label === 'string' &&
        validEndingBeats(replay.beats) && validDecisions(replay.decisions, replay.beats.length));
}
const text = (v) => typeof v === 'string' && !!v.trim();
export const validJournal = (v) => record(v) &&
    (typeof v.entry === 'string' ? !!v.entry.trim() : Array.isArray(v.entry) && v.entry.length > 0 && v.entry.every(s => typeof s === 'string' && !!s.trim()));
function validEffect(value) {
    if (!record(value))
        return false;
    switch (value.kind) {
        case 'lookback': return true;
        case 'hatch': return safeId(value.budId);
        case 'light': return safeId(value.nodeId);
        case 'charge': return safeId(value.hostId);
        case 'ambient': return safeId(value.hostId) && safeId(value.zh) && safeId(value.en);
        case 'seed':
        case 'promote': return safeId(value.hostId) && safeId(value.nodeId);
        case 'report': return [3, 5, 7].includes(Number(value.year)) && ['hide', 'report'].includes(String(value.decision));
        default: return false;
    }
}
export function validScript(script) {
    if (!record(script) || !safeId(script.id) || typeof script.where !== 'string' ||
        (script.suggestClose !== undefined && typeof script.suggestClose !== 'boolean') ||
        !Array.isArray(script.beats) || !script.beats.length || !script.beats.every(validBeat) ||
        script.beats.slice(0, -1).some(b => b.choices !== undefined) ||
        (script.close !== undefined && (!Array.isArray(script.close) || !script.close.every(b => validBeat(b) && b.choices === undefined))) ||
        (script.journal !== undefined && !validJournal(script.journal)))
        return false;
    const choices = script.beats.at(-1)?.choices;
    const validChoice = (c) => record(c) &&
        typeof c.label === 'string' && !!c.label.trim() && typeof c.hint === 'string' && (c.nodeId === undefined || safeId(c.nodeId)) &&
        (c.intent === undefined || c.intent === 'close') && (c.knot === undefined || c.knot === 'keep' || c.knot === 'release') &&
        (c.knotStage === undefined || c.knotStage === 'probe' || c.knotStage === 'commit') &&
        (c.tendency === undefined || ['gentle', 'guide', 'bold'].includes(String(c.tendency))) &&
        (c.think === undefined || ['calm', 'excited', 'sad'].includes(String(c.think))) &&
        (c.then === undefined || (Array.isArray(c.then) && c.then.every(b => validBeat(b) && b.choices === undefined))) &&
        (c.snapshotQuote === undefined || (typeof c.snapshotQuote === 'string' && !!c.snapshotQuote.trim())) &&
        (c.hyd === undefined || Number.isFinite(c.hyd)) && (c.press === undefined || Number.isFinite(c.press)) &&
        (c.effects === undefined || (Array.isArray(c.effects) && c.effects.every(validEffect)));
    return Array.isArray(choices) && choices.length > 0 && choices.every(validChoice) &&
        (script.exitChoice === undefined || validChoice(script.exitChoice));
}
export function validBrewingEntry(entry, known) {
    return record(entry) && safeId(entry.id) && strings(entry.nodeIds) &&
        unique(entry.nodeIds) && entry.nodeIds.length >= 2 && entry.nodeIds.every(known) && text(entry.note);
}
export const validPool = (pool, known) => Array.isArray(pool) && pool.every(e => validBrewingEntry(e, known)) && unique(pool.map(e => e.id));
function validDecisions(value, count) {
    return value === undefined || (Array.isArray(value) && value.every((d, i) => record(d) && integer(d.afterBeat) && d.afterBeat < count && (i === 0 || d.afterBeat > value[i - 1].afterBeat) &&
        integer(d.index) && typeof d.label === 'string' && !!d.label.trim() && (d.custom === undefined || d.custom === true) &&
        (d.knot === undefined || d.knot === 'keep' || d.knot === 'release') &&
        (d.knotStage === undefined || d.knotStage === 'probe' || d.knotStage === 'commit')));
}
const growthLists = { reinforce: validName, satellites: validSatelliteProposal, links: validLinkProposal };
function validGrowthLists(value) {
    return Object.entries(growthLists).every(([key, valid]) => {
        const list = value[key];
        return list === undefined || (Array.isArray(list) && list.every(entry => valid(entry)));
    });
}
function validEpisodes(value) {
    if (!Array.isArray(value) || !value.length)
        return false;
    let next = 1;
    const ids = new Set();
    for (const episode of value) {
        if (!record(episode) || !text(episode.sourceEpisodeId) || ids.has(episode.sourceEpisodeId) ||
            episode.startTurn !== next || !integer(episode.endTurn, next) ||
            !text(episode.title) || !text(episode.summary) || !text(episode.quote) ||
            !text(episode.digest) || [...episode.digest].length > 25 ||
            !strings(episode.touch) || episode.touch.length > 2 || !validGrowthLists(episode) ||
            (episode.recognizedItemId !== undefined && !safeId(episode.recognizedItemId)))
            return false;
        ids.add(episode.sourceEpisodeId);
        next = episode.endTurn + 1;
    }
    return true;
}
function validSettlementEnvelope(value) {
    return record(value) &&
        Object.keys(value).every(key => ['knotDecision', 'nodeId', 'pressureDelta', 'hydDelta', 'resolveLoadIds', 'flagAcuteLoad', 'inspirationDelta', 'gmNote', 'runChronicle', 'recognizedItemId', 'satellite', 'episodes', 'promises', 'newItem', 'insightCompanions'].includes(key) ||
            Object.hasOwn(growthLists, key)) &&
        (value.newItem === undefined || validItemProposal(value.newItem)) &&
        (value.runChronicle === undefined || validChronicleProposal(value.runChronicle)) &&
        validCompanions(value.insightCompanions, true) &&
        (value.episodes === undefined || validEpisodes(value.episodes)) &&
        (value.promises === undefined || validChanges(value.promises)) &&
        (value.nodeId === undefined || validName(value.nodeId)) &&
        (value.pressureDelta === undefined || Number.isFinite(value.pressureDelta)) &&
        (value.hydDelta === undefined || Number.isFinite(value.hydDelta)) &&
        (value.knotDecision === undefined || (record(value.knotDecision) && integer(value.knotDecision.turn, 2) &&
            text(value.knotDecision.quote) && ['keep', 'release'].includes(String(value.knotDecision.choice)))) &&
        (value.resolveLoadIds === undefined || strings(value.resolveLoadIds)) &&
        (value.flagAcuteLoad === undefined || (record(value.flagAcuteLoad) && safeId(value.flagAcuteLoad.eventId) &&
            integer(value.flagAcuteLoad.evidenceTurn, 1) && value.flagAcuteLoad.unsettled === true)) &&
        (value.inspirationDelta === undefined || validInspirationDelta(value.inspirationDelta)) &&
        (value.recognizedItemId === undefined || safeId(value.recognizedItemId)) && (value.gmNote === undefined || text(value.gmNote));
}
export function validSceneSettlement(value) {
    return validSettlementEnvelope(value) &&
        (value.satellite === undefined || validSatelliteProposal(value.satellite)) &&
        validGrowthLists(value);
}
function validPendingItem(turn, item) {
    const turns = Array.isArray(turn.decisions) ? turn.decisions.length + 1 : 1;
    return !turn.finale && !turn.special && !turn.outing && validItemProposal(item) && item.evidenceTurn <= turns;
}
export function prepareSceneSettlement(value, turn) {
    if (!validSettlementEnvelope(value))
        return undefined;
    const result = { ...value };
    if (turn && result.newItem !== undefined && !validPendingItem(turn, result.newItem)) {
        auditSettlement('newItem', '仅限普通房间内已实演的轮次');
        delete result.newItem;
    }
    if (result.satellite !== undefined && !validSatelliteProposal(result.satellite)) {
        auditSettlement('satellite', 'invalid proposal');
        delete result.satellite;
    }
    for (const [key, valid] of Object.entries(growthLists)) {
        const list = value[key];
        if (list === undefined)
            continue;
        if (!Array.isArray(list))
            return undefined;
        result[key] = list.filter(entry => {
            if (valid(entry))
                return true;
            auditSettlement(key, 'invalid proposal');
            return false;
        });
    }
    return structuredClone(result);
}
export function validSceneBrief(value) {
    const plain = (entry) => record(entry) &&
        [Object.prototype, null].includes(Object.getPrototypeOf(entry));
    const ancestors = new Set();
    function valid(entry) {
        if (entry === null || typeof entry === 'string' || typeof entry === 'boolean' || Number.isFinite(entry))
            return true;
        if ((!Array.isArray(entry) && !plain(entry)) || ancestors.has(entry))
            return false;
        ancestors.add(entry);
        const values = Array.isArray(entry) ? Array.from(entry) : Object.values(entry);
        const json = values.every(valid);
        ancestors.delete(entry);
        return json;
    }
    return plain(value) && valid(value);
}
function isPersonaArchetype(value) {
    return value === 'none' || isPersonaSignal(value);
}
// A retired branch can also be present in an unfinished vote or a frozen room.
function restorePersona(run) {
    const { persona, turn } = run;
    if (persona === undefined)
        run.persona = { archetype: 'none' };
    if (record(persona)) {
        const unknownBranch = !isPersonaArchetype(persona.archetype);
        const unknownCandidate = persona.pendingCandidate !== undefined && !isPersonaSignal(persona.pendingCandidate);
        if (unknownBranch || unknownCandidate) {
            if (unknownBranch)
                persona.archetype = 'none';
            delete persona.pendingCandidate;
            if (persona.archetype === 'none')
                delete persona.updatedAtSlice;
        }
    }
    if (record(turn) && record(turn.voice) && !isPersonaArchetype(turn.voice.archetype)) {
        turn.voice.archetype = 'none';
    }
}
function validPersona(value, slice) {
    if (!record(value) || !Object.keys(value).every(k => ['archetype', 'pendingCandidate', 'updatedAtSlice'].includes(k)))
        return false;
    if (!isPersonaArchetype(value.archetype))
        return false;
    if (value.pendingCandidate !== undefined && (value.archetype !== 'none' || !isPersonaSignal(value.pendingCandidate) ||
        value.updatedAtSlice === undefined))
        return false;
    return value.updatedAtSlice === undefined || (integer(value.updatedAtSlice, 1) && value.updatedAtSlice <= slice);
}
function validTurn(turn, phase) {
    if (phase === 'brief' || phase === 'choose' || phase === 'summary')
        return turn === null;
    if (!record(turn) || (turn.rules !== undefined && turn.rules !== 'narrative') ||
        (turn.eventId !== undefined && !safeId(turn.eventId)) ||
        (turn.loadPlan !== undefined && (!record(turn.loadPlan) || !Number.isFinite(turn.loadPlan.seasonal) ||
            !integer(turn.loadPlan.floating) || typeof turn.loadPlan.digestion !== 'number' ||
            turn.loadPlan.digestion < 0 || turn.loadPlan.digestion > .8 || !Number.isFinite(turn.loadPlan.stimulus) ||
            !Number.isFinite(turn.loadPlan.multiplier) ||
            (turn.loadPlan.capacityScale !== undefined && (typeof turn.loadPlan.capacityScale !== 'number' ||
                !(turn.loadPlan.capacityScale > 0 && turn.loadPlan.capacityScale <= 1))) ||
            (turn.loadPlan.reliefCap !== undefined && (!integer(turn.loadPlan.reliefCap, 10) || turn.loadPlan.reliefCap > 22)))) ||
        (turn.choiceSatellite !== undefined && !validSatelliteProposal(turn.choiceSatellite)) ||
        [turn.interactionSurge, turn.choicePressure, turn.choiceAdjustment].some(n => n !== undefined && !Number.isFinite(n)) ||
        (turn.closingDecisionId !== undefined && (!safeId(turn.closingDecisionId) || turn.choice === null || turn.settlement === undefined)) ||
        (turn.presentedItemId != null && (!safeId(turn.presentedItemId) || turn.presentedItemId !== turn.itemId)) || !safeId(turn.target) || !integer(turn.beat) || !record(turn.before) ||
        ![...Object.keys(ROOMS), 'outing', 'bud_insight', 'core_reunion'].includes(turn.target))
        return false;
    if (turn.target === 'outing' && !validOuting(turn.outing))
        return false;
    const voice = turn.voice;
    if (voice !== undefined && (!record(voice) || !integer(voice.tier) || voice.tier > 3 ||
        typeof voice.waning !== 'boolean' || !isPersonaArchetype(voice.archetype)))
        return false;
    if (turn.specialLocation !== undefined && (!record(turn.specialLocation) || !validLocation(turn.specialLocation) ||
        turn.specialLocation.kind === 'outing' || !['bud_insight', 'core_reunion'].includes(turn.target)))
        return false;
    if (turn.target === 'bud_insight' && (!record(turn.special) || turn.special.kind !== 'bud' || !safeId(turn.special.budId)))
        return false;
    if (turn.target === 'core_reunion' && (!record(turn.special) || turn.special.kind !== 'reunion' || !safeId(turn.special.coreId)))
        return false;
    if (turn.seasonEndRequested !== undefined && (turn.seasonEndRequested !== true || phase !== 'web_step'))
        return false;
    if (turn.sceneBrief !== undefined && !validSceneBrief(turn.sceneBrief))
        return false;
    if (phase === 'prelude')
        return turn.script === null && turn.choice === null && turn.beat === 0 &&
            turn.finale === undefined && turn.decisions === undefined && turn.settlement === undefined && turn.journalRequested === undefined;
    if ((turn.externalScript !== undefined && typeof turn.externalScript !== 'boolean') ||
        (turn.growthQuota !== undefined && (!record(turn.growthQuota) || !integer(turn.growthQuota.added) ||
            typeof turn.growthQuota.promoted !== 'boolean')))
        return false;
    const script = turn.script;
    if (!record(script) || !validScript(script) || !Array.isArray(script.beats))
        return false;
    const choices = script.beats.at(-1)?.choices;
    const count = script.beats.length;
    if (!validDecisions(turn.decisions, count))
        return false;
    const last = Array.isArray(turn.decisions) ? turn.decisions.at(-1) : undefined;
    if (turn.finale !== undefined && (phase !== 'theatre' || turn.target !== 'pool' || !record(turn.finale) ||
        !validLocation(turn.finale.location) || typeof turn.finale.visualTheme !== 'string' ||
        !record(turn.finale.choice) || !strings(turn.finale.choice.nodeIds) || !Number.isFinite(turn.finale.createdAt) ||
        Number(turn.finale.createdAt) < 0))
        return false;
    if (turn.choice === null)
        return script.exitChoice === undefined && phase === 'theatre' && turn.settlement === undefined && turn.journalRequested === undefined && turn.beat < count &&
            (!last || (last.afterBeat < count - 1 && turn.beat > last.afterBeat));
    if (!integer(turn.choice))
        return false;
    const picked = script.exitChoice === undefined ? choices[turn.choice] : turn.choice === choices.length ? script.exitChoice : undefined;
    if (!record(picked))
        return false;
    if (turn.finale !== undefined && turn.settlement === undefined)
        return false;
    if (record(turn.settlement) && turn.settlement.newItem !== undefined &&
        !validPendingItem(turn, turn.settlement.newItem))
        return false;
    if (record(turn.settlement) && Array.isArray(turn.settlement.insightCompanions)) {
        const turns = Array.isArray(turn.decisions) ? turn.decisions.length + 1 : 1;
        if (turn.target !== 'bud_insight' || turn.settlement.insightCompanions.some(c => c?.evidenceTurn > turns))
            return false;
    }
    if (record(turn.settlement) && Array.isArray(turn.settlement.episodes) &&
        (turn.finale || !Array.isArray(turn.decisions) || turn.settlement.episodes.at(-1)?.endTurn !== turn.decisions.length + 1))
        return false;
    if (last && (last.afterBeat !== count - 1 || last.index !== turn.choice || last.label !== picked.label))
        return false;
    if (turn.settlement !== undefined && (!last || turn.beat < count || (turn.settlement === null
        ? phase !== 'theatre' : !validSceneSettlement(turn.settlement))))
        return false;
    if (turn.journalRequested !== undefined && (turn.journalRequested !== true || turn.settlement !== null ||
        !Array.isArray(picked.then) || !Array.isArray(script.close) || turn.beat !== count + picked.then.length + script.close.length - 1))
        return false;
    return safeId(picked.nodeId) && Array.isArray(picked.then) && Array.isArray(script.close) && validJournal(script.journal) &&
        Array.isArray(picked.effects) && typeof picked.snapshotQuote === 'string' &&
        turn.beat < count + picked.then.length + script.close.length;
}
function validEnd(end, stageId) {
    if (record(end) && end.heirlooms !== undefined && (!Array.isArray(end.heirlooms) ||
        !end.heirlooms.every(item => record(item) && item.templateVersion === 2 &&
            durableItems.some(entry => entry.templateId === item.templateId)) ||
        !unique(end.heirlooms.map(item => item.templateId))))
        return false;
    return record(end) && integer(end.runIndex, 1) && Number.isFinite(end.completedAt) && strings(end.coreIds) &&
        record(end.stage) && typeof end.stage.stageId === 'string' &&
        [...stages, 'UNCLASSIFIED'].includes(end.stage.stageId) && (!stageId || end.stage.stageId === stageId) &&
        end.stage.isWild === (end.stage.stageId === 'UNCLASSIFIED') && typeof end.stage.title === 'string' &&
        typeof end.stage.visualTheme === 'string' && typeof end.stage.toneGuardrail === 'string' &&
        validEndingBeats(end.stage.fallbackBeats) && validEndingBeats(end.beats) && validDecisions(end.decisions, end.beats.length) &&
        (end.snapshotQuote === undefined || (typeof end.snapshotQuote === 'string' && !!end.snapshotQuote.trim())) &&
        (end.journal === undefined || validJournal(end.journal)) &&
        (end.gmNote === undefined || text(end.gmNote)) &&
        (end.runChronicle === undefined || validRunChronicle(end.runChronicle, Number(end.runIndex))) &&
        Array.isArray(end.stage.keySnapshots) && (end.stage.endingGenre === undefined ? end.stage.keySnapshots.length === 3 :
        (end.stage.stageId === 'LETTING_GO' ? end.stage.keySnapshots.length <= 3 : end.stage.keySnapshots.length === 0) &&
            end.stage.keySnapshots.every(c => c.source === 'observation' && safeId(c.memoryId)) &&
            validLocation(end.stage.location) && integer(end.stage.tier) && end.stage.tier <= 3 &&
            end.stage.endingGenre === (end.stage.stageId === 'PRIVATE_GARDEN' ? 'dialogue' : end.stage.stageId === 'LETTING_GO' ? 'montage' : 'monologue') &&
            (end.stage.isWild ? ['A', 'B', 'C', 'D'].includes(String(end.stage.wildStyle)) : end.stage.wildStyle === undefined) &&
            end.stage.allowLutieSpeech === (end.stage.stageId === 'PRIVATE_GARDEN' ||
                end.stage.stageId !== 'STILL_WATER' && end.stage.wildStyle !== 'C' && end.stage.tier !== 0) &&
            (end.stage.endingGenre === 'dialogue' || !end.decisions || Array.isArray(end.decisions) && end.decisions.length === 1 && !end.decisions[0].custom) &&
            (end.stage.allowLutieSpeech || ![...end.beats, ...end.stage.fallbackBeats].some(b => b.speaker === 'lutie'))) &&
        end.stage.keySnapshots.every(card => record(card) && typeof card.quote === 'string' &&
            (card.location === undefined || validLocation(card.location)));
}
function validProactiveSlots(value, slice) {
    if (!record(value) || !integer(value.slice, 1) || value.slice > slice)
        return false;
    return ['pre', 'post', 'outing'].every(key => value[key] === undefined || typeof value[key] === 'boolean');
}
function validFinalePolicy(state) {
    const { turn, pendingEnding } = state.run;
    const spec = turn?.finale ?? pendingEnding;
    if (!spec)
        return true;
    if (spec.policyVersion !== 3)
        return spec.endingGenre === undefined;
    const sheet = endingSheet(state);
    if (!sheet || spec.tier !== sheet.tier || spec.endingGenre !== sheet.endingGenre ||
        spec.allowLutieSpeech !== sheet.allowLutieSpeech || spec.wildStyle !== sheet.wildStyle ||
        !spec.location || !sheet.location || !validLocation(spec.location) ||
        spec.location.kind !== sheet.location.kind)
        return false;
    if (sheet.location.kind === 'room' && (spec.location.kind !== 'room' || spec.location.room !== sheet.location.room))
        return false;
    if (sheet.location.kind === 'outing' && (spec.location.kind !== 'outing' || spec.location.dest !== sheet.location.dest))
        return false;
    if (!turn?.finale)
        return true;
    if (!turn.script || turn.finale.visualTheme !== sheet.visualTheme)
        return false;
    const beats = turn.script.beats;
    const choices = beats.at(-1)?.choices ?? [];
    if (twoBeat(sheet) && (choices.length > 2 || turn.script.exitChoice || turn.decisions?.some(d => d.custom) ||
        (turn.decisions?.length ?? 0) !== Number(turn.choice !== null)))
        return false;
    return sheet.allowLutieSpeech || !(beats.some(b => b.speaker === 'lutie') ||
        choices.some(c => c.then?.some(b => b.speaker === 'lutie')) || turn.script.close?.some(b => b.speaker === 'lutie'));
}
function validWaning(run) {
    const { web, turn, review, lastDecay, history, slice, vitals } = run;
    const anchors = run.waningAnchors ?? [], knots = run.knots ?? [];
    const loads = run.unresolvedLoads.filter(l => l.source === 'waning_knot' || l.id === 'waning_knot');
    const frozen = Object.values(web.nodes).filter(n => n.frozenSlice !== undefined);
    if (run.tides?.version !== 3)
        return !frozen.length && !loads.length && !turn?.anchor && !anchors.length &&
            !knots.length && review?.kind !== 'guard' && !history.some(h => h.anchor) && vitals.knotFloat === undefined;
    if (run.tides.lastReview || run.tides.protectedId || run.tides.spent || !Array.isArray(anchors) || !Array.isArray(knots))
        return false;
    if (frozen.some(n => !n.alive || n.isInstinctBase || n.bodyShield !== 0 || !integer(n.frozenSlice, 33) ||
        n.frozenSlice >= 42 || n.frozenSlice !== lastDecay?.slice || n.frozenSlice < slice - 1 || !lastDecay.frozenNodeIds?.includes(n.id)))
        return false;
    if (lastDecay && ![lastDecay.frozenNodeIds, lastDecay.expiredNodeIds, lastDecay.releasedNodeIds, lastDecay.guardedNodeIds,
        lastDecay.awakenedNodeIds].every(ids => strings(ids) && unique(ids) && ids.every(id => Object.hasOwn(web.nodes, id))))
        return false;
    if (review && (review.kind !== 'guard' || !web.nodes[review.nodeId] ||
        !anchors.some(a => a.nodeId === review.nodeId && a.boundSlice < slice) && !lastDecay?.releasedNodeIds?.includes(review.nodeId) ||
        (review.awakened !== undefined && review.awakened !== true) || (review.replied !== undefined && review.replied !== true)))
        return false;
    const same = (a, b) => a.nodeId === b?.nodeId && a.itemId === b.itemId &&
        a.kind === b.kind && a.boundSlice === b.boundSlice && a.indirect === b.indirect;
    function validAnchor(a, at, room, shown) {
        if (!a || !safeId(a.nodeId) || !web.nodes[a.nodeId] || web.nodes[a.nodeId].isInstinctBase ||
            !integer(a.boundSlice, 33) || a.boundSlice !== at || at > slice || !['pool', 'wetdeck', 'office'].includes(room))
            return false;
        if (a.kind === 'concept')
            return !shown && a.itemId === undefined && a.indirect === undefined;
        if (a.kind !== 'item' || !a.itemId || shown !== a.itemId)
            return false;
        const item = oldItem(run, a.itemId);
        const target = item && itemTarget(item);
        return !!target && (a.indirect === undefined ? a.nodeId === target : a.indirect === true &&
            a.nodeId !== target && Object.values(web.edges).some(e => e.ends.includes(target) && e.ends.includes(a.nodeId)));
    }
    for (const row of history) {
        if (row.anchor ? !validAnchor(row.anchor, row.slice, row.room, row.presentedItemId) : row.slice >= 33 && row.presentedItemId)
            return false;
    }
    if (turn?.anchor) {
        if (!validAnchor(turn.anchor, slice, turn.target, turn.presentedItemId) || turn.itemId !== turn.anchor.itemId)
            return false;
        if (lastDecay?.slice === slice ? !history.some(row => same(turn.anchor, row.anchor)) : !web.nodes[turn.anchor.nodeId].alive)
            return false;
    }
    else if (turn?.presentedItemId || turn?.itemId)
        return false;
    if (!unique(anchors.map(a => a.nodeId)) || anchors.some(a => !web.nodes[a.nodeId]?.alive ||
        !history.some(row => same(a, row.anchor))))
        return false;
    if (run.indirectFruitUsed !== undefined && run.indirectFruitUsed !== true)
        return false;
    if (!unique(knots.map(k => k.nodeId)) || knots.filter(k => k.slice < 38).length > 2 || knots.filter(k => k.slice >= 38).length > 1 ||
        (run.waningReliefStacks ?? 0) !== knots.filter(k => k.outcome === 'release').length)
        return false;
    let prior = 32;
    for (const k of knots) {
        if (!safeId(k.nodeId) || !web.nodes[k.nodeId] || web.nodes[k.nodeId].isInstinctBase || typeof k.core !== 'boolean' ||
            !integer(k.slice, 33) || k.slice < prior || k.slice > slice || (k.special !== undefined &&
            (k.special !== true || !k.core || k.slice !== 34 || !history.some(row => row.slice === 33 && row.anchor?.nodeId === k.nodeId))))
            return false;
        if (k.outcome !== undefined && (!['release', 'keep', 'expired'].includes(k.outcome) || !integer(k.resolvedSlice, k.slice) ||
            k.resolvedSlice > slice || (k.outcome === 'release' && web.nodes[k.nodeId].alive) || (k.outcome !== 'expired' &&
            !history.some(row => row.slice === k.resolvedSlice && row.anchor?.nodeId === k.nodeId))))
            return false;
        if (k.outcome === undefined && (k.resolvedSlice !== undefined || !web.nodes[k.nodeId].alive || run.phase === 'summary'))
            return false;
        prior = (k.resolvedSlice ?? 42) + 1;
    }
    const open = knots.find(k => !k.outcome);
    if (!open)
        return !loads.length && vitals.knotFloat === undefined;
    const [load] = loads;
    return loads.length === 1 && load.source === 'waning_knot' && load.id === 'waning_knot' && load.weight === 0 &&
        load.createdSlice === open.slice && load.anchorNodeId === open.nodeId && integer(vitals.knotFloat) &&
        vitals.press === Math.min(vitals.pressCap, vitals.basePress + vitals.knotFloat);
}
const validRemainder = (n) => typeof n === 'number' && n >= -.5 && n < .5;
function validSave(input) {
    if (!record(input) || input.version !== 3 || !record(input.run) || !record(input.profile))
        return false;
    const { run, profile } = input;
    if (run.constitution !== undefined && !knownKey(run.constitution, constitutionFactors))
        return false;
    if (run.nurseryTank !== undefined) {
        const tank = run.nurseryTank;
        if (!validNurseryTank(tank) || deriveConstitution(tank.flow, tank.lumen, tank.version) !== (run.constitution ?? 'balanced'))
            return false;
    }
    const carry = run.tuningRemainders;
    const plan = record(run.turn) && record(run.turn.loadPlan) ? run.turn.loadPlan : undefined;
    if (plan?.sample !== undefined) {
        const sample = plan.sample;
        if (!record(sample) || !record(run.nurseryMemory) || !record(run.nurseryTank) ||
            !record(run.turn) || Number(run.slice) > 14 || !integer(sample.available, 1) || sample.available > 4 ||
            Number(run.nurseryMemory.reserve) > sample.available ||
            (run.turn.target === 'outing' && (!record(run.turn.outing) || run.turn.outing.mode !== 'solo')) ||
            sample.source !== run.nurseryTank.sampleId ||
            (sample.source === 'bay' ? !['pool', 'wetdeck'].includes(String(run.turn.target))
                : sample.source !== 'tide' || !['office', 'support', 'outing'].includes(String(run.turn.target))) ||
            ((run.phase === 'prelude' || run.phase === 'theatre') && sample.available !== run.nurseryMemory.reserve))
            return false;
    }
    if (record(run.nurseryTank) && run.nurseryTank.version === 2) {
        if (!record(carry) || Object.keys(carry).length !== 2 || !validRemainder(carry.hydration) || !validRemainder(carry.stimulus))
            return false;
        if (plan && (!record(plan.tuning) || plan.tuning.flow !== run.nurseryTank.flow ||
            !validRemainder(plan.tuning.remainder) ||
            ((run.phase === 'prelude' || run.phase === 'theatre') && plan.tuning.remainder !== carry.stimulus)))
            return false;
    }
    else if (carry !== undefined || plan?.tuning !== undefined)
        return false;
    if (!integer(run.runIndex, 1) || !integer(run.slice, 1) || !validPersona(run.persona, run.slice) || run.slice > 42 || run.cycle !== cycleOfV3(run.slice) ||
        !phases.includes(String(run.phase)) || (run.phase === 'summary' && run.slice !== 42) ||
        !safeId(run.air) || !Object.hasOwn(AIR, run.air) || !record(run.seasonBrief) ||
        typeof run.seasonBrief.title !== 'string' || typeof run.seasonBrief.summary !== 'string' ||
        !record(run.seasonBrief.modifiers) ||
        !integer(run.inspirationCarried) || run.inspirationCarried > 2 || !integer(run.inspirationBonus) ||
        !integer(run.inspiration) || !integer(run.inspirationSpent) || !integer(run.peakNodes) || typeof run.caseRecalled !== 'boolean' ||
        !validTurn(run.turn, run.phase) || !validWeb(run.web, run.slice) || !record(run.vitals) || !record(run.institute) ||
        !record(run.institute.reports) || !integer(run.institute.supportLevel) || !integer(run.institute.scrutiny) ||
        !record(run.research) || !includesOnly(run.research.eligible, instruments) || !includesOnly(run.research.claimed, instruments))
        return false;
    if ((run.nextSeasonMemo !== undefined && !text(run.nextSeasonMemo)) ||
        (run.directorSeeds !== undefined && (!Array.isArray(run.directorSeeds) || run.directorSeeds.length > 3 || !run.directorSeeds.every(text))) ||
        (run.brewingPool !== undefined && !validPool(run.brewingPool, id => Object.hasOwn(run.web.nodes, id))) ||
        (run.whispersThisSlice !== undefined && (!Array.isArray(run.whispersThisSlice) ||
            !run.whispersThisSlice.every(e => record(e) && typeof e.source === 'string' && whisperSources.has(e.source) && text(e.input) && text(e.reply)))) ||
        (run.proactiveGreetSlice !== undefined && (!integer(run.proactiveGreetSlice, 1) || run.proactiveGreetSlice > run.slice)) ||
        (run.proactiveGreetSlots !== undefined && !validProactiveSlots(run.proactiveGreetSlots, run.slice)) ||
        (run.companionship !== undefined && (!integer(run.companionship, 0) || run.companionship > 100)))
        return false;
    const supply = { cycle: run.cycle, air: run.air,
        inspirationCarried: run.inspirationCarried, inspirationBonus: run.inspirationBonus };
    if (run.inspiration !== Math.max(0, inspirationSupply(supply) - run.inspirationSpent) ||
        (run.cycle >= 7 && run.inspirationCarried !== 0))
        return false;
    if (!['unseen', 'pending', 'completed'].includes(String(run.firstSolo)) ||
        (run.airTransitions !== undefined && !includesOnly(run.airTransitions, Object.keys(AIR))) ||
        !Array.isArray(run.unresolvedLoads) || !unique(run.unresolvedLoads.map(load => load?.id)) ||
        run.unresolvedLoads.filter(load => load?.source === 'incident').length > 1 ||
        !run.unresolvedLoads.every(load => record(load) && safeId(load.id) && /^[a-z_]+(-[a-z]+)?$/.test(load.id) &&
            ['first_solo', 'first_carry', 'thirst', 'overload', 'life_shock', 'incident', 'waning_knot'].includes(String(load.source)) &&
            integer(load.weight, load.source === 'waning_knot' ? 0 : 1) && load.weight <= 16 && (load.source !== 'incident' || load.weight === 8) &&
            integer(load.createdSlice, 1) && load.createdSlice <= Number(run.slice) && text(load.label) && text(load.reliefHint) &&
            (load.anchorNodeId === undefined || safeId(load.anchorNodeId))))
        return false;
    const v = run.vitals;
    const cap = capOf(run.slice);
    if (v.hydCap !== cap || v.pressCap !== cap || !integer(v.hyd) || v.hyd > cap || !integer(v.press) || v.press > cap ||
        !integer(v.basePress) || v.basePress > v.press || typeof v.zeroHydTriggered !== 'boolean' ||
        typeof v.overloadTriggered !== 'boolean')
        return false;
    if (!Array.isArray(run.snapshots) || !run.snapshots.every(validMemory) ||
        !Array.isArray(run.history) || !run.history.every(record) || !Array.isArray(run.items) ||
        !run.items.every(item => record(item) && safeId(item.id) && knownKey(item.room, ROOMS) && strings(item.tags) &&
            (item.source === 'scene' ? item.templateVersion === undefined :
                item.source === undefined ? item.templateVersion === undefined :
                    item.source === 'nursery' ? item.templateVersion === 2 :
                        item.source === 'outing' && item.templateVersion === 2 && item.mode === 'solo' &&
                            knownKey(item.kind, SENSE_GLYPHS) && text(item.name) &&
                            integer(item.slice, DEMO_START_SLICE) && item.slice <= Number(run.slice) && knownKey(item.dest, soloStock) &&
                            soloStock[item.dest].some(t => t.templateId === item.templateId)) &&
            Array.isArray(item.at) && item.at.length === 3 && item.at.every(Number.isFinite)))
        return false;
    if (run.tides !== undefined) {
        const plan = run.tides;
        if (!record(run.web) || !record(run.web.nodes) || !record(plan) || (plan.version !== 2 && plan.version !== 3) || run.slice < 33 || !integer(plan.defense) || !integer(plan.learned) ||
            (plan.spent !== undefined && (plan.spent !== true || plan.protectedId !== undefined)) ||
            (plan.protectedId !== undefined && (!safeId(plan.protectedId) || !Object.hasOwn(run.web.nodes, plan.protectedId))))
            return false;
        const last = plan.lastReview;
        if (last !== undefined && (!record(last) || !integer(last.slice, 33) || last.slice > run.slice ||
            !safeId(last.nodeId) || !Object.hasOwn(run.web.nodes, last.nodeId)))
            return false;
    }
    if (run.lastDecay !== null && (!record(run.lastDecay) || !integer(run.lastDecay.slice, 33) ||
        (run.lastDecay.automatic !== undefined && (run.lastDecay.automatic !== true || !run.lastDecay.blockedId)) ||
        [run.lastDecay.protectedId, run.lastDecay.blockedId].some(id => id !== undefined && !safeId(id)) ||
        run.lastDecay.slice > run.slice || !['hitNodeIds', 'extinguishedNodeIds', 'hitSatelliteIds', 'extinguishedSatelliteIds',
        'brokenEdgeIds', 'resetInstinctIds'].every(key => strings(run.lastDecay[key]))))
        return false;
    const items = run.items, memories = run.snapshots, history = run.history;
    if (run.promises !== undefined && !validPromises(run.promises, memories))
        return false;
    const itemById = (id) => items.find(i => i.id === id);
    if (!unique(items.map(i => i.id)) || !validSceneItems(run) || !validNurseryMemory(run))
        return false;
    if (!history.every(h => h.presentedItemId == null || h.anchor || (safeId(h.presentedItemId) && canCarryItem(itemById(h.presentedItemId), h.room))))
        return false;
    if (record(run.turn) && run.turn.presentedItemId != null && !run.turn.anchor && !canCarryItem(itemById(run.turn.presentedItemId), run.turn.target))
        return false;
    if (run.recognitions !== undefined && (!Array.isArray(run.recognitions) ||
        !run.recognitions.every(r => record(r) && safeId(r.templateId) && safeId(r.itemId) && safeId(r.memoryId) &&
            (r.floorId === undefined || safeId(r.floorId)) && (r.eventId === undefined || safeId(r.eventId)) && recognitionEvidence(input, {
            templateId: r.templateId, itemId: r.itemId, memoryId: r.memoryId, eventId: r.eventId,
        })) ||
        !unique(run.recognitions.map(r => r.templateId))))
        return false;
    if (run.review !== null && (!record(run.review) || run.review.slice !== run.slice ||
        (run.review.added !== undefined && (!integer(run.review.added) || run.review.added > 2)) || !safeId(run.review.nodeId) ||
        !['guard', 'block_lethal', 'repair_body', 'grow_shield'].includes(String(run.review.kind))))
        return false;
    if (run.activeEventCue !== undefined && (!record(run.activeEventCue) || !safeId(run.activeEventCue.eventId) ||
        !knownKey(run.activeEventCue.room, ROOMS) || !['fixed', 'incident'].includes(String(run.activeEventCue.kind)) ||
        !text(run.activeEventCue.teaser)))
        return false;
    if (run.seenIncidentIds !== undefined && (!strings(run.seenIncidentIds) || !unique(run.seenIncidentIds)))
        return false;
    if (run.seenRunEventIds !== undefined && (!strings(run.seenRunEventIds) || !unique(run.seenRunEventIds)))
        return false;
    if (run.lastEventSlice !== undefined && (!record(run.lastEventSlice) ||
        (run.lastEventSlice.fixed !== undefined && (!integer(run.lastEventSlice.fixed, 1) || run.lastEventSlice.fixed > run.slice)) ||
        (run.lastEventSlice.incident !== undefined && (!integer(run.lastEventSlice.incident, 1) || run.lastEventSlice.incident > run.slice))))
        return false;
    if (profile.seenEventIds !== undefined && (!strings(profile.seenEventIds) || !unique(profile.seenEventIds)))
        return false;
    if (!Array.isArray(profile.cabinet) || !profile.cabinet.every(core => record(core) && safeId(core.id) && validName(core.name) &&
        integer(core.runIndex, 1) && typeof core.isWild === 'boolean' && typeof core.isMind === 'boolean' && gene(core.soilGene) &&
        strings(core.parentAnchors) && core.parentAnchors.length >= 2 && core.parentAnchors.length <= 3 && unique(core.parentAnchors) &&
        (core.spectrum === undefined || validSpectrum(core.spectrum)) &&
        record(core.snapshot) && typeof core.snapshot.quote === 'string' &&
        (core.snapshot.location === undefined || validLocation(core.snapshot.location)) && Number.isFinite(core.createdAt)))
        return false;
    const coreIds = profile.cabinet.map(core => core.id);
    if (!unique(coreIds) || !includesOnly(profile.researchFacts, facts) || !record(profile.canonArchive) || !Array.isArray(profile.wildArchive))
        return false;
    for (const id of stages) {
        const entries = profile.canonArchive[id];
        if (!Array.isArray(entries) || !entries.every(entry => validEnd(entry, id) && entry.coreIds.every((core) => coreIds.includes(core))))
            return false;
    }
    if (!profile.wildArchive.every(entry => validEnd(entry, 'UNCLASSIFIED') && entry.coreIds.every((core) => coreIds.includes(core))))
        return false;
    if (!Array.isArray(run.cradle) || run.cradle.length > 3 || !run.cradle.every(slot => record(slot) && coreIds.includes(slot.coreId) &&
        ['submerged', 'ready_to_awaken', 'awakened'].includes(String(slot.status)) && strings(slot.usedAnchors)) ||
        !unique(run.cradle.map(slot => slot.coreId)))
        return false;
    return run.ending === null || (run.phase === 'summary' && validEnd(run.ending));
}
export const serializeGame = (state) => JSON.stringify(state);
// Earlier V3 saves stored colour and photographs beside the engine payload.
function restorePrints(data, run, profile) {
    if (!record(data.folio))
        return;
    const { colours, photos } = data.folio;
    function restorePhoto(card) {
        if (!record(card) || card.location !== undefined || !safeId(card.memoryId) || !record(photos))
            return;
        if (validLocation(photos[card.memoryId]))
            card.location = photos[card.memoryId];
    }
    if (Array.isArray(profile.cabinet))
        for (const core of profile.cabinet) {
            if (!record(core))
                continue;
            if (core.spectrum === undefined && record(colours) && safeId(core.id) && validSpectrum(colours[core.id])) {
                core.spectrum = colours[core.id];
            }
            restorePhoto(core.snapshot);
        }
    const archives = record(profile.canonArchive) ? Object.values(profile.canonArchive) : [];
    for (const collection of [...archives, profile.wildArchive, [run.ending]]) {
        if (!Array.isArray(collection))
            continue;
        for (const end of collection)
            if (record(end) && record(end.stage) && Array.isArray(end.stage.keySnapshots)) {
                end.stage.keySnapshots.forEach(restorePhoto);
            }
    }
}
export function parseGame(json) {
    try {
        if (json) {
            const data = JSON.parse(json);
            if (!record(data) || data.version !== 3 || !record(data.run) || !record(data.profile))
                return null;
            const { run, profile } = data;
            if (run.inspirationCarried === undefined && run.inspirationBonus === undefined &&
                integer(run.slice, 1) && run.cycle === cycleOf(run.slice) && integer(run.inspirationSpent) &&
                integer(run.inspiration) && knownKey(run.air, AIR)) {
                const supply = { cycle: cycleOfV3(run.slice), air: run.air, inspirationCarried: 0, inspirationBonus: 0 };
                Object.assign(run, supply, { inspiration: Math.max(0, inspirationSupply(supply) - run.inspirationSpent) });
            }
            if (typeof run.nextSeasonMemo === 'string' && !run.nextSeasonMemo.trim())
                delete run.nextSeasonMemo;
            if (Array.isArray(run.whispersThisSlice)) {
                for (const entry of run.whispersThisSlice) {
                    if (record(entry) && entry.source === undefined && typeof entry.input === 'string')
                        entry.source = legacyGreetings.get(entry.input) ?? 'player';
                }
            }
            restorePersona(run);
            const legacy = run.unresolvedLoads === undefined && run.firstSolo === undefined;
            if (legacy) {
                run.unresolvedLoads = [];
                const solo = [run.items, run.history].some(list => Array.isArray(list) &&
                    list.some(item => item?.mode === 'solo' || item?.outing?.mode === 'solo'));
                run.firstSolo = solo ? 'pending' : 'unseen';
            }
            restorePrints(data, run, profile);
            const state = { version: 3, run, profile };
            if (!validSave(state) || !validWaning(state.run))
                return null;
            // Capture verified legacy evidence before the next fixed card replaces its cooldown stamp.
            for (const recognition of state.run.recognitions ?? []) {
                if (recognition.eventId)
                    continue;
                const row = state.run.history.find(h => h.id === recognition.memoryId);
                if (!row || row.presentedItemId === recognition.itemId)
                    continue;
                const card = originalCard(recognition.templateId);
                if (!card)
                    continue;
                Object.assign(row, { eventId: card.id, focusedItemId: recognition.itemId });
                Object.assign(recognition, { eventId: card.id });
            }
            if (legacy) {
                run.vitals = rebase(state.run);
                if (run.firstSolo === 'pending' && !run.turn)
                    run.activeEventCue = rollSliceCue(state);
            }
            run.institute = { reports: { 3: null, 5: null, 7: null }, supportLevel: 0, scrutiny: 0 };
            if (record(run.turn) && run.turn.voice === undefined)
                run.turn.voice = sceneVoice(state.run);
            const pending = state.run.pendingEnding;
            if (pending !== undefined && (!record(pending) || !Number.isFinite(pending.createdAt) || pending.createdAt < 0 ||
                (pending.sceneBrief !== undefined && !validSceneBrief(pending.sceneBrief)) || !previewEnding(state, pending.choice)))
                return null;
            const review = state.run.review;
            if (review?.satelliteIds !== undefined && (review.kind !== 'grow_shield' || !strings(review.satelliteIds) ||
                !unique(review.satelliteIds) || review.satelliteIds.length !== review.added || !review.satelliteIds.every(id => {
                const sat = state.run.web.satellites[id];
                return sat?.source === 'review' && sat.attachment.kind === 'star' && sat.attachment.starId === review.nodeId;
            })))
                return null;
            const turn = state.run.turn;
            for (const bud of state.run.web.buds) {
                if (!bud.fruitId || bud.status === 'crystallized')
                    continue;
                const selected = turn?.special?.kind === 'bud' && turn.special.budId === bud.id;
                if ((bud.status === 'reserved') !== selected)
                    return null;
                if (selected && (turn.target !== 'bud_insight' || (turn.script && turn.script.id !== bud.eventId)))
                    return null;
            }
            if (turn?.finale && (state.run.ending || !endingSheet(state)))
                return null;
            if (!validFinalePolicy(state))
                return null;
            // An old save paused inside a retired visit resumes its already-paid room or outing.
            if (state.run.phase === 'theatre' && turn?.script && /^institute-[357]$/.test(turn.script.id)) {
                return { ...state, run: { ...state.run, phase: 'prelude', turn: {
                            voice: turn.voice, target: turn.target, ...(turn.outing && { outing: turn.outing }), ...(turn.itemId && { itemId: turn.itemId }), before: turn.before, beat: 0, choice: null, script: null,
                        } } };
            }
            return state;
        }
    }
    catch {
        // Invalid local JSON starts a fresh prototype run.
    }
    return null;
}
