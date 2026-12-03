import assert from 'node:assert/strict';
import test from 'node:test';
import { THEMES } from '../src/game/catalog.ts';
import { DESTINATIONS, OUTING_MODES } from '../src/game/outings.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import { restoreRun, validScript } from '../src/game/restore.ts';
import {
  applyChoice,
  attachScript,
  commitOuting,
  contextFor,
  previewSlice,
  setBeat,
  settleSlice,
  startNewRun,
} from '../src/game/state.ts';

test('all six outings call the asynchronous item provider once and keep their actual branch line after reload', async () => {
  const opening = new Set();
  for (const dest of Object.keys(DESTINATIONS))
    for (const mode of Object.keys(OUTING_MODES)) {
      let calls = 0;
      class CountingProvider extends StaticContentProvider {
        async resolveOutingItem(...args) {
          calls++;
          await Promise.resolve();
          return super.resolveOutingItem(...args);
        }
      }
      const provider = new CountingProvider();
      const pending = commitOuting(startNewRun(), dest, mode);
      const script = await provider.generateSlice(contextFor(pending));
      assert.ok(validScript(script));
      assert.equal(script.id, 'outing-' + dest + '-' + mode);
      assert.equal(calls, 1);
      assert.ok(script.outingItem.name);
      opening.add(script.beats[0].text);
      const play = setBeat(attachScript(pending, script), 2);
      const branch = applyChoice(play, 1);
      const back = restoreRun(JSON.parse(JSON.stringify(branch)));
      assert.equal(back.turn.beat, 3);
      assert.deepEqual(back.turn.script, script);
      assert.deepEqual(back.vitals, branch.vitals);
      const settled = settleSlice(back);
      assert.equal(settled.items.length, 1);
      assert.equal(settled.items[0].id, script.outingItem.id);
      assert.equal(settled.snapshots.at(-1).quote, script.beats[2].choices[1].snapshotQuote);
      assert.deepEqual(settleSlice(settled), settled);
    }
  assert.equal(opening.size, 6);
});

test('a due report and ready singularity preserve the paid outing and both decisions', async () => {
  const provider = new StaticContentProvider();
  const initial = commitOuting(previewSlice(startNewRun(), 12), 'institute', 'solo');
  const theme = THEMES[0],
    bud = { ...theme, id: 'bud-' + theme.targetMindId, charge: theme.required, hatched: false };
  const pending = { ...initial, web: { ...initial.web, starBuds: [bud] } };
  const ctx = contextFor(pending);
  assert.equal(ctx.instituteYear, 3);
  const script = await provider.generateSlice(ctx);
  assert.ok(validScript(script));
  assert.equal(script.id, bud.singularityEventId);
  assert.ok(script.outingItem);
  for (const [index, decision] of ['hide', 'report'].entries()) {
    const fork = setBeat(attachScript(pending, script), 2);
    const end = settleSlice(applyChoice(fork, index));
    assert.equal(end.institute.reports[3], decision);
    assert.equal(end.items.length, 1);
    assert.ok(end.web.litNodes.includes(bud.targetMindId));
    const next = await provider.generateSlice({
      ...ctx,
      singularity: null,
      instituteYear: null,
      outing: null,
      actionTarget: 'office',
      institute: end.institute,
    });
    assert.match(next.journal.entry.join(''), decision === 'hide' ? /速记仍上着锁/ : /监测灯/);
  }
});
