import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import createPerformance, { meta, touchRegion } from '../prototype/works/lutie/motion/lutie-live.js';
import { growthProfile, growingPerformance, portraitContact } from '../prototype/js/portrait-growth.js';
import { BODY_CUES, EXPRESSIONS } from '../src/game/providers.ts';
import { commitAction, playScene, startNewRun } from '../src/game/engine-v3.ts';
import { parseGame } from '../src/game/save-v3.ts';

const work = new URL('../prototype/works/lutie/', import.meta.url);
const rig = JSON.parse(readFileSync(new URL('slices/rig.json', work)));
const manifest = JSON.parse(readFileSync(new URL('slices/manifest.json', work)));
const bones = rig.bones.map(b => ({ ...b, restRotation: b.rotation }));
const idlePointer = { inside: false, nx: 0, ny: 0, down: false };

function harness(stepMs = 10, growthSlice) {
  let last, time = 0;
  const performance = growthSlice === undefined ? createPerformance :
    growingPerformance({default:createPerformance}, () => growthProfile(growthSlice)).default;
  const driver = performance({
    puppet: { spec: { bones:bones.map(b => b.boneId === 'root' ? {...b, restStart:[b.x,b.y]} : b) },
      setPose(input) { last = input; return { bones: [] }; }, reset() {} },
    size: manifest.canvas,
  });
  function run(ms, pointer = idlePointer) {
    for (let elapsed = 0; elapsed < ms; elapsed += stepMs) {
      const dtMs = Math.min(stepMs, ms - elapsed);
      time += dtMs;
      driver.update({ timeMs: time, dtMs, pointer });
    }
    return last;
  }
  return { driver, run };
}

test('portrait proportions grow through the nursery, match the authored adult and thin only on the ebb', () => {
  for (const [slice,body,head,bell,wing,floor,alpha] of [
    [5,.84,.88,1,.91,.68,1],[10,.92,.945,1,.955,.72,1],[14,.98,.988,1,.988,.77,1],
    [37,.91,.935,.99,.955,.76,.93],[42,.83,.87,.975,.915,.74,.84],
  ]) {
    assert.deepEqual(growthProfile(slice), {body,head,bell,wing,floor,alpha});
  }
  for (let slice=15; slice<=32; slice++) assert.deepEqual(growthProfile(slice), {body:1,head:1,bell:1,wing:1,floor:.78,alpha:1});
  for (let slice=6; slice<=14; slice++) {
    assert.ok(growthProfile(slice).body > growthProfile(slice-1).body);
    assert.ok(growthProfile(slice).wing > growthProfile(slice-1).wing);
    assert.equal(growthProfile(slice).bell, 1);
    assert.ok(growthProfile(slice).head / growthProfile(slice).body <= 1.05);
  }
  for (let slice=33; slice<=42; slice++) {
    assert.ok(growthProfile(slice).alpha < growthProfile(slice-1).alpha);
    assert.ok(growthProfile(slice).bell < growthProfile(slice-1).bell);
    assert.ok(growthProfile(slice).head / growthProfile(slice).body <= 1.05);
  }
});

test('growth scales a solved glass-hand pose around the standing plane and leaves the adult pose intact', () => {
  function press(slice) {
    const h=harness(16,slice);
    h.driver.trigger('glass_touch',{active:true});
    return h.run(1600);
  }
  const reference=press();
  assert.deepEqual(press(15).bones, reference.bones);
  assert.ok(reference.opacity.arm_r_glass_hand > .85);
  for (const slice of [5,10,37,40,42]) {
    const {body,head,bell,wing,floor}=growthProfile(slice), pose=press(slice);
    const {root,head:skull,bell:cap,wing_r1:wr,wing_l1:wl,hair_back_1:hb,...others}=pose.bones;
    const {root:base,head:neck,bell:baseCap,wing_r1:baseWr,wing_l1:baseWl,hair_back_1:baseHb,...baseOthers}=reference.bones;
    assert.deepEqual(others,baseOthers);
    assert.equal(root.scaleX,base.scaleX*body);
    assert.equal(root.scaleY,base.scaleY*body);
    assert.equal(root.y,base.y*body+(manifest.canvas.height*floor-rig.bones[0].y)*(1-body));
    assert.equal(skull.scaleX,(neck.scaleX ?? 1)*head/body);
    assert.equal(skull.scaleY,(neck.scaleY ?? 1)*head/body);
    assert.equal(skull.rotation,neck.rotation);
    assert.equal(cap.scaleX ?? 1,(baseCap.scaleX ?? 1)*bell);
    assert.equal(cap.scaleY ?? 1,(baseCap.scaleY ?? 1)*bell);
    for (const [actual,orig] of [[wr,baseWr],[wl,baseWl],[hb,baseHb]]) {
      assert.equal(actual.scaleX ?? 1,(orig.scaleX ?? 1)*wing);
      assert.equal(actual.scaleY ?? 1,(orig.scaleY ?? 1)*wing);
    }
    assert.equal(pose.opacity.arm_r_glass_hand,reference.opacity.arm_r_glass_hand);
  }
});

test('canopy, cheek and chest contacts round-trip through a moving, turned portrait', () => {
  for (const slice of [5,10,15,37,42]) {
    const {body,head,bell}=growthProfile(slice);
    const spec={ bones: ['bell','head','chest'].map(boneId => ({
      boneId,restStart:[844,920],restEnd:[844,820],length:100,
    })) };
    const pose={ bones: spec.bones.map(b => {
      const scale=b.boneId==='chest'?body:b.boneId==='bell'?head*bell:head, rot=-1.38;
      return {boneId:b.boneId,matrix:[scale*Math.cos(rot),scale*Math.sin(rot),-scale*Math.sin(rot),scale*Math.cos(rot),860,1040]};
    }) };
    for (const [index,x,y,kind] of [[0,800,220,'pat_bell'],[1,825,630,'poke_cheek'],[2,790,1160,'tap']]) {
      const [a,b,c,d,tx,ty]=pose.bones[index].matrix, u=920-y, v=x-844;
      const contact=portraitContact({spec,pose},{x:a*u+c*v+tx,y:b*u+d*v+ty},touchRegion);
      assert.equal(contact.kind,kind);
      assert.ok(Math.hypot(contact.x-x,contact.y-y)<1e-6);
    }
  }
});

