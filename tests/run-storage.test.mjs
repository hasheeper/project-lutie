import assert from 'node:assert/strict';
import test from 'node:test';
import { changeVitals, selectAir } from '../src/game/state.ts';

test('storage loads broken JSON safely, persists real timestamps, honors auto-record and isolates preview writes', async () => {
  const key = 'lutie.game.progress';
  const records = new Map([[key, '{broken']]);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => records.get(k) ?? null,
        setItem: (k, v) => records.set(k, String(v)),
      },
    });
    const { game } = await import('../src/browser/run.ts?storage');
    assert.equal(game.get().slice, 1);
    assert.equal(game.savedAt, null);
    game.update((s) => selectAir(s, 'mist'));
    const after = JSON.parse(records.get(key));
    assert.equal(after.version, 2);
    assert.equal(after.air, 'mist');
    assert.equal(after.savedAt, game.savedAt);
    const { game: reopened } = await import('../src/browser/run.ts?reopen');
    assert.equal(reopened.savedAt, after.savedAt);
    assert.deepEqual(reopened.get(), game.get());
    game.setAutoRecord(false);
    game.update((s) => changeVitals(s, { hyd: -28 }));
    assert.deepEqual(JSON.parse(records.get(key)), after);
    game.setAutoRecord(true);
    assert.equal(JSON.parse(records.get(key)).vitals.hyd, 72);
    const beforePreview = records.get(key);
    game.preview();
    game.update((s) => selectAir(s, 'tide'));
    game.reset();
    game.setAutoRecord(false);
    assert.equal(records.get(key), beforePreview);
    assert.equal(records.get('lutie.game.autoRecord'), 'on');
    assert.equal(game.get().slice, 1);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
