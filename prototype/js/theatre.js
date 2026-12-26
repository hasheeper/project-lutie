import { FIRST_MEETING } from './runtime/game/nursery-memory.js';
import {twoBeat} from './runtime/game/endings.js';
import {currentName} from './runtime/game/concept-graph.js';
import {showExposure, exposureMoment, glimmer} from './ending-exhibit.js';
import {choiceKnot, choiceKnotStage, currentKnot} from './runtime/game/waning.js';
import { choiceHint, bindForecastIntent, tendencyPreview } from './forecast-display.js';
import { yearStamp, seasonStamp } from './season-brief.js';
import { renderLedger, flyLedger, skipLedgerFlight } from './settle-ledger.js';
import { formatBeatText } from './memory-record.js';
import { placeNames, guestArt, endingArt, preloadArt } from './scene-backgrounds.js';
import { lutiePerformance, sceneChoiceIndices } from './runtime/game/providers.js';
import { sceneSelection } from './runtime/game/scenes-v3.js';


/* The short first-person AVG slice, followed by a retrospective observation journal.

   During the live scene (prelude | act | choice), ALL narration and dialogue
   flow beat by beat through the single main bottom AVG dialogue box:
     · speaker: 'inner'  — Yuma's natural first-person thought / live action
     · speaker: 'yuma'   — Yuma speaking aloud (YUMA)
     · speaker: 'lutie'  — Lutie's shy, sparse reply (LUTIE, serif)
   No live "observation log" crowds the left wing.

   Only AFTER the live scene ends (settle) does Yuma's retrospective
   observation journal card appear — a short diary note written after
   bringing her back to the water, one saved quote snapshot, and the
   quarter's concept & vital tally.                                            */