test('expression slots have a return path and hidden defaults preserve the reference', () => {
  assert.equal(EXPRESSIONS.length, 24);
  assert.deepEqual(meta.states, EXPRESSIONS);
  assert.equal(BODY_CUES.length, 18);
  for (const body of BODY_CUES) assert.ok(meta.triggers.includes(body));
  assert.equal(rig.semantics.slots.length, 28);
  assert.equal(manifest.layers.length, 115);
  assert.equal(manifest.layers.find(l => l.layerId === 'face_cheek_default').visible, true);
  const extra = manifest.layers.filter(l => l.layerId.startsWith('expr_'));
  assert.equal(extra.length, 65);
  assert.ok(extra.every(l => !l.visible));
  for (const s of rig.semantics.slots) {
    for (const from of s.states) for (const to of s.states) {
      if (from !== to) assert.ok(s.transitions.some(t => t.from === from && t.to === to));
    }
  }
});

test('saved scenes keep the original expression keys and the new Writer cues', () => {
  const legacy = ['calm', 'happy', 'sparkle', 'curious', 'squeeze', 'yummy', 'puzzled',
    'dizzy', 'shock', 'teary', 'drowsy', 'blank', 'overload', 'hollow'];
  const additions = ['pout', 'deadpan', 'serious', 'huff', 'weary', 'closed', 'gentle', 'shy', 'sleepy', 'wink',
    'humble', 'sheepish'];
  const scene = playScene(commitAction(startNewRun(), { kind:'room', room:'pool' }));
  for (const expression of [...legacy, ...additions]) {
    scene.run.turn.script.beats[0].expression = expression;
    const restored = parseGame(JSON.stringify(scene));
    assert.equal(restored?.run.turn.script.beats[0].expression, expression);
  }
});

test('eye lashes and expression eyes keep translucent peek-through above the sidelocks', () => {
  const settings = new Map(rig.layerSettings.map(s => [s.layerId, s]));
  for (const id of ['lash_up_r', 'lash_up_l', 'expr_sparkle_lash', 'expr_eyes_happy', 'expr_eyes_squeeze', 'expr_blink_lashes',
    'expr_eyes_closed_serene', 'expr_eyes_closed_chill', 'expr_eyes_squeeze_cry']) {
    const s = settings.get(id);
    assert.equal(s?.peekAfter, 'sidelock_tip_l', id);
    assert.ok(s?.peekOpacity >= 0.5, id);
  }
  for (const id of ['expr_eyes_blank', 'expr_eyes_worried', 'expr_eyes_dizzy', 'expr_eyes_teary', 'expr_eyes_shock', 'expr_eyes_wet',
    'expr_eyes_serious_flat', 'expr_eyes_drowsy', 'expr_eyes_serious_bite', 'expr_eyes_jitome_flat']) {
    const s = settings.get(id);
    assert.equal(s?.peekAfter, 'sidelock_tip_l', id);
    assert.ok(s?.peekOpacity > 0 && s?.peekOpacity <= 0.24, id);
  }
});

test('both head axes carry every facial painting, including the travelling blink seam', () => {
  const byId = new Map(rig.morphs.map(m => [m.layerId, m]));
  for (const l of manifest.layers.filter(l => l.groupId === 'grp_head')) {
    const m = byId.get(l.layerId);
    assert.deepEqual(m?.axes.map(a => a.parameter), ['headYaw', 'headPitch'], l.layerId);
    assert.equal(m.deltas[4], null);
  }
  // Paired-eye artwork and the closure stencil use a shared eye line. Their
  // different texture bounds must still agree between lattice columns.
  function atEye(id, pose, x) {
    const [left, , width] = manifest.layers.find(l => l.layerId === id).rect;
    const { grid: [cols], deltas } = byId.get(id);
    const u = cols * (x - left) / width, col = Math.floor(u), t = u - col;
    const d = deltas[pose];
    return [0, 1].map(axis => d[col * 2 + axis] * (1 - t) + d[col * 2 + 2 + axis] * t);
  }
  for (const l of manifest.layers.filter(l => /^expr_(eyes_|lash_|sparkle_)/.test(l.layerId))) {
    for (const pose of [0, 1, 2, 3, 5, 6, 7, 8]) for (const x of [745, 765, 901, 942]) {
      const [ax, ay] = atEye('expr_blink_lashes', pose, x), [bx, by] = atEye(l.layerId, pose, x);
      assert.ok(Math.hypot(bx - ax, by - ay) < .25, l.layerId);
    }
  }
});

test('a held diagonal gaze turns the face and a blink keeps that same turn on the aperture', () => {
  for (const direction of [-1, 1]) {
    const { driver, run } = harness();
    const pointer = { inside: true, nx: direction, ny: -direction };
    const look = run(1300, pointer).parameters;
    assert.ok(look.headYaw * direction > .9 && look.headPitch * -direction > .9);
    driver.trigger('blink');
    const closing = run(50, pointer);
    assert.equal(closing.clipTo.iris_r, 'eye_white_r');
    assert.ok(closing.deform.eye_white_r.field(.5, .1, 754, 593)[1] > 0);
    assert.ok(Math.abs(closing.parameters.headYaw - look.headYaw) < .03);
    const center = run(1500, { ...pointer, nx: 0, ny: 0 }).parameters;
    assert.ok(Math.abs(center.headYaw) < .02 && Math.abs(center.headPitch) < .02);
  }
});

