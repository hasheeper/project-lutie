import { ASSOCIATIONS, LINKS, NODES } from './catalog.ts';
import type { Companion, Concept, Edge, Id, NurseryConfig, Place, Points, Satellite, SceneDecision, SoilGene, Star, WebV3 } from './core-types.ts';
import { inheritSoil, seedSoil, SOIL_AXES } from './soil.ts';
import { AXES, clampPoints, EPS, isMind, reinforcementOf, scalePoints, spectrumOf, sumPoints, totalPoints, validPoints } from './spectrum.ts';

export const isInstinct = (id: Id) => id === 'water' || id === 'light' || id === 'touch';
export const INSTINCT_POINTS: Points = Object.freeze({ p: 30, k: 0, m: 0 });
export const compareId = (a: Id, b: Id) => a < b ? -1 : a > b ? 1 : 0;
export const edgeKey = (a: Id, b: Id) => JSON.stringify([a, b].sort(compareId));
// Keep dormant stars and lines on the board, excluding them from cognition and growth.
export const activeStar = (node?: Star) => !!node?.alive && node.frozenSlice === undefined;
export const liveStar = (web: WebV3, id: Id) => Object.hasOwn(web.nodes, id) && activeStar(web.nodes[id]) ? web.nodes[id] : undefined;
export const liveStars = (web: WebV3) => Object.values(web.nodes).filter(activeStar);
export const activeEdge = (web: WebV3, edge: Edge) => edge.status === 'live' && edge.ends.every(id => liveStar(web, id));
export const liveEdges = (web: WebV3) => Object.values(web.edges).filter(edge => activeEdge(web, edge));
export function activeSatellite(web: WebV3, sat: Satellite) {
  if (sat.status !== 'attached') return false;
  const at = sat.attachment;
  if (at.kind === 'star') return !!liveStar(web, at.starId);
  const edge = web.edges[at.edgeId];
  return !!edge && activeEdge(web, edge);
}

export function realCompanion(web: WebV3, sat: Satellite) {
  if (sat.source === 'review' || sat.source === 'old_dream') return false;
  if (sat.attachment.kind !== 'star' || sat.source !== 'emergence' || sat.evidenceTurn) return true;
  const prefix = web.nodes[sat.attachment.starId].name.slice(0, 110);
  return !['的第一眼','的余响','的另一面'].some(suffix => sat.name === prefix + suffix);
}

const catalog = new Map<string, typeof NODES[number]>(NODES.map(node => [node.id, node]));
const starterIds = ['water', 'light', 'touch', 'pain', 'glass', 'name'];
const synonyms = new Map([['热乎', '温度'], ['温度的', '温度'], ['水的温度', '温度']]);
export function semanticKey(name: string) {
  const key = name.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');
  return synonyms.get(key) ?? key;
}

export const validName = (name: unknown): name is string =>
  typeof name === 'string' && !!semanticKey(name);

// Keep old semantic keys and replay text intact on disk. Normalize only at
// display and lookup boundaries, including cores carried into a later run.
const renamed = new Map([['我是谁', '自我'], ['鼓点', '声音']]);
export const currentName = (word: string) => renamed.get(word) ?? word;

export function findConcept(web: WebV3, name: string) {
  const key = semanticKey(name);
  const nodes = Object.values(web.nodes);
  const exact = nodes.find(node => node.semanticKey === key);
  if (exact) return exact;
  const label = currentName(key);
  return nodes.find(node => currentName(node.semanticKey) === label);
}

export function starMetrics(web: WebV3, id: Id) {
  const node = web.nodes[id];
  const satellites: Satellite[] = [];
  let points = node.intrinsic;
  let ordinary = 0;
  let connections = 0;
  if (node.alive) for (const sat of Object.values(web.satellites)) {
    if (sat.status !== 'attached') continue;
    if (sat.attachment.kind === 'star') {
      if (sat.attachment.starId !== id) continue;
      ordinary++;
    } else {
      const edge = web.edges[sat.attachment.edgeId];
      if (!edge || !activeEdge(web, edge) || !edge.ends.includes(id)) continue;
      connections++;
    }
    satellites.push(sat);
    points = sumPoints(points, sat.contribution);
  }
  const spectrum = spectrumOf(points);
  return {
    points, spectrum, satellites, isMind: isMind(spectrum),
    reinforcement: reinforcementOf(spectrum, ordinary, connections, node.repeatCount),
  };
}

