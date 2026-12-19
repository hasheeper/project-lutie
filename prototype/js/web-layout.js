// Work in chart units so clearance means the same thing in a small web and a panorama.
// The catalogue supplies home positions. Only the current graph determines which threads need room.
const TAU = 2 * Math.PI;
const directions = Array.from({ length: 12 }, (_, i) => [Math.cos(i * TAU / 12), Math.sin(i * TAU / 12)]);
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const shortfall = (d, min) => d < min ? (min - d) ** 2 : 0;
const turn = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

function crosses(a, b, c, d) {
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
}

function clearance(a, b, x, y) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a.x - u * dx, y - a.y - u * dy);
}

// The first crystallisation closes the opening constellation. Rebuild just
// that small graph with the original untangler, leaving space for later arrivals.
function openingHomes(anchors, threads, until, width, height) {
  if (until == null) return new Map();
  const initial = threads.filter(e => (e.bornSlice ?? 0) <= until);
  const ids = new Set(initial.flatMap(e => [e.from,e.to]));
  if (ids.size < 3 || initial.length > 2 * ids.size || ids.size > 16) return new Map();
  const homes = new Map([...ids].map(id => [id,anchors.get(id)]));
  arrangeThreads(homes,ids,initial,[],width,height);
  for (const axis of [0,1]) {
    const values = [...homes.values()].map(p => p[axis]);
    const min = Math.min(...values), max = Math.max(...values);
    const span = axis === 0 ? .5 : .59;
    for (const [id,p] of homes) {
      const at = [...p];
      at[axis] = .5 + (p[axis]-(max+min)/2)*span/Math.max(.25,max-min);
      homes.set(id,at);
    }
  }
  return homes;
}

// Replay the arrival of stars in a fixed, fit-to-screen coordinate system.
// Only family and links already present on arrival can influence a home.
// In particular, adding a thread between old stars never re-permutes the chart.
export function placeStars(anchors, stars, threads, width, height) {
  const order = [...stars].sort((a,b) => a.born - b.born || a.parents.length - b.parents.length || byId(a,b));
  const first = order.find(star => star.crystal && star.born > 0);
  const initial = openingHomes(anchors,threads,first?.born,width,height);
  const placed = new Map();
  const segments = [];
  const maxX = width * .415, maxY = height * .36;
  for (const star of order) {
    const [u,v] = initial.get(star.id) ?? anchors.get(star.id);
    const home = { x:(u-.5)*width, y:(v-.5)*height };
    const peers = new Set(star.parents);
    for (const edge of threads) {
      if (edge.bornSlice > star.born) continue;
      if (edge.from === star.id) peers.add(edge.to);
      if (edge.to === star.id) peers.add(edge.from);
    }
    const family = initial.has(star.id) ? [] : [...peers].sort().map(id => placed.get(id)).filter(Boolean);
    let best, bestScore = Infinity, bestGap = -Infinity;
    function consider(x,y) {
      if (Math.abs(x)>maxX || Math.abs(y)>maxY) return;
      if (x>width*.3 && y<-height*.26) return;
      if (Math.abs(x)>width*.32 && y>height*.23) return;
      const p = { x, y, radius:star.radius };
      let gap = Infinity;
      let score = (family.length ? .1 : 1) * ((x-home.x)**2 + (y-home.y)**2);
      for (const other of placed.values()) {
        const space = Math.hypot(x-other.x,y-other.y) - star.radius - other.radius;
        gap = Math.min(gap,space);
        if (gap < Math.min(bestGap,0)) return;
        score += 3 * shortfall(space, 52);
      }
      for (const q of family) {
        score += (q.x-x)**2 + (q.y-y)**2;
        for (const [a,b] of segments) if (crosses(p,q,a,b)) score += 120000;
        for (const r of placed.values()) {
          if (q !== r) score += 8 * shortfall(clearance(p,q,r.x,r.y),r.radius);
        }
      }
      for (const [a,b] of segments) score += 8 * shortfall(clearance(a,b,x,y),star.radius);
      // Maximise clearance first if the chart has exhausted every free slot.
      if (Math.min(gap,0) > Math.min(bestGap,0) || score < bestScore) {
        best = p; bestGap = gap; bestScore = score;
      }
    }
    consider(home.x,home.y);
    for (let y=-maxY; y<=maxY; y+=24) {
      for (let x=-maxX; x<=maxX; x+=24) consider(x,y);
    }
    placed.set(star.id,best);
    for (const q of family) segments.push([best,q]);
    anchors.set(star.id,[.5+best.x/width,.5+best.y/height]);
  }
}

// Keep a minimum spanning forest plus relationships with a current visual cue.
// This set is for ink only. All threads still participate in physics and inspection.
export function overviewThreads(links, crowded) {
  if (!crowded) return new Set(links);
  const result = new Set();
  const parent = new Map();
  function root(n) {
    while (parent.has(n)) n = parent.get(n);
    return n;
  }
  const length = l => Math.hypot(l.a.ax-l.b.ax,l.a.ay-l.b.ay);
  for (const l of [...links].sort((a,b) => length(a)-length(b) || byId(a,b))) {
    const a = root(l.a), b = root(l.b);
    if (a !== b) parent.set(a,b);
    if (a !== b || l.current || l.family || l.atRisk) result.add(l);
  }
  return result;
}