test('each long wing trails yaw in both directions and releases when the head is steady', () => {
  for (const direction of [-1, 1]) {
    const turn = harness(16), neutral = harness(16);
    const center = { inside: true, nx: 0, ny: 0 };
    turn.run(1200, center); neutral.run(1200, center);
    const sample = (ms) => {
      const a = turn.run(ms, { ...center, nx: direction }), b = neutral.run(ms, center);
      return ['wing_r', 'wing_l'].map(id => {
        const dx = y => a.deform[id].field(.5, .5, 0, y)[0] - b.deform[id].field(.5, .5, 0, y)[0];
        assert.equal(dx(625), 0);
        return dx(2190) * direction;
      });
    };
    assert.ok(sample(400).every(dx => dx < -4));
    assert.ok(sample(3800).every(dx => Math.abs(dx) < 1));
  }
});

test('layered eyes blink under a traveling lid', () => {
  for (const name of ['calm', 'sparkle']) {
    const { driver, run } = harness();
    driver.setState(name);
    run(20);
    driver.trigger('blink');
    const half = run(50);
    assert.equal(half.clipPolygons.length, 0);
    const iris = name === 'calm' ? 'iris_r' : 'expr_sparkle_iris';
    assert.equal(half.deform[iris], undefined);
    if (name === 'calm') {
      assert.ok(half.deform.eye_white_r.field(.5, .1, 754, 593)[1] > 15);
      assert.ok(half.deform.eye_white_r.field(.5, .95, 754, 660)[1] < -4);
    } else assert.ok(half.deform.expr_sparkle_white.field(.3, .4, 752, 605)[1] > 15);
    const pose = run(50);
    assert.equal(pose.slots.eye_closure, 'on');
    assert.equal(pose.opacity.expr_blink_lashes, 1);
    assert.equal(pose.opacity[iris], 0);
    assert.equal(run(200).slots.eye_closure, undefined);
  }
});

test('the iris and catchlight rebound on release, then come to rest at different frame rates', () => {
  for (const stepMs of [10, 16, 33]) {
    const { driver, run } = harness(stepMs);
    const baseline = harness(stepMs);
    run(20); baseline.run(20);
    driver.trigger('blink');
    const samples = [];
    let catchlightTravel = 0;
    for (let elapsed = 0; elapsed < 1400; elapsed += stepMs) {
      const pose = run(stepMs), steady = baseline.run(stepMs);
      const field = pose.deform.iris_r?.field;
      samples.push(field?.(.5, .5)[1] ?? 0);
      const a = pose.bones.highlight_r, b = steady.bones.highlight_r;
      catchlightTravel = Math.max(catchlightTravel, Math.hypot(a.x - b.x, a.y - b.y));
      assert.deepEqual(pose.bones.iris_r, steady.bones.iris_r);
    }
    assert.ok(Math.max(...samples) > .8 && Math.max(...samples) < 1.3);
    assert.ok(Math.min(...samples) < -.1);
    assert.ok(catchlightTravel > 1);
    assert.equal(samples.at(-1), 0);
  }
});

test('the star and its catchlight rebound together without changing their proportions', () => {
  const { driver, run } = harness();
  driver.setState('sparkle');
  const rest = run(20).bones.expr_sparkle_iris_ctrl;
  driver.trigger('blink');
  const open = run(230);
  const star = open.bones.expr_sparkle_iris_ctrl;
  assert.ok(Math.hypot(star.x - rest.x, star.y - rest.y) > .8);
  assert.deepEqual(Object.keys(star).sort(), ['x', 'y']);
  assert.equal(open.deform.expr_sparkle_iris, undefined);
  assert.equal(open.deform.expr_sparkle_hi, undefined);
  driver.trigger('fx', { still: true });
  assert.deepEqual(run(10).bones.expr_sparkle_iris_ctrl, rest);
});

test('a blink bridges to the four-part star eye, which tracks relative to the socket', () => {
  const { driver, run } = harness();
  run(20);
  driver.setState('sparkle');
  assert.equal(run(50).slots.eye_expr, 'live');
  const closed = run(80);
  assert.equal(closed.slots.eye_expr, 'sparkle');
  assert.equal(closed.opacity.expr_blink_lashes, 1);
  const left = run(600, { inside: true, nx: -1, ny: 0 }).bones.expr_sparkle_iris_ctrl;
  const right = run(600, { inside: true, nx: 1, ny: 0 }).bones.expr_sparkle_iris_ctrl;
  assert.ok(right.y - left.y > 12);
  driver.setState('deep');
  const sleepy = run(500);
  assert.equal(sleepy.slots.brow_expr, 'drowsy');
  assert.equal(sleepy.slots.eye_expr, 'drowsy');
  assert.equal(sleepy.slots.mouth_drowsy_o, 'on');
});

test('single paintings stay intact through a requested blink, dryness and the idle blink deadline', () => {
  for (const [name, eye] of Object.entries({ blank: 'blank', puzzled: 'worried', dizzy: 'dizzy', teary: 'teary', shock: 'shock', yummy: 'wet', happy: 'happy', squeeze: 'squeeze' })) {
    const { driver, run } = harness();
    driver.setState(name);
    driver.trigger('vitals', { hyd: 0 });
    run(20);
    driver.trigger('blink');
    let spiralTravel = 0;
    for (let elapsed = 0; elapsed < 4700; elapsed += 10) {
      const p = run(10);
      assert.equal(p.slots.eye_expr, eye);
      assert.equal(p.slots.eye_closure, undefined);
      assert.equal(p.clipPolygons.length, 0);
      const field = p.deform['expr_eyes_' + eye]?.field;
      if (eye === 'blank') assert.equal(field, undefined);
      if (eye === 'dizzy' && field) spiralTravel = Math.max(spiralTravel, Math.hypot(...field(0, 0, 778, 635)));
      if (field && eye !== 'happy' && eye !== 'squeeze') {
        for (const [x, y] of [[749, 592], [971, 657], [746, 663]]) {
          const [dx, dy] = field(0, 0, x, y);
          assert.equal(Math.hypot(dx, dy), 0);
        }
      }
    }
    if (eye === 'dizzy') assert.ok(spiralTravel > .5 && spiralTravel < 2);
  }
});

