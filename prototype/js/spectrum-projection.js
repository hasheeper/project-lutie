// Presentation inputs for the existing WEB. The V3 store owns the run and the projection has no commands.
import * as catalogue from './runtime/game/catalog.js';

import { sceneArt, cameraKey } from './scene-backgrounds.js';


export function spectrumProjection(game) {
  const first = game.get();
  const definitions = [...catalogue.NODES];
  const known = new Set(definitions.map(n => n.id));
  function register(view) {
    const fresh = view.nodes.filter(n => !known.has(n.id));
    if (!fresh.length) return;
    const threads = view.edges.filter(e => e.status === 'live').map(e => ({from:e.ends[0],to:e.ends[1]}));
    const anchors = catalogue.chartAnchors(view.nodes.map(n => n.id),threads);
    for (const n of fresh) {
      const parent = definitions.find(p => n.parentIds.includes(p.id));
      definitions.push({id:n.id, zh:n.name, en:'', tier:n.isMind ? 'mind' : n.spectrum.k > n.spectrum.p ? 'knowledge' : 'perception',
        at:anchors.get(n.id), traces:[], latent:[], quadrant:parent?.quadrant, originalAnchor:false,
        yumaHint:view.memories.find(m => m.nodeId === n.id)?.replay?.choice.label ?? ''});
      known.add(n.id);
    }
  }
  function project(view) {
    register(view);
    const readings = new Map(view.nodes.map(n => [n.id,n]));
    const attached = new Map(view.satellites.filter(s => s.status === 'attached').map(s => [s.id,s]));
    const bridges = new Map(view.nodes.map(n => [n.id,[]]));
    const links = view.edges.filter(e => e.status === 'live').map(e => {
      const [from,to] = e.ends, bead = attached.get(e.satelliteId);
      if (bead) {
        for (const [id,other] of [[from,to],[to,from]]) {
          bridges.get(id).push({id:bead.id,zh:bead.name,peer:'与「'+readings.get(other).name+'」之间'});
        }
      }
      return {id:e.id,from,to,bridgeZh:e.bridgeZh,bridgeEn:e.bridgeEn,bridgeBeads:bead ? [bead] : []};
    });
    const starBuds = view.buds.filter(b => b.status === 'crystallized').flatMap(b => {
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
        bud: view.buds.find(b => b.id === loop.budId)}))];
    return {readings,bridges,themes,phase:view.phase, topology:view, reviewed:game.select(s=>s.run.review?.nodeId),
      snapshots:view.memories.map(m => {
        const place = m.location;
        const key = place ? cameraKey(place) : m.room;
        return {...m, source: m.replay?.where, photo: sceneArt[key]};
      }),
      web:{litNodes:view.nodes.filter(n => n.alive).map(n => n.id),
        extinguishedNodes:view.nodes.filter(n => !n.alive).map(n => n.id),
        ambientSats:[...attached.values()].filter(s => s.attachment.kind === 'star')
          .map(s => ({id:s.id,hostId:s.attachment.starId,en:'',zh:s.name})),
        seedSats:[],pendingReveal:[],starBuds,links},
    };
  }
  let screen = project(first);
  const listeners = new Set();
  game.subscribe((next, previous, events) => {
    const old = screen; screen = project(next);
    for (const fn of listeners) fn(screen,old,events);
  });
  return {catalog:{...catalogue,NODES:definitions}, get:() => screen,
    subscribe(fn) {listeners.add(fn); return () => listeners.delete(fn);}};
}
