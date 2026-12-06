// Only the explicit art preview routes use timers as a stand-in for provider events.
import * as E from './runtime/game/engine-v3.js';
import { cameraKey, placeNames } from './scene-backgrounds.js';
import { sceneLocation } from './runtime/game/scenes-v3.js';

function wait(ms, signal) {
  return new Promise(resolve => {
    if (signal?.aborted) { resolve(); return; }
    function done() { clearTimeout(timer); signal?.removeEventListener('abort',done); resolve(); }
    const timer=setTimeout(done,ms);
    signal?.addEventListener('abort',done,{once:true});
  });
}

function roomScene(room) {
  return E.playScene(E.commitAction(E.startNewRun(),{kind:'room',room}));
}

export function sample(mode, params) {
  if (mode === 'agent-dialog') {
    const initial = E.setBeat(roomScene(params.get('room') === 'living' ? 'living' : 'pool'),2);
    return {initial, async prepareReply(signal) {
      if (params.get('response') === 'fast') return;
      await wait(1900,signal);
      if (signal.aborted) return;
      window.Lutie.AgentPresence.updateDialogLoading('正在记录这一刻的变化…');
      await wait(1600,signal);
    }};
  }
  if (mode === 'agent-transition') {
    return {initial:E.enterWebStep(E.settleSlice(E.applyChoice(roomScene('pool'),0),[]))};
  }
  return {};
}

// Each yield stands for one provider notification in these isolated previews.
// Separate calls can overlap; completion is correlated by id, never by row index.
function* seasonEvents(view, loop) {
  const nodes=view.nodes.filter(n=>n.alive);
  const byId=new Map(nodes.map(n=>[n.id,n.name]));
  const links=view.edges.filter(e=>e.status==='live' && e.ends.every(id=>byId.has(id)));
  yield {id:'journal',type:'start',label:'正在调取本季观测手记…'};
  yield {id:'journal',type:'response',label:`读到 ${view.snapshotCount} 段观测留影`};
  let visit=0;
  do {
    const node=nodes[visit % nodes.length], inspect='inspect-'+visit;
    if (node) {
      yield {id:inspect,type:'start',label:`正在辨认「${node.name}」的星脉…`};
      if (visit===0) yield {id:'journal',type:'complete'};
      yield {id:inspect,type:'response',label:`「${node.name}」的星光${node.stability.label}`};
      const nearby=links.filter(e=>e.ends.includes(node.id));
      if (nearby.length) {
        const edge=nearby[visit % nearby.length], trace='trace-'+visit;
        const other=byId.get(edge.ends.find(id=>id!==node.id));
        yield {id:trace,type:'start',label:`正在追溯「${node.name}」的关联…`};
        yield {id:inspect,type:'complete'};
        yield {id:trace,type:'complete',label:`已核对「${node.name}」与「${other}」的星线`};
      } else yield {id:inspect,type:'complete'};
    } else if (visit===0) yield {id:'journal',type:'complete'};

    const memory=view.memories.find(m=>m.nodeId===node?.id);
    if (memory) {
      const recall='recall-'+visit;
      yield {id:recall,type:'start',label:`正在翻阅「${node.name}」的留影…`};
      yield {id:recall,type:'response',label:memory.quote};
      yield {id:recall,type:'complete'};
    }
    visit++;
  } while (loop && nodes.length);
  yield {id:'season',type:'complete',label:'新一季的观测记录已就绪'};
}

function* sceneEvents(view, nextScene) {
  yield {id:'room',type:'start',label:'正在对齐观察室的现场记录…'};
  yield {id:'vitals',type:'start',label:'正在读取露缇此刻的状态…'};
  yield {id:'vitals',type:'response',label:`含水量${view.vitals.hydration.label}，水压${view.vitals.pressure.label}`};
  yield {id:'room',type:'complete',label:`${placeNames[cameraKey(nextScene.location)]}的现场记录已就绪`};
  yield {id:'vitals',type:'complete'};
  yield {id:'opening',type:'start',label:'正在编织露缇的开场回应…'};
  yield {id:'opening',type:'complete',label:'已收到开场回应'};
}

export async function play(mode, params, L, game) {
  const presence=L.AgentPresence;
  if (mode === 'agent-dialog') {
    const original=game.select(s=>s);
    await Promise.all([L.rigReady, L.Shore.prepare(L.Shore.place())]);
    delete document.documentElement.dataset.presencePreview;
    await wait(1800);
    if (game.select(s=>s)===original && L.store.get('mode')==='observe') L.Theatre.pick(0);
    return;
  }
  const season=mode==='agent-transition';
  const original=game.select(s=>s);
  const next=season ? null : E.playScene(E.commitAction(original,{kind:'room',room:'office'}));
  const scene=next && E.readGame(next).scene;
  const controller=new AbortController();
  L.Console.close();
  const session=presence.showTransition({
    title:season?'本季切片演算中':'正在前往'+placeNames[cameraKey(scene.location)],
    en:season?'AGENT · PROCESSING':'SCENE · PREPARING',signal:controller.signal,
  });
  delete document.documentElement.dataset.presencePreview;
  const live=()=>session.isLive() && game.select(s=>s)===original;
  const events=season ? seasonEvents(game.get(),params.get('loop')==='1') : sceneEvents(game.get(),scene);
  const fault=params.get('state');
  let emitted=0;
  for (const event of events) {
    while (document.hidden && live()) await wait(400,controller.signal);
    if (!live()) return;
    if (emitted===3 && (fault==='interrupt' || fault==='error')) {
      if (fault==='interrupt') controller.abort();
      else session.freeze('error');
      return;
    }
    session.activity(event);
    emitted++;
    await wait(event.type==='complete'?1080:1480,controller.signal);
  }
  if (!live()) return;
  if (season) {
    game.update(E.advanceSlice);
    // The ceremony is queued by the actual sliceAdvanced event.
    const ceremony=document.querySelector('#seasonSequence');
    if (ceremony.hidden) await new Promise(resolve => {
      const observer=new MutationObserver(()=>{if(!ceremony.hidden){observer.disconnect();resolve();}});
      observer.observe(ceremony,{attributes:true,attributeFilter:['hidden']});
    });
    await session.hide();
  } else {
    const room=cameraKey(sceneLocation(next.run.turn));
    await L.Passage.cross('map',()=>{
      if (!live()) return;
      session.hide({instant:true});
      game.update(()=>next);
    },{room,ready:L.Shore.prepare(room)});
  }
}
