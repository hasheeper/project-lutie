import { NODES } from './catalog.ts';
import { compareId, currentName, starMetrics } from './concept-graph.ts';
import { itemTarget } from './outings.ts';
import type { Action, DecayReport, Id, Knot, RunV3, SceneDecision, SceneSettlement, WaningAnchor, WebV3 } from './core-types.ts';
import type { Rescue } from './decay-v3.ts';

export type KnotAction = 'keep' | 'release';
export type KnotStage = 'probe' | 'commit';
export const knotLabels = { keep:'挽留，把这个念头留在身边', release:'释怀，让这个念头随潮水离开' };
export const currentKnot = (run: RunV3) => run.knots?.find(k=>!k.outcome);
export function decisionKnot(decision: Pick<SceneDecision, 'custom' | 'label' | 'knot' | 'knotStage'>): KnotAction | undefined {
  if (decision.custom || decision.knotStage === 'probe') return undefined;
  if (decision.knot === 'keep' || decision.knot === 'release') return decision.knot;
  if (decision.label === knotLabels.keep) return 'keep';
  if (decision.label === knotLabels.release) return 'release';
  return undefined;
}
export function decisionKnotProbe(decision: Pick<SceneDecision, 'custom' | 'knot' | 'knotStage'>): KnotAction | undefined {
  if (decision.custom || decision.knotStage !== 'probe') return undefined;
  return decision.knot === 'keep' || decision.knot === 'release' ? decision.knot : undefined;
}
export function choiceKnot(choice?: { id?: string; label?: string; knot?: KnotAction } | null): KnotAction | undefined {
  if (!choice) return undefined;
  if (choice.knot === 'keep' || choice.knot === 'release') return choice.knot;
  if (choice.id === 'knot-keep' || choice.id === 'knot-probe-keep' || choice.label === knotLabels.keep) return 'keep';
  if (choice.id === 'knot-release' || choice.id === 'knot-probe-release' || choice.label === knotLabels.release) return 'release';
  return undefined;
}
export function choiceKnotStage(choice?: { id?: string; label?: string; knot?: KnotAction; knotStage?: KnotStage } | null): KnotStage | undefined {
  if (!choiceKnot(choice)) return undefined;
  if (choice?.knotStage === 'probe' || choice?.id?.startsWith('knot-probe-')) return 'probe';
  return 'commit';
}
export function pendingKnot(run: RunV3, decisions = run.turn?.decisions): Knot | undefined {
  const id = run.turn?.anchor?.nodeId;
  const knot = currentKnot(run);
  if (!id || knot?.nodeId !== id) return undefined;
  if (decisions?.some(d => decisionKnot(d) !== undefined)) return undefined;
  return knot;
}
export function nextKnotStage(run: RunV3, decisions = run.turn?.decisions): KnotStage | undefined {
  if (!pendingKnot(run, decisions)) return undefined;
  return decisions?.some(d => d.custom || decisionKnotProbe(d) !== undefined) ? 'commit' : 'probe';
}
export const isMature = (web: WebV3, id: Id) =>
  web.nodes[id]?.role === 'fruit' && Object.hasOwn(web.fruitMaturedAt,id);

