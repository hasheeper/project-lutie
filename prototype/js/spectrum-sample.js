// Three specimens from one in-memory V3 graph. Only this preview chooses the
// observation sequence and the local emergence verdict.
import { startNewRun, commitAction, playScene, applyChoice, settleSlice, enterWebStep, advanceSlice, reserveBud } from './runtime/game/engine-v3.js';
import { addSatellite, connect, reinforce, findConcept } from './runtime/game/concept-graph.js';
import { eligibleLoops, reviewLoops } from './runtime/game/loops.js';
import { simulateDecay } from './runtime/game/decay-v3.js';

export function spectrumSample() {
  let game = startNewRun();
  const starterWeb = game.run.web;
  function finish(action, choice) {
    return advanceSlice(enterWebStep(settleSlice(applyChoice(playScene(action), choice), [])));
  }
  game = finish(commitAction(game, { kind: 'room', room: 'pool' }), 1);
  game = finish(commitAction(game, { kind: 'room', room: 'office' }), 0);
  let web = starterWeb;
  const parents = ['light', 'name', 'touch'];
  for (const id of parents) web = reinforce(web, id, 4);
  for (const [a, b] of [['light', 'name'], ['name', 'touch'], ['touch', 'light']]) web = connect(web, a, b);
  web = connect(web, 'water', 'glass');
  web = reinforce(web, 'glass');
  web = addSatellite(web, 'glass', { name: '掌心残留的热', points: { p: 8, k: 0, m: 4 } }, 'event');
  game = { ...game, run: { ...game.run, web } };
  const loop = eligibleLoops(web).find(l => l.nodeIds.length === parents.length && parents.every(id => l.nodeIds.includes(id)));
  if (!loop) throw new Error('The specimen loop is no longer eligible for review');
  const reviewed = reviewLoops(game, 'office', [loop], [{
    key: loop.key, kind: 'EMERGE', concept: { name: '余温', points: { p: 12, k: 8, m: 16 } },
    theme: '玻璃那边的手已经离开。她仍停在温热的那一小块水里。',
  }]);
  game = finish(reserveBud(reviewed, reviewed.run.web.buds.at(-1).id), 0);
  web = game.run.web;
  const full = findConcept(web, '余温').id;
  web = addSatellite(web, full, { name: '灯下的水纹', points: { p: 8, k: 6, m: 0 } }, 'event');
  // This seam joins the three visible specimens through their actual connections.
  // Crystallisation can create a plain edge. A separate link carries the bridge bead.
  web = connect(web, 'glass', full, { zh: '隔着玻璃' }, {
    source: 'link', points: { p: 9, k: 10, m: 2 },
  });
  const before = { ...game, run: { ...game.run, web } };
  const tide = simulateDecay(web, 33);
  const after = { ...before, run: { ...before.run, web: tide.web } };
  return { before, after, ids: ['water', 'glass', full] };
}
