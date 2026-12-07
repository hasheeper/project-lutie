import { isInstinct, semanticKey, validName } from './concept-graph.ts';
import type { BrewingEntry, GameV3 } from './core-types.ts';
import { validEndingBeats } from './endings.ts';
import { DESTINATIONS, OUTING_MODES } from './outings.ts';
import { BODY_CUES, EXPRESSIONS } from './providers.ts';
import { SOIL_AXES } from './soil.ts';
import { EPS, validPoints } from './spectrum.ts';
import { cycleOfV3, inspirationSupply } from './season-v3.ts';
import { AIR, ROOMS, capOf, cycleOf } from './state.ts';

const phases = ['brief', 'choose', 'prelude', 'theatre', 'settle', 'web_step', 'summary'];
const stages = ['STILL_WATER', 'LETTING_GO', 'PRIVATE_GARDEN', 'NORLENS', 'FOG_SEA', 'REVERSAL'];
const facts = ['dried_out', 'outing_strain', 'cycle_7_decay'];
const instruments = ['soundproof_carrier', 'local_mist_seat', 'ether_tuning_fork'];

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const safeId = (value: unknown): value is string => typeof value === 'string' && !!value &&
  value !== '__proto__' && value !== 'constructor' && value !== 'prototype';
const integer = (value: unknown, min = 0): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= min;
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(safeId);
const unique = (values: readonly string[]) => new Set(values).size === values.length;
export const validBeat = (value: unknown) => record(value) && typeof value.text === 'string' && !!value.text.trim() &&
  ['inner', 'yuma', 'lutie'].includes(String(value.speaker)) && EXPRESSIONS.some(expression => expression === value.expression) &&
  (value.body === undefined || BODY_CUES.some(body=>body === value.body)) &&
  (value.glow === undefined || typeof value.glow === 'string') &&
  (value.pulse === undefined || typeof value.pulse === 'boolean') &&
  (value.glassTouch === undefined || typeof value.glassTouch === 'boolean' || (record(value.glassTouch) &&
    typeof value.glassTouch.active === 'boolean' && (value.glassTouch.press === undefined || Number.isFinite(value.glassTouch.press))));
const includesOnly = (value: unknown, allowed: readonly string[]) => strings(value) && unique(value) && value.every(item => allowed.includes(item));
const gene = (value: unknown) => record(value) &&
  SOIL_AXES.every(axis => typeof value[axis] === 'number' && value[axis] >= 0 && value[axis] <= 1) &&
  Math.abs(SOIL_AXES.reduce((sum, axis) => sum + Number(value[axis]), 0) - 1) <= EPS;