test('eye swaps take place under the painted lid without stretching either painting', () => {
  const { driver, run } = harness();
  driver.setState('teary'); run(20);
  for (const [target, old, next] of [['dizzy', 'teary', 'dizzy'], ['calm', 'dizzy', 'live']]) {
    driver.setState(target);
    let previous = old;
    for (let t = 0; t < 400; t += 10) {
      const p = run(10), eye = p.slots.eye_expr;
      if (eye === 'dizzy') assert.equal(p.deform.expr_eyes_dizzy, undefined);
      const tearField = p.deform.expr_eyes_teary?.field;
      if (tearField) {
        for (const [x, y] of [[749, 592], [971, 657], [746, 663]]) {
          assert.equal(Math.hypot(...tearField(0, 0, x, y)), 0);
        }
      }
      if (t === 70) assert.deepEqual(p.clipPolygons[0].layers, ['expr_eyes_' + old]);
      if (previous !== eye) {
        assert.equal(eye, next);
        assert.equal(p.opacity.expr_blink_lashes, 1);
        const activeLayer = eye === 'live' ? 'iris_r' : 'expr_eyes_' + eye;
        assert.equal(p.opacity[activeLayer], 0);
      }
      previous = eye;
    }
    assert.equal(previous, next);
  }
});

test('painted pupils follow the gaze inside the ink and rebound when an expression is revealed', () => {
  for (const [name, eye, x, y] of [
    ['puzzled', 'worried', 773, 630], ['teary', 'teary', 773, 629],
    ['yummy', 'wet', 774, 630], ['shock', 'shock', 777, 629],
  ]) {
    const { driver, run } = harness();
    run(10); driver.setState(name);
    let peak = 0;
    for (let t = 0; t < 500; t += 10) {
      const f = run(10).deform['expr_eyes_' + eye]?.field;
      if (f) peak = Math.max(peak, f(0, 0, x, y)[1]);
    }
    assert.ok(peak > .7, name);
    const f = run(400, { inside: true, nx: 1, ny: .2 }).deform['expr_eyes_' + eye].field;
    assert.ok(f(0, 0, x, y)[0] > 1.5);
    assert.equal(Math.hypot(...f(0, 0, x, y - 30)), 0);
    driver.trigger('fx', { still: true });
    assert.equal(run(10).deform['expr_eyes_' + eye], undefined);
  }
});

test('brows keep their current ink and contour when a half-finished transition is redirected', () => {
  const { driver, run } = harness();
  run(10); driver.setState('curious');
  const mid = run(110), w = mid.slotMix.brow_expr;
  assert.ok(w.live > .4 && w.question > .4);
  const from = mid.deform.brow_r.field(0, 0, 714, 590);
  const to = mid.deform.expr_brow_question.field(0, 0, 732, 551);
  assert.ok(from[1] < -15 && to[1] > 15);
  assert.ok(Math.hypot(714 + from[0] - 732 - to[0], 590 + from[1] - 551 - to[1]) < .01);
  driver.setState('teary');
  const redirected = run(10).slotMix.brow_expr;
  assert.ok(Math.abs(redirected.live - w.live) < .02 && Math.abs(redirected.question - w.question) < .02);
  assert.ok(redirected.sad > 0);
  const settled = run(350);
  assert.equal(settled.slots.brow_expr, 'sad');
  assert.equal(settled.slotMix, undefined);
});

test('shared eyes, a startled cut and closed artwork have distinct transitions', () => {
  const { driver, run } = harness();
  run(20);
  driver.setState('curious');
  for (let t = 0; t < 350; t += 10) {
    const p = run(10);
    assert.equal(p.slots.brow_expr, 'question');
    assert.equal(p.clipPolygons.length, 0);
    assert.equal(p.slots.eye_closure, undefined);
  }
  driver.setState('teary'); run(50);
  driver.setState('shock');
  const shock = run(10);
  assert.equal(shock.slots.eye_expr, 'shock');
  assert.equal(shock.slots.eye_closure, undefined);
  driver.setState('happy'); run(350);
  driver.setState('squeeze');
  const start = run(10);
  assert.equal(start.slots.eye_expr, 'squeeze');
  assert.ok(start.slotMix.eye_expr.happy > .95);
  const mid = run(60);
  assert.ok(mid.slotMix.eye_expr.squeeze > .4 && mid.slotMix.eye_expr.happy > .4);
  assert.equal(mid.slots.eye_closure, undefined);
  assert.equal(run(200).slotMix, undefined);
});

test('retargeting during closure, hold and opening uses the latest eye', () => {
  const { driver, run } = harness();
  driver.setState('teary'); run(20);
  driver.setState('dizzy'); run(60);
  driver.setState('sparkle');
  assert.equal(run(70).slots.eye_expr, 'sparkle');
  driver.setState('blank');
  assert.equal(run(10).opacity.expr_blink_lashes, 1);
  assert.equal(run(50).slots.eye_expr, 'blank');
  driver.setState('puzzled');
  const redirected = run(10);
  assert.equal(redirected.opacity.expr_blink_lashes, 1);
  assert.equal(run(400).slots.eye_expr, 'worried');
});

