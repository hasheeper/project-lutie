import { sceneVoice } from '../src/game/cognitive-tier.ts';
import { loadPlan } from '../src/game/cognitive-load.ts';
import { parseGame } from '../src/game/save-v3.ts';
import * as E from '../src/game/engine-v3.ts';

// Exercise recognition, the per-run reunion and the year gate via real actions.
export function withCarrier(game = E.startNewRun()) {
  const back = E.soloOuting(game, 'street');
  const item = back.run.items.at(-1);
  let next = back;
  for (let slice = back.run.slice; slice < 10; slice++) {
    const room = slice === back.run.slice ? {room:item.room, itemId:item.id} : {room:'pool'};
    const played = E.playScene(E.commitAction(next, {kind:'room', ...room}));
    next = E.advanceSlice(E.enterWebStep(E.settleSlice(E.applyChoice(played, 0), [])));
  }
  return next;
}

// V3 used to save this reservation *after* charging entry. Only a restored trip can continue.
export function paidCarry(game, dest, rules) {
  const { run } = game;
  const outing = {dest, mode:'carry'};
  const turn = { target:'outing', outing, voice:sceneVoice(run), loadPlan:loadPlan(run,'outing',outing),
    before:{hyd:run.vitals.hyd,press:run.vitals.press}, beat:0, choice:null, script:null, rules };
  const restored = parseGame(JSON.stringify({...game, run:{...run, phase:'prelude', turn}}));
  if (!restored) throw Error('旧提箱预留无法恢复');
  return restored;
}