export function newWeb(nursery?: NurseryConfig): WebV3 {
  let web: WebV3 = {
    nodes: {}, satellites: {}, edges: {}, buds: [], loopCooldowns: {}, loopCooldownDimensions: {},
    completedLoops: [], fruitMaturedAt: {}, pendingReveal: [], nextId: 1,
  };
  for (const id of starterIds) web = lightSeed(web, id, 0, 'pool');
  for (const [a, b] of LINKS) {
    if (liveStar(web, a) && liveStar(web, b)) web = connect(web, a, b);
  }
  if (nursery?.soilBias) {
    const nodes = Object.fromEntries(Object.entries(web.nodes).map(([id, star]) => {
      const gene = { ...star.soilGene };
      for (const axis of SOIL_AXES) {
        const bias = nursery.soilBias?.[axis];
        if (typeof bias === 'number' && Number.isFinite(bias)) gene[axis] = Math.max(0, gene[axis] + bias);
      }
      const sum = SOIL_AXES.reduce((total, axis) => total + gene[axis], 0);
      if (!sum || !Number.isFinite(sum)) return [id, star];
      for (const axis of SOIL_AXES) gene[axis] /= sum;
      return [id, { ...star, soilGene: gene }];
    }));
    web = { ...web, nodes };
  }
  for (const satellite of nursery?.bonusSatellites ?? []) {
    // Only pre-conscious memories belong in the nursery.
    if (satellite?.points?.m === 0) web = addSatellite(web, satellite.hostId, satellite, 'event');
  }
  return { ...web, pendingReveal: [] };
}

export function lightSeed(web: WebV3, id: Id, slice: number, place: Place): WebV3 {
  const entry = catalog.get(id);
  if (!entry || entry.tier === 'mind' || Object.hasOwn(web.nodes, id) || findConcept(web, entry.zh)) return web;
  const intrinsic = id === 'pudding' ? { p: 10, k: 20, m: 0 }
    : entry.tier === 'knowledge' ? { p: 0, k: 30, m: 0 } : INSTINCT_POINTS;
  const node: Star = {
    id, name: entry.zh, semanticKey: semanticKey(entry.zh), alive: true, bornSlice: slice, role: 'seed',
    isInstinctBase: isInstinct(id), intrinsic, repeatCount: 0, soilGene: seedSoil(id, place), place, parentIds: [],
  };
  return insertStar(web, node);
}

function insertStar(web: WebV3, node: Star): WebV3 {
  return { ...web, nodes: { ...web.nodes, [node.id]: node }, pendingReveal: [...web.pendingReveal, node.id] };
}

export function reinforce(web: WebV3, id: Id, count = 1): WebV3 {
  const node = liveStar(web, id);
  return node ? { ...web, nodes: { ...web.nodes, [id]: { ...node, repeatCount: node.repeatCount + count } } } : web;
}

// A decision belongs to the turn it starts. The guard and the replay inspector
// must point at the same performed line, never at a choice the player skipped.
export function companionLine(name: string, beats: readonly {text:string}[], decisions: readonly SceneDecision[] | undefined, turn: number) {
  const key = semanticKey(name);
  const choice = decisions?.[turn-2];
  const start = (choice?.afterBeat ?? -1) + 1;
  const end = (decisions?.[turn-1]?.afterBeat ?? beats.length-1) + 1;
  for (let i = start; i < end; i++) {
    const text = beats[i]?.text;
    if (text && semanticKey(text).includes(key)) return text;
  }
  if (choice && semanticKey(choice.label).includes(key)) return choice.label;
}

export function addSatellite(web: WebV3, starId: Id, concept: Companion, source: Satellite['source'],
  catalyst?: Satellite['catalyst']): WebV3 {
  if (!liveStar(web, starId) || !validName(concept.name) || !validPoints(concept.points)) return web;
  const semantic = semanticKey(concept.name);
  if (source !== 'review' && source !== 'old_dream' && Object.values(web.satellites).some(sat =>
    sat.status === 'attached' && sat.attachment.kind === 'star' && sat.attachment.starId === starId && sat.semanticKey === semantic
  )) return web;
  const id = 'sat-' + web.nextId;
  const contribution = clampPoints(concept.points, 10, 15);
  const sat: Satellite = {
    id, name: concept.name.trim(), semanticKey: semantic, attachment: { kind: 'star', starId },
    contribution, source, status: 'attached', shield: totalPoints(contribution) >= 13 - EPS ? 2 : 1,
    ...(concept.originSlice && { originSlice: concept.originSlice }),
    ...(concept.evidenceTurn && { evidenceTurn: concept.evidenceTurn }),
    ...(catalyst ? { catalyst } : {}),
  };
  return { ...web, nextId: web.nextId + 1, satellites: { ...web.satellites, [id]: sat } };
}

