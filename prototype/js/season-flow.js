import * as E from './runtime/game/engine-v3.js';
import { endingSheet, localEndingOpening, localEndingClose, twoBeat } from './runtime/game/endings.js';
import { localSceneClosing } from './runtime/game/scenes-v3.js';

import { isRoom } from './runtime/game/state.js';
const supported = run => !!run.turn && !run.turn.finale && (isRoom(run.turn.target) ||
  run.turn.target === 'bud_insight' || run.turn.target === 'core_reunion');
const generated = run => (supported(run) || !!run.turn?.finale) && run.turn.externalScript && !!run.turn.sceneBrief;

// The game store owns all completed steps. A job retains only its in-flight result and presentation.
export function createSeasonFlow(L, game, gate, stage) {
  const jobs = new Map();
  let sequence = 0;
  const read = () => game.select(s=>s);
  const online = () => game.config?.mode === 'online';
  const presence = L.AgentPresence;
  function once(key, execute) {
    if (jobs.has(key)) return jobs.get(key).promise;
    const controller = new AbortController(), epoch = game.sessionEpoch, run = read().run;
    const ticket = {id:++sequence, controller, signal:controller.signal, epoch, valid:()=>{
      const now=read().run;
      return !controller.signal.aborted && epoch===game.sessionEpoch && now.slice===run.slice && now.runIndex===run.runIndex;
    }};
    jobs.set(key,ticket);
    ticket.promise = Promise.resolve().then(()=>ticket.valid() && execute(ticket)).finally(()=>{
      if (jobs.get(key)===ticket) jobs.delete(key);
    });
    return ticket.promise;
  }
  function commit(reduce, force=true) {
    const before=read(), after=reduce(before);
    if (before===after) throw Error('当前场景无法采用这次结果');
    game.update(current=>current===before ? after : current,force);
    if (read()===before) throw Error('本地记录未能保存');
  }
  function waitForPage(ticket) {
    if (!ticket.valid() || read().run.turn?.journalRequested) return Promise.resolve();
    return new Promise(resolve=>{
      const finish=()=>{off();ticket.signal.removeEventListener('abort',finish);resolve();};
      const off=game.subscribe(()=>{if (!ticket.valid() || read().run.turn?.journalRequested) finish();});
      ticket.signal.addEventListener('abort',finish,{once:true});
    });
  }
  async function step(ticket,{lane,form,request,apply,fallback,input=lane,notifyReady=true,minReadyMs=1200}) {
    let cached, useDefault=false;
    while (ticket.valid()) {
      let overlay, wait;
      try {
        if (!online() || useDefault) {fallback();return false;}
        if (form==='screen') overlay=presence.showTransition({title:lane,signal:ticket.signal,
          steps:[{id:'work',label:lane,state:'active'}]});
        if (form==='dialog') presence.showDialogLoading();
        if (form==='background' && read().run.turn?.journalRequested) presence.showDialogLoading('正在整理这一页手记…');
        if (form==='screen' || form==='dialog') wait=L.Audio?.beginWait(minReadyMs);
        cached ??= await request(ticket.signal, label=>overlay?.activity({id:'work',type:'response',label}));
        if (!ticket.valid()) return false;
        const waitedJournal = form==='background' && !!read().run.turn?.journalRequested;
        apply(cached.value);
        if (notifyReady) {
          if (wait) wait.ready();
          else if (waitedJournal) L.Audio?.agentReady();
        }
        if (cached.diagnostic) gate.record(cached.diagnostic,ticket.id,input,lane);
        return true;
      } catch (error) {
        if (!ticket.valid()) return false;
        if (form==='background') await waitForPage(ticket);
        if (!ticket.valid()) return false;
        overlay?.freeze();
        presence.clearDialogLoading();
        if (wait) wait.error();
        else L.Audio?.agentError();
        const diagnostic=error.diagnostic ?? {initial:{role:lane.includes('回应')?'writer':'gm',raw:'',elapsedMs:0,failure:String(error.message)},repairTrace:[]};
        const action=await gate.recover(diagnostic,ticket.id,input,ticket.epoch,ticket.signal,
          {lane,onBeforeOpenSettings:()=>overlay?.hide({instant:true})});
        if (!ticket.valid() || !action) return false;
        useDefault=action==='default';
      } finally {
        wait?.cancel();
        if (overlay) await overlay.hide({instant:true});
        if (form==='dialog' && !ticket.signal.aborted) presence.clearDialogLoading();
      }
    }
    return false;
  }
  function open() {
    return once('open',async t=>{
      const fallback=()=>commit(s=>E.playScene(s));
      const startedAt = performance.now();
      if (!read().run.turn.sceneBrief) {
        const done=await step(t,{lane:'正在感受房间里的动静',form:'screen',fallback,notifyReady:false,
          request:async(signal,progress)=>(await import('./runtime/llm/gm-agent.js')).runSceneOpeningBrief(game.config,read(),signal,progress),
          apply:value=>commit(s=>E.cacheSceneBrief(s,value))});
        if (!done || !t.valid()) return;
      }
      await step(t,{lane:'正在写下相处的第一幕',form:'screen',fallback,
        minReadyMs:Math.max(0, 1200 - (performance.now() - startedAt)),
        request:async signal=>(await import('./runtime/llm/writer-fast.js')).requestSceneOpening(game.config,read().run,signal,read().profile),
        apply:value=>commit(s=>E.playScene(s,value))});
    });
  }
  function beginEnding(selection, createdAt) {
    return once('ending',async ticket => {
      const fallback = () => commit(s => {
        const stage=E.previewEnding(s,selection);
        if (!stage?.endingGenre) return E.finalizeRun(s,selection,createdAt);
        return E.beginEndingScene(s,selection,createdAt,localEndingOpening(stage),{localEnding:true});
      });
      const startedAt = performance.now();
      if (!read().run.pendingEnding) {
        const saved = await step(ticket,{lane:'正在收好封存记录',fallback,notifyReady:false,request:async () => ({value:null}),
          apply:() => commit(s => E.reserveEnding(s,selection,createdAt))});
        if (!saved || !ticket.valid()) return;
      }
      const sheet = endingSheet(read());
      if (!read().run.pendingEnding.sceneBrief) {
        const saved = await step(ticket,{lane:'正在回望走过的时光',form:'screen',fallback,notifyReady:false,
          request:async (signal,progress) => (await import('./runtime/llm/gm-agent.js')).runEndingOpeningBrief(game.config,read(),sheet,signal,progress),
          apply:brief => commit(s => E.cacheEndingBrief(s,brief))});
        if (!saved || !ticket.valid()) return;
      }
      await step(ticket,{lane:'正在展开最后一页',form:'screen',fallback,
        minReadyMs:Math.max(0, 1200 - (performance.now() - startedAt)),
        request:async signal => (await import('./runtime/llm/writer-fast.js')).requestEndingOpening(game.config,read(),endingSheet(read()),signal),
        apply:script => commit(s => E.beginEndingScene(s,selection,createdAt,script))});
    });
  }
  function pick(choice, lookback = false) {
    const current=read(), run=current.run;
    if (lookback && !E.canRecallAtWindow(run)) return;
    const sheet = run.turn.finale && endingSheet(current);
    const afterBeat=run.turn.beat, options=run.turn.script.beats[afterBeat].choices;
    if (sheet && choice?.kind==='close') {
      const response=localEndingClose(sheet,'合上手记',afterBeat);
      if (run.turn.sceneBrief?.localEnding) return commit(s=>E.closeSceneWithResponse(s,'合上手记',response));
      return once('pick',t=>step(t,{lane:'正在收好最后一页',form:'dialog',input:'合上手记',
        request:async signal=>(await import('./runtime/llm/writer-fast.js')).requestEndingTurn(game.config,current,sheet,choice,signal),
        apply:result=>commit(s=>E.closeSceneWithResponse(s,'合上手记',result)),
        fallback:()=>commit(s=>E.closeSceneWithResponse(s,'合上手记',response))}));
    }
    const apply=value=>commit(s=>lookback ? E.applyLookbackChoice(s,value) : E.applyChoice(s,choice,value));
    if (sheet && run.turn.sceneBrief?.localEnding) {
      if (twoBeat(sheet)) return apply(localEndingClose(sheet,options[choice].label,afterBeat));
      const lines=sheet.fallbackBeats.slice(3,5);
      const first=!run.turn.decisions?.length;
      const touch=choice===1;
      const line=first ? lines[0] : {speaker:'inner',text:touch ? '她的指尖在我手心里轻轻动了动。' : '灯光照着湿石阶，水纹静下来又漾开。'};
      const choices=sheet.actions.map(label=>({label,hint:''}));
      return apply({kind:'continue',afterBeat,beats:[{...line,choices}]});
    }
    function fallback() {
      if (!sheet) return apply({...localSceneClosing(run),afterBeat});
      if (twoBeat(sheet)) return apply(localEndingClose(sheet,options[choice].label,afterBeat));
      const beats = sheet.fallbackBeats;
      const quote = beats.findLast(b=>b.speaker === 'lutie')?.text ?? beats.at(-1).text;
      apply({kind:'close',afterBeat,beats,snapshotQuote:quote,journal:{entry:beats.at(-1).text},settlement:{}});
    }
    return once('pick',t=>step(t,{lane:'正在等待她的回应',form:'dialog',input:typeof choice==='number'?options[choice].label:choice.text,
      request:async signal=>{
        const writer = await import('./runtime/llm/writer-fast.js');
        return sheet ? writer.requestEndingTurn(game.config,current,sheet,choice,signal) :
          writer.requestSceneTurn(game.config,lookback ? {...run,caseRecalled:true} : run,choice,signal,current.profile);
      },apply,fallback}));
  }
  function settle() {
    const closing=read(), turn=closing.run.turn;
    const apply=value=>commit(s=>E.supplySceneSettlement(s,turn,value));
    const sheet = turn.finale && endingSheet(closing);
    return once('settle',t=>step(t,{lane:sheet ? '正在收好最后的回声' : '正在整理这次相处',form:'background',
      request:async signal=>{
        const gm = await import('./runtime/llm/gm-agent.js');
        return sheet ? gm.runEndingArchiveNote(game.config,closing,sheet,signal) : gm.runSceneSettlement(game.config,closing,signal);
      },
      apply,fallback:()=>apply({})}));
  }
  function finish() {
    return once('season',async t=>{
      if (!read().run.turn?.seasonEndRequested) {
        // Persist the player's decision before any request. A plain web_step is still editable on load.
        const done=await step(t,{lane:'正在收好本季星图',request:async()=>({value:null}),
          apply:()=>commit(E.requestSeasonEnd),fallback:()=>{commit(E.advanceSlice);L.Web.close();}});
        if (!done || !t.valid()) return;
      }
      const advance=value=>{commit(s=>E.advanceSlice(s,value));L.Web.close();};
      await step(t,{lane:'正在整理本季星图',form:'screen',
        request:async(signal,progress)=>(await import('./runtime/llm/gm-agent.js')).runSeasonProcessing(game.config,read(),signal,progress),
        apply:advance,fallback:()=>advance(undefined)});
    });
  }
  function sync() {
    if (stage.dataset.route!=='play' || L.Title?.inMenu()) return;
    const run=read().run, {phase,turn,pendingEnding}=run;
    if (phase==='summary' && pendingEnding) void beginEnding(pendingEnding.choice,pendingEnding.createdAt);
    if (phase==='prelude' && supported(run) && online() && L.store.get('mode')==='observe') void open();
    if (phase==='theatre' && (supported(run) || turn?.finale) && turn.settlement===null) void settle();
    if (phase==='web_step' && turn?.seasonEndRequested && L.store.get('mode')==='web') void finish();
  }
  game.subscribe(()=>queueMicrotask(sync));
  game.onSessionReset(()=>{
    if (!jobs.size) return;
    for (const job of jobs.values()) job.controller.abort();
    jobs.clear(); void presence.hide({instant:true});
  });
  return {sync,open,pick,finish,generated,beginEnding,online,lookbackIntent:E.LOOKBACK_INTENT,
    canLookback:run=>online() && E.canRecallAtWindow(run),shouldOpen:run=>supported(run) && online(),
    showInput:run=>generated(run) && !twoBeat(run.turn?.finale) && (online() || run.turn?.sceneBrief?.localEnding), shouldFinish:run=>online() || run.turn?.seasonEndRequested || generated(run)};
}
