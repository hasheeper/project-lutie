import { createPresenceOrb } from './presence-orb.js';

export function installAgentPresence(stage) {
  const layer = stage.querySelector('#agentPresence');
  const host = layer.querySelector('.presence-orb');
  const info = layer.querySelector('.presence-info');
  const list = layer.querySelector('ol');
  const dialog = stage.querySelector('#dialog');
  const inline = dialog.querySelector('.presence-inline');
  const inlineCopy = inline.querySelector('.presence-copy');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let session, patchStep, detachSignal;
  const fades = new WeakMap();
  let orb, focus, exit, inlineTimer, dialogPending = false;
  let locked = [];

  function copy(target, label, animate = true) {
    const prior = target.lastElementChild;
    const running = fades.get(target);
    if (running && animate && !motion.matches) {
      running.latest = label;
      return;
    }
    if (!running && prior?.textContent === label) return;
    const next = document.createElement('span');
    next.textContent = label;
    if (!animate || !prior || motion.matches) {
      fades.delete(target);
      for (const el of target.children) el.getAnimations().forEach(a => a.cancel());
      target.replaceChildren(next);
      return;
    }
    prior.setAttribute('aria-hidden', 'true');
    target.replaceChildren(prior, next);
    const fade = prior.animate([{opacity:1},{opacity:0}], {duration:160, fill:'forwards'});
    next.animate([{opacity:0},{opacity:1}], {duration:160});
    const transition = {latest:label};
    fades.set(target, transition);
    fade.finished.then(() => {
      if (fades.get(target) !== transition) return;
      fades.delete(target);
      prior.remove();
      if (target.isConnected && transition.latest !== label) copy(target, transition.latest);
    }, () => {});
  }

  function setRowState(row, state) {
    row.dataset.state = state;
    const prefix = {active:'进行中', response:'收到回应', recorded:'已记录', done:'已完成', stopped:'已停止'};
    row.setAttribute('aria-label', prefix[state] + '，' + row.querySelector('.presence-copy').textContent);
  }

  // The window keeps the latest three messages. Its children move in stage
  // coordinates, so a second arrival can retarget a scroll already in progress.
  function appendRow(id, label, state) {
    list.querySelector('[data-leaving]')?.remove();
    if (list.children.length === 3) {
      const first = list.firstElementChild;
      if (motion.matches) first.remove();
      else {
        first.dataset.leaving = '';
        first.setAttribute('aria-hidden', 'true');
        first.style.setProperty('--slot', -1);
        const departure = first.animate([{opacity:1},{opacity:0}], {duration:300, fill:'forwards'});
        departure.finished.then(() => first.remove(), () => {});
      }
    }
    const row = document.createElement('li');
    row.innerHTML = '<i class="presence-dot" aria-hidden="true"></i><span class="presence-copy"></span><i class="presence-check" aria-hidden="true"></i>';
    row.dataset.step = id;
    row.querySelector('.presence-copy').textContent = label;
    setRowState(row, state);
    list.append(row);
    const visible = list.querySelectorAll('li:not([data-leaving])');
    visible.forEach((el, index) => el.style.setProperty('--slot', index));
    if (!motion.matches) row.animate([{opacity:0, translate:'0 60%'},{opacity:1, translate:'0 0'}],
      {duration:300, easing:'cubic-bezier(.2,.72,.25,1)'});
    return row;
  }

  function showTransition({title, en = '', tone, signal, steps = []}) {
    clearDialogLoading();
    detachSignal?.(); detachSignal = null;
    if (exit) { exit.forEach(a => a.cancel()); exit = null; }
    if (layer.hidden) {
      focus = document.activeElement;
      locked = [...stage.querySelectorAll(':scope > .hud')].filter(el => !el.inert);
      locked.forEach(el => { el.inert = true; });
    }
    stage.setAttribute('data-presence', '');
    window.Lutie.Water.setPresenceLight(true);
    layer.removeAttribute('data-frozen');
    layer.hidden = false;
    layer.querySelector('h2').textContent = title;
    layer.querySelector('small').textContent = en;
    list.replaceChildren();
    orb ??= createPresenceOrb(host);
    orb.show(tone === 'warm');
    const active = new Map(), completed = new Set(), seen = new Set();
    const current = () => session === handle && !exit && !layer.hidden;
    const live = () => current() && !layer.hasAttribute('data-frozen');

    function activity({id, type, label, eventId}) {
      if (!live() || !id || completed.has(id) || (eventId && seen.has(eventId))) return;
      if (!['start','response','complete'].includes(type)) return;
      const previous = active.get(id);
      if (type === 'start' && previous) return;
      if (!label && !previous) return;
      if (eventId) seen.add(eventId);
      const priorRow = previous?.row;
      const visible = priorRow?.parentNode === list && !priorRow.hasAttribute('data-leaving');
      if (type === 'response' && previous?.label === label && !eventId) return;

      const state = {start:'active', response:'response', complete:'done'}[type];
      let row = priorRow;
      if (label && label !== previous?.label && !(type === 'complete' && previous && !visible)) {
        if (visible) setRowState(priorRow, 'recorded');
        row = appendRow(id, label, state);
      } else if (visible) setRowState(priorRow, state);

      if (type === 'complete') { active.delete(id); completed.add(id); }
      else active.set(id, {label:label ?? previous.label, row});
      orb.activity(type,active.size);
    }
    function freeze(reason = 'error') {
      if (!live()) return;
      const interrupted = reason === 'interrupt';
      layer.dataset.frozen = interrupted ? 'interrupt' : 'error';
      layer.querySelector('h2').textContent = interrupted ? '回应已中断' : '处理遇到错误';
      layer.querySelector('small').textContent = interrupted ? 'AGENT · INTERRUPTED' : 'AGENT · ERROR';
      for (const {row} of active.values()) if (row?.parentNode === list) setRowState(row, 'stopped');
      orb.freeze();
    }
    // Old callers may supply future labels up front. They become visible only
    // if that specific activity actually starts.
    const pending = new Map(steps.filter(s => s.state === 'pending').map(s => [s.id,s.label]));
    patchStep = (id, {state, label}) => {
      if (state === 'pending') { if (label) pending.set(id,label); return; }
      const type = state === 'done' ? 'complete' : active.has(id) ? 'response' : 'start';
      activity({id, type, label:label ?? pending.get(id)});
      pending.delete(id);
    };
    const handle = {activity, freeze, isLive:live, hide:options => current() ? hide(options) : Promise.resolve()};
    session = handle;
    for (const step of steps) {
      if (step.state !== 'pending') activity({...step,type:step.state === 'done' ? 'complete' : 'start'});
    }
    if (signal) {
      const interrupt = () => freeze('interrupt');
      signal.addEventListener('abort', interrupt, {once:true});
      detachSignal = () => signal.removeEventListener('abort', interrupt);
      if (signal.aborted) interrupt();
    }
    layer.focus({preventScroll:true});
    return handle;
  }
  function clearDialogLoading() {
    clearTimeout(inlineTimer);
    dialogPending = false;
    inline.hidden = true;
    dialog.removeAttribute('data-agent-loading');
    fades.delete(inlineCopy);
    inlineCopy.replaceChildren();
  }
  function showDialogLoading(label = '她正在感受你的回应…') {
    if (!layer.hidden) return;
    if (dialogPending) { updateDialogLoading(label); return; }
    dialogPending = true;
    copy(inlineCopy, label, false);
    // A fast first line takes over in the same tick without showing a spinner.
    inlineTimer = setTimeout(() => {
      dialog.setAttribute('data-agent-loading', 'true');
      inline.hidden = false;
    }, 180);
  }
  function updateDialogLoading(label) {
    if (dialogPending) copy(inlineCopy, label, !inline.hidden);
  }
  async function hide({instant = false} = {}) {
    clearDialogLoading();
    if (layer.hidden) return;
    if (!instant && !motion.matches) {
      exit ??= [host,info].map(el => el.animate([{opacity:1},{opacity:0,translate:'0 -4px'}],
        {duration:260, easing:'ease-in', fill:'both'}));
      const pending = exit;
      await Promise.allSettled(pending.map(a => a.finished));
      if (exit !== pending) return;
    }
    exit?.forEach(a => a.cancel()); exit = null;
    detachSignal?.(); detachSignal = null; session = null; patchStep = null;
    list.replaceChildren(); orb.stop(); layer.hidden = true;
    window.Lutie.Water.setPresenceLight(false);
    stage.removeAttribute('data-presence'); layer.removeAttribute('data-frozen');
    locked.forEach(el => { el.inert = false; }); locked = [];
    if (focus?.isConnected && !focus.closest('[inert]') && (!document.activeElement || [document.body,layer].includes(document.activeElement))) {
      focus.focus({preventScroll:true});
    }
    focus = null;
  }
  const events = ['pointerdown','pointerup','click','wheel','keydown','keyup'];
  for (const type of events) window.addEventListener(type, event => {
    if (layer.hidden && !dialogPending) return;
    if (stage.dataset.modal || (event.metaKey || event.ctrlKey || event.altKey)) return;
    if (layer.hidden && !dialog.contains(event.target) && !['keydown','keyup'].includes(type)) return;
    event.preventDefault(); event.stopImmediatePropagation();
  }, {capture:true, passive:false});

  return {showTransition, updateStep: (id, patch) => patchStep?.(id, patch), pulse: value => { if (session?.isLive()) orb.pulse(value); }, freezeForError: () => session?.freeze(), hide,
    showDialogLoading, updateDialogLoading, clearDialogLoading, isActive: () => !layer.hidden || dialogPending};
}