// Keep the 41-sample contract used by the frost, film and bridge painters.
// Equal steps of arc length make sample 20 the actual middle of a bowed line.
export function byArcLength(path) {
  const lengths = [0];
  for (let i=1; i<path.length; i++) {
    const a=path[i-1], b=path[i];
    lengths.push(lengths[i-1]+Math.hypot(b.x-a.x,b.y-a.y));
  }
  const last = path.length-1;
  let j = 1;
  return path.map((p,i) => {
    if (!i || i === last) return p;
    const target = lengths[last]*i/last;
    while (j<last && lengths[j]<target) j++;
    const t=(target-lengths[j-1])/(lengths[j]-lengths[j-1] || 1);
    const a=path[j-1], b=path[j];
    return {x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t};
  });
}

// A single cubic leaves and enters the two rings at independent angles.
// In chord coordinates its longitudinal position is t, so each obstacle
// only needs its two Bernstein weights, even when we try several tangents.
export function threadTangents(a, b, obstacles, zoom, angleA, angleB) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const near = [];
  for (const o of obstacles) {
    if (!o.clear || (o.of && !o.name && (o.of === a.of || o.of === b.of))) continue;
    const x = o.x - a.x, y = o.y - a.y;
    const t = (x * dx + y * dy) / (length * length);
    const side = (y * dx - x * dy) / length;
    if (t <= 0 || t >= 1 || Math.abs(side) > length * .46 + o.clear) continue;
    const span = length * t * (1 - t);
    near.push({ t, side, first:span*(1-t), last:span*t, radius:o.clear, weight:o.name ? 1 : 32 });
  }

  // Short strands lose more of their sweep where the rings trim the ends.
  const gain = 1.3 + Math.min(.55, 115 / (length * zoom));
  const tangent = angle => gain * Math.tan(Math.max(-.8, Math.min(.8, angle)));
  const naturalA = tangent(angleA), naturalB = tangent(angleB);
  let best = Infinity, start = naturalA, end = naturalB;
  function consider(u, v) {
    let score = .0023 * length * length * ((u-naturalA)**2 + (v-naturalB)**2);
    if (score >= best) return;
    for (const t of [.25,.5,.75]) {
      const y = a.y + t*dy + dx*t*(1-t)*((1-t)*u-t*v);
      score += 6 * Math.max(0, Math.abs(y) - 312 / zoom) ** 2;
    }
    for (const o of near) {
      const t = o.t;
      const slope = (1-t)*(1-3*t)*u - t*(2-3*t)*v;
      const distance = Math.abs(o.side - o.first*u + o.last*v) / Math.sqrt(1 + slope*slope);
      score += o.weight * shortfall(distance, o.radius);
      if (score >= best) return;
    }
    if (score < best) { best = score; start = u; end = v; }
  }
  consider(naturalA, naturalB);
  if (best > 0) {
    for (let i = -18; i <= 18; i++) {
      for (let j = -18; j <= 18; j++) consider(i/10,j/10);
    }
  }
  return { start, end };
}

function obstruction(a, b, p) {
  const radius = p.live ? 100 : 44;
  if (p.x < Math.min(a.x, b.x) - radius || p.x > Math.max(a.x, b.x) + radius ||
      p.y < Math.min(a.y, b.y) - radius || p.y > Math.max(a.y, b.y) + radius) return 0;
  const core = shortfall(clearance(a, b, p.x, p.y), radius);
  const name = p.live ? shortfall(clearance(a, b, p.x, p.y + 52), 46) : 0;
  return .5 * core + .34 * name;
}

// A bud needs an open interior. A hatched mind also keeps its actual body inside the loop.
function loopCost({ members, mind }) {
  const x = members.reduce((sum, p) => sum + p.x, 0) / members.length;
  const y = members.reduce((sum, p) => sum + p.y, 0) / members.length;
  const centre = mind || { x, y };
  let cost = mind?.live ? .15 * ((x - mind.x) ** 2 + (y - mind.y) ** 2) : 0;
  const winding = Math.sign(members.reduce((sum, a, i) => sum + turn(a, members[(i + 1) % members.length], { x, y }), 0)) || 1;
  for (let i = 0; i < members.length; i++) {
    const a = members[i], b = members[(i + 1) % members.length];
    const depth = winding * turn(a, b, centre) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
    cost += .85 * shortfall(depth, mind?.live ? 92 : 68);
  }
  return cost;
}

