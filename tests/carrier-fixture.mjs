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