test('leaving the research expression releases its forehead shadow down to the current vitals', () => {
  const { driver, run } = harness();
  driver.setState('overload'); run(1000);
  driver.trigger('vitals', { hyd: 55, press: 50, cycle: 4 });
  driver.setState('curious');
  assert.ok(run(180).opacity.expr_fx_strain < .4);
  const dining = run(1100);
  assert.equal(dining.slots.face_strain, undefined);
  assert.equal(dining.clipTo.expr_fx_strain, null);
  driver.trigger('vitals', { press: 85 });
  assert.ok(run(1500).opacity.expr_fx_strain > .33);
  driver.setState('happy');
  assert.ok((run(1200).opacity.expr_fx_strain ?? 0) < .10);
  driver.setState('closed');
  const serene = run(1200);
  assert.equal(serene.slots.eye_expr, 'happy');
  assert.equal(serene.slots.brow_expr, 'live');
  assert.equal(serene.slots.mouth_smile_soft, 'on');
  assert.ok((serene.opacity.expr_fx_strain ?? 0) < .10);
});

test('a held pat respects distress, and a playful pat expires back to the current scene', () => {
  const { driver, run } = harness();
  driver.setState('teary');
  assert.equal(run(400).slots.eye_expr, 'teary');
  assert.equal(touchRegion(830, 185), 'pat_bell');
  assert.equal(touchRegion(940, 630), 'poke_cheek');
  assert.equal(touchRegion(1350, 920), 'tap');
  const pat = { x: 830, y: 185, nx: 0, ny: -.8, inside: true, down: true };
  assert.equal(run(1100, pat).slots.eye_expr, 'teary');
  driver.setState('calm');
  run(500);
  assert.equal(run(1100, pat).slots.eye_expr, 'squeeze');
  assert.equal(run(3500).slots.eye_expr, 'live');
  driver.setState('teary');
  driver.trigger('vitals', { cycle: 8, hyd: 18, press: 60 });
  assert.equal(run(500).slots.eye_expr, 'teary');
  driver.setState('hollow');
  assert.equal(run(500).slots.eye_expr, 'blank');
  driver.setState('teary');
  assert.equal(run(500).slots.eye_expr, 'teary');
});

test('painted eyes close under the travelling seam and return to their own ink', () => {
  for (const name of ['drowsy', 'huff', 'sleepy', 'deadpan']) {
    const { driver, run } = harness();
    driver.setState(name);
    const eye = run(20).slots.eye_expr;
    driver.trigger('blink');
    const mid = run(50);
    assert.deepEqual(mid.clipPolygons[0].layers, ['expr_eyes_' + eye]);
    assert.ok(mid.deform['expr_lash_' + eye]);
    assert.equal(mid.slots.eye_closure, undefined);
    const shut = run(50);
    assert.equal(shut.opacity['expr_eyes_' + eye], 0);
    assert.equal(shut.opacity.expr_blink_lashes, 1);
    const open = run(200);
    assert.equal(open.slots.eye_expr, eye);
    assert.equal(open.slots.eye_closure, undefined);
  }
  const { driver, run } = harness();
  const calm = run(300);
  driver.setState('serious');
  const focused = run(800);
  assert.equal(focused.slots.eye_expr, 'live');
  assert.equal(focused.slots.brow_expr, 'serious');
  assert.ok(focused.bones.iris_r.scaleX < 0.97 && focused.bones.iris_r.scaleX > 0.95);
  assert.ok(focused.bones.iris_l.scaleX < 0.97 && focused.bones.iris_l.scaleX > 0.95);
  assert.ok(focused.bones.iris_r.x > calm.bones.iris_r.x + 0.8);
  assert.ok(focused.deform.lash_up_r.field(0.5, 0.5, 758, 584)[1] > 1.5);
});

test('wink keeps one eye tracking, gentle lifts both lower lids, and heart follows iris occlusion', () => {
  const { driver, run } = harness();
  driver.setState('wink');
  const left = run(370, { inside: true, nx: -1, ny: 0 });
  const right = run(370, { inside: true, nx: 1, ny: 0 });
  assert.equal(right.opacity.iris_l, 0);
  assert.equal(right.opacity.iris_r ?? 1, 1);
  assert.ok(right.bones.iris_r.y > left.bones.iris_r.y + 8);
  assert.deepEqual(right.slotMix.eye_expr, {live: 1, happy: 1});
  assert.ok(right.clipPolygons.find(c => c.layers.includes('expr_eyes_happy')).points.every(([x]) => x >= 844));
  driver.setState('gentle');
  const gentle = run(700);
  assert.equal(gentle.slotMix, undefined);
  assert.ok(gentle.deform.lash_low_l.field(0, 0, 934, 650)[1] < -8);
  driver.setState('heart');
  const active = run(700);
  assert.equal(active.slots.fx_eye_heart, 'on');
  driver.trigger('blink');
  const closing = run(50), closed = run(50), opening = run(70), reopened = run(100);
  for (const side of ['r', 'l']) {
    const id = 'expr_fx_eye_heart_' + side;
    assert.equal(rig.bindings.find(b => b.layerId === id).boneId, 'iris_' + side);
    assert.equal(rig.layerSettings.find(s => s.layerId === id).clipTo, 'eye_white_' + side);
    for (const pose of [active, closing, closed, opening, reopened]) {
      assert.equal(pose.clipTo['iris_' + side], 'eye_white_' + side);
      assert.equal(pose.clipTo['highlight_' + side], 'eye_white_' + side);
      assert.equal(pose.clipTo[id], undefined);
      assert.equal(pose.clipPolygons.length, 0);
    }
    assert.equal(closed.opacity[id], 0);
  }
  driver.setState('blank');
  assert.equal(run(800).slots.fx_eye_heart, undefined);
});

