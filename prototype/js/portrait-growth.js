// Apply age to the produced pose, after the original performance solves the arm and breathing.
// Only the host owns this envelope. The same work can still play at its authored proportions.
const mature = Object.freeze({ body: 1, head: 1, bell: 1, wing: 1, floor: .78, alpha: 1 });
// Calendar convention: Cycle N = Year N = age (N-1)~N (Cycle 01 = 0~1y nursery bowl; DEMO starts at Cycle 02 / age 1~2y).
// [slice, body, head, bell (relative to head), wing (relative to head), floor, alpha]
const stops = [
  [5,  .84, .88,  1,    .91,  .68, 1],   // Cycle 02 start (1~2y, mimicry fledgling)
  [10, .92, .945, 1,    .955, .72, 1],   // Cycle 03 start (2~3y, juvenile mid-step)
  [14, .98, .988, 1,    .988, .77, 1],   // Cycle 03 end   (~3y)
  [15, 1,   1,    1,    1,    .78, 1],   // Cycle 04 start (3~6y, authored adult)
  [32, 1,   1,    1,    1,    .78, 1],   // Cycle 06 end   (6y)
  [37, .91, .935, .99,  .955, .76, .93], // Cycle 07 end   (6~7y, subtle waning)
  [42, .83, .87,  .975, .915, .74, .84], // Cycle 08 end   (7~8y, mirror ebb & dilution)
];

export function growthProfile(slice) {
  if (!Number.isFinite(slice) || (slice >= 15 && slice <= 32)) return mature;
  const index = stops.findIndex(([end]) => end >= slice);
  const to = stops[index < 0 ? stops.length - 1 : index];
  const from = stops[Math.max(0, index - 1)];
  if (index <= 0) {
    return { body: to[1], head: to[2], bell: to[3], wing: to[4], floor: to[5], alpha: to[6] };
  }
  const t = (slice - from[0]) / (to[0] - from[0]);
  const s = t * t * (3 - 2 * t);
  const lerp = i => from[i] + (to[i] - from[i]) * s;
  return { body: lerp(1), head: lerp(2), bell: lerp(3), wing: lerp(4), floor: lerp(5), alpha: lerp(6) };
}

function scaleUniform(bones, id, factor) {
  if (factor === 1) return;
  const bone = bones[id] ?? {};
  bones[id] = { ...bone, scaleX: (bone.scaleX ?? 1) * factor, scaleY: (bone.scaleY ?? 1) * factor };
}

export function growingPerformance(controls, getGrowth, onDew) {
  return { meta: controls.meta, default(ctx) {
    const puppet = ctx.puppet;
    const rootRest = puppet.spec.bones.find(b => b.boneId === 'root').restStart;
    const posed = Object.create(puppet);
    posed.setPose = (input) => {
      const growth = getGrowth();
      if (growth.body === 1 && growth.head === 1 && growth.bell === 1 && growth.wing === 1) {
        return puppet.setPose(input);
      }
      const bones = { ...input.bones };
      const { root } = bones;
      const scale = growth.body;
      const floor = ctx.size.height * growth.floor;
      bones.root = {
        ...root,
        x: root.x * scale,
        y: root.y * scale + (floor - rootRest[1]) * (1 - scale),
        scaleX: root.scaleX * scale,
        scaleY: root.scaleY * scale,
      };
      scaleUniform(bones, 'head', growth.head / scale);
      scaleUniform(bones, 'bell', growth.bell);
      // Keep head-parented hair wings proportional to the body rather than dragging below the ankles.
      scaleUniform(bones, 'wing_r1', growth.wing);
      scaleUniform(bones, 'wing_l1', growth.wing);
      scaleUniform(bones, 'hair_back_1', growth.wing);
      return puppet.setPose({ ...input, bones });
    };
    return controls.default({ ...ctx, puppet: posed, onDew });
  } };
}

// Invert the live segment including its rotation. Region boundaries remain in original art pixels.
function restPoint(puppet, boneId, point) {
  const rest = puppet.spec.bones.find(b => b.boneId === boneId);
  const pose = puppet.pose.bones.find(b => b.boneId === boneId);
  if (!rest || !pose) return point;
  const [a,b,c,d,tx,ty] = pose.matrix;
  const det = a*d - b*c;
  if (!det) return point;
  const x = point.x - tx, y = point.y - ty;
  const u = (d*x - c*y) / det, v = (a*y - b*x) / det;
  const dx = (rest.restEnd[0] - rest.restStart[0]) / rest.length;
  const dy = (rest.restEnd[1] - rest.restStart[1]) / rest.length;
  return { x: rest.restStart[0] + dx*u - dy*v, y: rest.restStart[1] + dy*u + dx*v };
}

export function portraitContact(puppet, point, region) {
  for (const [bone, kind] of [['bell','pat_bell'], ['head','poke_cheek']]) {
    const p = restPoint(puppet, bone, point);
    if (region(p.x, p.y) === kind) return { ...p, kind };
  }
  const p = restPoint(puppet, 'chest', point);
  return { ...p, kind: region(p.x, p.y) === 'tap' ? 'tap' : null };
}