export function knotCandidates(run: RunV3): Knot[] {
  const slice = run.slice + 1;
  const past = run.knots ?? [];
  if (slice < 33 || slice > 42 || (slice > 33 && run.tides?.version !== 3) || currentKnot(run)) return [];
  if (past.filter(k=>(k.slice < 38) === (slice < 38)).length >= (slice < 38 ? 2 : 1)) return [];
  const anchored = new Set(run.waningAnchors?.map(a=>a.nodeId));
  const surviving = Object.values(run.web.nodes).filter(n=>n.alive && !n.isInstinctBase);
  const eligible = surviving.filter(n=>!past.some(k=>k.nodeId===n.id));
  const wild = eligible.filter(n=>n.role==='dynamic' && starMetrics(run.web,n.id).isMind);
  const fruits = surviving.filter(n=>isMature(run.web,n.id));
  const primary = eligible.filter(n=>!anchored.has(n.id) && (fruits.includes(n) || wild.includes(n)));
  if (primary.length) return primary.map(n=>({nodeId:n.id, slice, core:true}));
  if (slice===34 && !past.some(k=>k.core) && fruits.length===1 && !wild.length && anchored.has(fruits[0].id)) {
    return [{nodeId:fruits[0].id,slice,core:true,special:true}];
  }
  const others = eligible.filter(n=>!anchored.has(n.id));
  const existential = others.filter(n=>['finite','years','name'].includes(n.id) || ['有限','八年','名字'].includes(n.name));
  const heavy = others.flatMap(node=>{
    if (existential.includes(node) || NODES.find(n=>n.id===node.id)?.tier === 'perception') return [];
    const {reinforcement,points} = starMetrics(run.web,node.id);
    if (reinforcement < 6 || (node.role==='dynamic' && points.p > points.k + points.m)) return [];
    return [{node,reinforcement}];
  }).sort((a,b)=>b.reinforcement-a.reinforcement || compareId(a.node.id,b.node.id));
  return [...existential, ...heavy.slice(0,2).map(h=>h.node)].map(n=>({nodeId:n.id,slice,core:false}));
}

export function nextKnot(run: RunV3, suggestion?: string, local = false): Partial<RunV3> {
  if (!suggestion && !local) return {};
  const candidates = knotCandidates(run);
  const knot = local ? candidates[0] : candidates.find(k=>k.nodeId===suggestion);
  if (!knot) return {};
  const node = run.web.nodes[knot.nodeId];
  return {knots:[...run.knots ?? [],knot], unresolvedLoads:[...run.unresolvedLoads,{
    id:'waning_knot', source:'waning_knot', createdSlice:knot.slice, anchorNodeId:node.id, weight:0,
    label:'心结 · '+currentName(node.name), reliefHint:'心口放不下的念头，正在反复消耗她。带去水边，陪她一起面对。',
  }]};
}

export function riskRank(report: DecayReport | null, id: Id) {
  if (report?.guardedNodeIds?.includes(id)) return 4;
  if (report?.expiredNodeIds?.includes(id)) return 0;
  if (report?.extinguishedNodeIds.includes(id) || report?.frozenNodeIds?.includes(id)) return 1;
  return report?.hitNodeIds.includes(id) ? 2 : 3;
}

export function oldItem(run: RunV3, id: Id) {
  const item = run.items.find(i=>i.id===id);
  if (!item || (item.slice ?? 0) >= 33) return;
  if (item.source === 'scene' || run.recognitions?.some(r=>r.itemId===id &&
      run.snapshots.some(s=>s.id===r.memoryId && s.slice < 33))) return item;
}

export function anchorFor(run: RunV3, action: Extract<Action,{kind:'room'}>, forecast: DecayReport|null): WaningAnchor | undefined {
  if (run.tides?.version!==3 || !['pool','wetdeck','office'].includes(action.room)) return;
  const { itemId,anchorNodeId } = action;
  if (!!itemId === !!anchorNodeId) return;
  const item = itemId && oldItem(run,itemId);
  const target = item ? itemTarget(item) : anchorNodeId;
  const {web} = run;
  if (!target || !Object.hasOwn(web.nodes,target)) return;
  const available = (id:Id) => web.nodes[id]?.alive && !web.nodes[id].isInstinctBase &&
    (currentKnot(run)?.nodeId===id || !run.waningAnchors?.some(a=>a.nodeId===id));
  const direct = web.nodes[target].alive && !web.nodes[target].isInstinctBase;
  let nodeId = target;
  if (!direct && item) {
    if (run.waningAnchors?.some(a=>a.itemId===itemId)) return;
    const nearby = Object.values(web.edges).filter(e=>['live','broken','split'].includes(e.status) && e.ends.includes(target))
      .flatMap(e=>e.ends).filter(id=>available(id) && (!run.indirectFruitUsed || !isMature(web,id)));
    nodeId = nearby.sort((a,b)=>riskRank(forecast,a)-riskRank(forecast,b) || compareId(a,b))[0];
  }
  if (!nodeId || !available(nodeId) || (action.confirmedNodeId && action.confirmedNodeId!==nodeId)) return;
  return {nodeId, boundSlice:run.slice, kind:item ? 'item' : 'concept', ...(item && {itemId:item.id}), ...(!direct && {indirect:true})};
}

