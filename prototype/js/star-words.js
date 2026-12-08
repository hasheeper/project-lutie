import { updateEdgeBridge, updateReviewLabel } from './runtime/game/engine-v3.js';

export function createStarWords(game, gate) {
  const jobs = new Map();
  const run = () => game.select(s => s.run);
  let notice, sequence = 0;

  function live(job) {
    const state = run();
    if (job.controller.signal.aborted || game.sessionEpoch !== job.epoch || state.slice !== job.run.slice ||
        state.runIndex !== job.run.runIndex || state.turn?.seasonEndRequested || state.phase === 'summary' ||
        game.config.mode !== 'online') return false;
    if (job.edge) {
      const edge = state.web.edges[job.edge.id];
      return edge?.status === 'live' && edge.ends.every(id => state.web.nodes[id]?.alive);
    }
    const review = state.review;
    return review?.nodeId === job.nodeId && review.kind === 'grow_shield' && review.slice === state.slice &&
      state.web.nodes[job.nodeId]?.alive && job.ids.some(id => {
        const sat = state.web.satellites[id];
        return review.satelliteIds?.includes(id) && sat?.source === 'review' && sat.status === 'attached' &&
          sat.attachment.kind === 'star' && sat.attachment.starId === job.nodeId;
      });
  }
  function firstFailure() { return [...jobs.values()].find(job => job.failure); }
  function paint() {
    if (!notice) return;
    const job = firstFailure();
    notice.hidden = !job;
    notice.textContent = job ? job.label+'还没有落下 · 查看' : '';
  }
  function remove(job) {
    jobs.delete(job.id);
    job.controller.abort();
    paint();
  }
  function prune() {
    for (const job of jobs.values()) if (!live(job)) remove(job);
  }
  game.onSessionReset(() => { for (const job of jobs.values()) remove(job); });
  game.onRecordsChanged(prune);

  async function send(job) {
    job.failure = null;
    paint();
    try {
      if (!job.result) {
        const writer = await import('./runtime/llm/writer-fast.js');
        if (!live(job)) return;
        const args = [game.config, job.run];
        job.result = job.edge ? await writer.requestEdgeBridge(...args,...job.edge.ends,job.controller.signal)
          : await writer.requestReviewWord(...args,job.nodeId,job.controller.signal);
      }
      if (!live(job)) return;
      const before = game.select(s => s);
      const after = job.edge ? updateEdgeBridge(before,job.edge.id,job.result.value) :
        updateReviewLabel(before,job.ids,job.result.value);
      if (before !== after) {
        game.update(s => s === before ? after : s, true);
        if (game.select(s => s) !== after) throw Error('本地记录未能保存');
      }
      remove(job);
    } catch (error) {
      if (!live(job)) return;
      job.failure = error.diagnostic ?? {initial:{role:'fast',raw:'',elapsedMs:0,failure:error.message},repairTrace:[]};
      paint();
    }
  }
  async function recover() {
    const job = firstFailure();
    if (!job || job.recovering || gate.pending || !live(job)) return;
    job.recovering = true;
    try {
      const action = await gate.recover(job.failure,job.id,job.label,job.epoch,job.controller.signal,{lane:job.label,word:true});
      if (!live(job)) return;
      if (action === 'default') remove(job);
      if (action === 'retry') await send(job);
    } finally { job.recovering = false; paint(); }
  }
  function start(target) {
    const job = {...target, id:--sequence, controller:new AbortController(), epoch:game.sessionEpoch, run:run()};
    if (!live(job)) return;
    jobs.set(job.id,job);
    void send(job);
  }
  return {
    get recovering() { return [...jobs.values()].some(job => job.recovering); },
    edge(edge) { start({edge,label:'星线题词'}); },
    review(nodeId,ids) { if (ids?.length) start({nodeId,ids,label:'温习短词'}); },
    attach(button) { notice = button; notice.addEventListener('click',recover); paint(); },
  };
}
