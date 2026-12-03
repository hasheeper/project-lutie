import { game } from './runtime/browser/run.js';
import { nodeName, observationSummary } from './runtime/game/state.js';

const dialog = document.getElementById('runSummary');
const heading = document.getElementById('summaryHeading');
const pad = value => String(value).padStart(2, '0');

function showMemory(memory) {
  const figure = document.createElement('figure');
  const quote = document.createElement('blockquote');
  quote.textContent = '「' + memory.quote + '」';
  const caption = document.createElement('figcaption');
  caption.textContent = ['切面 ' + pad(memory.slice), nodeName(memory.nodeId)].filter(Boolean).join(' · ');
  figure.append(quote, caption);
  return figure;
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
  dialog.querySelector('.run-summary__period').textContent = 'CYCLE ' + pad(run.cycle) + ' · SLICE ' + pad(run.slice);
  dialog.querySelector('[data-stat="slices"]').textContent = summary.slices;
  dialog.querySelector('[data-stat="peak"]').textContent = summary.peakNodes;
  dialog.querySelector('[data-stat="remaining"]').textContent = summary.survivors.length;
  dialog.querySelector('[data-record="minds"]').textContent = summary.minds.map(nodeName).join('、') || '本轮未觉醒心智。';
  dialog.querySelector('[data-record="survivors"]').textContent = summary.survivors.map(nodeName).join('、') || '星点已全部熄灭。';
  const memories = dialog.querySelector('[data-record="memories"]');
  memories.replaceChildren(...summary.snapshots.map(showMemory));
  if (!summary.snapshots.length) memories.textContent = '本轮没有留存的台词。';
  if (!dialog.open) {
    dialog.showModal();
    heading.focus({ preventScroll: true });
  }
}

dialog.addEventListener('cancel', event => event.preventDefault());
dialog.addEventListener('keydown', event => event.stopPropagation());
document.getElementById('restartRun').addEventListener('click', () => game.reset());
game.subscribe(render);
render(game.get());
