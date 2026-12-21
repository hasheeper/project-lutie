// Presentation inputs for the existing WEB. The V3 store owns the run and the projection has no commands.
import * as catalogue from './runtime/game/catalog.js';
import { fruitTheme, isFruitId } from './runtime/game/fruits.js';
import { sliceTimeline } from './runtime/game/season-v3.js';
import { companionLine } from './runtime/game/concept-graph.js';

import { sceneArt, cameraKey } from './scene-backgrounds.js';


export function spectrumProjection(game) {
  const first = game.get();
  const definitions = catalogue.NODES.map(node => isFruitId(node.id)
    ? {...node, traces:[], latent:[], yumaHint:fruitTheme(node.id)} : node);
  const known = new Set(definitions.map(n => n.id));
  function register(view) {
    const fresh = view.nodes.filter(n => !known.has(n.id));
    if (!fresh.length) return;
    const threads = view.edges.filter(e => e.status === 'live').map(e => ({from:e.ends[0],to:e.ends[1]}));
    const anchors = catalogue.chartAnchors(view.nodes.map(n => n.id),threads);
    for (const n of fresh) {
      const hint = view.memories.find(m => m.nodeId === n.id);
      const parent = definitions.find(p => n.parentIds.includes(p.id));
      definitions.push({id:n.id, zh:n.name, en:'', tier:n.isMind ? 'mind' : n.spectrum.k > n.spectrum.p ? 'knowledge' : 'perception',
        at:anchors.get(n.id), traces:[], latent:[], quadrant:parent?.quadrant, originalAnchor:false,
        yumaHint:hint?.replaySummary?.label ?? hint?.replay?.choice.label ?? ''});
      known.add(n.id);
    }
  }
  let online = game.hosted || game.config?.mode === 'online';
  function project(view) {
    if (online) {
      const seen = new Set();
      const pool = (view.brewingPool ?? []).filter(entry=>{
        const key = JSON.stringify([...entry.nodeIds].sort());
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
      const pending = new Set(view.buds.filter(b=>!b.fruitId && b.status==='pending').map(b=>b.id));
      view = {...view,brewingPool:pool,loops:view.loops.filter(loop=>pending.has(loop.budId))};
    }
    register(view);
    const readings = new Map(view.nodes.map(n => [n.id,n]));
    const history = game.hosted ? game.chamber.history : game.select(s=>s.run.history);
    const memoryBySlice = new Map(history?.map(entry=>[entry.slice,entry.id]));
    const attached = new Map(view.satellites.filter(s => s.status === 'attached').map(s => [s.id,s]));
    const bridges = new Map(view.nodes.map(n => [n.id,[]]));
    const links = view.edges.filter(e => e.status === 'live').map(e => {
      const [from,to] = e.ends, bead = attached.get(e.satelliteId);
      if (bead) {
        for (const [id,other] of [[from,to],[to,from]]) {
          bridges.get(id).push({id:bead.id,zh:bead.name,bornSlice:e.bornSlice,peer:'与「'+readings.get(other).name+'」之间'});
        }
      }
      return {id:e.id,from,to,bornSlice:e.bornSlice,memoryId:memoryBySlice.get(e.bornSlice),bridgeZh:e.bridgeZh,bridgeEn:e.bridgeEn,bridgeBeads:bead ? [bead] : []};
    });
    const loopBuds = view.buds.filter(b => !b.fruitId);
    const starBuds = loopBuds.filter(b => b.status === 'crystallized').flatMap(b => {
      const child = view.nodes.find(n => n.name === b.title && n.parentIds.length === b.parentIds.length &&
        b.parentIds.every(id => n.parentIds.includes(id)));
      const circuit = view.loops.find(loop => loop.budId === b.id);
      return child ? [{targetMindId:child.id,title:child.name,loopNodeIds:circuit?.nodeIds ?? b.parentIds,hatched:true}] : [];
    });
    // Keep the source ring of a crystallised star, including after one of its threads breaks.
    // Other live circuits are already ranked and ordered around their perimeter by the engine.
    const themes = [...starBuds, ...view.loops.filter(loop => !starBuds.some(b =>
      b.loopNodeIds.length === loop.nodeIds.length && b.loopNodeIds.every(id => loop.nodeIds.includes(id))))
      .map(loop => ({loopNodeIds: loop.nodeIds, membrane: loop.membrane,
        bud: loopBuds.find(b => b.id === loop.budId)}))];
    if (online) {
      const members = ids => JSON.stringify([...ids].sort());
      const keys = new Set(themes.map(t=>members(t.loopNodeIds)));
      for (const entry of view.brewingPool) {
        const key=members(entry.nodeIds);
        if (!keys.has(key)) {
          keys.add(key);
          themes.push({loopNodeIds:entry.nodeIds,membrane:'brewing',bud:loopBuds.find(b=>b.status==='pending' && members(b.parentIds)===key)});
        }
      }
      for (const bud of loopBuds.filter(b=>b.status==='pending' && !themes.some(t=>t.bud?.id===b.id))) {
        themes.push({loopNodeIds:bud.parentIds,membrane:'ready',bud});
      }
    }
    return {readings,bridges,themes,phase:view.phase, topology:view, reviewed:game.hosted ? game.chamber.review?.nodeId : game.select(s=>s.run.review?.nodeId),
      snapshots:view.memories.map(m => {
        const place = m.location;
        const key = place ? cameraKey(place) : m.room;
        return {...m, source: m.replaySummary?.where ?? m.replay?.where, photo: sceneArt[key]};
      }),
      web:{litNodes:view.nodes.filter(n => n.alive).map(n => n.id),
        extinguishedNodes:view.nodes.filter(n => !n.alive).map(n => n.id),
        ambientSats:[...attached.values()].filter(s => s.attachment.kind === 'star')
          .map(s => ({id:s.id,hostId:s.attachment.starId,en:'',zh:s.name,bornSlice:s.originSlice,evidenceTurn:s.evidenceTurn})),
        seedSats:[],pendingReveal:[],starBuds,links,
        pendingLinks:view.edges.filter(e=>e.status==='pending').map(e=>({id:e.id,from:e.ends[0],to:e.ends[1],createdSlice:e.createdSlice}))},
    };
  }
  let screen = project(first);
  const listeners = new Set();
  let epoch=game.sessionEpoch;
  game.subscribe((next, previous, events) => {
    if (!game.hosted && epoch!==game.sessionEpoch) events=[...events,{type:'replace'}];
    epoch=game.sessionEpoch;
    if (events.some(e=>e.type==='replace')) {
      definitions.splice(catalogue.NODES.length);
      known.clear();
      for (const n of definitions) known.add(n.id);
    }
    const old = screen; screen = project(next);
    for (const fn of listeners) fn(screen,old,events);
  });
  game.onRecordsChanged?.(()=>{
    const next = game.config.mode === 'online';
    if (next===online) return;
    online=next;
    const old=screen; screen=project(game.get());
    for (const fn of listeners) fn(screen,old,[]);
  });
  function stamp(slice) {
    const {cycle,yearSlice} = sliceTimeline(slice);
    return '第 ' + cycle + ' 年 · 第 ' + yearSlice + ' 季';
  }
  async function evidence(memory, sat) {
    const replay = memory.replay ?? await game.readReplay(memory.id);
    if (replay) return companionLine(sat.name, replay.beats, replay.decisions, sat.evidenceTurn);
  }
  return {catalog:{...catalogue,NODES:definitions}, get:() => screen, stamp, evidence,
    subscribe(fn) {listeners.add(fn); return () => listeners.delete(fn);}};
}
