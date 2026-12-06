import test from 'node:test';
import assert from 'node:assert/strict';
import { fragility, hydBand, magnitude, phrase, pressBand } from '../src/game/readings.ts';
import { canVisit, capOf, previewSlice, startNewRun } from '../src/game/state.ts';

test('all four bands cover every integer reading at each cap on the waning ladder', () => {
  // First integer in parched, steady, brim; then lively and strained.
  const cutoffs = [
    [100, 21, 40, 70, 40, 75],
    [85,  21, 34, 60, 34, 64],
    [70,  18, 28, 49, 28, 53],
    [55,  14, 22, 39, 22, 42],
    [40,  11, 16, 28, 16, 30],
    [25,   7, 10, 18, 10, 15],
  ];
  const gameCaps = new Set(Array.from({ length: 42 }, (_, i) => capOf(i + 1)));
  assert.deepEqual([...gameCaps], cutoffs.map(([cap]) => cap));
  for (const [cap, parched, steady, brim, lively, strained] of cutoffs) {
    for (let value = 0; value <= cap; value++) {
      const sample = `${value}/${cap}`;
      const hyd = value < parched ? 'critical' : value < steady ? 'parched' : value < brim ? 'steady' : 'brim';
      assert.equal(hydBand({ hyd: value, hydCap: cap }), hyd, 'hyd ' + sample);
      const press = value < lively ? 'calm' : value < strained ? 'lively' : value < cap ? 'strained' : 'overload';
      assert.equal(pressBand({ press: value, pressCap: cap }), press, 'press ' + sample);
    }
  }
});

test('fractional cutoffs are compared before rounding, using each organ’s own cap', () => {
  assert.equal(hydBand({ hyd: 6.25, hydCap: 25 }), 'critical');
  assert.equal(hydBand({ hyd: 6.26, hydCap: 25 }), 'parched');
  assert.equal(hydBand({ hyd: 17.5, hydCap: 25 }), 'brim');
  assert.equal(pressBand({ press: 63.75, pressCap: 85 }), 'strained');
  const vitals = Object.freeze({ hyd: 20, hydCap: 25, press: 20, pressCap: 100 });
  assert.equal(hydBand(vitals), 'brim');
  assert.equal(pressBand(vitals), 'calm');
});

test('bead counts include the 3%, 12% and 28% edges for gains and losses', () => {
  for (const [delta, level] of [[0, 0], [2, 0], [3, 1], [11, 1], [12, 2], [27, 2], [28, 3], [100, 3]]) {
    assert.equal(magnitude(delta, 100), level);
    assert.equal(magnitude(-delta, 100), level);
  }
  assert.deepEqual([100, 40, 25].map(cap => magnitude(-10, cap)), [1, 2, 3]);
  assert.equal(magnitude(7, 25), 3);
});

test('fragility follows the real cap changes up to and throughout the final year', () => {
  const slices = [1, 32, 33, 34, 35, 36, 37, 38, 42];
  assert.deepEqual(slices.map(slice => fragility(capOf(slice))), [0, 0, 1, 1, 2, 2, 3, 3, 3]);
});

test('phrases use the final band and distinguish falling, steady and rising readings', () => {
  const after = Object.freeze({ hyd: 15, hydCap: 25, press: 12, pressCap: 25 });
  assert.deepEqual([16, 15, 14].map(hyd => phrase.hyd({ hyd }, after)), ['体表微干', '水分如常', '体表微润']);
  assert.deepEqual([13, 12, 11].map(press => phrase.press({ press }, after)), ['心绪渐稳', '一如往常', '略显躁动']);
  assert.equal(phrase.hyd(after, { hyd: 6, hydCap: 25 }), '近乎干涸');
  assert.equal(phrase.hyd(after, { hyd: 20, hydCap: 25 }), '通体润泽');
  assert.equal(phrase.press(after, { press: 24, pressCap: 25 }), '濒临过载');
  assert.equal(phrase.press(after, { press: 25, pressCap: 25 }), '意识过载');
});

test('the displayed band and the shore admission rule follow their respective boundaries', () => {
  const run = previewSlice(startNewRun(), 34, { hyd: 20 });
  const vitals = Object.freeze(run.vitals);
  assert.equal(hydBand(vitals), 'parched');
  assert.equal(canVisit(run, 'support'), false);
  assert.equal(canVisit(previewSlice(run, 34, { hyd: 21 }), 'support'), true);
});
