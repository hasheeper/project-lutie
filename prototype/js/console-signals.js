import { game } from './runtime/browser/run.js';
import { instituteYear } from './runtime/game/outings.js';
import { matchingSeeds, readyBud } from './runtime/game/web-engine.js';

export const consoleSignals = {
  watch(indicate) {
    function sync() {
      const run = game.get();
      const budReady = !!readyBud(run.web);
      indicate({
        canAdvance: run.phase === 'web_step',
        selecting: ['brief', 'choose'].includes(run.phase),
        visitDue: !!instituteYear(run),
        budReady,
        webPending: run.phase === 'web_step' || run.web.pendingReveal.length > 0 || budReady,
        hasResonance: run.items.some(item => matchingSeeds(run.web, { item }).length > 0),
      });
    }
    game.subscribe(sync);
    sync();
  },
  finish() {
    if (game.get().phase === 'web_step') window.Lutie.Theatre.finish();
  },
};
