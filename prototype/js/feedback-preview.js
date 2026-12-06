import { settleWithLedger } from './settlement-record.js';
import { game, provider } from './runtime/browser/run.js';
import { addLink, applyChoice, attachScript, commitAction, commitOuting, contextFor, enterWebStep, finishWebStep, lightNode, previewSlice, revealWeb, setBeat, startNewRun, withWeb } from './runtime/game/state.js';
import { applyWebEffect, connectNodes } from './runtime/game/web-engine.js';
import { drawOutingItem } from './runtime/game/outings.js';
import { decayWeb } from './runtime/game/decay.js';
import { previewSummary, previewWeb } from './runtime/game/web-preview.js';

const shoreRooms = { 'feedback-shore': 'living', 'feedback-shore-dining': 'dining', 'feedback-shore-support': 'support' };
const archiveTabs = { 'archive-empty': 'relics', 'archive-relics': 'relics', 'archive-memory': 'snapshots', 'archive-log': 'log' };
export const feedbackPreviews = [...Object.keys(shoreRooms), ...Object.keys(archiveTabs), 'settle-ledger', 'settle-shore', 'settle-web', 'web-knowledge', 'web-inspector', 'web-touch', 'feedback-vitals', 'feedback-banners', 'feedback-climate', 'feedback-charge', 'feedback-loss', 'confirm-outing', 'confirm-risk', 'confirm-report', 'confirm-hide', 'confirm-season', 'confirm-lookback', 'confirm-restart'];
function press(selector) {
  const el = document.querySelector(selector);
  el.focus({ preventScroll: true });
  el.click();
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// The living-room observation supplies the recorded words, snapshot and charge for the full wing.
async function touchObservation(base) {
  let web = lightNode(base, 'pudding').web;
  for (const [from, to] of [['touch', 'name'], ['name', 'pudding'], ['pudding', 'touch']]) {
    web = connectNodes(web, from, to, base.slice, {}, 1);
  }
  web = applyWebEffect(web, { kind: 'seed', hostId: 'touch', nodeId: 'spoon' }, base.slice);
  return observeRoom(withWeb(base, web), 'living', 'touch');
}

async function observeRoom(base, room, nodeId) {
  const turn = commitAction(base, room);
  const script = await provider.generateSlice(contextFor(turn));
  const choice = script.beats[2].choices.findIndex(c => c.nodeId === nodeId);
  const observed = settleWithLedger(applyChoice(setBeat(attachScript(turn, script), 2), choice));
  return finishWebStep(enterWebStep(observed));
}

// All review links work on an in-memory run and use the live renderers and action buttons.
export async function reviewFeedback(key) {
  const L = window.Lutie;
  game.preview();
  L.Passage.clear();
  L.Console.close();
  L.Shore.leave(true);
  const slices = { 'feedback-loss': 33, 'confirm-lookback': 42, 'confirm-hide': 16, 'confirm-report': 16 };
  const slice = slices[key] ?? 1;
  let base = startNewRun();
  if (key === 'archive-relics') {
    const previous = game.get();
    const single = new URLSearchParams(location.search).get('collection') === 'single';
    if (single) base = previewSlice(lightNode(base, 'pudding'), 2);
    const trips = single ? [['street', 'solo']] : [['street', 'solo'], ['shoal', 'solo'], ['shoal', 'carry']];
    for (const [dest, mode] of trips) {
      const turn = commitOuting(base, dest, mode);
      const script = await provider.generateSlice(contextFor(turn));
      if (game.get() !== previous || L.store.get('mode') !== 'observe') return;
      base = finishWebStep(enterWebStep(settleWithLedger(applyChoice(setBeat(attachScript(turn, script), 2), 0))));
    }
  }
  const reviewObservation = ['web-touch', 'archive-memory', 'archive-log'].includes(key);
  if (reviewObservation) {
    const previous = game.get();
    const sample = new URLSearchParams(location.search).get('sample');
    const glint = key === 'archive-log' ? sample !== 'charge' : key === 'archive-memory' && sample === 'glint';
    base = glint
      ? await observeRoom(previewSlice(base, 6), 'pool', 'glint') : await touchObservation(base);
    if (game.get() !== previous || L.store.get('mode') !== 'observe') return;
  }
  if (key === 'web-knowledge') {
    base = lightNode(lightNode(base, 'lamp'), 'pudding');
    let web = base.web;
    for (const [from, to] of [['glass','lamp'], ['glass','pudding'], ['pudding','name'], ['name','touch'], ['light','glass']]) {
      web = connectNodes(web, from, to, slice, {}, 1);
    }
    const [from, to] = (new URLSearchParams(window.location.search).get('link') || '').split(',');
    if (web.litNodes.includes(from) && web.litNodes.includes(to)) web = connectNodes(web, from, to, slice, {}, 1);
    base = revealWeb(withWeb(base, web));
  }
  if (key === 'feedback-loss') base = previewWeb(base, 'stress');
  if (key === 'feedback-charge') base = addLink(previewWeb(base, 'loop'), 'water', 'glass');
  const room = shoreRooms[key];
  // Enter with just enough water to visit, so the real room cost triggers the shore notice.
  const hyd = room === 'support' ? 35 : room ? 49 : key === 'confirm-risk' ? 27 : 87;
  const run = previewSlice(base, key === 'archive-relics' || reviewObservation ? base.slice : slice, {
    hyd, press: key === 'confirm-risk' ? 38 : 24,
    ...(key === 'settle-web' ? { air: 'mist' } : {}),
  });
  L.Feedback.restore(() => game.update(() => run));
  await Promise.allSettled(document.querySelector('.curtain').getAnimations().map(a => a.finished));
  await delay(350);
  if (game.get() !== run || L.store.get('mode') !== 'observe') return;
  if (key in archiveTabs) {
    L.Console.open('archive');
    const sheet = new URLSearchParams(location.search).get('sheet');
    const tab = ['relics', 'snapshots', 'log'].includes(sheet) ? sheet : archiveTabs[key];
    press(`[data-arch-tab="${tab}"]`);
  } else if (['settle-ledger', 'settle-shore', 'settle-web'].includes(key)) {
    const room = key === 'settle-ledger' ? 'office' : 'living';
    async function visit(state) {
      const turn = commitAction(state, room);
      const script = await provider.generateSlice(contextFor(turn));
      return settleWithLedger(applyChoice(setBeat(attachScript(turn, script), 2), 0));
    }
    let settled = await visit(run);
    // A second visit turns the first season's prism seed into knowledge.
    if (key === 'settle-web') settled = await visit(finishWebStep(enterWebStep(settled)));
    if (game.get() !== run) return;
    game.update(() => key === 'settle-web' ? enterWebStep(settled) : settled);
  } else if (key === 'feedback-banners') {
    game.update(s => {
      const item = drawOutingItem('shoal', 'solo', contextFor(s));
      const lit = lightNode(s, 'mirror');
      return { ...withWeb(lit, applyWebEffect(lit.web, { kind: 'seed', hostId: 'glass', nodeId: 'window' }, s.slice)), items: [...lit.items, item] };
    });
  } else if (key === 'web-inspector' || key === 'web-touch') {
    L.Console.open('web');
    const id = key === 'web-touch' ? 'touch' : new URLSearchParams(window.location.search).get('node');
    L.Web.focus(run.web.litNodes.includes(id) ? id : 'water');
    if (new URLSearchParams(window.location.search).get('sheet') === 'companions') {
      press('.web-insight [data-page="companions"]');
    }
  } else if (key === 'web-knowledge') {
    L.Console.open('web');
    game.update(s => withWeb(s, applyWebEffect(s.web, { kind: 'seed', hostId: 'touch', nodeId: 'spoon' }, s.slice)));
  } else if (key === 'feedback-charge' || key === 'feedback-loss') {
    L.Console.open('web');
    if (key === 'feedback-charge') game.update(s => addLink(s, 'light', 'pain'));
    else game.update(s => withWeb(s, decayWeb(s.web, s.slice)));
  } else if (key === 'confirm-season') {
    const turn = commitAction(run, 'office');
    const script = await provider.generateSlice(contextFor(turn));
    const settled = settleWithLedger(applyChoice(setBeat(attachScript(turn, script), 2), 0));
    L.Feedback.restore(() => game.update(() => enterWebStep(settled)));
    press('.web__finish');
  } else if (key === 'confirm-report' || key === 'confirm-hide') {
    await L.Theatre.jump('choice', 'pool');
    L.Feedback.clear();
    L.Vitals.readings(game.get().vitals);
    press('#choices .choice:nth-of-type(' + (key === 'confirm-hide' ? 1 : 2) + ')');
  } else if (key === 'confirm-restart') {
    const summary = await previewSummary();
    L.Feedback.restore(() => game.update(() => summary));
    press('#restartRun');
  } else {
    L.Console.open('map');
    if (room) {
      if (room === 'support') L.Rooms.choose(2);
      else L.Rooms.setLiving(room);
      press('[data-map-action="enter-room"]');
      return;
    }
    if (key === 'feedback-climate') { press('[data-air="mist"].cslot-climate-pill'); return; }
    if (key === 'confirm-outing') {
      press('[data-map-action="open-outing"]');
      press('[data-outing-mode="carry"]');
      press('[data-map-action="depart-outing"]');
    } else if (key === 'confirm-lookback') {
      press('[data-map-action="lookback"]');
    } else {
      L.Rooms.choose(key === 'confirm-risk' ? 3 : 1);
      press('[data-map-action="enter-room"]');
    }
  }
}
