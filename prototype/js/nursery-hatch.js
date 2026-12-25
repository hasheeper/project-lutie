const { sin, cos, exp } = Math;
const unit = t => Math.max(0, Math.min(1, t));

// The fine marginal tentacles catch a thread of light and fade into water
// toward the tips. The three central oral arms are folded translucent sheets
// whose lit edge swaps sides as they twist.
const strands = [
  { root: -.82, length: 1.08, fan: -.59, phase: 2.8 },
  { root: .71, length: 1.46, fan: .46, phase: .5 },
  { root: -.51, length: 1.56, fan: -.3, phase: 4.2 },
  { root: .42, length: 1.68, fan: .25, phase: 2.4 },
  { root: .87, length: .84, fan: .72, phase: 5.1 },
  { root: -.12, length: 1.42, fan: -.14, phase: 2.8, width: .125 },
  { root: .18, length: 1.18, fan: .19, phase: .4, width: .113 },
  { root: .02, length: 1.02, fan: -.18, phase: 4.5, width: .083 },
];

// Points live in tank space, in resting bell radii. Only the root is
// attached to the rim. In particular, a turn must not rotate the tips.
const joints = 16;
function bend(points, arm, anchor, head, reach, state, body, dt, reset, floorY) {
  const { current, flow } = state;
  const length = arm.length * reach * head.size / joints;
  // Longer filaments turn more slowly. The oral arms carry more water.
  const pace = (arm.width ? .87 : 1.12) / Math.sqrt(arm.length);
  const phase = arm.phase + state.breath * pace + .56 * current;
  const travel = 3.2 + 2.1 * arm.length;
  const delay = arm.length * (arm.width ? .56 : .44) / joints;
  const follow = reset ? 1 : dt / (dt + delay);
  const root = arm.root * head.width * (1 - .115 * body.rim);
  const y = arm.width ? -.065 : .045;
  const c = cos(head.angle), s = sin(head.angle);
  let x0 = anchor.x + head.size * (root * c - y * s);
  let y0 = anchor.y + head.size * (root * s + y * c);
  points[0].x = x0;
  points[0].y = y0;
  points[0].wake = body.rim;
  points[0].phase = phase;
  // Sweep trailing tips opposite the glide when approaching the sand ridge.
  const travelBias = Math.abs(body.dragX) > .04 ? -Math.sign(body.dragX)
    : Math.abs(body.turn) > .08 ? -Math.sign(body.turn) : (arm.root < 0 ? -1 : 1);
  for (let i = 1; i <= joints; i++) {
    const t = i / joints;
    const point = points[i];
    const previous = points[i - 1];
    // Pass the contraction down the strand. The rim can reopen while the
    // tip is still trailing in the jet, then the free end curls back out.
    point.wake += (previous.wake - point.wake) * follow;
    point.phase = phase - travel * t - .62 * point.wake;
    const fan = arm.fan * (1 - .86 * point.wake);
    const wave = (.22 + .14 * flow + .18 * t) * sin(point.phase)
      + (.085 + .18 * t) * sin(1.58 * point.phase + arm.root);
    const curl = t ** 3 * (arm.width ? .72 : 1.56) * sin(point.phase - .55 + .45 * sin(current + arm.phase));
    const trail = -.34 * body.dragX * t * (.4 + .6 * t);
    const drift = .19 * sin(current - t * 3) - head.angle * (1 - .7 * t) + trail;
    let direction = fan + drift + (wave + curl) * (1 - .52 * point.wake);
    // Curve oral arms and fine tips backward smoothly when nearing the sand bed.
    const bedProximity = 1 - unit((floorY - y0) / .52);
    if (bedProximity > 0) {
      const sweepAngle = travelBias * (1.28 + .14 * sin(point.phase));
      const blend = bedProximity ** 1.45 * (.42 + .58 * t);
      direction = direction * (1 - blend) + sweepAngle * blend;
    }
    x0 += length * sin(direction);
    y0 += length * cos(direction);
    if (y0 > floorY + .06) y0 = floorY + .06 - (y0 - floorY - .06) * .18;
    const drag = reset ? 0 : exp(-dt * (2.9 + 15.5 * (1 - t) ** 2));
    const dx = x0 + (point.x - x0) * drag - previous.x;
    const dy = y0 + (point.y - y0) * drag - previous.y;
    // Limit stretch without snapping a slack strand straight on the downstroke.
    const scale = Math.min(1, length * 1.025 / (Math.hypot(dx, dy) || 1));
    point.x = previous.x + dx * scale;
    point.y = Math.min(floorY + .08, previous.y + dy * scale);
  }
}