test('cheek warmth responds to blush, fatigue and vitals and returns after a held reaction', () => {
  const { driver, run } = harness();
  driver.setState('drowsy');
  assert.ok(run(500).opacity.face_cheek_default > .95);
  driver.setState('weary');
  const weary = run(900);
  assert.equal(weary.slots.eye_expr, 'drowsy');
  assert.equal(weary.slots.brow_expr, 'sad');
  assert.ok(Math.abs(weary.opacity.face_cheek_default - .25) < .01);
  // A scripted overload can arrive before the next pressure reading.
  driver.setState('overload');
  assert.ok(Math.abs(run(900).opacity.face_cheek_default - .12) < .01);
  driver.setState('calm');
  driver.trigger('expr', {name:'shy', holdMs:1200});
  const shy = run(850);
  assert.equal(shy.slots.face_blush_hatch, 'on');
  assert.equal(shy.slots.face_blush, undefined);
  assert.ok(shy.opacity.face_cheek_default < .11);
  assert.equal(shy.opacity.lid_low_r, 0);
  assert.equal(shy.opacity.lid_low_l, 0);
  assert.equal(shy.opacity.lash_low_l, undefined);
  assert.ok(run(1250).opacity.face_cheek_default > .99);
  for (const vitals of [{hyd:0}, {press:100}, {cycle:8}]) {
    driver.trigger('vitals', {hyd:100, press:0, cycle:1, ...vitals});
    assert.ok(run(900).opacity.face_cheek_default < .31);
  }
});

test('speech alternates mouth shapes and stops on the base mouth after release', () => {
  const { driver, run } = harness();
  driver.setState('calm'); run(30);
  driver.trigger('speak', { active: true });
  const frames = Array.from({ length: 100 }, () => run(10));
  assert.ok(frames.some(p => p.slots.mouth_small_o === 'on' && p.opacity.expr_mouth_small_o > .6));
  driver.trigger('speak', { active: false });
  const rest = run(450);
  assert.equal(rest.opacity.mouth, 1);
  assert.equal(rest.slots.mouth_small_o, undefined);
});

// Subtract the same face and water current at the same instant. The upright
// spine and neck point up, so their children's negative local X points down.
function bodyComparison(stepMs = 16) {
  const active = harness(stepMs), reference = harness(stepMs);
  active.run(200); reference.run(200);
  function cue(name, body, opts = {}) {
    active.driver.trigger('expr', { name, ...opts, body });
    reference.driver.trigger('expr', { name, ...opts, body: 'rest' });
  }
  function sample(ms, pointer) {
    const a = active.run(ms, pointer).bones, b = reference.run(ms, pointer).bones;
    return {
      float: a.root.y - b.root.y, tuck: b.head.x - a.head.x,
      chestX: a.chest.y - b.chest.y, lean: a.head.rotation - b.head.rotation,
      right: b.shoulder_r.x - a.shoulder_r.x, left: b.shoulder_l.x - a.shoulder_l.x,
    };
  }
  return { active: active.driver, reference: reference.driver, cue, sample };
}

test('a nod lowers the chin over steady shoulders; a bounce gathers and lifts the whole figure', () => {
  for (const step of [16, 33]) {
    const nod = bodyComparison(step);
    nod.cue('happy', 'nod', { speechPulse: true });
    const down = nod.sample(190);
    assert.ok(down.tuck > 6 && down.tuck < 9);
    assert.ok(Math.abs(down.float) < 1 && down.right === 0 && down.left === 0);
    assert.ok(Math.abs(nod.sample(420).tuck) < 1);

    const bounce = bodyComparison(step);
    bounce.cue('sparkle', 'bounce', { speechPulse: true });
    assert.ok(bounce.sample(85).float > 1);
    assert.ok(bounce.sample(240).float < -12);
    bounce.cue('sparkle', 'bounce');
    assert.ok(Math.abs(bounce.sample(350).float) < 3);
    assert.ok(Math.abs(bounce.sample(400).float) < 1);
  }
});

test('the second lift follows a visible return, and a flinch raises both shoulders together', () => {
  const double = bodyComparison();
  double.cue('sparkle', 'double');
  const first = double.sample(185).float, between = double.sample(125).float;
  const echo = double.sample(150).float;
  assert.ok(first < -10 && between > -3 && echo < -5 && echo > first * .65);
  assert.ok(Math.abs(double.sample(360).float) < 1);

  const flinch = bodyComparison();
  flinch.cue('shock', 'flinch');
  const peak = flinch.sample(135);
  assert.ok(peak.left < -3 && peak.right < -3 && peak.tuck > 5 && Math.abs(peak.float) < 1);
  assert.ok(Math.abs(flinch.sample(480).left) < .5);
});

test('a curious lean follows the target after a delay; a droop holds until the next neutral cue', () => {
  for (const side of [-1, 1]) {
    const peek = bodyComparison();
    const pointer = { nx: side, ny: 0, inside: true };
    peek.cue('curious', 'peek');
    assert.ok(Math.abs(peek.sample(65, pointer).chestX) < .1);
    const reached = peek.sample(480, pointer);
    assert.ok(reached.chestX * side > 6 && reached.lean * side > .5);
  }
  const droop = bodyComparison();
  droop.cue('calm', 'droop', { quietBody: true });
  const held = droop.sample(1100);
  assert.ok(held.float > 6 && held.tuck > 6 && held.right > 1.8 && held.left > 1.8);
  droop.cue('calm');
  assert.ok(droop.sample(16).float > 4);
  const rest = droop.sample(1400);
  assert.ok(Math.abs(rest.float) < 1 && Math.abs(rest.tuck) < .5);
});

test('retargeting a bounce settles from its current height and a touch cannot replay it on return', () => {
  const pair = bodyComparison();
  pair.cue('sparkle', 'bounce');
  const apex = pair.sample(320).float;
  for (const driver of [pair.active, pair.reference]) driver.trigger('pat_bell');
  const redirect = pair.sample(16).float;
  assert.ok(redirect < -8 && redirect > apex && redirect - apex < 5);
  pair.sample(3000);
  for (let i = 0; i < 10; i++) assert.ok(Math.abs(pair.sample(60).float) < 1);
});