function validWeb(input: unknown): boolean {
  if (!record(input) || !record(input.nodes) || !record(input.edges) || !record(input.satellites) ||
      !record(input.loopCooldowns) || !record(input.loopCooldownDimensions) || !record(input.fruitMaturedAt) ||
      !Array.isArray(input.buds) || !strings(input.completedLoops) || !strings(input.pendingReveal) ||
      !integer(input.nextId, 1)) return false;
  const { nodes, edges, satellites } = input;
  for (const [id, node] of Object.entries(nodes)) {
    if (!safeId(id) || !record(node) || node.id !== id || typeof node.alive !== 'boolean' ||
        node.isInstinctBase !== isInstinct(id) || !validName(node.name) || node.semanticKey !== semanticKey(node.name) ||
        !['seed', 'dynamic', 'fruit'].includes(String(node.role)) || !integer(node.bornSlice) ||
        !validPoints(node.intrinsic) || !integer(node.repeatCount) || !gene(node.soilGene) ||
        !strings(node.parentIds) || !node.parentIds.every(parent => Object.hasOwn(nodes, parent)) ||
        !['pool', 'office', 'support', 'living', 'outing'].includes(String(node.place)) ||
        (node.yumaNote !== undefined && !text(node.yumaNote,240)) ||
        (node.bodyShield !== undefined && !integer(node.bodyShield))) return false;
  }
  if (!['water', 'light', 'touch'].every(id => (nodes[id] as { alive?: boolean } | undefined)?.alive === true)) return false;
  const known = (id: unknown) => safeId(id) && Object.hasOwn(nodes, id);
  const alive = (id: unknown) => known(id) && (nodes[id as string] as { alive: boolean }).alive;
  if (!input.pendingReveal.every(alive)) return false;
  const livePairs = new Set<string>();
  for (const [id, edge] of Object.entries(edges)) {
    if (!safeId(id) || !record(edge) || edge.id !== id || !strings(edge.ends) || edge.ends.length !== 2 ||
        edge.ends[0] >= edge.ends[1] || !edge.ends.every(known) || !['live', 'split', 'broken'].includes(String(edge.status))) return false;
    if (edge.status === 'live') {
      if (!edge.ends.every(alive) || livePairs.has(JSON.stringify(edge.ends))) return false;
      livePairs.add(JSON.stringify(edge.ends));
    }
    if (edge.satelliteId !== undefined) {
      if (!safeId(edge.satelliteId) || !Object.hasOwn(satellites, edge.satelliteId)) return false;
      const satellite = satellites[edge.satelliteId];
      if (!record(satellite) || !record(satellite.attachment) || satellite.attachment.kind !== 'edge' ||
          satellite.attachment.edgeId !== id) return false;
    }
  }
  for (const [id, sat] of Object.entries(satellites)) {
    if (!safeId(id) || !record(sat) || sat.id !== id || !validName(sat.name) || sat.semanticKey !== semanticKey(sat.name) ||
        !validPoints(sat.contribution) || !integer(sat.shield) ||
        !['attached', 'lost', 'promoted'].includes(String(sat.status)) ||
        (sat.status === 'attached' && sat.shield === 0) || !record(sat.attachment)) return false;
    const attachment = sat.attachment;
    if (attachment.kind === 'star') {
      if (!known(attachment.starId) || (sat.status === 'attached' && !alive(attachment.starId))) return false;
    } else {
      if (attachment.kind !== 'edge' || !safeId(attachment.edgeId) || !Object.hasOwn(edges, attachment.edgeId)) return false;
      const edge = edges[attachment.edgeId] as { satelliteId?: string; status: string };
      if (edge.satelliteId !== id || (sat.status === 'attached' && edge.status !== 'live')) return false;
    }
    if (sat.promotedTo !== undefined && !known(sat.promotedTo)) return false;
    if (sat.catalyst !== undefined && (!record(sat.catalyst) || !safeId(sat.catalyst.targetId) ||
        !strings(sat.catalyst.rooms) || !strings(sat.catalyst.itemTags))) return false;
  }
  return input.buds.every(bud => record(bud) && safeId(bud.id) && safeId(bud.loopKey) && safeId(bud.eventId) &&
    strings(bud.parentIds) && bud.parentIds.every(known) && gene(bud.soilGene) &&
    ['pool', 'office', 'support', 'living', 'outing'].includes(String(bud.place)) &&
    ['pending', 'reserved', 'crystallized'].includes(String(bud.status)) &&
    record(bud.concept) && validName(bud.concept.name) && validPoints(bud.concept.points) && validName(bud.theme)) &&
    input.buds.filter(bud => bud.status !== 'crystallized').length <= 2;
}


const knownKey = (value: unknown, keys: object) => safeId(value) && Object.hasOwn(keys, value);

function validOuting(outing: unknown): boolean {
  return record(outing) && knownKey(outing.dest, DESTINATIONS) && knownKey(outing.mode, OUTING_MODES);
}

function validLocation(location: unknown) {
  return record(location) && (location.kind === 'window' ||
    (location.kind === 'room' && location.room !== 'pool' && knownKey(location.room, ROOMS)) ||
    (location.kind === 'outing' && knownKey(location.dest, DESTINATIONS)));
}

function validSpectrum(value: unknown) {
  return record(value) && ['p', 'k', 'm', 'empty'].every(key =>
    typeof value[key] === 'number' && value[key] >= 0 && value[key] <= 1 + EPS) &&
    Math.abs(Number(value.p) + Number(value.k) + Number(value.m) + Number(value.empty) - 1) <= EPS;
}

function validMemory(memory: unknown): boolean {
  if (!record(memory) || !safeId(memory.id) || !safeId(memory.nodeId) ||
      !integer(memory.slice, 1) || typeof memory.quote !== 'string' || !strings(memory.anchorKeys) ||
      (memory.outing !== undefined && !validOuting(memory.outing))) return false;
  const { location, replay } = memory;
  if (location !== undefined && !validLocation(location)) return false;
  return replay === undefined || (record(replay) && safeId(replay.sceneId) && typeof replay.where === 'string' &&
    record(replay.choice) && integer(replay.choice.index) && typeof replay.choice.label === 'string' &&
    Array.isArray(replay.beats) && replay.beats.length > 0 &&
    replay.beats.every(beat => validBeat(beat) && beat.choices === undefined));
}

