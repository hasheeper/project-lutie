import assert from 'node:assert/strict';
import test from 'node:test';
import { arrangeThreads, byArcLength, overviewThreads, placeStars, threadTangents } from '../prototype/js/web-layout.js';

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

test('coincident homes, including isolated stars, resolve identically after remount and a late link', () => {
  const stars = Array.from({length: 24}, (_, i) => ({
    id: String(i), born: i, radius: 65, parents: i % 4 ? ['0'] : [], crystal: i === 3,
  }));
  const edges = [1,2,3].map(i => ({from: '0', to: String(i), bornSlice: i}));
  function arrange(nodes, links) {
    const homes = new Map(nodes.map(n => [n.id, [.5,.5]]));
    placeStars(homes, nodes, links, 1770, 750);
    return homes;
  }
  const homes = arrange(stars, edges);
  const late = {from: '8', to: '12', bornSlice: 30};
  assert.deepEqual(arrange(stars.toReversed(), [late, ...edges.toReversed()]), homes);
  const points = [...homes.values()];
  for (const [i, [x,y]] of points.entries()) {
    for (const [u,v] of points.slice(i+1)) assert.ok(Math.hypot((x-u)*1770, (y-v)*750) >= 130 - 1e-6);
  }
});

test('overview spans every component and preserves current, family and forecast links', () => {
  const nodes = Array.from({length:7}, (_,i) => ({ax: i*100, ay:0}));
  const link = (i,j,extra) => ({id:i+'-'+j,a:nodes[i],b:nodes[j],...extra});
  const required = [link(0,1), link(1,2), link(2,3), link(3,4), link(5,6),
    link(0,4,{current:true}), link(1,3,{family:true}), link(2,4,{atRisk:true})];
  const all = [...required, link(0,3)];
  assert.deepEqual(overviewThreads(all,true),new Set(required));
  assert.deepEqual(overviewThreads(all.toReversed(),false),new Set(all));
});

test('thread ports keep their sweep and a single cubic clears alternating obstacles', () => {
  const start = {x:0, y:0}, end = {x:800, y:0};
  const obstacles = [{x:200,y:8,clear:70},{x:540,y:-14,clear:55}];
  const tangents = points => threadTangents(start,end,points,1,.43,.43);
  const sample = ({start:u,end:v}) => byArcLength(Array.from({length:41}, (_,i) => {
    const t = i/40;
    return {x:800*t, y:800*t*(1-t)*((1-t)*u-t*v)};
  }));
  const open = sample(tangents([]));
  assert.ok(open[10].y > 30 && open[30].y < -30);
  assert.deepEqual(tangents(obstacles),tangents(obstacles.toReversed()));
  const route = sample(tangents(obstacles));
  assert.equal(route.length,41);
  assert.equal(route[0].x,start.x);
  assert.equal(route.at(-1).x,end.x);
  assert.ok(route[0].y === 0 && route.at(-1).y === 0);
  for (const o of obstacles) {
    assert.ok(route.every(p=>Math.hypot(p.x-o.x,p.y-o.y)>o.clear-10));
  }
  const length = points => points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);
  assert.ok(Math.abs(length(route.slice(0,21))-length(route.slice(20))) < 2);
});
