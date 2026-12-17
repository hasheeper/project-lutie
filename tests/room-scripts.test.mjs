import assert from 'node:assert/strict';
import test from 'node:test';
import { StaticContentProvider, EXPRESSIONS, BODY_CUES, lutiePerformance } from '../src/game/providers.ts';
import { commitAction, contextFor, previewSlice, startNewRun } from '../src/game/state.ts';

test('each room ends its opening with a choice and keeps a line from the played branch', async () => {
  const provider = new StaticContentProvider();
  for (const [room, slice] of [['office',1], ['wetdeck',1], ['bedroom',1], ['pool',1], ['living',1], ['dining',1], ['support',1], ['pool',40]]) {
    const run = commitAction(previewSlice(startNewRun(), slice), room);
    const play = await provider.generateSlice(contextFor(run));
    assert.ok(play.beats.length);
    assert.ok(play.beats.slice(0, -1).every(beat => !beat.choices));
    const choices = play.beats.at(-1).choices;
    assert.ok(choices.length > 0);
    for (const choice of choices) {
      const path = [...play.beats, ...choice.then, ...play.close];
      assert.ok(choice.then.some(beat => beat.text === choice.snapshotQuote));
      assert.ok(choice.nodeId);
      for (const [at, beat] of path.entries()) {
        if (room === 'office') assert.ok(!beat.glassTouch);
        assert.ok(EXPRESSIONS.includes(lutiePerformance(path, at).expression));
        if (beat.speaker === 'yuma') assert.ok(!['nod', 'shake'].includes(beat.body));
        if (beat.body) assert.ok(BODY_CUES.includes(beat.body));
      }
    }
  }
});