test('skipping a beat, reduced motion and explicit hollow suppress one-shot body cues', () => {
  for (const mode of ['skip', 'still', 'hollow']) {
    const pair = bodyComparison();
    for (const driver of [pair.active, pair.reference]) {
      if (mode === 'still') driver.trigger('fx', { still: true });
    }
    pair.cue(mode === 'hollow' ? 'hollow' : 'sparkle', 'bounce', { quietBody: mode === 'skip', speechPulse: true });
    for (let i = 0; i < 10; i++) assert.ok(Math.abs(pair.sample(60).float) < .1);
  }
});

test('a greeting tap preserves the face and only an explicit glass greeting raises the palm', () => {
  const wave = harness(16);
  wave.run(200);
  const sumL = (pose) => pose.bones.upper_arm_l.rotation + pose.bones.forearm_l.rotation + pose.bones.hand_l.rotation;
  const before = sumL(wave.run(16));
  wave.driver.trigger('greet', { style: 'wave', side: 1 });
  let minTotal = Infinity, maxTotal = -Infinity;
  for (let ms = 0; ms < 2200; ms += 32) {
    const total = sumL(wave.run(32));
    minTotal = Math.min(minTotal, total);
    maxTotal = Math.max(maxTotal, total);
  }
  // Waving arm swings visibly through gentle underwater strokes without wild flail
  assert.ok(maxTotal - minTotal > 15 && maxTotal - minTotal < 55, `wave total swing ${maxTotal - minTotal}`);
  assert.notEqual(before, minTotal);

  wave.driver.trigger('tap', { x: 840, y: 760 });
  assert.equal(wave.run(200).slots.eye_expr, 'happy');

  // Glass greeting raises the observation-glass palm
  const glass = harness(16);
  glass.run(100);
  glass.driver.trigger('greet', { style: 'glass' });
  assert.ok(glass.run(1300).opacity.arm_r_glass_hand > 0.7);
});

test('a tap gathers and lifts like a smaller bounce, with the upper lid and eye mask moving together', () => {
  const tap = harness(), bounce = harness(), idle = harness();
  for (const h of [tap, bounce, idle]) h.run(600);
  tap.driver.trigger('tap');
  bounce.driver.trigger('expr', { name:'calm', body:'bounce' });
  const gather = tap.run(90).bones.root.y - idle.run(90).bones.root.y;
  assert.ok(gather > 4);
  const pose = tap.run(180);
  const baseline = idle.run(180).bones.root.y;
  const full = bounce.run(270).bones.root.y - baseline;
  assert.ok(Math.abs(pose.bones.root.y - baseline - .8 * full) < .1);
  const lash = pose.deform.lash_up_r.field(.5, .2, 758, 584)[1];
  assert.ok(lash < -3 && lash > -7);
  assert.equal(pose.deform.eye_white_r.field(.5, 0, 758, 585)[1], lash);
  tap.driver.trigger('blink');
  assert.equal(tap.run(100).opacity.iris_r, 0);
  assert.equal(tap.run(350).deform.lash_up_r.field(.5, .2, 758, 584)[1], 0);
});

test('ordinary taps lift the body without replacing expressions or leaving a delayed reaction', () => {
  const tapped = harness(), idle = harness();
  for (const h of [tapped, idle]) {
    h.driver.setState('teary');
    h.run(600);
  }
  tapped.driver.trigger('tap');
  const bounced = tapped.run(350);
  assert.ok(bounced.bones.root.y < idle.run(350).bones.root.y - 12);
  assert.equal(bounced.slots.eye_expr, 'teary');
  tapped.driver.trigger('tap');
  tapped.run(20);
  tapped.driver.trigger('expr', { name:'puzzled' });
  const reply = tapped.run(1100);
  assert.equal(reply.slots.eye_expr, 'worried');
  assert.equal(reply.opacity.arm_r_glass_hand, 0);
});

test('only idle glass input accepts holds, and shore and new expressions release the hand', () => {
  const {driver, run} = harness(16);
  const hold = {inside:true, x:840, y:1050, nx:0, ny:0, down:true};
  driver.trigger('fx', {hostPointer:true, hoverGlass:false});
  assert.equal(run(1400, hold).opacity.arm_r_glass_hand, 0);
  driver.trigger('glass_touch', {active:true});
  assert.ok(run(900).opacity.arm_r_glass_hand > .85);
  driver.trigger('expr', {name:'pout'});
  assert.equal(run(900).opacity.arm_r_glass_hand, 0);
  driver.setState('calm');
  driver.trigger('fx', {hoverGlass:true});
  assert.ok(run(1400, hold).opacity.arm_r_glass_hand > .85);
  driver.trigger('greet', {style:'wave'});
  assert.notEqual(run(400, hold).slots.eye_expr, 'happy');
  driver.trigger('expr', {name:'gentle'});
  assert.equal(run(1200, hold).opacity.arm_r_glass_hand, 0);
  run(50);
  assert.ok(run(1400, hold).opacity.arm_r_glass_hand > .85);
  driver.trigger('fx', {glassAvailable:false});
  assert.equal(run(16, hold).opacity.arm_r_glass_hand, 0);
  driver.trigger('glass_touch', {active:true});
  driver.trigger('greet', {style:'glass', allowGlass:true});
  driver.trigger('tap');
  run(300, hold);
  driver.trigger('tap');
  assert.equal(run(1500, hold).opacity.arm_r_glass_hand, 0);
});