export function makeArms(scene) {
  const { orbCenter, sandBed } = scene.anchors;
  const radius = orbCenter.radiusY;
  const aspect = scene.height / scene.width;
  const floorY = (sandBed.y0 - orbCenter.cy - .006) / radius;
  const chains = strands.map(() => Array.from({ length: joints + 1 }, () => ({ x: 0, y: 0, wake: 0 })));
  let closed = true;
  return function trailArms(ctx, brush, spread, state, body, head, dt, still) {
    if (!spread) {
      closed = true;
      return;
    }
    const anchor = {
      x: body.x / (radius * aspect * 1.06) + head.size * head.centreX,
      y: body.y / radius + head.size * head.centreY,
    };
    const darkLift = 1 + .22 * (1 - (state.lumen ?? .5));
    ctx.save();
    ctx.scale(1 / head.width, 1 / head.height);
    ctx.rotate(-head.angle);
    ctx.scale(1 / head.size, 1 / head.size);
    ctx.translate(-anchor.x, -anchor.y);
    ctx.globalCompositeOperation = 'screen';
    for (let index = 0; index < strands.length; index++) {
      const arm = strands[index];
      const points = chains[index];
      bend(points, arm, anchor, head, Math.sqrt(spread), state, body, dt, closed || still, floorY);
      const steps = Math.ceil(arm.length * 90);
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        // Quadratics between adjacent midpoints share a tangent. Both
        // lit edges follow that tangent through even a tight turn.
        const j = Math.floor(t * (joints + 1));
        const u = t * (joints + 1) - j;
        const previous = points[Math.max(0, j - 1)], point = points[j], next = points[Math.min(joints, j + 1)];
        const a = .5 * (1 - u) ** 2, b = .5 * u ** 2;
        const x = point.x + a * (previous.x - point.x) + b * (next.x - point.x);
        const y = point.y + a * (previous.y - point.y) + b * (next.y - point.y);
        const phase = point.phase + a * (previous.phase - point.phase) + b * (next.phase - point.phase);
        const rootFade = unit(t * (arm.width ? 6.8 : 9.5));
        const shimmer = .68 + .32 * sin(phase * 2.35);
        if (!arm.width) {
          // Fine marginal tentacles taper softly and fade smoothly toward the tip
          // while remaining traceable at low lumen.
          const tipFade = (1 - t) ** 1.28;
          const radius = .0185 * (1 - .64 * t) + .0048 * sin(phase) ** 4 * (1 - t);
          ctx.globalAlpha = unit(spread * rootFade * tipFade * shimmer * .62 * darkLift);
          ctx.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2);
          continue;
        }
        const dx = (1 - u) * (point.x - previous.x) + u * (next.x - point.x);
        const dy = (1 - u) * (point.y - previous.y) + u * (next.y - point.y);
        const tangent = Math.atan2(dx, dy);
        // Twist along the ribbon so light swaps crisply from one folded edge to
        // the opposite edge as the oral arm turns in the water.
        const twist = cos(phase * 1.42 + t * 1.35);
        const fold = .86 + .14 * cos(phase * 4 + t);
        const width = arm.width * (.16 + .84 * Math.abs(twist)) * fold * (1 - t ** 2.8);
        const soft = width * 1.52 + .019;
        const tailFade = (1 - t ** 2.4) * Math.min(1, (1 - t) * 5.2);
        ctx.globalAlpha = unit(spread * rootFade * tailFade * (.022 + .02 * Math.abs(twist)) * darkLift);
        ctx.drawImage(brush, x - soft, y - soft, soft * 2, soft * 2);
        for (const sign of [-1, 1]) {
          const edgeX = x + sign * width * cos(tangent), edgeY = y - sign * width * sin(tangent);
          const lit = Math.max(0, sign * twist);
          const edgeRadius = .016 + .011 * lit;
          ctx.globalAlpha = unit(spread * rootFade * tailFade * shimmer * (.09 + .46 * lit) * darkLift);
          ctx.drawImage(brush, edgeX - edgeRadius, edgeY - edgeRadius, 2 * edgeRadius, 2 * edgeRadius);
        }
      }
    }
    closed = false;
    ctx.restore();
  };
}
