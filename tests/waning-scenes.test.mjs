import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../src/game/catalog.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import { validScript, restoreRun } from '../src/game/restore.ts';
import {
  startNewRun,
  previewSlice,
  commitAction,
  contextFor,
  recallCase,
  attachScript,
  applyChoice,
  setBeat,
  settleSlice,
} from '../src/game/state.ts';

const provider = new StaticContentProvider();
function context(values = {}) {
  return { ...contextFor(commitAction(previewSlice(startNewRun(), 38), 'pool')), instituteYear: null, ...values };
}
function speech(script) {
  const fork = script.beats[2];
  return [...script.beats, ...fork.choices.flatMap((c) => c.then), ...script.close]
    .filter((b) => b.speaker === 'lutie')
    .map((b) => b.text);
}
test('the next scene follows the most recent critical loss, even when an older word has already faded', async () => {
  for (const [lost, id, pattern] of [
    [['glass'], 'wane-glass', /撞到了观察窗/],
    [['pudding'], 'wane-pudding', /甜水/],
    [['name'], 'wane-name', /没有再叫我的名字/],
  ]) {
    const known = ['water', 'sweet', 'touch', 'light'];
    const script = await provider.generateSlice(
      context({
        knownWhitelist: known,
        extinguishedThisSlice: lost,
        extinguishedNodes: ['glass', 'pudding', 'name'],
      }),
    );
    assert.equal(script.id, id);
    assert.ok(validScript(script));
    assert.match(script.beats[0].text, pattern);
    for (const line of speech(script)) assert.doesNotMatch(line, /玻璃|布丁|名字|Yuma|露缇/);
  }
  const recognized = await provider.generateSlice(
    context({ knownWhitelist: ['name'], extinguishedThisSlice: [], extinguishedNodes: [] }),
  );
  assert.equal(recognized.id, 'wane-familiar');
  assert.ok(speech(recognized).some((line) => line.includes('Yuma')));
  const empty = await provider.generateSlice(
    context({ knownWhitelist: [], extinguishedThisSlice: [], extinguishedNodes: ['glass', 'pudding', 'name'] }),
  );
  assert.equal(empty.id, 'wane-silent');
  assert.ok(speech(empty).every((line) => line === '……'));
  assert.ok(empty.beats[2].choices.every((c) => c.then.some((b) => b.text === c.snapshotQuote)));
});
test('an empty whitelist also applies to priority visitors, and the last indoor case can be lifted exactly once', async () => {
  const empty = context({
    slice: 42,
    cycle: 8,
    caseRecalled: false,
    knownWhitelist: [],
    extinguishedNodes: ['name'],
    instituteYear: 7,
  });
  const peak = THEMES[0],
    bud = { ...peak, id: 'bud-boundary', hatched: false, charge: peak.required };
  for (const singularity of [null, bud]) {
    const script = await provider.generateSlice({ ...empty, singularity });
    assert.ok(validScript(script));
    assert.equal(script.id, singularity ? bud.singularityEventId : 'institute-7');
    assert.ok(speech(script).every((line) => line === '……'));
    const offer = script.beats[2].choices.find((c) => c.effects.some((e) => e.kind === 'lookback'));
    assert.ok(offer);
    assert.ok(offer.effects.some((e) => e.kind === 'report'));
    if (singularity) assert.ok(offer.effects.some((e) => e.kind === 'hatch'));
    const marked = await provider.generateSlice({ ...empty, singularity, caseRecalled: true });
    assert.match(marked.beats[0].text, /二十公斤.*轻如一捧水/);
    assert.ok(marked.beats[2].choices.every((c) => !c.effects.some((e) => e.kind === 'lookback')));
  }
  const last = previewSlice(startNewRun(), 42);
  const recalled = recallCase(last);
  assert.equal(recallCase(recalled), recalled);
  assert.equal(restoreRun(JSON.parse(JSON.stringify(recalled))).caseRecalled, true);
  const direct = await provider.generateSlice(contextFor(commitAction(recalled, 'pool')));
  assert.equal(direct.id, 'wane-case');
  assert.match(direct.beats[0].text, /舱门仍合着/);
  const normal = commitAction(last, 'pool');
  const script = await provider.generateSlice(contextFor(normal));
  const fork = setBeat(attachScript(normal, script), 2);
  const choice = script.beats[2].choices.findIndex((c) => c.effects.some((e) => e.kind === 'lookback'));
  const settled = settleSlice(applyChoice(fork, choice));
  assert.equal(settled.caseRecalled, true);
  assert.equal(settled.snapshots.at(-1).nodeId, 'water');
});