test('thinking idle distinguishes calm, excited and sad postures and releases cleanly on expression reply', () => {
  const h = harness(16);
  h.run(200);

  h.driver.trigger('think', { mode: 'calm' });
  const calmPose = h.run(700);
  assert.equal(calmPose.slots.brow_expr, 'worried');
  assert.equal(calmPose.slots.mouth_pout, 'on');
  assert.ok(calmPose.parameters.headPitch < -0.15, 'calm thinking glances upward');

  h.driver.trigger('think_excited');
  const excPose = h.run(700);
  assert.equal(excPose.slots.eye_expr, 'sparkle');
  assert.equal(excPose.slots.brow_expr, 'raised');
  assert.equal(excPose.slots.mouth_small_o, 'on');
  assert.ok(excPose.bones.root.y < calmPose.bones.root.y - 3, 'excited thinking buoys higher than calm');

  h.driver.trigger('think_sad');
  const sadPose = h.run(700);
  assert.equal(sadPose.slots.eye_expr, 'teary');
  assert.equal(sadPose.slots.brow_expr, 'sad');
  assert.equal(sadPose.slots.mouth_sad, 'on');
  assert.ok(sadPose.parameters.headPitch > 0.25, 'sad thinking looks downward');
  assert.ok(sadPose.bones.root.y > calmPose.bones.root.y + 8, 'sad thinking sinks lower than calm');

  // Arriving expression reply smoothly exits thinking mode
  h.driver.trigger('expr', { name: 'calm' });
  const cleared = h.run(600);
  assert.equal(cleared.slots.eye_expr, 'live');
  assert.equal(cleared.slots.mouth_sad, undefined);
});

test('middle-glass pointer hover dwells into palm-press, releases after 1.5s, cools down 25s, and obeys fx.hoverGlass', () => {
  const h = harness(16);
  h.driver.trigger('vitals', { cycle: 3, hyd: 85, press: 20 });
  h.run(200);
  const midGlass = { x: 840, y: 920, nx: 0, ny: 0.1, inside: true, down: false };

  // Precursor period (~1.8 s): attentive lean without touching glass yet
  const precursor = h.run(1800, midGlass);
  assert.ok(precursor.opacity.arm_r_glass_hand < 0.05, 'no premature palm during precursor');

  // Crossing the 3.3 s threshold raises Lutie's palm onto the glass
  const pressed = h.run(2400, midGlass);
  assert.ok(pressed.opacity.arm_r_glass_hand > 0.7, `expected palm on glass, got ${pressed.opacity.arm_r_glass_hand}`);

  // Moving pointer away holds gently for 1.5 s before releasing smoothly
  const lingering = h.run(800, { inside: false, nx: 0, ny: 0, down: false });
  assert.ok(lingering.opacity.arm_r_glass_hand > 0.5, 'palm lingers gently before release');
  const released = h.run(2000, { inside: false, nx: 0, ny: 0, down: false });
  assert.ok(released.opacity.arm_r_glass_hand < 0.1, `expected palm released, got ${released.opacity.arm_r_glass_hand}`);

  // Re-hovering inside the 25 s cooldown must not immediately re-trigger
  const duringCooldown = h.run(4500, midGlass);
  assert.ok(duringCooldown.opacity.arm_r_glass_hand < 0.1, 'cooldown prevents immediate re-trigger');

  // Disabling hoverGlass (shore rooms / theatre) suppresses the entire mechanic
  const shore = harness(16);
  shore.driver.trigger('vitals', { cycle: 3, hyd: 85, press: 20 });
  shore.driver.trigger('fx', { hoverGlass: false });
  assert.ok(shore.run(5000, midGlass).opacity.arm_r_glass_hand < 0.05, 'shore disables hoverGlass');
});


test('a two-nod reply preserves distress, all 24 faces hold without early snap-back, and sheepish gaze stays gentle', () => {
  const { driver, run } = harness(16);
  driver.trigger('expr', {name:'teary', glow:'soft'});
  const held = run(900);
  assert.ok(held.opacity.bell_rim < .95);
  assert.equal(held.opacity.face,undefined);
  driver.trigger('agree');
  for (const ms of [190, 190, 180, 900]) assert.equal(run(ms).slots.eye_expr,'teary');
  for (const [name,eye] of [['wink','live'], ['stunned','comic_circle'], ['cry_panic','squeeze_cry']]) {
    driver.trigger('expr', {name, glow:'soft', flash:'pulse'});
    assert.equal(run(420).slots.eye_expr,eye);
    // Must stay held past 1.8s instead of snapping back mid-line.
    assert.equal(run(1800).slots.eye_expr,eye);
  }
  driver.trigger('expr', {name:'teary',glow:'steady',quietBody:true});
  assert.equal(run(500).slots.eye_expr,'teary');
  assert.equal(run(700).opacity.bell_rim,undefined);

  // Sheepish gaze should stay gentle without slamming the iris into the sclera corner.
  driver.setState('calm');
  const restIris = run(600).bones.iris_r.y;
  driver.setState('sheepish');
  let maxShift = 0;
  for (let i = 0; i < 36; i++) {
    const pose = run(150);
    maxShift = Math.max(maxShift, Math.abs(pose.bones.iris_r.y - restIris));
  }
  assert.ok(maxShift > 1.5 && maxShift < 7.5, `expected gentle sheepish eye shift in (1.5, 7.5), got ${maxShift}`);
});

test('hands behind the back and looking away are independent gestures, while puff survives a pause', () => {
  const h = harness(16);
  h.driver.setState('deadpan');
  const neutral = h.run(600);
  h.driver.trigger('hands_back');
  const tucked = h.run(700);
  assert.equal(tucked.slots.eye_expr,'jitome_flat');
  assert.ok(Math.abs(tucked.bones.forearm_l.rotation - neutral.bones.forearm_l.rotation) > 4);
  h.driver.trigger('turn_away');
  assert.ok(Math.abs(h.run(360).parameters.headYaw) > .35);
  h.driver.trigger('expr', {name:'pout',body:'pause'});
  assert.ok(h.run(380).opacity.expr_fx_puff > .8);
});