export function installTheatre(L, game, {
  carryForward,
  applyChoice, attachScript, cacheScript, commitAction, commitOuting, contextFor, enterWebStep,
  finishWebStep, previewSlice, recallCase, setBeat, settleSlice, settleWithLedger, provider,
  startScene, prepareScene, prepareReply, seasonFlow, closeSeason, sceneRoom = run => run.turn.target, sceneText = formatBeatText, gains,
  hosted, hostedFlow, exposeEnding, choiceImpact, knotMeta, previewChoice = (run, k) => applyChoice(run, k),
}) {

  async function hostedAction(action,payload={},recovery) {
    if (hostedFlow.busy) return false;
    const epoch=hosted.sessionEpoch, head=hosted.checkpointId;
    const receipt=await hostedFlow.run(action,payload,undefined,recovery);
    if (epoch!==hosted.sessionEpoch) return false;
    if (!receipt && action==='chooseOuting' && head===hosted.checkpointId && phase==='choice') {
      openChoices(beats[fork].choices);
    } else if (!receipt && action==='respondScene' && head===hosted.checkpointId && phase==='choice') {
      frame=null;
      render(true);
    }
    return !!receipt;
  }
  const PAUSE = { '…': 75, '，': 130, '、': 110, '。': 170, '？': 170, '！': 170, '—': 70 };

  /* ── State ────────────────────────────────────────────── */

  let auto = false, autoTimer = 0;
  let backlog, lines, restoreScreen, logKey, autoKey, hideKey, leaveKey, closeKey, restoreKey;
  let hideOrigin, saveOrigin;
  let wakeKey = '';
  const streamedLines = new Map();
  let transcriptVisit;
  function setAuto(on) {
    auto = !!on && phase !== 'choice';
    autoKey?.setAttribute('aria-pressed', String(auto));
    scheduleAuto();
  }
  function theatreBlocked() {
    return L.store.get('mode') !== 'observe' || stage.matches('[data-title="open"], [data-title="leaving"], [data-modal], [data-ceremony], [data-presence], [data-opening]') ||
      L.Passage.busy() || L.SaveFolio?.isOpen();
  }
  function readingControlsAvailable() {
    return (phase === 'act' || phase === 'choice') && !replay && !theatreBlocked() && !backlog.open && !restoreScreen.open;
  }
  function scheduleAuto() {
    clearTimeout(autoTimer);
    autoKey?.classList.remove('is-counting');
    if (!auto || !ready || phase !== 'act' || document.hidden || !readingControlsAvailable()) return;
    const dwell = L.store.get('dwellMs') || 3000;
    autoKey.style.setProperty('--auto-dwell', dwell + 'ms');
    // Restart the visual clock even if a new beat is revealed in the same frame.
    void autoKey.offsetWidth;
    autoKey.classList.add('is-counting');
    autoTimer = setTimeout(() => {
      if (readingControlsAvailable() && !document.hidden) next(true);
    }, dwell);
  }
  function backlogEdges() {
    lines.classList.toggle('is-scroll-top', lines.scrollTop > 1);
    lines.classList.toggle('is-scroll-bot', lines.scrollHeight - lines.clientHeight - lines.scrollTop > 1);
  }
  function readingFocus() {
    return dialogEl.contains(document.activeElement) || choicesEl.contains(document.activeElement)
      ? document.activeElement : dialogEl;
  }
  function restoreReadingFocus(origin) {
    if (!readingControlsAvailable()) return;
    const visible = origin?.checkVisibility?.({ visibilityProperty: true }) && !origin.disabled;
    (visible ? origin : dialogEl).focus({ preventScroll: true });
  }
  let backlogLocked = [];
  function closeBacklog() {
    if (!backlog.open) return;
    delete stage.dataset.backlog;
    backlog.close();
    backlogLocked.forEach(el => { el.inert = false; });
    backlogLocked = [];
    restoreReadingFocus(logKey);
  }
  function openBacklog() {
    if (!readingControlsAvailable()) return;
    setAuto(false);
    const place = game.get().turn?.outing ? scene().where
      : placeNames[L.Shore.place() || 'pool'] ?? scene().where.replace(/^\d+\s*/, '');
    backlog.querySelector('.dialog-backlog__scene').textContent = place + ' · 第 ' + pad(L.Vitals.get().cycle) + ' 年';
    lines.replaceChildren();
      const append = (who, text, name) => {
      const row = document.createElement('p'), label = document.createElement('small');
      row.dataset.speaker = who;
      label.textContent = who === 'npc' ? (name || '来客') : { inner: '—', yuma: 'YUMA', lutie: 'LUTIE', choice: '✦ 抉择' }[who];
      row.append(label, document.createTextNode(text));
      lines.append(row);
    };
    for (const [i,b] of beats.slice(0,index+1).entries()) {
      const text = i === index && !ready && phase !== 'choice'
        ? activeSpans.filter(span=>span.classList.contains('is-on')).map(span=>span.textContent).join('') : streamedLines.get(i) ?? fill(b.text);
      if (text) append(b.speaker, text, b.name);
      if (decisions.has(i)) append('choice', decisions.get(i));
    }
    backlogLocked = Array.from(stage.children).filter(el => el !== backlog && el.id !== 'actionConfirm' && !el.inert);
    backlogLocked.forEach(el => { el.inert = true; });
    stage.dataset.backlog = 'open';
    backlog.show();
    lines.scrollTop = lines.scrollHeight;
    backlogEdges();
    backlog.focus({ preventScroll: true });
  }
  let restoreLocked = [];
  function setHudHidden(on) {
    if (on === restoreScreen.open || (on && !readingControlsAvailable())) return;
    if (on) {
      hideOrigin = readingFocus();
      stage.dataset.hudHidden = 'true';
      restoreLocked = Array.from(stage.children).filter(el => el !== restoreScreen && el.id !== 'actionConfirm' && !el.inert);
      restoreLocked.forEach(el => { el.inert = true; });
      restoreScreen.show();
      restoreScreen.querySelector('button')?.focus({ preventScroll: true });
    } else {
      delete stage.dataset.hudHidden;
      restoreScreen.close();
      restoreLocked.forEach(el => { el.inert = false; });
      restoreLocked = [];
      restoreReadingFocus(hideOrigin);
      hideOrigin = null;
    }
    scheduleAuto();
  }
  function openSave() {
    if (reply || !readingControlsAvailable()) return;
    setAuto(false);
    saveOrigin = readingFocus();
    L.SaveFolio?.open('save');
  }
  function closeReadingOverlays() {
    closeBacklog();
    setHudHidden(false);
  }
  let stage = null;
  let endingPlateEl = null;
  let guestEl = null, guestArtEl = null, guestKey = '';
  let dialogEl = null;
  let dialogSpeakerEl = null;
  let whisperEl = null;
  let dotsEl = null;
  let choicesEl = null, knotTipEl = null, freeForm, freeField, freeSend, suggestion, composing = false;
  let drops = [], choiceTemplate;
  let visibleChoices = [];
  let notesEl = null;
  let whereEl = null;
  let replayHead = null;
  let replayDecision = null;

  let phase = 'idle';         // idle | prelude | act | choice | settle
  let play = null;
  let beats = [];             // active beat sequence (fork branch inserted after pick)
  let decisions = new Map();
  let fork = 0;               // index of the choice beat
  let index = -1;
  let picked = -1;
  let ready = false;          // current beat finished typing and may advance
  let typing = 0;
  let heard = 0;
  let lastHeard = 0;
  let tick = 0;
  let departing = false;
  let frame = null;            // Last persisted cursor rendered on the pane.
  let request = null;          // Pending content for this visit to the prelude.
  let reply = null;
  let waitingForJournal = false;
  let journalFailure, journalDialog, journalWait;
  function syncJournal(turn) {
    const waiting=!!turn?.journalRequested;
    if (!waiting) {
      if (waitingForJournal) {
        L.AgentPresence?.clearDialogLoading();
        if (journalFailure) journalWait?.cancel();
        else journalWait?.ready();
        journalWait=undefined;
      }
      waitingForJournal=false;
      journalDialog?.abort();
      return;
    }
    waitingForJournal=true;
    const failure=journalFailure?.id===turn.closingDecisionId && journalFailure;
    if (!failure) {
      if (!journalWait) journalWait=L.Audio?.beginWait();
      L.AgentPresence?.showDialogLoading('正在整理这一页手记…');
      return;
    }
    journalWait?.cancel();
    journalWait=undefined;
    L.AgentPresence?.clearDialogLoading();
    if (!hosted || failure.offered || journalDialog) return;
    failure.offered=true;
    const controller=new AbortController();
    journalDialog=controller;
    void hostedFlow.recover(failure.error,controller.signal,'这一页手记还没有写好',{
      label:'使用本地手记继续',run:signal=>hosted.command('finishSceneNotesLocally',{decisionId:turn.closingDecisionId},signal),
    }).then(retry=>{
      if (journalDialog===controller) journalDialog=undefined;
      if ((retry===true || retry?.mode) && journalFailure===failure && game.get().turn?.journalRequested)
        void retryJournal(turn,retry?.mode ? retry : undefined);
    });
  }

  async function retryJournal(turn,recovery) {
    if (hostedFlow.busy) return;
    const failed=journalFailure;
    journalFailure=undefined;
    syncJournal(turn);
    if (!await hostedAction('retrySceneNotes',{decisionId:turn.closingDecisionId},recovery) &&
        game.get().turn?.closingDecisionId===turn.closingDecisionId && game.get().turn?.journalRequested && !journalFailure) {
      journalFailure=failed ?? {id:turn.closingDecisionId,offered:true};
      syncJournal(game.get().turn);
    }
  }
  let skipMotion = false;
  let replay = null;
  const timers = new Set();
  const watchers = [];

  const pad = (n) => String(n).padStart(2, '0');

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }

  function clear() {
    L.setSpeaking?.(false);
    typing += 1;
    finishTyping = null;
    streaming = false;
    pageQueue = [];
    pageIndex = 0;
    pageOnDone = null;
    timers.forEach(clearTimeout);
    timers.clear();
  }

  function scene() {
    if (replay) return { key: replay.room, where: replay.where };
    const room = L.Rooms?.chosen();
    return { key: game.get().turn?.target || room?.key || 'office',
      where: play?.where || room?.where || '02 错层观察室' };
  }

  function fill(text) {
    const { cycle, hydCap } = L.Vitals.get();
    return sceneText(text, { cycle, hydCap, where: scene().where });
  }

  function setPhase(next) {
    phase = next;
    if (next !== 'act' && next !== 'choice') closeReadingOverlays();
    autoKey.disabled = next === 'choice';
    stage.dataset.scene = next;
    leaveKey.hidden = !canLeaveScene();
    notesEl.inert = next !== 'settle';
    stage.toggleAttribute('data-slice', next !== 'idle');
    stage.toggleAttribute('data-play', next === 'act' || next === 'choice' || next === 'settle');
    L.Vitals.refresh();
    watchers.forEach((fn) => fn(next));
  }

  function setReady(value) {
    ready = value;
    dialogEl.classList.toggle('is-ready', value && phase !== 'settle');
    notesEl.classList.toggle('is-ready', value && phase === 'settle');
    scheduleAuto();
  }

  function setSpeaker(who, name, { clearTag = false } = {}) {
    const speaker = who || 'lutie';
    dialogEl.dataset.speaker = speaker;
    if (speaker === 'inner') {
      if (clearTag) {
        dialogEl.dataset.speakerTag = '';
        if (dialogSpeakerEl) dialogSpeakerEl.textContent = '';
      }
      return;
    }
    dialogEl.dataset.speakerTag = speaker;
    const label = speaker === 'yuma' ? 'YUMA' : speaker === 'npc' ? (name || '来客') : 'LUTIE';
    if (dialogSpeakerEl) dialogSpeakerEl.textContent = label;
  }

  function resolveGuest(list, upTo) {
    let key = '';
    const end = Math.min(upTo, list.length - 1);
    for (let i = 0; i <= end; i++) {
      const sil = list[i]?.silhouette;
      if (sil === 'none') key = '';
      else if (sil && guestArt[sil]) key = sil;
    }
    return key;
  }

  function setGuest(key, speaking) {
    if (!guestEl) return;
    const active = key && guestArt[key] ? key : '';
    if (!active) {
      delete stage.dataset.guest;
      delete stage.dataset.guestFocus;
      guestEl.classList.remove('is-present', 'is-speaking');
      return;
    }
    if (guestKey !== active) {
      guestKey = active;
      guestArtEl.src = guestArt[active];
    }
    stage.dataset.guest = active;
    stage.dataset.guestFocus = speaking ? 'speak' : 'listen';
    guestEl.classList.add('is-present');
    guestEl.classList.toggle('is-speaking', !!speaking);
  }

  function paintHead() {
    const now = L.Vitals.get();
    const where = scene().where;
    whereEl.textContent = where;
    notesEl.querySelector('#notesIndex').textContent = seasonStamp(now.slice);
  }

  /* ── Zero-reflow character-fade AVG typewriter ─────────── */

  let activeSpans = [];
  let streaming = false;
  let finishTyping = null;
  let pageQueue = [];
  let pageIndex = 0;
  let pageOnDone = null;

  const SENTENCE_END = /[。！？!?…]/u;
  const CLAUSE_BREAK = /[，,；;、—]/u;
  const CLOSING_QUOTE = /[”’」』）》\]"]/u;

  function splitDialoguePages(fullText) {
    const maxHeight = whisperEl.clientHeight;
    if (!fullText || maxHeight <= 0 || whisperEl.clientWidth <= 0) return [fullText];
    whisperEl.textContent = fullText;
    if (whisperEl.scrollHeight <= maxHeight + 2) return [fullText];

    const pages = [];
    let rest = Array.from(fullText);
    for (let guard = 0; guard < 8 && rest.length; guard++) {
      whisperEl.textContent = rest.join('');
      if (whisperEl.scrollHeight <= maxHeight + 2) {
        pages.push(rest.join(''));
        rest = [];
        break;
      }
      let lo = 1, hi = rest.length - 1, fit = 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        whisperEl.textContent = rest.slice(0, mid).join('');
        if (whisperEl.scrollHeight <= maxHeight + 2) {
          fit = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      const floor = Math.max(1, Math.floor(fit * 0.42));
      let cut = -1;
      for (let k = fit; k >= floor; k--) {
        if (SENTENCE_END.test(rest[k - 1])) {
          let end = k;
          while (end < fit && CLOSING_QUOTE.test(rest[end])) end++;
          cut = end;
          break;
        }
      }
      if (cut < 0) {
        for (let k = fit; k >= floor; k--) {
          if (CLAUSE_BREAK.test(rest[k - 1])) { cut = k; break; }
        }
      }
      if (cut < 0) cut = fit;
      pages.push(rest.slice(0, cut).join('').trimEnd());
      rest = Array.from(rest.slice(cut).join('').trimStart());
    }
    if (rest.length) pages.push(rest.join(''));
    return pages.filter(Boolean);
  }

  function turnSubPage() {
    if (pageIndex + 1 >= pageQueue.length) return false;
    pageIndex += 1;
    const isLast = pageIndex === pageQueue.length - 1;
    const cb = isLast ? pageOnDone : () => setReady(true);
    setReady(false);
    sayPage(pageQueue[pageIndex], false, cb);
    return true;
  }

  function revealAll() {
    if (streaming) return;
    L.setSpeaking?.(false);
    typing += 1;
    for (let i = 0; i < activeSpans.length; i++) activeSpans[i].classList.add('is-on');
    const cb = finishTyping;
    finishTyping = null;
    if (cb) cb();
  }

  function appendStream(chunk) {
    if (phase !== 'act' || replay || typeof chunk !== 'string' || !chunk) return;
    if (!streaming) {
      typing++; streaming = true; setReady(false); activeSpans = []; whisperEl.replaceChildren();
      finishTyping = pageOnDone || finishTyping || (() => arrive(beats[index]));
    }
    const fragment = document.createDocumentFragment();
    for (const ch of chunk) {
      const span = document.createElement('span'); span.className='ch is-on'; span.textContent=ch;
      activeSpans.push(span);fragment.append(span);
    }
    whisperEl.append(fragment); L.setSpeaking?.(dialogEl.dataset.speaker === 'lutie');
    L.Audio?.speak(dialogEl.dataset.speaker, chunk, L.store.get('mood'));
  }
  function finishStream() {
    if (!streaming) return;
    streamedLines.set(index, whisperEl.textContent);
    streaming=false; L.setSpeaking?.(false);
    const done=finishTyping; finishTyping=null; done?.();
  }
  function say(text, instant, onDone) {
    streaming = false;
    const full = replay ? text : fill(text);
    const pages = splitDialoguePages(full);
    if (pages.length > 1) {
      pageQueue = pages;
      pageOnDone = onDone || null;
      if (instant) {
        pageIndex = pages.length - 1;
        sayPage(pageQueue[pageIndex], true, onDone);
      } else {
        pageIndex = 0;
        sayPage(pageQueue[0], false, () => setReady(true));
      }
      return;
    }
    pageQueue = [];
    pageIndex = 0;
    pageOnDone = null;
    sayPage(full, instant, onDone);
  }

  function sayPage(full, instant, onDone) {
    streaming=false;
    const run = ++typing;
    const chars = Array.from(full);

    // Pre-lay out all characters upfront so line breaks never jitter or reflow mid-type.
    const frag = document.createDocumentFragment();
    const immediate = instant || L.reducedMotion;
    activeSpans = chars.map((ch) => {
      const span = document.createElement('span');
      span.className = immediate ? 'ch is-on' : 'ch';
      span.textContent = ch;
      frag.appendChild(span);
      return span;
    });
    whisperEl.replaceChildren(frag);

    if (immediate) {
      finishTyping = null;
      if (onDone) onDone();
      return;
    }

    const speaker = dialogEl.dataset.speaker;
    const expression = L.store.get('mood');
    finishTyping = onDone || null;
    const pace = L.store.get('pace') || 1;
    const base = speaker === 'lutie' ? 44 : 28;
    let i = 0;

    (function stepChar() {
      if (run !== typing) return;
      if (i >= activeSpans.length) {
        L.setSpeaking?.(false);
        const cb = finishTyping;
        finishTyping = null;
        if (cb) cb();
        return;
      }
      activeSpans[i].classList.add('is-on');
      const ch = chars[i++];
      if (speaker === 'lutie') {
        L.setSpeaking?.(!Object.hasOwn(PAUSE, ch));
        L.Audio?.speak(speaker, ch, expression);
      }
      setTimeout(stepChar, (PAUSE[ch] || base) * pace);
    })();
  }

  /* ── The prelude ──────────────────────────────────────── */

  function arm(room, itemId) {
    const key = typeof room === 'string' ? room : room?.key || L.Shore.place() || L.Rooms?.chosen()?.key || 'office';
    game.update(s => commitAction(s, key, itemId));
  }

  function armLookback() {
    game.update(s => {
      const recalled = recallCase(s);
      return recalled === s ? s : commitAction(recalled,'pool');
    });
  }

  function armOuting(dest, mode) {
    game.update(s => commitOuting(s,dest,mode));
  }

  function loadScript() {
    const visit = {};
    request = visit;
    const run = game.get();
    if (run.turn.script) {
      visit.promise = Promise.resolve(run.turn.script);
      return visit;
    }
    visit.promise = Promise.resolve().then(() => provider.generateSlice(contextFor(run))).then(script => {
      if (request !== visit || game.get().turn !== run.turn) return null;
      const prepared = game.update(s => cacheScript(s, script));
      if (!prepared.turn?.script) throw new Error('Invalid slice content');
      return prepared.turn.script;
    }).catch(() => {
      if (request === visit && game.get().phase === 'prelude') {
        request = null;
        say('观察记录一时没有送达。轻触对话框，重新接收。', true);
      }
      return null;
    });
    return visit;
  }

  function prelude() {
    clear();
    clearInterval(tick);
    heard = 0;
    lastHeard = 0;
    closeChoices();
    setGuest('', false);
    setSpeaker('inner', '', { clearTag: true });
    L.$$('i', dotsEl).forEach(dot => dot.classList.remove('is-heard'));
    setPhase('prelude');
    setReady(false);
    if (hosted) {
      whisperEl.replaceChildren();
      void begin();
      return;
    }
    const outing = game.get().turn?.outing;
    let intro = L.Shore.place() ? '我把东西放好，在房间里坐下。轻点画面，开始这一季的相处。'
      : '先敲一敲观察窗，或者拨亮一点光吧——她听见动静就会游过来。';
    const run = game.get();
    if (run.nurseryMemory && run.turn?.eventId === FIRST_MEETING) {
      intro = run.nurseryMemory.echo ? '她还没游远。我在窗边坐了下来。' : '我挨着观察窗坐下，等水里的光慢慢靠近。';
    }
    if (outing) intro = outing.mode === 'solo' ? '我带好采买单，轻轻掩上舱门。露缇隔着玻璃望过来。'
      : '便携水箱稳稳落在脚边。我检查了一遍箱扣，等她在水里安顿好。';
    say(intro,false);
    if (!startScene) loadScript();
    tick = setInterval(hear, 1500);
  }

  function hear() {
    if (hosted || phase !== 'prelude' || L.store.get('mode') !== 'observe') return;
    const now = performance.now();
    if (now - lastHeard < 400) return;
    lastHeard = now;
    heard += 1;
    L.$$('i', dotsEl).forEach((dot, n) => dot.classList.toggle('is-heard', n < heard));
    if (heard >= 3) {
      clearInterval(tick);
      later(() => begin(), 550);
    }
  }

  async function begin(instant = false) {
    if (game.get().phase !== 'prelude' || (!instant && L.store.get('mode') !== 'observe')) return false;
    clearInterval(tick);
    if (hosted) return theatreBlocked() ? false : hostedAction('openScene');
    if (seasonFlow?.shouldOpen(game.get())) {
      if (L.Title?.inMenu()) return false;
      await seasonFlow.open();
      return game.get().phase === 'theatre';
    }
    if (startScene) {
      const turn=game.get().turn;
      const prepared=prepareScene?.();
      if (prepared) await prepared.load;
      if (game.get().turn!==turn || game.get().phase!=='prelude' || L.store.get('mode')!=='observe') return false;
      skipMotion = instant;
      try { game.update(prepared?.commit ?? startScene); } finally { skipMotion = false; }
      return game.get().phase === 'theatre';
    }
    const visit = request || loadScript();
    const script = await visit.promise;
    if (!script || request !== visit || game.get().phase !== 'prelude' || (!instant && L.store.get('mode') !== 'observe')) return false;
    request = null;
    skipMotion = instant;
    if (!instant) L.Passage.cue('act');
    game.update(s => attachScript(s, script));
    skipMotion = false;
    return true;
  }

  /* ── A live beat ──────────────────────────────────────── */

  let clearGlimmer;
  function show(i, instant) {
    clear();
    typing += 1;
    index = i;
    const beat = beats[i];
    if (!beat) {
      game.update(settleWithLedger);
      return;
    }

    const ending=game.get().turn?.finale;
    if (ending && !replay) {
      const moment = exposureMoment(i, beats.length, fork, picked >= 0);
      exposeEnding?.(moment);
      if (ending.wildStyle==='C' && picked>=0 && i===beats.length-1) clearGlimmer=glimmer();
    }
    presentBeat(beat, instant, () => arrive(beat));
  }

  function presentBeat(beat, instant, onDone, sequence = beats, at = index) {
    setReady(false);
    setSpeaker(beat.speaker, beat.name);
    setGuest(resolveGuest(sequence, at), beat.speaker === 'npc');
    const cue = lutiePerformance(sequence, at);
    const skip = !!instant || L.reducedMotion;
    stage.dataset.glow = cue.glow;
    if (L.setExpression) L.setExpression(cue.expression, {
      accent: skip ? undefined : cue.accent,
      glow: cue.glow,
      flash: skip ? undefined : cue.flash,
      body: cue.body,
      quietBody: skip || (!beat.expression && !cue.body && !cue.flash && !beat.pulse),
      speechPulse: beat.speaker === 'lutie' && !skip && !cue.flash && !beat.pulse,
      glassTouch: beat.glassTouch ?? false,
      pulse: !!beat.pulse && !cue.flash,
    });
    else L.store.set('mood', cue.expression);

    say(beat.text, instant, () => {
      if (cue.afterLine && !instant && !L.reducedMotion) L.replyGesture?.(cue.afterLine);
      onDone();
    });
  }

  function arrive(beat) {
    if (beat.choices && picked < 0) {
      setAuto(false);
      setPhase('choice');
      openChoices(beat.choices);
    } else {
      setReady(true);
    }
  }

  /* ── The choice ───────────────────────────────────────── */

  // Scale only the baked glass, never the type. Long answers set their own
  // row height and share the same two cached surfaces at every font size.
  const replyGlass = new ResizeObserver(entries => {
    for (const {target, borderBoxSize} of entries) {
      const {inlineSize, blockSize} = borderBoxSize[0];
      if (!inlineSize || !blockSize) continue;
      let film = target.querySelector('.reply-film');
      if (!film) {
        film = document.createElement('span');
        film.className = 'glass reply-film';
        film.dataset.glass = target === freeForm ? 'sceneInput' : 'choice';
        film.setAttribute('aria-hidden', 'true');
        target.prepend(film);
        L.Glass.mount(film);
      }
      const {w, h} = L.Shapes[film.dataset.glass];
      film.style.transform = `scale(${inlineSize / w}, ${blockSize / h})`;
    }
  });

  const KNOT_EMBLEMS = {
    keep: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1.5L9.55 6.45L14.5 8L9.55 9.55L8 14.5L6.45 9.55L1.5 8L6.45 6.45Z"/><circle cx="8" cy="8" r="1.15" fill="currentColor" stroke="none"/></svg>',
    release: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"><path d="M2.2 6.6c1.9-1.7 3.9-1.7 5.8 0s3.9 1.7 5.8 0"/><path d="M3.7 10.7c1.45-1.2 2.85-1.2 4.3 0s2.85 1.2 4.3 0" opacity=".62"/></svg>',
  };

  function activeKnotMeta(run) {
    const provided = knotMeta?.();
    if (provided) return provided;
    const id = run?.turn?.anchor?.nodeId;
    const knot = id ? currentKnot(run) : null;
    if (!id || knot?.nodeId !== id) return null;
    const raw = run?.web?.nodes?.[id]?.name || '';
    return { nodeId: id, name: currentName(raw), ...(knot.special && { special: true }) };
  }

  function knotExplain(kind, stage, meta) {
    const name = meta?.name;
    if (stage === 'probe') {
      if (kind === 'keep') {
        return {
          dir: name ? `试探 · 试着留住「${name}」` : '试探 · 试着留住这个念头',
          tag: '尚未定案',
          effect: '先顺着挽留的方向和她聊聊，本轮不会立刻立锚或锁定心结',
        };
      }
      return {
        dir: name ? `试探 · 试着放下「${name}」` : '试探 · 试着放下这个念头',
        tag: '尚未定案',
        effect: '先陪她试着松一松。确认前还可以改主意',
      };
    }
    if (kind === 'keep') {
      if (meta?.special) {
        return {
          dir: name ? `挽留 · 稳固原锚「${name}」` : '挽留 · 稳固原锚',
          tag: '护盾 +2',
          effect: '解开心结，原锚护盾 +2 并护住本潮',
        };
      }
      return {
        dir: name ? `挽留 · 留住「${name}」` : '挽留 · 留住这个念头',
        tag: '立锚护潮',
        effect: '解开心结，立锚并护住本潮',
      };
    }
    return {
      dir: name ? `释怀 · 放生「${name}」` : '释怀 · 放生这个念头',
      tag: '永久放生',
      effect: '本场结束时解锚并永久放生，往后的重负轻一层',
    };
  }

  function showKnotTip(kind, stage = 'commit') {
    if (!knotTipEl || (kind !== 'keep' && kind !== 'release') || phase !== 'choice' || picked >= 0 || replay) {
      hideKnotTip();
      return;
    }
    const resolvedStage = stage === 'probe' ? 'probe' : 'commit';
    const info = knotExplain(kind, resolvedStage, activeKnotMeta(game.get()));
    knotTipEl.dataset.knot = kind;
    knotTipEl.dataset.knotStage = resolvedStage;
    L.$('.knot-tip__glyph', knotTipEl).innerHTML = KNOT_EMBLEMS[kind];
    L.$('.knot-tip__dir', knotTipEl).textContent = info.dir;
    L.$('.knot-tip__tag', knotTipEl).textContent = info.tag;
    L.$('.knot-tip__effect', knotTipEl).textContent = info.effect;
    knotTipEl.setAttribute('aria-hidden', 'false');
    knotTipEl.classList.add('is-visible');
  }

  function hideKnotTip() {
    if (!knotTipEl) return;
    knotTipEl.classList.remove('is-visible');
    knotTipEl.setAttribute('aria-hidden', 'true');
  }

  function openChoices(list) {
    const writerScene = hosted && !game.get().turn?.outing;
    visibleChoices = writerScene ? sceneChoiceIndices(list,twoBeat(game.get().turn?.finale)) : list.map((_, index) => index);
    while (drops.length < visibleChoices.length) {
      const button = choiceTemplate.cloneNode(true);
      choicesEl.append(button);
      replyGlass.observe(button);
      drops.push(button);
    }
    choicesEl.scrollTop = 0;
    hideKnotTip();
    let hasKnot = false;
    let activeStage = '';
    drops.forEach((drop, i) => {
      const k = visibleChoices[i];
      const c = list[k];
      drop.hidden = !c;
      if (!c) {
        delete drop.dataset.knot;
        delete drop.dataset.knotStage;
        drop.removeAttribute('aria-describedby');
        return;
      }
      if (i < 9) drop.setAttribute('aria-keyshortcuts', String(i + 1));
      const knot = choiceKnot(c);
      const knotStage = knot ? choiceKnotStage(c) : null;
      const emblem = L.$('.choice__emblem', drop);
      if (knot) {
        hasKnot = true;
        activeStage = knotStage || 'commit';
        drop.dataset.knot = knot;
        drop.dataset.knotStage = activeStage;
        if (emblem) emblem.innerHTML = KNOT_EMBLEMS[knot];
        drop.setAttribute('aria-describedby', 'knotTip');
      } else {
        delete drop.dataset.knot;
        delete drop.dataset.knotStage;
        if (emblem) emblem.replaceChildren();
        drop.removeAttribute('aria-describedby');
      }
      L.$('.choice__text', drop).textContent = c.label;
      const run = game.get();
      const host = L.$('.choice__hint', drop);
      if (choiceImpact) choiceImpact(host, k);
      else {
        const displayChoice = knot && c.hint === '解开心结，立锚并护住本潮'
          ? { ...c, hint: '握住眼前，守住这一段记忆' }
          : knot && c.hint === '解锚并永久放生，往后的重负轻一层'
            ? { ...c, hint: '让它随水散开，轻快一些' }
            : c;
        choiceHint(host, displayChoice, run.vitals, previewChoice(run, k).vitals);
      }
    });
    choicesEl.classList.toggle('has-knot', hasKnot);
    if (activeStage) choicesEl.dataset.knotStage = activeStage;
    else delete choicesEl.dataset.knotStage;
    choicesEl.classList.remove('is-nudge');
    choicesEl.classList.add('is-open');
    syncSceneInput();
    showSuggestion(writerScene && !twoBeat(game.get().turn?.finale) && !replay && play.suggestClose === true);
  }

  const canLookback = run => hosted ? run.canRecallAtWindow : seasonFlow?.canLookback(run);
  function syncSceneInput() {
    const run = game.get();
    freeForm.hidden = replay || !(hosted ? canLeaveScene() : seasonFlow?.showInput(run));
    freeForm.querySelector('#sceneLookback').hidden = freeForm.hidden || !canLookback(run);
    freeSend.disabled = !freeField.value.trim();
  }

  function showSuggestion(show) {
    if (show && !suggestion.dataset.glass) {
      suggestion.dataset.glass = 'bannerLong';
      L.Glass.mount(suggestion);
    }
    suggestion.inert = !show;
    suggestion.classList.toggle('is-visible', !!show);
  }

  function closeChoices() {
    choicesEl.classList.remove('is-open', 'is-nudge', 'has-knot');
    delete choicesEl.dataset.knotStage;
    hideKnotTip();
    if (freeForm) freeForm.hidden = true;
    showSuggestion(false);
  }

  function nudge() {
    choicesEl.classList.remove('is-nudge');
    void choicesEl.offsetWidth;
    choicesEl.classList.add('is-nudge');
  }

  function canLeaveScene() {
    const finale=game.get().turn?.finale;
    if (twoBeat(finale) || (!hosted && !(finale && seasonFlow?.generated(game.get()))) || replay || (phase !== 'act' && phase !== 'choice')) return false;
    const run = game.get();
    return run.phase === 'theatre' && !run.turn?.outing && run.turn?.choice === null;
  }

  async function requestSceneClose() {
    if (leaveKey.disabled || hostedFlow?.busy || L.AgentPresence?.isActive() || !canLeaveScene() || !readingControlsAvailable()) return;
    const { turn } = game.get();
    const controller = new AbortController();
    const unsubscribe = game.records?.onSessionReset(() => controller.abort());
    const confirmed = await L.Confirm.ask({
      caption: turn.finale ? '尾声' : '本季手记',
      title: turn.finale ? '让故事在这里落幕？' : '结束这次相处？',
      note: turn.finale ? '看完最后一幕，这段故事就会收进档案。' : '合上手记后，看完最后一段就会进入本季结算。',
      icon: 'archive', accept: '合上手记', cancel: '继续相处', signal: controller.signal,
    });
    unsubscribe?.();
    if (confirmed && !controller.signal.aborted && game.get().turn === turn) {
      await chooseOnline({kind:'close'});
    }
  }

  async function chooseOnline(choice, lookback = false) {
    if (replay || reply || hostedFlow?.busy || L.Passage.busy()) return;
    if (choice?.kind === 'close' ? !canLeaveScene() || !readingControlsAvailable()
      : phase !== 'choice' || !choicesEl.classList.contains('is-open')) return;
    closeChoices();
    freeField.blur();
    leaveKey.disabled = true;
    try {
      if (!hosted) return await seasonFlow.pick(choice, lookback);
      const outing = game.get().turn?.outing;
      const payload = outing ? { pick: choice } : { pick: choice, ...(hosted.settings?.fullSerial && { fullSerial: true }) };
      return await hostedAction(outing ? 'chooseOuting' : 'respondScene', payload);
    } finally {
      leaveKey.disabled = false;
    }
  }

  async function pick(k) {
    if (reply || L.Passage.busy() || phase !== 'choice' || picked >= 0 || !beats[fork]?.choices?.[k]) return;
    const run = game.get();
    const chosenChoice = beats[fork].choices[k];
    if (run.turn?.anchor && choiceKnot(chosenChoice)==='release' && choiceKnotStage(chosenChoice)!=='probe') {
      const epoch=hosted?.sessionEpoch;
      const meta=activeKnotMeta(run);
      const title=meta?.name ? `放下「${meta.name}」，让它随潮水离开` : '让这个念头随潮水离开';
      const yes=await L.Confirm.ask({title,caption:'释怀',icon:'cognition',
        note:'本场结束时解锚并永久放生，撤下本潮护持。留影仍在，往后的重负轻一层。',accept:'确认释怀',cancel:'再想一想'});
      if (!yes || hosted?.sessionEpoch!==epoch || run.turn!==game.get().turn) return;
    }
    if (hosted || seasonFlow?.generated(run)) return chooseOnline(k);
    const effects = beats[fork].choices[k].effects || [];
    const lookback = !run.caseRecalled && effects.some(e => e.kind === 'lookback');
    if (lookback) {
      const ok = await L.Confirm.lookback('重选回应');
      if (!ok || game.get() !== run) return;
    }
    drops[k].blur();
    let resolution;
    if (prepareReply) {
      const ticket = new AbortController();
      reply = ticket;
      closeChoices();
      L.AgentPresence.showDialogLoading();
      const chosen = beats[fork]?.choices?.[k];
      L.setThinking?.(L.resolveThinkingMode?.({ think: chosen?.think }) || 'calm');
      let received = false;
      try {
        resolution = await prepareReply(ticket.signal, k, run);
        if (ticket.signal.aborted || game.get() !== run) return;
        received = true;
      } finally {
        if (reply === ticket) {
          reply = null;
          L.AgentPresence.clearDialogLoading();
          L.setThinking?.(false);
          if (!received && phase === 'choice' && game.get() === run) openChoices(beats[fork].choices);
        }
      }
    }
    if (!L.Shore.place()) L.Water.surge();
    game.update(s => applyChoice(s, k, resolution));
  }

  /* ── Retrospective left-wing journal (settle) ─────────── */

  function settle(instant) {
    L.Glass.mountAll(notesEl);
    clear();
    typing += 1;
    closeChoices();
    setGuest('', false);
    setPhase('settle');
    if (!instant) L.Passage.cue('journal');
    setReady(false);
    paintHead();
    stage.dataset.glow = 'steady';
    L.setExpression?.(L.store.get('mood'), { quietBody: true, glow: 'steady' });

    const run = game.get();
    renderLedger(run, [play.journal.entry].flat().map(fill), instant, later, () => setReady(true), gains?.(run));
  }

  /** Back to idle, restoring the default LUTIE nametag. */
  function quiet() {
    clear();
    clearInterval(tick);
    journalWait?.cancel();
    journalWait = undefined;
    typing += 1;
    closeChoices();
    setGuest('', false);
    whisperEl.textContent = '';
    setSpeaker('lutie');
    stage.dataset.glow = 'steady';
    L.setThinking?.(false);
    if (L.setExpression) L.setExpression('calm', { glassTouch: false });
    else L.store.set('mood', 'calm');
    index = -1;
    picked = -1;
    play = null;
    request = null;
    setReady(false);
    setPhase('idle');
  }

  function openWeb(instant) {
    const enter = () => {
      quiet();
      L.Web.open();
    };
    if (L.Shore.place()) L.Shore.leave(instant, enter);
    else enter();
  }

  async function finish(instant = false) {
    if (replay || L.Passage.busy()) return;
    const run = game.get();
    if (run.phase === 'settle') {
      if (departing) { skipLedgerFlight(); return; }
      departing = true;
      try {
        if (!instant) await flyLedger();
        if (game.get().turn === run.turn && game.get().phase === 'settle') {
          if (hosted) await hostedAction('openSceneWeb'); else game.update(enterWebStep);
        }
      } finally { departing = false; }
    }
    else if (run.phase === 'web_step') {
      const epoch = game.records?.sessionEpoch;
      if (run.inspiration > 0) {
        const kept = carryForward?.(run) ?? 0;
        const reading = kept === 0 ? '季末消散' : kept < run.inspiration ? '部分留存' : '留至下季';
        const note = kept === 0 ? '结束观测后，本季灵感将不再保留。'
          : kept < run.inspiration ? '一些灵感会留到下季，多出的余光将在季末散去。' : '尚未牵线的灵感，会留到下一季。';
        const ok = await L.Confirm.ask({ title: '完成本季观测？', en: 'SEASON CLOSURE', icon: 'cognition',
          note, rows: [{ label: '本季剩余灵感', icon: 'satellites', reading }],
          accept: run.slice === 42 ? '查看本轮汇总' : '结束本季', cancel: '继续观测' });
        const now = game.get();
        if (!ok || game.records?.sessionEpoch !== epoch || now.runIndex !== run.runIndex || now.slice !== run.slice || now.phase !== 'web_step') return;
      }
      if (hosted) await hostedAction('finishSceneSeason');
      else if (seasonFlow?.shouldFinish(run)) await seasonFlow.finish();
      else if (closeSeason) await closeSeason();
      else {
        game.update(finishWebStep);
        L.Web.close();
      }
    } else if (game.isPreview) {
      L.Vitals.jump(Math.min(42, run.slice + 1));
      if (L.Shore.place()) L.Shore.leave(instant);
    }
    return L.Vitals.get();
  }

  function restorePlace() {
    if (hostedFlow?.opening || L.store.get('mode') !== 'observe') return;
    if (replay) { L.Shore.restore(replay.room); return; }
    const run = game.get();
    if (!['prelude', 'theatre', 'settle'].includes(run.phase) || !run.turn) return;
    L.Shore.restore(sceneRoom(run));
  }

  /* ── Read-only replay in the same AVG scene ───────────────── */

  function paintReplay() {
    clear();
    const beat = replay.beats[replay.index];
    replayDecision.hidden = !beat.decision;
    L.$('#memoryReplayPage', replayHead).textContent = `${pad(replay.index + 1)} / ${pad(replay.beats.length)}`;
    replay.onBeat?.(replay.index);
    whisperEl.scrollTop = 0;
    presentBeat(beat, false, () => setReady(true), replay.beats, replay.index);
  }

  const ENDING_CHROME = {
    afterglow: 'shore-warm',
    lamplight: 'shore-teal',
    'still-water': 'shore-teal',
    'fog-sea': 'water',
    'wild-memory': 'water',
  };

  // The last shot continues behind the archive, including after a replay or reload.
  function endingTheme(run) {
    if (run.phase !== 'summary') return run.turn?.finale?.visualTheme;
    const ending = hosted ? hosted.get().finale?.ending : run.ending;
    return ending?.stage.visualTheme;
  }

  function syncEndingPlate(theme) {
    if (theme) stage.dataset.endingTheme = theme;
    else delete stage.dataset.endingTheme;
    const url = theme ? endingArt[theme] : '';
    const chrome = theme ? ENDING_CHROME[theme] : '';
    if (url && endingPlateEl) {
      if (endingPlateEl.dataset.src !== url) {
        endingPlateEl.dataset.src = url;
        endingPlateEl.style.backgroundImage = `url("${url}")`;
      }
      void preloadArt(url);
      stage.dataset.endingCg = 'on';
      if (chrome) stage.dataset.endingChrome = chrome;
      else delete stage.dataset.endingChrome;
    } else {
      delete stage.dataset.endingCg;
      delete stage.dataset.endingChrome;
    }
  }

  function replayMemory(memory, origin) {
    if (replay || departing || L.Passage.busy() || (!memory.ending && L.store.get('mode') !== 'archive')) return false;
    const endingUrl = memory.ending ? endingArt[memory.ending] : '';
    const ready = endingUrl
      ? Promise.all([L.Shore.prepare(memory.room), preloadArt(endingUrl)])
      : L.Shore.prepare(memory.room);
    L.Passage.cross('slice', () => {
      replay = { ...memory, origin, index: 0 };
      clearInterval(tick);
      request = null;
      closeChoices();
      stage.setAttribute('data-memory-replay', '');
      dialogEl.tabIndex = 0;
      L.$('#memoryReplayExit', replayHead).textContent = memory.ending ? (memory.exitLabel || '收起尾声') : '返回档案';
      L.$('#memoryReplayTitle', replayHead).textContent = memory.title ?? `${memory.excerpt ? '回放片段' : '记忆回放'} · ${yearStamp(memory.slice)}`;
      L.$('#memoryReplayWhere', replayHead).textContent = memory.where.replace(/^\d+\s*/, '');
      L.Console.close();
      L.Shore.restore(memory.room);
      syncEndingPlate(memory.ending);
      setPhase('act');
      setSpeaker('inner', '', { clearTag: true });
      paintReplay();
      dialogEl.focus({ preventScroll: true });
    }, { origin, room: memory.room, ready });
    return true;
  }

  function resetReplay() {
    replay.onClear?.();
    replay = null;
    syncEndingPlate(endingTheme(game.get()));
    stage.removeAttribute('data-memory-replay');
    replayDecision.hidden = true;
    setGuest('', false);
    dialogEl.tabIndex = -1;
    L.Shore.restore('');
    quiet();
  }

  function leaveReplay() {
    if (!replay || L.Passage.busy()) return;
    const { origin, onExit } = replay;
    L.Passage.cross('slice', () => {
      resetReplay();
      if (game.get().phase !== 'web_step') {
        frame = null;
        render(true);
      }
      if (onExit) { onExit(); return; }
      L.Console.open('archive');
      origin?.focus({ preventScroll: true });
    });
  }

  function turnReplayPage() {
    if (!ready) revealAll();
    else if (turnSubPage()) return;
    else if (replay.index + 1 >= replay.beats.length) leaveReplay();
    else {
      replay.index += 1;
      paintReplay();
    }
  }

  // Reconstruct the screen from the saved cursor, including reloads after the
  // choice or after settlement. Presentation never reapplies an action cost.
  function render(instant = false, rerolled = false) {
    const run = game.get();
    // Wait for the actual shot and the rig before starting the first line's clock.
    if (hostedFlow?.opening && run.phase === 'theatre') return;
    const turn = run.turn;
    // The entry vitals belong to this visit across both halves and change on restore.
    if (run.phase === 'web_step' && L.Title?.inMenu()) {
      frame = null;
      return;
    }
    if (transcriptVisit !== turn?.before) {
      streamedLines.clear();
      transcriptVisit = turn?.before;
    }
    syncJournal(turn);
    if (!replay) {
      syncEndingPlate(endingTheme(run));
      if (!turn?.finale) {
        showExposure(null);
        clearGlimmer?.();
        clearGlimmer=undefined;
      }
    }
    const visibleScript = run.phase === 'prelude' ? null : turn?.script?.id;
    const cursor = [run.slice, run.phase, turn?.target, visibleScript, turn?.beat, turn?.choice, turn?.script];
    if (frame && cursor.every((v, i) => v === frame[i])) return;
    if (run.phase === 'theatre' && frame?.[1] !== 'theatre') setAuto(L.store.get('autoAdvance'));
    const previousPhase=frame?.[1];
    frame = cursor;
    if (run.phase === 'web_step') {
      openWeb(instant);
      return;
    }
    if (!['prelude', 'theatre', 'settle'].includes(run.phase) || !turn) {
      if (phase !== 'idle') {
        quiet();
        if (L.Shore.place()) L.Shore.leave(true);
      }
      return;
    }
    restorePlace();
    if (run.phase === 'prelude') {
      prelude();
      return;
    }
    if (!turn.script) return;
    request = null;
    clearInterval(tick);
    closeChoices();
    play = turn.script;
    fork = play.beats.findIndex(b => b.choices);
    picked = turn.choice ?? -1;
    const selected = sceneSelection(play, turn.choice);
    decisions = new Map((turn.decisions ?? (picked >= 0
      ? [{ afterBeat: fork, label: selected.label }] : [])).map(d => [d.afterBeat, d.label]));
    const follow = selected?.then;
    beats = picked < 0 ? play.beats : [...play.beats, ...(follow ?? []), ...(play.close ?? [])];
    paintHead();
    if (run.phase === 'settle') settle(instant);
    else {
      const entering = phase === 'idle';
      setPhase('act');
      if (entering) setSpeaker('inner', '', { clearTag: true });
      const start = hosted && (rerolled || previousPhase==='prelude' || (previousPhase==='summary' && turn.finale)) ? 0 : hosted && previousPhase==='theatre'
        ? (turn.decisions?.at(-1)?.afterBeat ?? -1)+1 : turn.beat;
      show(start, instant);
    }
  }

  /* ── Turning the page ─────────────────────────────────── */

  function next(automatic = false) {
    if (backlog.open || restoreScreen.open || L.SaveFolio?.isOpen()) return;
    if (automatic !== true) setAuto(false);
    if (L.Passage.busy() || hostedFlow?.busy) return;
    if (replay) { turnReplayPage(); return; }
    switch (phase) {
      case 'prelude':
        begin();
        break;
      case 'act':
        if (!ready) revealAll();
        else if (turnSubPage()) return;
        else if (index < beats.length - 1) {
          if (hosted) show(index+1,false); else game.update(s => setBeat(s, index + 1));
        } else if (hosted) {
          const turn=game.get().turn;
          if (turn.outing) void hostedAction('completeOuting');
          else if (turn.journalRequested) void retryJournal(turn);
          else void hostedAction(turn.closingDecisionId?.startsWith('local/')?'finishSceneNotesLocally':'completeScene',{decisionId:turn.closingDecisionId});
        } else game.update(settleWithLedger);
        break;
      case 'choice':
        nudge();
        break;
      case 'settle':
        if (!ready) settle(true);
        else finish();
        break;
    }
  }

  function onKey(e) {
    if (backlog.open || restoreScreen.open || theatreBlocked() || phase === 'idle' || e.defaultPrevented ||
        e.isComposing || e.metaKey || e.ctrlKey || e.altKey || (e.repeat && e.key === wakeKey)) return;
    if (replay && e.key === 'Escape') {
      e.preventDefault();
      leaveReplay();
      return;
    }
    const on = e.target instanceof Element ? e.target : null;
    if (on?.closest('input, textarea, select, [role="slider"], [contenteditable]:not([contenteditable="false"])')) return;
    if (game.records?.capabilities?.manualSaves !== false && e.key.toLowerCase() === 's' && readingControlsAvailable()) {
      e.preventDefault();
      if (!e.repeat) openSave();
      return;
    }
    const shortcut = e.key.length === 1 && { l: logKey, a: autoKey, h: hideKey }[e.key.toLowerCase()];
    if (shortcut && readingControlsAvailable()) {
      e.preventDefault();
      if (!e.repeat) shortcut.click();
      return;
    }
    if (on?.closest('button')) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (phase === 'choice' && /^[1-9]$/.test(e.key)) {
      pick(visibleChoices[Number(e.key) - 1]);
    }
  }

  /** Jump straight into a preview state (demo.js): idle | prelude | act | choice | settle. */
  async function jump(to, room) {
    game.preview();
    const target = room || L.Shore.place() || L.Rooms?.chosen()?.key || 'office';
    let run = game.get();
    if (to === 'settle' && run.phase === 'settle') { settle(true); return; }
    const revisit = to === 'choice' && run.turn?.choice != null;
    if (revisit || !['theatre', 'prelude'].includes(run.phase) || ['idle', 'prelude'].includes(to)) {
      game.update(s => previewSlice(s, s.slice));
      if (to === 'idle') return;
      arm(target);
    }
    if (to === 'prelude') return;
    if (game.get().phase === 'prelude' && !await begin(true)) return;
    run = game.get();
    if (run.phase !== 'theatre') return;
    skipMotion = true;
    if (to === 'act') game.update(s => setBeat(s, 1));
    if (to === 'choice' || to === 'settle') {
      if (run.turn.choice == null) game.update(s => setBeat(s, fork));
      if (to === 'settle') {
        game.update(s => applyChoice(s, 0));
        game.update(s => setBeat(s, beats.length - 1));
        game.update(settleWithLedger);
      }
    }
    skipMotion = false;
  }

  function onBacklogKey(e) {
    e.stopPropagation();
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'l') {
      e.preventDefault();
      if (!e.repeat) closeKey.click();
    } else if (e.key === 'Tab') {
      const stops = [closeKey, lines];
      const idx = stops.indexOf(document.activeElement);
      e.preventDefault();
      stops[(idx < 0 ? 0 : idx + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus({ preventScroll: true });
    }
  }

  function onRestoreKey(e) {
    if (!restoreScreen.open || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    e.stopPropagation();
    if (['h', ' ', 'escape', 'enter'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      if (!e.repeat) { wakeKey = e.key; restoreKey.click(); }
    }
  }

  function onDialogWheel(e) {
    if (e.deltaY < 0 && !e.ctrlKey && readingControlsAvailable()) { e.preventDefault(); logKey.click(); }
  }

  function releaseWakeKey(e) {
    if (e.key === wakeKey) wakeKey = '';
  }

  function readDuringWait(e) {
    if (!stage || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || theatreBlocked()) return;
    if (e.type === 'keyup') {
      releaseWakeKey(e);
      if (backlog.open || restoreScreen.open) e.stopImmediatePropagation();
    } else if (e.type === 'keydown') {
      if (backlog.open || restoreScreen.open) {
        // Keep native scrolling and button activation inside the reading overlay.
        e.stopImmediatePropagation();
        if (backlog.open) onBacklogKey(e);
        else onRestoreKey(e);
      } else if (['l', 'h'].includes(e.key.toLowerCase())) {
        onKey(e);
      }
    } else if (e.type === 'wheel' && dialogEl.contains(e.target)) {
      onDialogWheel(e);
    } else if (e.type === 'click') {
      if (logKey.contains(e.target)) openBacklog();
      if (hideKey.contains(e.target)) setHudHidden(true);
    }
  }

  function initReadingControls() {
    backlog = L.$('.dialog-backlog');
    lines = backlog.querySelector('.dialog-backlog__lines');
    restoreScreen = L.$('.dialog-restore');
    closeKey = backlog.querySelector('button');
    restoreKey = restoreScreen.querySelector('button');
    logKey = L.$('[data-dialog-log]', dialogEl);
    autoKey = L.$('[data-dialog-auto]', dialogEl);
    hideKey = L.$('[data-dialog-hide]', dialogEl);
    leaveKey = L.$('[data-dialog-leave]', stage);
    logKey.addEventListener('click', e => { e.stopPropagation(); openBacklog(); });
    autoKey.addEventListener('click', () => { if (readingControlsAvailable()) setAuto(!auto); });
    hideKey.addEventListener('click', () => setHudHidden(true));
    leaveKey.addEventListener('click', requestSceneClose);

    closeKey.addEventListener('click', closeBacklog);
    backlog.addEventListener('cancel', e => { e.preventDefault(); closeKey.click(); });
    backlog.addEventListener('click', e => {
      e.stopPropagation();
      if (!e.target.closest('.dialog-backlog__stage')) closeKey.click();
    });
    window.addEventListener('click', e => {
      if (backlog.open && !backlog.contains(e.target) && !e.target?.closest?.('[data-dialog-log]')) closeKey.click();
    });
    backlog.addEventListener('keydown', onBacklogKey);
    window.addEventListener('keydown', e => {
      if (!backlog.open || backlog.contains(e.target) || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) closeKey.click();
      }
    }, true);
    lines.addEventListener('scroll', backlogEdges, { passive: true });
    new ResizeObserver(() => { if (backlog.open) backlogEdges(); }).observe(lines);
    dialogEl.addEventListener('wheel', onDialogWheel, { passive: false });

    // Keep the modal up through pointerup. Dismissing on pointerdown lets the
    // trailing click hit a choice or the dialogue underneath the pointer.
    for (const surface of [restoreScreen, backlog]) {
      surface.addEventListener('pointerdown', e => e.stopPropagation());
      surface.addEventListener('pointerup', e => e.stopPropagation());
    }
    restoreScreen.addEventListener('click', e => { e.stopPropagation(); setHudHidden(false); });
    restoreScreen.addEventListener('contextmenu', e => {
      e.preventDefault(); e.stopPropagation(); restoreKey.click();
    });
    restoreScreen.addEventListener('keydown', onRestoreKey);
    restoreScreen.addEventListener('cancel', e => { e.preventDefault(); restoreKey.click(); });
    window.addEventListener('keyup', releaseWakeKey);
    stage.addEventListener('contextmenu', e => {
      if (!readingControlsAvailable() || e.target.closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      hideKey.click();
    });
    // A secondary press belongs to the context gesture, not to the glass-knock handler.
    stage.addEventListener('pointerdown', e => {
      if (e.button === 2 && readingControlsAvailable()) e.stopPropagation();
    }, true);

    L.store.on('autoAdvance',setAuto,true);
    L.store.on('dwellMs',scheduleAuto,true);
    document.addEventListener('visibilitychange',scheduleAuto);
    new MutationObserver(changes => {
      if (changes.every(c => c.attributeName === 'class' &&
          (c.oldValue || '').split(/\s+/).includes('is-passing') === stage.classList.contains('is-passing'))) return;
      if (theatreBlocked()) closeReadingOverlays();
      if (changes.some(change => change.attributeName === 'data-title')) {
        if (stage.dataset.title === 'open' && game.get().phase === 'web_step') frame = null;
        if (stage.dataset.title === 'dismissed' && game.get().phase === 'web_step' && L.store.get('mode') === 'observe') render(true);
      }
      scheduleAuto();
    }).observe(stage, { attributes: true, attributeOldValue: true,
      attributeFilter: ['data-title', 'data-modal', 'data-presence', 'data-ceremony', 'class'] });
  }

  function init(stageEl) {
    stage = stageEl;
    endingPlateEl = L.$('#endingPlate', stage);
    guestEl = L.$('#guest', stage);
    guestArtEl = guestEl ? L.$('.guest__art', guestEl) : null;
    dialogEl = L.$('#dialog');
    initReadingControls();
    dialogSpeakerEl = L.$('#dialogSpeaker');
    whisperEl = L.$('#whisper');
    dotsEl = L.$('#preludeDots');
    choicesEl = L.$('#choices');
    knotTipEl = L.$('#knotTip');
    suggestion = L.$('#sceneSuggestion');
    suggestion.querySelector('button').addEventListener('click', requestSceneClose);
    freeForm = L.$('#sceneInputForm');
    freeField = freeForm.querySelector('input');
    freeSend = freeForm.querySelector('button[type="submit"]');
    freeField.insertAdjacentHTML('beforebegin', L.Icons.forItem({iconId:'feather'}));
    freeSend.insertAdjacentHTML('beforeend', L.Icons.ui('next'));
    freeField.addEventListener('input',()=>{freeSend.disabled = !freeField.value.trim();});
    freeField.addEventListener('compositionstart',()=>{composing=true;});
    freeField.addEventListener('compositionend',()=>{composing=false;});
    freeField.addEventListener('keydown',e=>{
      if (e.key==='Enter' && (e.isComposing || composing || e.keyCode===229)) e.preventDefault();
    });
    freeForm.querySelector('#sceneLookback').addEventListener('click',async () => {
      const before = game.get(), epoch = game.records.sessionEpoch;
      if (hostedFlow?.busy || !canLookback(before)) return;
      const ok = await L.Confirm.lookback('继续相处');
      if (ok && game.records.sessionEpoch === epoch && game.get().turn === before.turn && canLookback(game.get()))
        void chooseOnline(hosted ? {kind:'lookback'} : {kind:'custom',text:seasonFlow.lookbackIntent}, true);
    });
    freeForm.addEventListener('submit',e=>{
      e.preventDefault();
      const text=freeField.value;
      if (composing || freeForm.hidden || !text.trim() || (!hosted && !seasonFlow?.showInput(game.get()))) return;
      if (hosted) {
        void chooseOnline({kind:'custom',text}).then(adopted=>{
          if (adopted && freeField.value===text) { freeField.value=''; freeSend.disabled=true; }
        });
      } else {
        freeField.value='';
        void chooseOnline({kind:'custom',text});
      }
    });
    game.records?.onRecordsChanged(()=>{
      if (phase==='choice' && choicesEl.classList.contains('is-open')) syncSceneInput();
    });
    game.records?.onSessionReset(()=>{
      closeReadingOverlays();
      freeField.value='';composing=false;frame=null;waitingForJournal=false;
      journalWait?.cancel();journalWait=undefined;
      journalDialog?.abort();journalDialog=undefined;journalFailure=undefined;
      hideKnotTip();
      L.AgentPresence?.clearDialogLoading();
    });
    hosted?.onBackgroundError((id,error)=>{
      const turn=game.get().turn;
      if (turn?.closingDecisionId!==id) return;
      journalFailure={id,error,offered:false};
      syncJournal(turn);
    });
    hosted?.onRetry(({action,result})=>{
      const turn=game.get().turn;
      if (action!=='commit_scene_settlement' || !turn?.journalRequested) return;
      const id=turn.closingDecisionId;
      journalDialog?.abort();
      journalDialog=undefined;
      journalFailure=undefined;
      syncJournal(turn);
      void result.then(({error})=>{
        const current=game.get().turn;
        if (!error || error.code==='MOUNT_STALE' || current?.closingDecisionId!==id || !current.journalRequested) return;
        journalFailure={id,error,offered:false};
        syncJournal(current);
      });
    });
    drops = L.$$('.choice', choicesEl);
    choiceTemplate = drops[0].cloneNode(true);
    replyGlass.observe(drops[0]);
    replyGlass.observe(freeForm);
    notesEl = L.$('#notes');
    whereEl = L.$('#notesWhere');
    replayHead = L.$('#memoryReplayHead');
    replayDecision = L.$('#memoryReplayDecision');
    L.$('#memoryReplayExit', replayHead).addEventListener('click', leaveReplay);
    for (const event of ['pointerdown', 'click']) stage.addEventListener(event, e => {
      if (!replay || dialogEl.contains(e.target) || replayHead.contains(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);

    notesEl.addEventListener('click', next);
    notesEl.querySelector('#ledgerEnter').addEventListener('click', e => {
      e.stopPropagation();
      if (phase !== 'settle') return;
      if (!ready) settle(true);
      finish();
    });
    // During the short transfer, a second gesture completes this same action.
    for (const type of ['pointerdown', 'click']) stage.addEventListener(type, e => {
      if (!departing) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (type === 'click') skipLedgerFlight();
    }, true);
    bindForecastIntent(choicesEl, '.choice', drop => {
      if (phase !== 'choice' || picked >= 0 || replay) return null;
      const run = game.get(), k = visibleChoices[drops.indexOf(drop)];
      const tendency = tendencyPreview(run.vitals,beats[fork]?.choices?.[k]?.tendency);
      if (tendency) return tendency;
      const next = previewChoice(run, k);
      return {hydAt:next.vitals.hyd, pressAt:next.vitals.press, source:'choice'};
    });
    choicesEl.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return;
      const btn = e.target.closest('.choice');
      if (btn?.dataset.knot) showKnotTip(btn.dataset.knot, btn.dataset.knotStage);
      else hideKnotTip();
    });
    choicesEl.addEventListener('pointerout', e => {
      if (e.pointerType === 'touch') return;
      const next = e.relatedTarget?.closest?.('.choice');
      if (!next || !choicesEl.contains(next)) hideKnotTip();
      else if (!next.dataset.knot) hideKnotTip();
    });
    choicesEl.addEventListener('focusin', e => {
      const btn = e.target.closest('.choice');
      if (btn?.dataset.knot) showKnotTip(btn.dataset.knot, btn.dataset.knotStage);
      else hideKnotTip();
    });
    choicesEl.addEventListener('focusout', e => {
      const next = e.relatedTarget?.closest?.('.choice');
      if (!next || !choicesEl.contains(next) || !next.dataset.knot) hideKnotTip();
    });
    choicesEl.addEventListener('click', e => pick(visibleChoices[drops.indexOf(e.target.closest('.choice'))]));

    // Clicking the main dialogue box turns the page during a live slice.
    dialogEl.parentElement.addEventListener(
      'click',
      (e) => {
        if (phase === 'idle' || phase === 'settle' || e.target.closest('.dialog-tools') || !dialogEl.contains(e.target)) return;
        e.stopPropagation();
        next();
      },
      true
    );

    // During prelude, tapping the stage or adjusting light gets her attention.
    stage.addEventListener('pointerdown', (e) => {
      if (phase === 'prelude' && L.store.get('mode') === 'observe' && !e.target.closest('.w')) hear();
    });
    L.store.on('light', () => hear(), true);
    window.addEventListener('keydown', onKey);

    setSpeaker('lutie');
    setPhase('idle');
    game.subscribe((current, previous, events) => {
      if (hosted && events?.some(e=>e.type==='commit') && (current.turn?.decisions?.length ?? 0)>(previous.turn?.decisions?.length ?? 0)) freeField.value='';
      if (hosted && events?.some(e=>e.type==='commit') && current.phase===previous.phase &&
        current.runIndex===previous.runIndex && current.turn?.decisions?.length===previous.turn?.decisions?.length) {
        if (current.turn?.journalRequested !== previous.turn?.journalRequested) syncJournal(current.turn);
        return;
      }
      if (current !== previous) reply?.abort();
      if (replay) {
        if (current === previous) return;
        resetReplay();
        frame = null;
      }
      render(skipMotion, events?.some(e=>e.type==='replace' && e.rerolled));
    });
    L.store.on('mode', mode => {
      if (mode === 'folio') setAuto(false);
      if (mode !== 'observe') { reply?.abort(); closeReadingOverlays(); }
      if (saveOrigin && mode === 'observe') {
        restoreReadingFocus(saveOrigin);
        saveOrigin = null;
      }
      scheduleAuto();
      if (mode === 'observe' || !replay) return;
      resetReplay();
      if (game.get().phase !== 'web_step') {
        frame = null;
        render(true);
      }
    }, true);
    render(true);
  }

  L.Theatre = {
    init,
    readDuringWait,
    begin,
    revealOpening: () => render(false),
    scene,
    appendStream, finishStream, replayMemory,
    restorePlace,
    arm,
    armOuting,
    armLookback,
    finish,
    next,
    pick,
    jump,
    phase: () => phase,
    on: (fn) => watchers.push(fn),
  };
}