export function arrangeThreads(anchors, litIds, threads, buds, width, height) {
  const lit = new Set(litIds);
  const points = [...anchors].map(([id, [u, v]]) => {
    const x = (u - .5) * width, y = (v - .5) * height;
    return { id, x, y, homeX: x, homeY: y, live: lit.has(id), peers: [] };
  }).sort(byId);
  const lookup = new Map(points.map(p => [p.id, p]));
  const edges = [];
  for (const { from, to } of threads) {
    const a = lookup.get(from), b = lookup.get(to);
    if (!a?.live || !b?.live || a === b || a.peers.includes(b)) continue;
    a.peers.push(b);
    b.peers.push(a);
    edges.push(byId(a, b) < 0 ? [a, b] : [b, a]);
  }
  if (!edges.length) return;
  edges.sort(([a, b], [c, d]) => byId(a, c) || byId(b, d));
  const loops = buds.map(bud => ({
    mind: lookup.get(bud.targetMindId), members: bud.loopNodeIds.map(id => lookup.get(id)),
  })).filter(loop => loop.members.length >= 3 && loop.members.every(p => p?.live));
  const movable = points.filter(p => p.peers.length).sort((a, b) => a.peers.length - b.peers.length || byId(a, b));
  for (const p of movable) {
    p.peers.sort(byId);
    p.otherEdges = edges.filter(([a, b]) => a !== p && b !== p);
    p.loops = loops.filter(l => l.members.includes(p) || l.mind === p);
  }

  // Only terms changed by moving p are evaluated. A candidate that untangles one
  // crossing but creates another is charged for both sides of that trade.
  function cost(p) {
    const home = (p.x - p.homeX) ** 2 + (p.y - p.homeY) ** 2;
    let score = home * (p.loops.length ? .014 : .003);
    for (const q of points) {
      if (q === p) continue;
      score += .17 * shortfall(Math.hypot(p.x - q.x, p.y - q.y), q.live ? 224 : 96);
    }
    for (const [a, b] of p.otherEdges) score += obstruction(a, b, p);
    for (const q of p.peers) {
      const len = Math.hypot(p.x - q.x, p.y - q.y);
      score += .008 * Math.max(0, len - 350) ** 2;
      for (const r of points) {
        if (r !== p && r !== q) score += obstruction(p, q, r);
      }
      for (const [a, b] of p.otherEdges) {
        if (a !== q && b !== q && crosses(p, q, a, b)) score += 16000;
      }
    }
    for (const loop of p.loops) score += loopCost(loop);
    return score;
  }

  const maxX = width * .44, maxY = height * .405;
  function place(p, step, tryPeers) {
    const x = p.x, y = p.y;
    let bestX = x, bestY = y, best = cost(p);
    const tryAt = (cx, cy) => {
      p.x = Math.max(-maxX, Math.min(maxX, cx));
      p.y = Math.max(-maxY, Math.min(maxY, cy));
      const score = cost(p);
      if (score < best - .001) { best = score; bestX = p.x; bestY = p.y; }
    };
    for (const [dx, dy] of directions) tryAt(x + step * dx, y + step * dy);
    if (tryPeers) {
      // A busy junction has many redundant candidate sectors; sample four neighbours at most.
      const stride = Math.ceil(p.peers.length / 4);
      for (let i = 0; i < p.peers.length; i += stride) {
        const peer = p.peers[i];
        for (const [dx, dy] of directions) tryAt(peer.x + 268 * dx, peer.y + 268 * dy);
      }
    }
    p.x = bestX; p.y = bestY;
  }

  // Shortening a single dangling thread often suffices. Leave well-separated
  // neighbouring constellations at their original homes if this removes the conflict.
  for (const p of movable) {
    if (p.peers.length === 1 && Math.hypot(p.x - p.peers[0].x, p.y - p.peers[0].y) > 540) place(p, 260, true);
  }
  const tangled = edges.some(([a, b], i) => {
    if (Math.hypot(a.x - b.x, a.y - b.y) > 540) return true;
    if (points.some(p => p.live && p !== a && p !== b && clearance(a, b, p.x, p.y) < 42)) return true;
    return edges.slice(i + 1).some(([c, d]) => crosses(a, b, c, d));
  });
  if (tangled || loops.some(loop => loopCost(loop) > 100)) {
    for (const step of [260, 160, 90, 46, 23]) {
      for (const p of movable) place(p, step, step >= 160);
    }
  }
  // A single-vertex move can be trapped between two occupied places. On a
  // remaining crossing, try exchanging opposite endpoints as one reversible move.
  let swapsLeft = 32;
  for (let pass = 0; pass < 2 && swapsLeft; pass++) {
    let improved = false;
    for (let i = 0; i < edges.length && swapsLeft; i++) {
      const [a, b] = edges[i];
      for (let j = i + 1; j < edges.length && swapsLeft; j++) {
        const [c, d] = edges[j];
        if (!crosses(a, b, c, d)) continue;
        swapsLeft--;
        for (const [p, q] of [[a, c], [a, d], [b, c], [b, d]]) {
          const px = p.x, py = p.y, qx = q.x, qy = q.y;
          const start = cost(p);
          p.x = qx; p.y = qy;
          const first = cost(p) - start, middle = cost(q);
          q.x = px; q.y = py;
          if (first + cost(q) - middle < -.001) { improved = true; break; }
          p.x = px; p.y = py; q.x = qx; q.y = qy;
        }
      }
    }
    if (!improved) break;
  }
  for (const p of movable) {
    if (p.x !== p.homeX || p.y !== p.homeY) anchors.set(p.id, [.5 + p.x / width, .5 + p.y / height]);
  }
}
