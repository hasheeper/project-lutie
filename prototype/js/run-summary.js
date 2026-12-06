import { snapshotPrint } from './snapshot-print.js';
import { game } from './runtime/browser/run.js';
import { nodeName, observationSummary } from './runtime/game/state.js';

import { dialog, heading, folio, mountGlass, scrollEdges } from './run-folio.js';
const L = window.Lutie;

function showMemory(memory) {
  const { place } = L.ConsoleArchive.placeOf(memory);
  return snapshotPrint(memory, { captionLabel: [nodeName(memory.nodeId), place].filter(Boolean).join(' · ') });
}

function render(run) {
  if (run.phase !== 'summary') {
    if (dialog.open) {
      dialog.close();
      document.getElementById('mapEntry').focus({ preventScroll: true });
    }
    return;
  }
  const summary = observationSummary(run);
  dialog.querySelector('[data-stat="years"]').textContent = run.cycle;
  dialog.querySelector('[data-stat="snapshots"]').textContent = run.snapshots.length;
  dialog.querySelector('[data-record="minds"]').textContent = summary.minds.map(nodeName).join('、') || '本轮未觉醒心智。';
  dialog.querySelector('[data-record="survivors"]').textContent = summary.survivors.map(nodeName).join('、') || '星点已全部熄灭。';
  const memories = dialog.querySelector('[data-record="memories"]');
  memories.replaceChildren(...summary.snapshots.map(showMemory));
  if (!summary.snapshots.length) memories.textContent = '本轮没有留存的台词。';
  if (!dialog.open) {
    L.Glass.mountAll(folio);
    dialog.showModal();
    mountGlass();
    heading.focus({ preventScroll: true });
  }
  scrollEdges();
}

dialog.addEventListener('cancel', event => event.preventDefault());
dialog.addEventListener('keydown', event => event.stopPropagation());
const restart = document.getElementById('restartRun');
restart.addEventListener('click', async () => {
  const run = game.get();
  if (run.phase !== 'summary') return;
  // Return from the summary's native top layer to the scaled glass stage.
  dialog.close();
  const ok = await window.Lutie.Confirm.restart('回到汇总');
  if (game.get() !== run) return;
  if (ok) { window.Lutie.Feedback.restore(() => game.reset()); document.getElementById('mapEntry').focus({ preventScroll: true }); }
  else { render(run); restart.focus({ preventScroll: true }); }
});
game.subscribe(render);
render(game.get());