export type LinkBridge = Readonly<{ zh: string; en?: string }>;

export function nodeWord(value: unknown): string | undefined {
  if (!validName(value)) return;
  const word = value.trim().replace(/[。.!！]+$/u, '').trim();
  if (!validName(word) || [...word].length > 16 || /[。！？!?；;<>\n]/u.test(word) || /[,，、].*[,，、]/u.test(word) || (word.length > 9 && /[，,]/u.test(word))) return;
  return word;
}

export function occupied(web: WebV3, a: Id, b: Id) {
  return Object.values(web.edges).find(edge => (edge.status === 'live' || edge.status === 'pending') &&
    edgeKey(...edge.ends) === edgeKey(a, b));
}

export const PENDING_LINK_LIMIT = 4;

export function reserveLink(web: WebV3, a: Id, b: Id, slice: number): WebV3 {
  if (a === b || !liveStar(web,a) || !liveStar(web,b) || occupied(web,a,b)) return web;
  if (Object.values(web.edges).filter(edge => edge.status === 'pending').length >= PENDING_LINK_LIMIT) return web;
  const id = 'edge-' + web.nextId;
  const edge: Edge = { id, ends: [a,b].sort(compareId) as [Id, Id], status:'pending', createdSlice:slice };
  return {...web, nextId:web.nextId + 1, edges:{...web.edges,[id]:edge}};
}

export function validRatio(input: unknown): input is Points {
  return !!input && typeof input === 'object' && AXES.every(axis => {
    const value = (input as Points)[axis];
    return Number.isFinite(value) && value >= 0;
  });
}

// Largest remainders, with ties resolved in P/K/M order. Scaling first also supports subnormal ratios.
export function linkPoints(web: WebV3, a: Id, b: Id, ratio?: Points): Points {
  const sources = ratio && AXES.some(k => ratio[k] > 0) ? [ratio] : [starMetrics(web,a).points,starMetrics(web,b).points];
  const max = Math.max(...sources.flatMap(points=>AXES.map(k=>points[k])));
  if (!max) return {p:16,k:0,m:0};
  const scaled = AXES.map(k => sources.reduce((n,points)=>n + points[k]/max,0));
  const sum = scaled.reduce((n,v) => n+v,0);
  const shares = scaled.map(v => v / sum * 16);
  const counts = shares.map(Math.floor);
  const order = [0,1,2].sort((i,j) => (shares[j]-counts[j]) - (shares[i]-counts[i]));
  const left = 16 - counts.reduce((n,v) => n+v,0);
  for (const i of order.slice(0,left)) counts[i]++;
  return {p:counts[0],k:counts[1],m:counts[2]};
}

export function narrativeLink(web: WebV3, a: Id, b: Id, label: string, slice: number, ratio?: Points): WebV3 {
  const zh = nodeWord(label);
  if (!zh || !liveStar(web,a) || !liveStar(web,b) || (ratio !== undefined && !validRatio(ratio))) return web;
  return connect(web,a,b,{zh},{source:'link',points:linkPoints(web,a,b,ratio)},slice,true);
}

export function connect(web: WebV3, a: Id, b: Id, bridge?: LinkBridge,
  companion?: Readonly<{ points: Points; source: 'link' | 'distillation' }>, bornSlice?: number, narrative = false): WebV3 {
  const ends = [a, b].sort(compareId) as [Id, Id];
  const existing = occupied(web,a,b);
  if (a === b || !liveStar(web,a) || !liveStar(web,b) || (existing && !(narrative && existing.status === 'pending'))) return web;
  const id = existing?.id ?? 'edge-' + web.nextId;
  const nextId = web.nextId + (existing ? 0 : 1);
  const edge: Edge = {
    id, ends, status: 'live',
    ...(narrative && {createdSlice:existing?.createdSlice ?? bornSlice}),
    ...(existing?.status === 'pending' && {confirmedFromPending:true}),
    ...(bornSlice !== undefined && { bornSlice }),
  };
  const text = bridge ? { bridgeZh: bridge.zh, ...(bridge.en ? { bridgeEn: bridge.en } : {}) } : {};
  if (!companion) return { ...web, nextId: web.nextId + 1, edges: { ...web.edges, [id]: { ...edge, ...text } } };
  const satelliteId = 'sat-' + nextId;
  const name = bridge?.zh ?? '同一束光';
  const sat: Satellite = {
    id: satelliteId, name, semanticKey: semanticKey(name), attachment: { kind: 'edge', edgeId: id },
    contribution: companion.points, source: companion.source, status: 'attached',
    shield: totalPoints(companion.points) >= 23 - EPS ? 3 : 2,
  };
  return {
    ...web, nextId: nextId + 1,
    edges: { ...web.edges, [id]: { ...edge, ...text, satelliteId } },
    satellites: { ...web.satellites, [satelliteId]: sat },
  };
}

