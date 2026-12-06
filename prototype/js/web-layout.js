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