export function knotChoice(run: RunV3, proposal?: SceneSettlement['knotDecision']) {
  const turn = run.turn;
  const knot = currentKnot(run);
  if (!knot || turn?.anchor?.nodeId!==knot.nodeId) return;
  const decisions = turn.decisions ?? [];
  const decided = decisions.map(decisionKnot).find((k): k is KnotAction => k !== undefined);
  if (decided) return decided;
  if (!proposal) return;
  const decision = decisions[proposal.turn-2];
  if (!decision?.custom || decision.label.trim()!==proposal.quote.trim()) return;
  // A quotation of a line of dialogue, a question or a conditional cannot authorize permanent loss.
  const text = decision.label.trim().replace(/[。！!]+$/u,'');
  if (proposal.choice==='release' && /^(?:我(?:决定|选择)?)?(?:释怀|放生|放下|放手|让它走|让它随潮水离开)(?:吧|它|这个念头)?$/u.test(text)) return 'release';
  if (proposal.choice==='keep' && /^(?:我(?:决定|选择)?)?(?:挽留|留下它|记住它|留住它|把它留下)(?:吧)?$/u.test(text)) return 'keep';
}

export function plannedRescue(run: RunV3): Rescue {
  const id = run.turn?.anchor?.nodeId;
  if (!id) return {};
  const knot = currentKnot(run);
  if (knot?.nodeId!==id) return {protect:id};
  const choice = knotChoice(run,run.turn?.settlement?.knotDecision);
  if (choice==='release') return {release:id};
  if (choice==='keep') return {protect:id, bonus:knot.special ? 2 : 0};
  return {};
}

export function resolveWaning(run: RunV3, result: WebV3, rescue: Rescue, changes: string[]): Partial<RunV3> {
  const anchor = run.turn?.anchor;
  let anchors = (run.waningAnchors ?? []).filter(a=>result.nodes[a.nodeId].alive);
  const patch: Partial<RunV3> = {};
  let indirectFruitUsed = run.indirectFruitUsed;
  if (anchor && rescue.protect && !anchors.some(a=>a.nodeId===anchor.nodeId)) {
    anchors = [...anchors,anchor];
    if (anchor.indirect && isMature(result,anchor.nodeId)) indirectFruitUsed = true;
    changes.push('已立锚 · '+currentName(result.nodes[anchor.nodeId].name));
  }
  const knot = currentKnot(run);
  if (knot) {
    const outcome = rescue.release===knot.nodeId ? 'release' : rescue.protect===knot.nodeId ? 'keep'
      : !result.nodes[knot.nodeId].alive || run.slice===42 ? 'expired' : undefined;
    if (outcome) {
      Object.assign(patch,{
        knots:run.knots?.map(k=>k===knot ? {...k,outcome,resolvedSlice:run.slice} : k),
        unresolvedLoads:run.unresolvedLoads.filter(l=>l.source!=='waning_knot'),
      });
      if (outcome==='release') {
        Object.assign(patch,{waningReliefStacks:(run.waningReliefStacks ?? 0)+1});
        changes.push('释怀 · 往后的重负轻了一层');
      } else if (outcome==='keep') changes.push(knot.special ? '挽留 · 原锚已稳固' : '挽留 · 心结已解');
    }
  }
  return {...patch,waningAnchors:anchors,...(indirectFruitUsed && {indirectFruitUsed})};
}