const text = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max;
export const validJournal = (v: unknown) => record(v) &&
  (typeof v.entry === 'string' || (Array.isArray(v.entry) && v.entry.every(s => typeof s === 'string')));
export function validScript(script: unknown): boolean {
  if (!record(script) || !safeId(script.id) || typeof script.where !== 'string' ||
      !Array.isArray(script.beats) || script.beats.length !== 3 || !script.beats.every(validBeat) ||
      script.beats.slice(0,2).some(b=>b.choices !== undefined) ||
      (script.close !== undefined && (!Array.isArray(script.close) || !script.close.every(b=>validBeat(b) && b.choices === undefined))) ||
      (script.journal !== undefined && !validJournal(script.journal))) return false;
  const choices = script.beats[2].choices;
  return Array.isArray(choices) && choices.length > 0 && choices.every(c => record(c) &&
    typeof c.label === 'string' && typeof c.hint === 'string' && safeId(c.nodeId) &&
    (c.tendency === undefined || ['gentle','guide','bold'].includes(String(c.tendency))) &&
    (c.then === undefined || (Array.isArray(c.then) && c.then.every(b=>validBeat(b) && b.choices === undefined))) &&
    (c.snapshotQuote === undefined || typeof c.snapshotQuote === 'string') &&
    (c.hyd === undefined || Number.isFinite(c.hyd)) && (c.press === undefined || Number.isFinite(c.press)) &&
    (c.effects === undefined || (Array.isArray(c.effects) && c.effects.every(e => record(e) && typeof e.kind === 'string'))));
}
export function validPool(pool: unknown, known: (id: string) => boolean): pool is BrewingEntry[] {
  return Array.isArray(pool) && pool.length <= 5 && pool.every(e => record(e) && safeId(e.id) &&
    strings(e.nodeIds) && unique(e.nodeIds) && e.nodeIds.length >= 2 && e.nodeIds.every(known) &&
    text(e.note,240)) && unique(pool.map(e => e.id));
}
function validTurn(turn: unknown, phase: unknown): boolean {
  if (phase === 'brief' || phase === 'choose' || phase === 'summary') return turn === null;
  if (!record(turn) || !safeId(turn.target) || !integer(turn.beat) || !record(turn.before) ||
      ![...Object.keys(ROOMS), 'outing', 'bud_insight', 'core_reunion'].includes(turn.target)) return false;
  if (turn.target === 'outing' && !validOuting(turn.outing)) return false;
  if (turn.target === 'bud_insight' && (!record(turn.special) || turn.special.kind !== 'bud' || !safeId(turn.special.budId))) return false;
  if (turn.target === 'core_reunion' && (!record(turn.special) || turn.special.kind !== 'reunion' || !safeId(turn.special.coreId))) return false;
  if (phase === 'prelude') return turn.script === null && turn.choice === null && turn.beat === 0;
  if ((turn.externalScript !== undefined && typeof turn.externalScript !== 'boolean') ||
      (turn.growthQuota !== undefined && (!record(turn.growthQuota) || !integer(turn.growthQuota.added) ||
        turn.growthQuota.added > 2 || typeof turn.growthQuota.promoted !== 'boolean'))) return false;
  const script = turn.script;
  if (!record(script) || !validScript(script) || !Array.isArray(script.beats)) return false;
  const choices = script.beats[2].choices;
  if (turn.choice === null) return phase === 'theatre' && turn.beat <= 2;
  if (!integer(turn.choice) || turn.choice >= choices.length) return false;
  const picked = choices[turn.choice];
  return Array.isArray(picked.then) && Array.isArray(script.close) && validJournal(script.journal) &&
    Array.isArray(picked.effects) && typeof picked.snapshotQuote === 'string' &&
    turn.beat < 3 + picked.then.length + script.close.length;
}

