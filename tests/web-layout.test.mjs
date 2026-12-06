import assert from 'node:assert/strict';
import test from 'node:test';
import { arrangeThreads } from '../prototype/js/web-layout.js';

function crossings(layout, links) {
  const side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const segments = links.map(({ from, to }) => [layout.get(from), layout.get(to)]);
  let count = 0;
  segments.forEach(([a, b], i) => {
    for (const [c, d] of segments.slice(i + 1)) {
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) count++;
    }
  });
  return count;
}

test('uncrosses generated threads with stable placements after reversing their input order', () => {
  let initial = 0, routed = 0;
  for (let seed = 1; seed <= 32; seed++) {
    let state = seed;
    const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const ids = Array.from({ length: 6 + seed % 9 }, (_, i) => `generated-${seed}-${i}`);
    const anchors = new Map(ids.map(id => [id, [.08 + .84 * random(), .14 + .7 * random()]]));
    const edges = ids.map((from, i) => ({ from, to: ids[(i + 1) % ids.length] }));
    if (seed % 3 === 0) {
      for (let i = 2; i < ids.length / 2; i++) edges.push({ from: ids[i], to: ids[ids.length - i] });
    }
    const layout = new Map(anchors);
    arrangeThreads(layout, ids, edges, [], 1770, 750);
    const reversed = new Map([...anchors].reverse());
    arrangeThreads(reversed, ids.toReversed(), edges.toReversed().map(({ from, to }) => ({ from: to, to: from })), [], 1770, 750);
    assert.deepEqual(layout, reversed);
    const before = crossings(anchors, edges), after = crossings(layout, edges);
    assert.ok(after <= before, `graph ${seed}: ${before} → ${after}`);
    initial += before;
    routed += after;
  }
  assert.ok(initial > 0 && routed < initial / 10);
});

test('a readable web retains its anchors and ignores connections to inactive nodes', () => {
  const positions = new Map([['u', [.25, .4]], ['v', [.42, .4]], ['w', [.63, .4]], ['slot', [.85, .8]]]);
  const before = new Map(positions);
  arrangeThreads(positions, ['u', 'v', 'w'], [{ from: 'u', to: 'v' }, { from: 'v', to: 'w' }, { from: 'u', to: 'slot' }], [], 1770, 750);
  assert.deepEqual(positions, before);
});
