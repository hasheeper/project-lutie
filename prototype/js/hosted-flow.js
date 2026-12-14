import { requestsSceneClose } from './runtime/game/providers.js';

const screens = {
  openScene: '正在写下相处的第一幕',
  openEnding: '正在展开最后一页',
  finishSceneSeason: '正在整理本季星图',
};

export function createHostedFlow(L, game) {
  let active, drawerRetry;
  game.onSessionReset(() => {
    active?.abort();
    active = undefined;
    drawerRetry = undefined;
    L.setThinking?.(false);
    void L.AgentPresence.hide({instant:true});
  });
  function loading(action, signal, thinkOpts) {
    const title = screens[action];
    const overlay = title && L.AgentPresence.showTransition({title,signal,steps:[{id:'work',label:title,state:'active'}]});
    const dialogue = action === 'respondScene' || action === 'whisper';
    if (dialogue) {
      L.AgentPresence.showDialogLoading();
      L.setThinking?.(L.resolveThinkingMode?.(thinkOpts) || 'calm');
    }
    return async () => {
      if (overlay) await overlay.hide({instant:true});
      if (dialogue) {
        L.AgentPresence.clearDialogLoading();
        L.setThinking?.(false);
      }
    };
  }
  game.onRetry(attempt=>{
    if (attempt.action==='commit_scene_settlement') return;
    drawerRetry=attempt;
    const hide=loading(attempt.action);
    void attempt.result.then(()=>{
      if (drawerRetry!==attempt) return;
      drawerRetry=undefined;
      void hide();
    });
  });

  async function recover(error, signal, title = '这一页暂时停住了', exit = {}) {
    if (signal.aborted || error?.name === 'AbortError' || error?.code==='MOUNT_STALE') return false;
    const controller=new AbortController(), head=game.checkpointId;
    const waiting=AbortSignal.any([signal,controller.signal]);
    const off=game.subscribe(()=>{if (head!==game.checkpointId) controller.abort();});
    let other=game.retryFor(error?.executionId), dialog;
    const offRetry=game.onRetry(attempt=>{
      if (attempt.executionId!==error?.executionId) return;
      other=attempt;
      dialog?.abort();
    });
    try {
      while (!signal.aborted) {
        if (other) {
          const outcome=await other.result;
          other=undefined;
          if (!outcome.error) return outcome.receipt ?? false;
          error=outcome.error;
        }
        if (waiting.aborted) return false;
        dialog=new AbortController();
        const interaction=AbortSignal.any([waiting,dialog.signal]);
        const stale = error?.code === 'HEAD_STALE';
        const actions = [{id:'cancel',label:stale?'取消':exit.label ?? '取消'}];
        if (game.capabilities.inspector && !stale && !exit.local) actions.push({id:'settings',label:'打开工作台调模型'});
        actions.push({id:'retry',label:stale?'返回当前画面':'重新尝试'});
        const choice=await L.Confirm.choose({title,caption:'观测',signal:interaction,actions,dismissible:false,
          note:stale ? '观测进度已经更新。返回当前画面，再选择一次。'
            : exit.local ? '操作暂未确认。可以重试这一步，或返回当前画面。'
            : '这次结果尚未采用。重试会保留这次输入，并使用当前的模型绑定。'});
        if (other) continue;
        if (waiting.aborted || choice===null) return false;
        if (choice==='settings') {await game.openModelSettings(interaction);continue;}
        if (choice==='retry') return !stale;
        if (stale || !exit.run) return false;
        try {await exit.run(signal);return false;}
        catch (failure) {
          if (waiting.aborted || failure?.name==='AbortError') return false;
          error=failure;
        }
      }
      return false;
    } finally {offRetry();off();}
  }

  async function run(action, payload = {}, perform = send => send()) {
    if (active || drawerRetry) return;
    const controller = new AbortController(), {signal} = controller;
    active = controller;
    const request = game.prepareCommand(action,payload);
    const dialogue = action === 'respondScene';
    const head = game.checkpointId;
    const choice=typeof payload.pick==='number' ? game.chamber.turn?.script?.beats.at(-1)?.choices?.[payload.pick] : undefined;
    const typedClose=payload.pick?.kind==='custom' && requestsSceneClose(payload.pick.text);
    const pending=game.chamber.pendingEnding;
    const exit = action==='openEnding' && pending ? {label:'播放尾声底本',run:signal=>game.command('finishSceneNotesLocally',{decisionId:pending.decisionId},signal)}
      : action==='openScene' ? {label:'取消入场',run:signal=>game.command('returnBeforeEntry',{openingAction:action},signal)}
      : dialogue && game.chamber.turn?.finale ? {label:'使用舞台底本收尾',run:signal=>game.command('respondSceneLocally',payload,signal)}
      : dialogue && (payload.pick?.kind==='close' || choice?.intent==='close' || typedClose) ? {label:'使用本地默认继续',run:signal=>game.command('respondSceneLocally',payload,signal)}
      : action==='finishSceneSeason' ? {label:'使用本地默认继续',run:async signal=>{await game.command('finishSceneSeasonLocally',{},signal);L.Web.close();}}
      : ['departOuting','chooseOuting','completeOuting','claimInstrument'].includes(action) ? {local:true}
      : undefined;
    let fresh=false;
    try {
      while (!signal.aborted) {
        const hide=loading(action,signal,{think:choice?.think,tendency:choice?.tendency});
        let error;
        try {
          return await perform(() => request(signal,fresh));
        } catch (failure) {
          error = failure;
        } finally {
          if (active===controller && !drawerRetry) await hide();
        }
        if (error?.code==='HEAD_STALE' && head!==game.checkpointId) return;
        const recovered=await recover(error,signal,undefined,exit);
        if (recovered!==true) return recovered || undefined;
        // A confirmed failed execution gets a new request. An ambiguous transport loss must recover the original receipt.
        fresh=!!error?.executionId;
      }
    } finally {
      if (active === controller) active = undefined;
    }
  }

  return {run,recover,get busy() {return !!(active || drawerRetry);}};
}
