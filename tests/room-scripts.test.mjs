import assert from 'node:assert/strict';
import test from 'node:test';
import { StaticContentProvider, EXPRESSIONS, BODY_CUES } from '../src/game/providers.ts';
import { commitAction, contextFor, previewSlice, startNewRun } from '../src/game/state.ts';

test('each room stages the choice in act three and keeps a line from the played branch', async () => {
  const provider = new StaticContentProvider();
  for (const [room, slice] of [['office',1], ['pool',1], ['living',1], ['dining',1], ['support',1], ['pool',40]]) {
    const run = commitAction(previewSlice(startNewRun(), slice), room);
    const play = await provider.generateSlice(contextFor(run));
    assert.equal(play.beats.length, 3);
    assert.ok(play.beats.slice(0, 2).every(beat => !beat.choices));
    const choices = play.beats[2].choices;
    assert.ok(choices.length >= 2 && choices.length <= 3);
    for (const choice of choices) {
      const path = [...play.beats, ...choice.then, ...play.close];
      assert.ok(path.length >= 4 && path.length <= 6);
      assert.ok(choice.then.some(beat => beat.text === choice.snapshotQuote));
      assert.ok(choice.nodeId);
      for (const beat of path) {
        assert.ok(EXPRESSIONS.includes(beat.expression));
        if (beat.body) assert.ok(BODY_CUES.includes(beat.body));
      }
    }
  }
});