function validEnd(end: unknown, stageId?: string): boolean {
  return record(end) && integer(end.runIndex, 1) && Number.isFinite(end.completedAt) && strings(end.coreIds) &&
    record(end.stage) && typeof end.stage.stageId === 'string' &&
    [...stages, 'UNCLASSIFIED'].includes(end.stage.stageId) && (!stageId || end.stage.stageId === stageId) &&
    end.stage.isWild === (end.stage.stageId === 'UNCLASSIFIED') && typeof end.stage.title === 'string' &&
    typeof end.stage.visualTheme === 'string' && typeof end.stage.toneGuardrail === 'string' &&
    validEndingBeats(end.stage.fallbackBeats) && validEndingBeats(end.beats) &&
    Array.isArray(end.stage.keySnapshots) && end.stage.keySnapshots.length === 3 &&
    end.stage.keySnapshots.every(card => record(card) && typeof card.quote === 'string' &&
      (card.location === undefined || validLocation(card.location)));
}

function validSave(input: unknown): input is GameV3 {
  if (!record(input) || input.version !== 3 || !record(input.run) || !record(input.profile)) return false;
  const { run, profile } = input;
  if (!integer(run.runIndex, 1) || !integer(run.slice, 1) || run.slice > 42 || run.cycle !== cycleOfV3(run.slice) ||
      !phases.includes(String(run.phase)) || (run.phase === 'summary' && run.slice !== 42) ||
      !safeId(run.air) || !Object.hasOwn(AIR, run.air) || !record(run.seasonBrief) ||
      typeof run.seasonBrief.title !== 'string' || typeof run.seasonBrief.summary !== 'string' ||
      !record(run.seasonBrief.modifiers) ||
      !integer(run.inspirationCarried) || run.inspirationCarried > 2 || !integer(run.inspirationBonus) || run.inspirationBonus > 1 ||
      !integer(run.inspiration) || !integer(run.inspirationSpent) || !integer(run.peakNodes) || typeof run.caseRecalled !== 'boolean' ||
      !validTurn(run.turn, run.phase) || !validWeb(run.web) || !record(run.vitals) || !record(run.institute) ||
      !record(run.institute.reports) || !integer(run.institute.supportLevel) || !integer(run.institute.scrutiny) ||
      !record(run.research) || !includesOnly(run.research.eligible, instruments) || !includesOnly(run.research.claimed, instruments)) return false;
  if ((run.nextSeasonMemo !== undefined && (typeof run.nextSeasonMemo !== 'string' || run.nextSeasonMemo.length > 100)) ||
      (run.brewingPool !== undefined && !validPool(run.brewingPool,id => Object.hasOwn((run.web as GameV3['run']['web']).nodes,id))) ||
      (run.whispersThisSlice !== undefined && (!Array.isArray(run.whispersThisSlice) ||
        !run.whispersThisSlice.every(e => record(e) && text(e.input,112) && text(e.reply,1000))))) return false;
  const supply = { cycle: run.cycle, air: run.air as keyof typeof AIR,
    inspirationCarried: run.inspirationCarried, inspirationBonus: run.inspirationBonus };
  if (run.inspiration !== Math.max(0, inspirationSupply(supply) - run.inspirationSpent) ||
      (run.cycle >= 7 && (run.inspirationCarried !== 0 || run.inspirationBonus !== 0))) return false;
  const v = run.vitals;
  const cap = capOf(run.slice);
  if (v.hydCap !== cap || v.pressCap !== cap || !integer(v.hyd) || v.hyd > cap || !integer(v.press) || v.press > cap ||
      !integer(v.basePress) || v.basePress > v.press || typeof v.zeroHydTriggered !== 'boolean' ||
      typeof v.overloadTriggered !== 'boolean') return false;
  if (!Array.isArray(run.snapshots) || !run.snapshots.every(validMemory) ||
      !Array.isArray(run.history) || !run.history.every(record) || !Array.isArray(run.items) ||
      !run.items.every(item => record(item) && safeId(item.id) && typeof item.room === 'string' && strings(item.tags) &&
        Array.isArray(item.at) && item.at.length === 3 && item.at.every(Number.isFinite))) return false;
  if (run.lastDecay !== null && (!record(run.lastDecay) || !integer(run.lastDecay.slice, 33) ||
      run.lastDecay.slice > run.slice || !['hitNodeIds', 'extinguishedNodeIds', 'hitSatelliteIds', 'extinguishedSatelliteIds',
        'brokenEdgeIds', 'resetInstinctIds'].every(key => strings((run.lastDecay as Record<string, unknown>)[key])))) return false;
  if (run.review !== null && (!record(run.review) || run.review.slice !== run.slice ||
      (run.review.added !== undefined && (!integer(run.review.added) || run.review.added > 2)) || !safeId(run.review.nodeId) ||
      !['block_lethal', 'repair_body', 'grow_shield'].includes(String(run.review.kind)))) return false;
  if (!Array.isArray(profile.cabinet) || !profile.cabinet.every(core => record(core) && safeId(core.id) && validName(core.name) &&
    integer(core.runIndex, 1) && typeof core.isWild === 'boolean' && typeof core.isMind === 'boolean' && gene(core.soilGene) &&
    strings(core.parentAnchors) && core.parentAnchors.length >= 2 && core.parentAnchors.length <= 3 && unique(core.parentAnchors) &&
    (core.spectrum === undefined || validSpectrum(core.spectrum)) &&
    record(core.snapshot) && typeof core.snapshot.quote === 'string' &&
    (core.snapshot.location === undefined || validLocation(core.snapshot.location)) && Number.isFinite(core.createdAt))) return false;
  const coreIds = profile.cabinet.map(core => core.id);
  if (!unique(coreIds) || !includesOnly(profile.researchFacts, facts) || !record(profile.canonArchive) || !Array.isArray(profile.wildArchive)) return false;
  for (const id of stages) {
    const entries = profile.canonArchive[id];
    if (!Array.isArray(entries) || !entries.every(entry => validEnd(entry, id) && entry.coreIds.every((core: string) => coreIds.includes(core)))) return false;
  }
  if (!profile.wildArchive.every(entry => validEnd(entry, 'UNCLASSIFIED') && entry.coreIds.every((core: string) => coreIds.includes(core)))) return false;
  if (!Array.isArray(run.cradle) || run.cradle.length > 3 || !run.cradle.every(slot => record(slot) && coreIds.includes(slot.coreId) &&
    ['submerged', 'ready_to_awaken', 'awakened'].includes(String(slot.status)) && strings(slot.usedAnchors))) return false;
  return run.ending === null || (run.phase === 'summary' && validEnd(run.ending));
}