export function playerLink(web: WebV3, from: Id, to: Id, bridge?: LinkBridge, bornSlice?: number): WebV3 {
  const a = liveStar(web, from), b = liveStar(web, to);
  if (!a || !b) return web;
  const associated = ASSOCIATIONS.find(entry => entry.pair.includes(from) && entry.pair.includes(to))?.bridge[0];
  const text = bridge && validName(bridge.zh)
    ? { zh: bridge.zh.trim(), ...(validName(bridge.en) ? { en: bridge.en.trim() } : {}) }
    : { zh: associated?.[1] ?? currentName(a.name) + '与' + currentName(b.name), ...(associated ? { en: associated[0] } : {}) };
  const points = clampPoints(sumPoints(starMetrics(web, from).points, starMetrics(web, to).points), 16, 16);
  return connect(web, from, to, text, { source: 'link', points }, bornSlice);
}

export function birthStar(web: WebV3, concept: Concept, place: Place, parentIds: readonly Id[], slice: number,
  runIndex: number, options: { id?: Id; soilGene?: SoilGene; role?: Star['role']; companions?: readonly Companion[] } = {}): WebV3 {
  if (!validName(concept.name) || !validPoints(concept.points) || findConcept(web, concept.name)) return web;
  const id = options.id ?? 'run-' + runIndex + '-star-' + web.nextId;
  if (Object.hasOwn(web.nodes, id)) return web;
  const parents = [...new Set(parentIds)].filter(parent => Object.hasOwn(web.nodes, parent));
  const intrinsic = clampPoints(concept.points, 25, 40);
  const node: Star = {
    id, name: concept.name.trim(), semanticKey: semanticKey(concept.name), alive: true, bornSlice: slice,
    role: options.role ?? 'dynamic', isInstinctBase: false,
    intrinsic, repeatCount: 0, parentIds: parents, place,
    soilGene: options.soilGene ? { ...options.soilGene } : inheritSoil(place, parents.map(parent => web.nodes[parent])),
  };
  let next = insertStar({ ...web, nextId: web.nextId + 1 }, node);
  for (const companion of options.companions ?? []) {
    if (companion) next = addSatellite(next, id, { originSlice: slice, ...companion }, 'emergence');
  }
  return next;
}

export function promoteSatellite(web: WebV3, satelliteId: Id, concept: Concept, place: Place,
  slice: number, runIndex: number, fixedId?: Id, bridgeZh?: string, companions?: readonly Concept[]): WebV3 {
  const sat = Object.hasOwn(web.satellites, satelliteId) ? web.satellites[satelliteId] : undefined;
  if (!sat || sat.status !== 'attached' || !validName(concept.name) || !validPoints(concept.points)) return web;
  const edge = sat.attachment.kind === 'edge' ? web.edges[sat.attachment.edgeId] : undefined;
  if (sat.attachment.kind === 'edge' && edge?.status !== 'live') return web;
  const parents = sat.attachment.kind === 'star' ? [sat.attachment.starId] : edge!.ends;
  if (parents.some(id => !liveStar(web, id))) return web;
  const literal = (name: string) => semanticKey(name).replace(/[的了]/gu,'');
  const existing = findConcept(web, concept.name) ?? liveStars(web).find(node => literal(node.name) === literal(concept.name));
  if (existing) return existing.alive ? reinforce(web, existing.id) : web;
  const nodeId = fixedId ?? 'run-' + runIndex + '-star-' + web.nextId;
  let next = birthStar(web, concept, place, parents, slice, runIndex, {
    id: nodeId, role: fixedId ? 'seed' : 'dynamic', companions,
    ...(fixedId && { soilGene: seedSoil(fixedId, place) }),
  });
  if (next === web) return web;
  next = { ...next, satellites: { ...next.satellites, [sat.id]: { ...sat, status: 'promoted', promotedTo: nodeId } } };
  if (edge) next = { ...next, edges: { ...next.edges, [edge.id]: { ...edge, status: 'split' } } };
  const points = scalePoints(sat.contribution, edge ? .45 : .9);
  for (const parent of parents) next = connect(next, parent, nodeId, { zh: validName(bridgeZh) ? bridgeZh.trim() : '由此想起' }, { points, source: 'distillation' }, slice);
  return next;
}
