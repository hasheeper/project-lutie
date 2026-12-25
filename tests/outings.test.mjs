import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkOuting,
  drawOutingItem,
  outingCost,
  outingForecast,
  SENSE_GLYPHS,
} from '../src/game/outings.ts';
import {
  commitOuting,
  commitAction,
  contextFor,
  settleSlice,
  attachScript,
  cacheScript,
  applyChoice,
  setBeat,
  selectAir,
  startNewRun,
  previewSlice,
  finishWebStep,
  enterWebStep,
  changeVitals,
  climatePressure,
} from '../src/game/state.ts';
import { StaticContentProvider } from '../src/game/providers.ts';
import { restoreRun } from '../src/game/restore.ts';
import { previewWeb } from '../src/game/web-preview.ts';
const provider = new StaticContentProvider();
const next = (s) => finishWebStep(enterWebStep(s));
const reload = (s) => restoreRun(JSON.parse(JSON.stringify(s)));
async function begin(s) {
  assert.equal(s.phase, 'prelude');
  assert.deepEqual(reload(s), s);
  const script = await provider.generateSlice(contextFor(s));
  const cached = cacheScript(s, script);
  assert.equal(cached.phase, 'prelude');
  assert.deepEqual(reload(cached), cached);
  assert.deepEqual(cached.vitals, s.vitals);
  assert.equal(cacheScript(cached, { ...script, id: 'discarded-reroll' }), cached);
  const act = attachScript(reload(cached), { ...script, id: 'discarded-reroll' });
  assert.equal(act.turn.script.id, script.id);
  assert.equal(act.phase, 'theatre');
  assert.deepEqual(reload(act), act);
  return act;
}
function pick(s, index) {
  const selected = applyChoice(setBeat(s, 2), index);
  assert.deepEqual(reload(selected), selected);
  const settled = settleSlice(selected);
  assert.deepEqual(reload(settled), settled);
  assert.equal(settleSlice(settled), settled);
  return settled;
}
test('daily shopping, annual expeditions, destination costs and closed doors use real chamber readings', async () => {
  let s = startNewRun();
  assert.equal(checkOuting(s, 'carry').allowed, true);
  const solo = outingCost(s, 'shoal', 'solo'),
    box = outingCost(s, 'shoal', 'carry');
  assert.ok(box.hyd < solo.hyd - 20 && box.press > solo.press + 20);
  assert.equal(checkOuting(changeVitals(s, { hyd: -41 }), 'carry').allowed, false);
  assert.equal(checkOuting(changeVitals(s, { hyd: -90 }), 'solo').allowed, true);
  assert.equal(outingForecast(s, 'shoal', 'carry').hydAt, s.vitals.hyd + box.hyd);
  const begun = await begin(commitOuting(s, 'shoal', 'carry'));
  assert.equal(begun.vitals.hyd, s.vitals.hyd + box.hyd);
  assert.equal(begun.vitals.press, s.vitals.press + box.press);
  const done = pick(begun, 0);
  assert.ok(done.web.litNodes.includes('sea'));
  assert.equal(done.items[0].mode, 'carry');
  s = changeVitals(next(done), { hyd: 100 });
  assert.match(checkOuting(s, 'carry').reason, /本年/);
  s = previewSlice(s, 7);
  assert.equal(checkOuting(s, 'carry').allowed, true);
  s = previewSlice(s, 33);
  for (const mode of ['solo', 'carry']) {
    assert.equal(checkOuting(s, mode).allowed, false);
    assert.equal(commitOuting(s, 'street', mode), s);
  }
});
test('all destinations rotate unused keepsake designs first, covering five senses with distinct table anchors and instance IDs', () => {
  const kinds = new Set(),
    held = [];
  for (const dest of ['street', 'shoal', 'institute'])
    for (const mode of ['solo', 'carry']) {
      const stock = [];
      const size = mode === 'solo' ? (dest === 'shoal' ? 5 : dest === 'institute' ? 7 : 6) : 2;
      for (let turn = 1; turn <= size+1; turn++) {
        const item = drawOutingItem(dest, mode, { slice: turn, heldItems: held.filter(i=>i.mode===mode) });
        assert.equal(item.dest, dest);
        assert.equal(item.mode, mode);
        assert.ok(Object.hasOwn(SENSE_GLYPHS, item.kind));
        assert.ok(!held.some((i) => i.id === item.id));
        assert.ok(!held.some((i) => i.mode === mode && i.room === item.room && String(i.at) === String(item.at)));
        kinds.add(item.kind);
        held.push(item);
        stock.push(item.templateId);
      }
      assert.notEqual(stock[0], stock[1]);
      assert.equal(new Set(stock).size,size);
    }
  assert.equal(kinds.size, 5);
});
test('a waiting-at-the-door scene stores its pending item across reloads; its table and matching seed later catalyse one knowledge node', async () => {
  const s = selectAir(startNewRun(), 'mist');
  const begun = await begin(commitOuting(s, 'street', 'solo'));
  assert.equal(begun.items.length, 0);
  assert.ok(begun.turn.script.beats.some((b) => b.text.includes('门')));
  const token = begun.turn.script.outingItem;
  assert.equal(token.room, 'dining');
  const done = pick(reload(begun), 0);
  assert.deepEqual(done.items, [token]);
  assert.ok(done.web.seedSats.some((seed) => seed.targetKnowledgeId === 'door'));
  assert.ok(done.web.seedSats.some((seed) => seed.targetKnowledgeId === 'pudding' && !seed.promoted));
  const morning = next(done);
  assert.equal(commitAction(morning, 'living', token.id), morning);
  const selected = commitAction(morning, 'dining', token.id);
  const ctx = contextFor(selected);
  assert.equal(ctx.catalyst.item.id, token.id);
  assert.equal(ctx.catalyst.seed.targetKnowledgeId, 'pudding');
  const dinner = await begin(selected);
  const eaten = pick(dinner, 0);
  assert.ok(eaten.web.litNodes.includes('pudding'));
  assert.ok(eaten.web.seedSats.find((seed) => seed.targetKnowledgeId === 'pudding').promoted);
  assert.equal(eaten.items.length, 1);
});
test('former visit years keep their normal outings, room scripts and waning scenes', async () => {
  const start = startNewRun();
  for (const slice of [11, 16, 26, 33]) {
    const current = previewSlice(start, slice);
    const pending = slice === 11 ? commitOuting(current, 'institute', 'solo') : commitAction(current, 'pool');
    const scene = await begin(pending);
    assert.doesNotMatch(scene.turn.script.id, /^institute-/);
    if (slice === 11) assert.equal(scene.turn.script.id, 'outing-institute-solo');
    if (slice === 33) assert.match(scene.turn.script.id, /^wane-/);
    const settled = pick(scene, 1);
    assert.deepEqual(settled.institute, start.institute);
    assert.equal(settled.items.length, Number(slice === 11));
  }
});
test('an institute outing can still hatch a ready singularity and award its keepsake', async () => {
  let s = previewSlice(previewWeb(startNewRun(), 'ready'), 16);
  const act = await begin(commitOuting(s, 'institute', 'solo'));
  assert.equal(act.turn.script.id, 'singularity-boundary');
  s = pick(act, 1);
  assert.ok(s.web.litNodes.includes('boundary'));
  assert.equal(s.institute.reports[3], null);
  assert.equal(s.items.length, 1);
});
