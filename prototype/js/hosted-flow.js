import { cameraKey, placeNames, endingArt, preloadArt } from './scene-backgrounds.js';

const screens = {
  openScene: { title: '正在写下相处的第一幕', en: 'SCENE · PREPARING' },
  openEnding: { title: '正在展开最后一页', en: 'FINALE · PREPARING' },
  finishSceneSeason: { title: '正在整理本季星图', en: 'AGENT · PROCESSING' },
};
const llmWaitActions = new Set(['openScene', 'openEnding', 'respondScene', 'retrySceneNotes', 'finishSceneSeason']);

const activities = {
  stars: '查阅星图',
  links: '追溯星线',
  memories: '翻阅过去的留影',
  episodes: '回看相处的片段',
  perform: '准备这一幕的对白',
  season: '核对本季的变化',
};
const preparation = {
  openScene: '整理这一幕的开场',
  openEnding: '回望走过的时光',
  finishSceneSeason: '回顾本季的相处',
};

export function createHostedFlow(L, game) {
  let active, drawerRetry, screen;
  game.onSessionReset(() => {
    screen = undefined;
    active?.abort();
    active = undefined;
    drawerRetry = undefined;
    L.setThinking?.(false);
    void L.AgentPresence.hide({instant:true});
  });
  function loading(action, thinkOpts) {
    const dialogue = action === 'respondScene' || action === 'whisper';
    if (dialogue) {
      L.AgentPresence.showDialogLoading();
      L.setThinking?.(L.resolveThinkingMode?.(thinkOpts) || 'calm');
    }
    return () => {
      if (dialogue) {
        L.AgentPresence.clearDialogLoading();
        L.setThinking?.(false);
      }
    };
  }

  // The screen spans the reservation and the opening, which have separate checkpoints.
  function showScreen(action) {
    const session = L.AgentPresence.showTransition(screens[action]);
    screen = { action, session };
    return screen;
  }

  function activityFor(action) {
    if (!screen) return;
    if (!screen.session.isLive()) screen.session = L.AgentPresence.showTransition(screens[screen.action]);
    if (screen.action !== action) return;
    const { session } = screen;
    return ({ executionId, seq, stepId, key, phase }) => {
      let label = key === 'prepare' ? preparation[action] : activities[key];
      if (typeof label !== 'string') return;
      if (phase === 'complete') label = undefined;
      if (phase === 'response') label = action === 'openEnding' ? '已收到尾声回应' : '已收到开场回应';
      session.activity({
        id: executionId + '/' + stepId, eventId: executionId + '/' + seq, type: phase, label,
      });
    };
  }

  function prepareShot(owner, room, art = L.Shore.prepare(room)) {
    const { session } = owner;
    const id = 'shot/' + room;
    session.activity({ id, type: 'start', label: '准备' + placeNames[room] + '画面' });
    owner.room = room;
    owner.ready = Promise.all([art, L.rigReady]).then(() => session.activity({ id, type: 'complete' }));
  }

  function release(owner) {
    if (screen !== owner) return;
    screen = undefined;
    return owner.session.hide({ instant: true });
  }

  function revealSeason() {
    if (screen?.action === 'finishSceneSeason') return release(screen);
  }

  async function finishScreen(owner) {
    if (screen !== owner) return;
    const phase = game.chamber.phase;
    if (owner.action === 'finishSceneSeason') {
      // Feedback schedules the new season on its next frame. The summary has its own dialog.
      if (phase === 'brief') return;
      release(owner);
      if (phase === 'web_step') L.Web.open();
      return;
    }
    if (phase !== 'theatre') {
      release(owner);
      return;
    }
    const room = cameraKey(game.get().scene?.location);
    if (owner.room !== room) prepareShot(owner, room);
    await owner.ready;
    if (screen !== owner) return;
    const reveal = () => {
      if (screen !== owner) return;
      release(owner);
      L.Theatre.revealOpening();
    };
    // Reuse the incoming veil only while it is still opaque; otherwise finish it and cross cleanly.
    const veil = document.querySelector('.passage__veil');
    const covered = L.Passage.busy() && (!veil || Number(getComputedStyle(veil).opacity) >= 0.9);
    if (covered) reveal();
    else {
      if (L.Passage.busy()) await owner.crossing?.();
      if (screen !== owner) return;
      await L.Passage.cross('map', reveal, { room, instant: L.reducedMotion });
    }
  }

  async function transition(action, work, {room, origin} = {}) {
    const epoch = game.sessionEpoch;
    const start = async (crossing) => {
      const owner = showScreen(action);
      owner.crossing = crossing;
      try {
        return await work(owner);
      } finally {
        await finishScreen(owner);
      }
    };
    const mode = L.store.get('mode');
    if (mode !== 'map' && mode !== 'web') return start();
    let result, crossing;
    crossing = L.Passage.cross(mode === 'map' ? 'map' : 'slice', () => {
      if (epoch !== game.sessionEpoch) return;
      L.Console.close();
      result = start(() => crossing);
    }, { room, origin, instant: L.reducedMotion });
    await crossing;
    return result;
  }

  function enterScene(payload, room, origin) {
    if (active || screen || drawerRetry || L.Passage.busy()) return;
    const art = L.Shore.prepare(room);
    return transition('openScene', async owner => {
      prepareShot(owner, room, art);
      const entered = await execute('enterScene', payload);
      if (screen !== owner || !entered || game.chamber.phase !== 'prelude') return;
      return execute('openScene');
    }, {room, origin});
  }

  function openEnding(choice) {
    if (active || screen || drawerRetry) return;
    return transition('openEnding', async owner => {
      if (!game.chamber.pendingEnding) await execute('reserveEnding', choice);
      if (screen !== owner || !game.chamber.pendingEnding) return;
      const pending = game.chamber.pendingEnding;
      const room = cameraKey(pending.location);
      const art = pending.visualTheme && endingArt[pending.visualTheme]
        ? Promise.all([L.Shore.prepare(room), preloadArt(endingArt[pending.visualTheme])])
        : L.Shore.prepare(room);
      prepareShot(owner, room, art);
      return execute('openEnding');
    });
  }

  game.onRetry(attempt=>{
    if (attempt.action==='commit_scene_settlement') return;
    drawerRetry=attempt;
    const owner = screens[attempt.action] && !screen ? showScreen(attempt.action) : undefined;
    attempt.onActivity = activityFor(attempt.action);
    const hide=loading(attempt.action);
    const wait=llmWaitActions.has(attempt.action) ? L.Audio?.beginWait() : undefined;
    void attempt.result.then(({error})=>{
      if (drawerRetry!==attempt) {wait?.cancel();return;}
      drawerRetry=undefined;
      hide();
      if (error) {
        if (screen?.action === attempt.action) screen.session.freeze();
        wait?.error();
      } else {
        wait?.ready();
      }
      if (owner) void finishScreen(owner);
    });
  });

  async function recover(error, signal, title = '这一页暂时停住了', exit = {}) {
    if (signal.aborted || error?.name === 'AbortError' || error?.code==='MOUNT_STALE') return false;
    const controller=new AbortController(), head=game.checkpointId;
    const waiting=AbortSignal.any([signal,controller.signal]);
    const off=game.subscribe(()=>{if (head!==game.checkpointId) controller.abort();});
    let other=game.retryFor(error?.executionId), dialog, soundedError;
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
        const point=!stale && error?.recovery;
        const actions = [{id:'cancel',label:stale?'取消':exit.label ?? '取消'}];
        if (game.capabilities.inspector && !stale && !exit.local) actions.push({id:'settings',label:'打开工作台调模型'});
        const gm=point?.phase==='gm';
        const opening=point && exit.opening;
        if (opening) actions.push({id:'retry',label:'重新生成第一幕'});
        actions.push({id:point?'resume':'retry',label:stale?'返回当前画面':gm?'继续':'重新尝试'});
        const reason=game.failureMessages?.[error?.kind];
        const hint=gm ? '继续会保留已经完成的推演步骤。'
          : point?.phase==='delivery' ? '将重新确认本次交付。'
          : '将保留本轮输入，重新发送完整请求。';
        if (!exit.silentError && soundedError !== error) {
          soundedError = error;
          L.Audio?.agentError();
        }
        const choice=await L.Confirm.choose({title,signal:interaction,actions,dismissible:false,
          note:stale ? '观测进度已经更新。返回当前画面，再选择一次。'
            : exit.local ? '操作暂未确认。可以重试这一步，或返回当前画面。'
            : [reason,hint].filter(Boolean).join('')});
        if (other) continue;
        if (waiting.aborted || choice===null) return false;
        if (choice==='settings') {await game.openModelSettings(interaction);continue;}
        if (point && (choice==='resume' || choice==='retry')) return {...point,mode:choice};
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

  function run(action, payload, perform, recovery) {
    if (active || drawerRetry || screen) return;
    if (action === 'finishSceneSeason' && L.Passage.busy()) return;
    const work = () => execute(action, payload, perform, recovery);
    return screens[action] ? transition(action, work) : work();
  }

  async function execute(action, payload = {}, perform = send => send(), recovery) {
    if (active || drawerRetry) return;
    const controller = new AbortController(), {signal} = controller;
    active = controller;
    const request = game.prepareCommand(action,payload);
    const dialogue = action === 'respondScene';
    const head = game.checkpointId;
    const choice=typeof payload.pick==='number' ? game.chamber.turn?.script?.beats.at(-1)?.choices?.[payload.pick] : undefined;
    const pending=game.chamber.pendingEnding;
    const exit = action==='openEnding' && pending ? {label:'播放尾声底本',run:signal=>game.command('finishSceneNotesLocally',{decisionId:pending.decisionId},signal)}
      : action==='openScene' ? {opening:true,label:'取消入场',run:signal=>game.command('returnBeforeEntry',{openingAction:action},signal)}
      : dialogue && (payload.pick?.kind==='close' || choice?.intent==='close' || choice && ['monologue','montage'].includes(game.chamber.turn?.finale?.endingGenre))
        ? {label:game.chamber.turn?.finale ? '使用舞台底本收尾' : '使用本地默认继续',run:signal=>game.command('respondSceneLocally',payload,signal)}
      : action==='finishSceneSeason' ? {label:'使用本地默认继续',run:async signal=>{await game.command('finishSceneSeasonLocally',{},signal);L.Web.close();}}
      : ['departOuting','chooseOuting','completeOuting','claimInstrument'].includes(action) ? {local:true}
      : undefined;
    let fresh=recovery ?? false;
    const wait=llmWaitActions.has(action) ? L.Audio?.beginWait() : undefined;
    try {
      while (!signal.aborted) {
        const onActivity = activityFor(action);
        const closing = dialogue && (payload.pick?.kind === 'close' || choice?.intent === 'close');
        const hide=loading(action,{think:choice?.think, closing});
        let error;
        try {
          const result = await perform(() => request(signal, fresh, onActivity));
          wait?.ready();
          return result;
        } catch (failure) {
          error = failure;
        } finally {
          if (active===controller && !drawerRetry) hide();
        }
        if (error?.code==='HEAD_STALE' && head!==game.checkpointId) return;
        if (active === controller) screen?.session.freeze();
        const recovered=await recover(error,signal,undefined,exit);
        if (recovered?.mode) {fresh=recovered;continue;}
        if (recovered!==true) return recovered || undefined;
        // A confirmed failed execution gets a new request. An ambiguous transport loss must recover the original receipt.
        fresh=!!error?.executionId;
      }
    } finally {
      wait?.cancel();
      if (active === controller) active = undefined;
    }
  }

  return {
    run, recover, enterScene, openEnding, revealSeason,
    get opening() { return screen?.action === 'openScene' || screen?.action === 'openEnding'; },
    get busy() { return !!(active || drawerRetry || screen); },
  };
}