export const serializeGame = (state: GameV3) => JSON.stringify(state);

// Earlier V3 saves stored colour and photographs beside the engine payload.
function restorePrints(data: Record<string, unknown>, run: Record<string, unknown>, profile: Record<string, unknown>) {
  if (!record(data.folio)) return;
  const { colours, photos } = data.folio;
  function restorePhoto(card: unknown) {
    if (!record(card) || card.location !== undefined || !safeId(card.memoryId) || !record(photos)) return;
    if (validLocation(photos[card.memoryId])) card.location = photos[card.memoryId];
  }
  if (Array.isArray(profile.cabinet)) for (const core of profile.cabinet) {
    if (!record(core)) continue;
    if (core.spectrum === undefined && record(colours) && safeId(core.id) && validSpectrum(colours[core.id])) {
      core.spectrum = colours[core.id];
    }
    restorePhoto(core.snapshot);
  }
  const archives = record(profile.canonArchive) ? Object.values(profile.canonArchive) : [];
  for (const collection of [...archives, profile.wildArchive, [run.ending]]) {
    if (!Array.isArray(collection)) continue;
    for (const end of collection) if (record(end) && record(end.stage) && Array.isArray(end.stage.keySnapshots)) {
      end.stage.keySnapshots.forEach(restorePhoto);
    }
  }
}

export function parseGame(json: string | null): GameV3 | null {
  try {
    if (json) {
      const data: unknown = JSON.parse(json);
      if (!record(data) || data.version !== 3 || !record(data.run) || !record(data.profile)) return null;
      const { run, profile } = data;
      if (run.inspirationCarried === undefined && run.inspirationBonus === undefined &&
          integer(run.slice, 1) && run.cycle === cycleOf(run.slice) && integer(run.inspirationSpent) &&
          integer(run.inspiration) && knownKey(run.air, AIR)) {
        const supply = { cycle: cycleOfV3(run.slice), air: run.air as keyof typeof AIR, inspirationCarried: 0, inspirationBonus: 0 };
        Object.assign(run, supply, { inspiration: Math.max(0, inspirationSupply(supply) - run.inspirationSpent) });
      }
      restorePrints(data, run, profile);
      const state = { version: 3, run, profile };
      if (validSave(state)) return state;
    }
  } catch {
    // Invalid local JSON starts a fresh prototype run.
  }
  return null;
}
