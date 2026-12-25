import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/game/engine-v3.ts';
import { EVENT_CARDS, eventById, FIXED_EVENT_COOLDOWN, rollSliceCue } from '../src/game/event-director.ts';
import { parseGame } from '../src/game/save-v3.ts';
import { compileDirectorContext, compileRoomSceneContext } from '../src/llm/context.ts';
import { briefOf, capOf } from '../src/game/state.ts';

function settleNarrativeRoom(state, room, itemId) {
  let s = E.commitAction(state, { kind: 'room', room, ...(itemId && { itemId }) }, 'narrative');
  s = E.playScene(s);
  const afterBeat = s.run.turn.script.beats.length - 1;
  s = E.setBeat(s, afterBeat);
  s = E.applyChoice(s, 0, {
    kind: 'close',
    afterBeat,
    beats: [{ speaker: 'lutie', text: '嗯。', expression: 'calm' }],
    snapshotQuote: '微光落下来。',
    journal: { entry: '安静地度过这一季。' },
    settlement: {},
  });
  return E.settleSlice(s);
}

test('event catalog loads curated fixed and incident cards with unique ids and deterministic map cues', () => {
  const fixed = EVENT_CARDS.filter((c) => c.kind === 'fixed');
  const incidents = EVENT_CARDS.filter((c) => c.kind === 'incident');
  assert.ok(fixed.length >= 6);
  assert.ok(incidents.length >= 5);
  assert.equal(new Set(EVENT_CARDS.map((c) => c.id)).size, EVENT_CARDS.length);
  const ferry = eventById('fixed-fog-sea-ferry');
  assert.deepEqual(ferry?.lore, ['norrens/mist-sea']);
  assert.match(ferry?.writerContext ?? '', /以太列车汽笛/);
  assert.doesNotMatch(ferry?.brief ?? '', /## 现场背景/);

  const a = E.startNewRun();
  const b = E.startNewRun();
  assert.deepEqual(a.run.activeEventCue, b.run.activeEventCue);
  assert.ok(a.run.activeEventCue);
  assert.equal(a.run.activeEventCue.kind, 'fixed');
  assert.deepEqual(parseGame(E.serializeGame(a)), JSON.parse(JSON.stringify(a)));

  // Legacy saves without event fields still parse cleanly.
  const legacy = JSON.parse(E.serializeGame(a));
  delete legacy.run.activeEventCue;
  delete legacy.run.seenIncidentIds;
  delete legacy.run.lastEventSlice;
  delete legacy.profile.seenEventIds;
  assert.ok(parseGame(JSON.stringify(legacy)));
});

test('skipping a cued room keeps the fixed event unconsumed; completing it consumes it once across runs and enforces cooldown', () => {
  const start = E.startNewRun();
  const cue = start.run.activeEventCue;
  assert.ok(cue && cue.kind === 'fixed');

  // Skipping the cued room does not consume the event.
  const otherRoom = cue.room === 'pool' ? 'living' : 'pool';
  const skipped = settleNarrativeRoom(start, otherRoom);
  assert.equal(skipped.run.turn.eventId, undefined);
  assert.equal(skipped.profile.seenEventIds, undefined);

  // Offline visits never consume LLM event cards.
  const offline = E.settleSlice(E.applyChoice(E.playScene(E.commitAction(start, { kind: 'room', room: cue.room })), 0));
  assert.equal(offline.run.turn.eventId, undefined);
  assert.equal(offline.profile.seenEventIds, undefined);

  // Entering the cued room in narrative mode activates the event for GM (with full premise + brief, never leaked as 本场事件 to Writer).
  const entered = E.commitAction(start, { kind: 'room', room: cue.room }, 'narrative');
  assert.equal(entered.run.turn.eventId, cue.eventId);
  const gmCtx = compileDirectorContext(entered);
  assert.equal(gmCtx.本季.本场事件?.id, cue.eventId);
  assert.equal(gmCtx.本季.本场事件?.预告, cue.teaser);
  assert.equal(gmCtx.本季.本场事件?.现场背景, eventById(cue.eventId)?.writerContext);
  const writerCtx = compileRoomSceneContext(entered.run);
  assert.equal('本场事件' in writerCtx, false);

  // Settling consumes the fixed event permanently into profile.seenEventIds and clears activeEventCue.
  const settled = settleNarrativeRoom(start, cue.room);
  assert.deepEqual(settled.profile.seenEventIds, [cue.eventId]);
  assert.equal(settled.run.lastEventSlice?.fixed, start.run.slice);
  assert.equal(settled.run.activeEventCue, undefined);
  assert.deepEqual(parseGame(E.serializeGame(settled)), JSON.parse(JSON.stringify(settled)));

  // Next slice is a guaranteed breathing slice (no back-to-back events).
  const next1 = E.advanceSlice(E.enterWebStep(settled), {});
  assert.equal(next1.run.activeEventCue, undefined);

  // Within fixed cooldown window, fixed events stay on cooldown (may roll an incident instead).
  let cur = next1;
  for (let i = 0; i < FIXED_EVENT_COOLDOWN - 1; i++) {
    const done = settleNarrativeRoom(cur, 'pool');
    cur = E.advanceSlice(E.enterWebStep(done), {});
  }
  assert.notEqual(cur.run.activeEventCue?.kind, 'fixed');

  // Across startNextRun, consumed fixed events stay in profile.seenEventIds and never roll again.
  const cap = capOf(42);
  const base42 = {
    ...settled,
    run: {
      ...settled.run,
      slice: 42,
      cycle: 8,
      phase: 'brief',
      turn: null,
      seasonBrief: briefOf(42),
      vitals: { ...settled.run.vitals, hydCap: cap, pressCap: cap, hyd: cap, press: 0, basePress: 0 },
    },
  };
  const endReady = {
    ...base42,
    run: { ...base42.run, phase: 'summary', lastDecay: E.previewNextDecay(base42) },
  };
  const sealed = E.finalizeRun(endReady, { intent: 'none', nodeIds: [] }, 123);
  assert.ok(sealed.run.ending);
  const run2 = E.startNextRun(sealed, []);
  assert.deepEqual(run2.profile.seenEventIds, [cue.eventId]);
  assert.notEqual(run2.run.activeEventCue?.eventId, cue.eventId);
  assert.equal(run2.run.seenIncidentIds, undefined);
});

test('carrying an unrecognized item yields unrelated cues, while item-bound fixed events fuse seamlessly without leaking item names', async () => {
  // Institute keepsakes have no bound fixed event.
  let s = E.soloOuting(E.startNewRun(), 'institute', 'narrative');
  assert.equal(E.commitAction(s, {kind:'room', room:'living'}, 'narrative').run.turn.eventId, 'fixed-first-solo-return');
  s = E.advanceSlice(E.enterWebStep(settleNarrativeRoom(s, 'pool')));
  const item = s.run.items[0];
  assert.equal(EVENT_CARDS.some(card => card.requireItemTemplate === item.templateId), false);
  const { matchesEventCard } = await import('../src/game/event-director.ts');
  const other = EVENT_CARDS.find(card => card.kind === 'fixed' && !card.requireItemTemplate && !card.trigger && matchesEventCard(s, card, { room: item.room }));
  const forcedCue = { eventId: other.id, room: item.room, kind: other.kind, teaser: other.teaser };
  s = { ...s, run: { ...s.run, activeEventCue: forcedCue } };
  assert.equal(E.commitAction(s, { kind: 'room', room: item.room }, 'narrative').run.turn.eventId, other.id);
  const carryUnrelated = E.commitAction(s, { kind: 'room', room: item.room, itemId: item.id }, 'narrative');
  assert.equal(carryUnrelated.run.turn.eventId, undefined);

  // Bring caramel-cup (street -> dining), which has bound fixed card fixed-faye-street-amber.
  const back = E.soloOuting(E.startNewRun(), 'street', 'narrative');
  const withPudding = E.advanceSlice(E.enterWebStep(settleNarrativeRoom(back, 'pool')));
  const cup = withPudding.run.items[0];
  assert.equal(cup.templateId, 'caramel-cup');
  const carryBound = E.commitAction(withPudding, { kind: 'room', room: 'dining', itemId: cup.id }, 'narrative');
  assert.equal(carryBound.run.turn.eventId, 'fixed-faye-street-amber');
  // Writer remains strictly masked for unrecognized caramel-cup!
  const writerView = JSON.stringify(compileRoomSceneContext(carryBound.run));
  assert.doesNotMatch(writerView, /焦糖布丁|布丁|caramel-cup/);
  // GM sees both the bound fixed event and the same-slice errand.
  const gmView = compileDirectorContext(carryBound);
  assert.equal(gmView.本季.本场事件?.id, 'fixed-faye-street-amber');
});

test('incidents record per-run only and reset on next run', () => {
  const base = E.startNewRun();
  const incident = eventById('incident-rain-moth-on-glass');
  assert.ok(incident);
  const cued = {
    ...base,
    run: {
      ...base.run,
      activeEventCue: { eventId: incident.id, room: 'pool', kind: 'incident', teaser: incident.teaser },
    },
  };
  const settled = settleNarrativeRoom(cued, 'pool');
  assert.deepEqual(settled.run.seenIncidentIds, [incident.id]);
  assert.equal(settled.run.lastEventSlice?.incident, base.run.slice);
  assert.equal(settled.profile.seenEventIds, undefined);
  // Once seen in this run, the same incident cannot match again.
  const later = { ...settled, run: { ...settled.run, slice: 12, cycle: 3, phase: 'brief', turn: null } };
  const rolled = rollSliceCue(later);
  assert.notEqual(rolled?.eventId, incident.id);
});

test('life & native species event series cards compile cleanly with Writer premise, valid lore refs, and zero jargon leaks', async () => {
  const { readLoreBooks } = await import('@koma/protocol/lore-files');
  const { fileURLToPath } = await import('node:url');
  const { isJargonConcept, guardSceneSettlement } = await import('../src/llm/cognition-guard.ts');

  const expectedIds = [
    'fixed-wild-gel-contrast',
    'fixed-wild-gel-brood',
    'fixed-wild-gel-chorus',
    'fixed-wild-gel-reset',
    'fixed-felinid-mechanic',
    'fixed-mist-glow-algae',
    'fixed-coastal-seabird',
  ];
  for (const id of expectedIds) {
    const card = eventById(id);
    assert.ok(card, `missing card ${id}`);
    assert.equal(card.kind, 'fixed');
    assert.ok(card.lore && card.lore.length > 0, `card ${id} missing lore refs`);
    assert.ok(card.writerContext && card.writerContext.length > 20, `card ${id} missing writerContext`);
    assert.equal(isJargonConcept(card.writerContext), false, `card ${id} writerContext contains jargon`);
  }

  // All Nova lorebook bodies stay free of English acronyms or dry scientific jargon.
  const books = readLoreBooks(fileURLToPath(new URL('../lorebooks/', import.meta.url)));
  const nova = books.find((b) => b.bookId === 'nova');
  assert.ok(nova && nova.entries.some((e) => e.id === 'mist-sea-flora'));
  for (const entry of nova.entries) {
    assert.equal(isJargonConcept(entry.body), false, `nova/${entry.id} body contains jargon`);
  }

  // Concept guard blocks jargon/acronyms on satellites and links while allowing Lutie's everyday words.
  const run = E.startNewRun().run;
  assert.equal(isJargonConcept('UELFS'), true);
  assert.equal(isJargonConcept('以太稳态'), true);
  assert.equal(isJargonConcept('ET1'), true);
  assert.equal(isJargonConcept('Felinid'), true);
  assert.equal(isJargonConcept('雾光藻'), false);
  assert.equal(isJargonConcept('Yuma的手'), false);
  assert.equal(isJargonConcept('小铜铃'), false);

  const guarded = guardSceneSettlement(run, {
    satellites: [
      { host: '水', name: 'UELFS', p: 0, k: 10, m: 0 },
      { host: '水', name: '以太稳态', p: 0, k: 10, m: 0 },
      { host: '水', name: '雾光藻', p: 6, k: 6, m: 0 },
    ],
    links: [
      { from: '水', to: '光', bridgeZh: 'SRF频谱' },
      { from: '水', to: '触碰', bridgeZh: '晃动小光球' },
    ],
  });
  assert.deepEqual(guarded.settlement.satellites?.map((s) => s.concept.name), ['雾光藻']);
  assert.deepEqual(guarded.settlement.links?.map((l) => l.bridgeZh), ['晃动小光球']);
  assert.ok(guarded.auditLog.some((line) => line.includes('不录入科研术语')));
});

test('time & cohabitation event series cards compile cleanly with early-years lore and zero jargon', async () => {
  const { readLoreBooks } = await import('@koma/protocol/lore-files');
  const { fileURLToPath } = await import('node:url');
  const { isJargonConcept } = await import('../src/llm/cognition-guard.ts');

  const timeIds = [
    'fixed-old-field-sketch',
    'fixed-new-field-notebook',
    'fixed-doorframe-pencil-marks',
  ];
  for (const id of timeIds) {
    const card = eventById(id);
    assert.ok(card, `missing card ${id}`);
    assert.equal(card.kind, 'fixed');
    assert.deepEqual(card.lore, ['habitat/early-years']);
    assert.ok(card.writerContext && card.writerContext.length > 20, `card ${id} missing writerContext`);
    assert.equal(isJargonConcept(card.writerContext), false, `card ${id} writerContext contains jargon`);
  }

  const books = readLoreBooks(fileURLToPath(new URL('../lorebooks/', import.meta.url)));
  const habitat = books.find((b) => b.bookId === 'habitat');
  const earlyYears = habitat?.entries.find((e) => e.id === 'early-years');
  assert.ok(earlyYears, 'missing habitat/early-years lore entry');
  assert.equal(earlyYears.activation, 'gm');
  assert.equal(isJargonConcept(earlyYears.body), false);
});

test('daily routine, keepsake, air-mode, first-solo cards and migrated shore-salt incident compile cleanly with zero jargon', async () => {
  const { readLoreBooks } = await import('@koma/protocol/lore-files');
  const { fileURLToPath } = await import('node:url');
  const { isJargonConcept } = await import('../src/llm/cognition-guard.ts');
  const { matchesEventCard } = await import('../src/game/event-director.ts');

  const fixedIds = [
    'fixed-institute-letter',
    'fixed-unnoticed-scuff',
    'fixed-two-dinners',
    'fixed-faye-street-amber',
    'fixed-prism-light-play',
    'fixed-painter-picture-leaf',
    'fixed-mist-window-canvas',
    'fixed-tide-rogue-glow',
    'fixed-still-water-heartbeat',
    'fixed-first-solo-return',
  ];
  for (const id of fixedIds) {
    const card = eventById(id);
    assert.ok(card, `missing fixed card ${id}`);
    assert.equal(card.kind, 'fixed');
    assert.ok(card.writerContext && card.writerContext.length > 20, `card ${id} missing writerContext`);
    assert.equal(isJargonConcept(card.writerContext), false, `card ${id} writerContext contains jargon`);
  }

  // Migrated shore-salt card now lives in incidents only.
  assert.equal(eventById('fixed-shore-salt-scale'), undefined);
  const salt = eventById('incident-shore-salt-scale');
  assert.ok(salt && salt.kind === 'incident');
  assert.ok(salt.writerContext && salt.writerContext.length > 20);
  assert.equal(isJargonConcept(salt.writerContext), false);

  // First-solo milestone card carries trigger='first_solo' and never misfires in random cue rolls.
  const firstSolo = eventById('fixed-first-solo-return');
  assert.equal(firstSolo?.trigger, 'first_solo');
  assert.equal(matchesEventCard(E.startNewRun(), firstSolo), false);

  // Diet & Faye-street lorebooks exist as gm-activated entries and remain jargon-free.
  const books = readLoreBooks(fileURLToPath(new URL('../lorebooks/', import.meta.url)));
  const diet = books.find((b) => b.bookId === 'habitat')?.entries.find((e) => e.id === 'diet-taste');
  const faye = books.find((b) => b.bookId === 'norrens')?.entries.find((e) => e.id === 'faye-sweets');
  assert.ok(diet && diet.activation === 'gm' && !isJargonConcept(diet.body));
  assert.ok(faye && faye.activation === 'gm' && !isJargonConcept(faye.body));
});

test('item-bound fixed events triggered by room entry allow item recognition and advanceSlice clears stale pendingReveal', async () => {
  const { guardSceneSettlement } = await import('../src/llm/cognition-guard.ts');
  const { gmItemContext, sceneDialogueText } = await import('../src/llm/context.ts');

  // Solo outing to street gives caramel-cup in dining; complete firstSolo in pool first.
  const back = E.soloOuting(E.startNewRun(), 'street', 'narrative');
  let s = E.advanceSlice(E.enterWebStep(settleNarrativeRoom(back, 'pool')));
  const cup = s.run.items.find((i) => i.templateId === 'caramel-cup');
  assert.ok(cup);
  // Add an unrelated item in dining to prove only the event-bound item becomes recognizable without carry.
  const spoon = { ...cup, id: 'extra-spoon', templateId: 'silver-spoon', name: '甜食铺的小银勺', tags: ['spoon'] };
  const cued = {
    ...s,
    run: {
      ...s.run,
      items: [...s.run.items, spoon],
      activeEventCue: { eventId: 'fixed-faye-street-amber', room: 'dining', kind: 'fixed', teaser: '桌角留着一只琥珀色小杯' },
    },
  };

  // Enter dining WITHOUT explicitly carrying caramel-cup (presentedItemId stays null).
  let entered = E.commitAction(cued, { kind: 'room', room: 'dining' }, 'narrative');
  assert.equal(entered.run.turn.eventId, 'fixed-faye-street-amber');
  assert.equal(entered.run.turn.presentedItemId, null);
  const gmItems = gmItemContext(entered.run);
  assert.equal(gmItems.find((i) => i.id === cup.id)?.本场展示, false);
  assert.equal(gmItems.find((i) => i.id === cup.id)?.事件聚焦, true);
  assert.equal(gmItems.find((i) => i.id === spoon.id)?.事件聚焦, undefined);
  // Yuma/premise text keeps the event-focused item name intact while Writer room context still masks it.
  assert.match(sceneDialogueText(entered.run, '桌上放着法叶街的焦糖布丁。'), /焦糖布丁/);
  assert.doesNotMatch(JSON.stringify(compileRoomSceneContext(entered.run)), /焦糖布丁|布丁|caramel-cup/);

  // Guard rejects unrelated room item but accepts the event-focused item.
  assert.equal(guardSceneSettlement(entered.run, { recognizedItemId: spoon.id }).settlement.recognizedItemId, undefined);
  const guarded = guardSceneSettlement(entered.run, { recognizedItemId: cup.id });
  assert.equal(guarded.settlement.recognizedItemId, cup.id);

  // Settling writes the recognition and lights pudding; advancing the season clears stale pendingReveal.
  entered = E.playScene(entered);
  const afterBeat = entered.run.turn.script.beats.length - 1;
  entered = E.setBeat(entered, afterBeat);
  entered = E.applyChoice(entered, 0, {
    kind: 'close',
    afterBeat,
    beats: [{ speaker: 'lutie', text: '甜甜的。', expression: 'happy' }],
    snapshotQuote: '杯子里暖暖的。',
    journal: { entry: '一起尝了布丁。' },
    settlement: null,
  });
  const settled = E.settleSlice(E.supplySceneSettlement(entered, entered.run.turn, guarded.settlement), undefined, 'floor-event-item');
  assert.equal(settled.run.recognitions?.some((r) => r.templateId === 'caramel-cup' && r.itemId === cup.id), true);
  assert.equal(settled.run.web.nodes.pudding?.alive, true);
  assert.ok(settled.run.web.pendingReveal.includes('pudding'));
  assert.equal(parseGame(JSON.stringify(settled)).run.history.at(-1).focusedItemId, cup.id);

  const advanced = E.advanceSlice(E.enterWebStep(settled), {});
  assert.deepEqual(advanced.run.web.pendingReveal, []);
  assert.equal(parseGame(JSON.stringify(advanced)).run.recognitions[0].eventId, entered.run.turn.eventId);
});

test('recognized items never replay item-bound fixed events, 28-slice cadence holds 5:5 ratio, buds observe cooldown, and completed solo pools stop duplicates', async () => {
  const { matchesEventCard, itemEventCue } = await import('../src/game/event-director.ts');
  const { BUD_COOLDOWN_SLICES } = await import('../src/game/loops.ts');

  // 1. Recognizing caramel-cup during first-solo reunion suppresses fixed-faye-street-amber for the rest of the run.
  let s = E.soloOuting(E.startNewRun(), 'street', 'narrative');
  const cup = s.run.items.find((i) => i.templateId === 'caramel-cup');
  assert.ok(cup);
  let entered = E.commitAction(s, { kind: 'room', room: 'dining', itemId: cup.id }, 'narrative');
  assert.equal(entered.run.turn.eventId, 'fixed-first-solo-return');
  entered = E.playScene(entered);
  const afterBeat = entered.run.turn.script.beats.length - 1;
  entered = E.setBeat(entered, afterBeat);
  entered = E.applyChoice(entered, 0, {
    kind: 'close', afterBeat,
    beats: [{ speaker: 'lutie', text: '焦糖布丁，记住了。', expression: 'happy' }],
    snapshotQuote: '甜甜的。',
    journal: { entry: '重逢并认出焦糖布丁。' },
    settlement: null,
  });
  const afterFirstSolo = E.settleSlice(E.supplySceneSettlement(entered, entered.run.turn, {
    recognizedItemId: cup.id, resolveLoadIds: ['first_solo'],
  }), undefined, 'floor-solo-recog');
  const nextSlice = E.advanceSlice(E.enterWebStep(afterFirstSolo), {});
  const amber = eventById('fixed-faye-street-amber');
  assert.ok(amber);
  assert.equal(matchesEventCard(nextSlice, amber), false);
  assert.equal(itemEventCue(nextSlice, 'caramel-cup', 'dining'), undefined);
  assert.equal(E.commitAction(nextSlice, { kind: 'room', room: 'dining', itemId: cup.id }, 'narrative').run.turn.eventId, undefined);

  // 2. 28-slice C2-C6 progression maintains ~5:5 event-to-free cadence without back-to-back cues or duplicates.
  let runState = E.startNewRun();
  let eventCount = 0;
  let freeCount = 0;
  let prevWasEvent = false;
  const seenFixed = new Set();
  for (let i = 0; i < 28; i++) {
    const cue = runState.run.activeEventCue;
    if (cue) {
      assert.equal(prevWasEvent, false, `back-to-back cue at slice ${runState.run.slice}`);
      if (cue.kind === 'fixed') {
        assert.equal(seenFixed.has(cue.eventId), false, `duplicate fixed card ${cue.eventId}`);
        seenFixed.add(cue.eventId);
      }
      eventCount++;
      prevWasEvent = true;
    } else {
      freeCount++;
      prevWasEvent = false;
    }
    let room = cue?.room ?? (runState.run.vitals.hyd < 55 ? 'pool' : ['living', 'wetdeck', 'office', 'dining'][i % 4]);
    if (!E.forecastAction(runState, { kind: 'room', room }, 'narrative').allowed) room = 'pool';
    runState = E.advanceSlice(E.enterWebStep(settleNarrativeRoom(runState, room)), {});
  }
  assert.ok(eventCount >= 12 && eventCount <= 15, `expected ~5:5 events in 28 slices, got ${eventCount}:${freeCount}`);
  assert.ok(freeCount >= 13 && freeCount <= 16, `expected ~5:5 free slices in 28 slices, got ${eventCount}:${freeCount}`);
  assert.ok(seenFixed.size >= 9, `expected diverse non-item fixed cards, got ${seenFixed.size}`);

  // 3. GM bud guard enforces cooldown across slices and caps pending buds at two while informing GM cadence.
  const { guardSeasonSettlement } = await import('../src/llm/cognition-guard.ts');
  let budBase = E.enterWebStep(settleNarrativeRoom(E.startNewRun(), 'pool'));
  const bud1 = { parents: ['水', '光'], name: '浅光', p: 10, k: 10, m: 15, theme: '光影交叠' };
  const bud2 = { parents: ['水', '触碰'], name: '微澜', p: 10, k: 10, m: 15, theme: '水流回响' };
  const g1 = guardSeasonSettlement(budBase, { bud: bud1 });
  assert.ok(g1.settlement.bud);
  budBase = E.addBud(budBase, g1.settlement.bud);
  let tooSoon = E.enterWebStep(settleNarrativeRoom(E.advanceSlice(budBase, {}), 'pool'));
  assert.match(compileDirectorContext(tooSoon, { season: true }).本季.增量?.星蕾节奏 ?? '', /冷却/);
  const gTooSoon = guardSeasonSettlement(tooSoon, { bud: bud2 });
  assert.equal(gTooSoon.settlement.bud, undefined);
  assert.ok(gTooSoon.auditLog.some((line) => line.includes('冷却')));
  let cooled = { ...tooSoon, run: { ...tooSoon.run, slice: budBase.run.slice + BUD_COOLDOWN_SLICES } };
  const g2 = guardSeasonSettlement(cooled, { bud: bud2 });
  assert.ok(g2.settlement.bud);
  const added2 = E.addBud(cooled, g2.settlement.bud);
  assert.equal(added2.run.web.buds.length, 2);
  // Pending cap of 2 blocks a third un-crystallized bud even after cooldown.
  const third = { ...added2, run: { ...added2.run, slice: cooled.run.slice + BUD_COOLDOWN_SLICES } };
  assert.match(compileDirectorContext(third, { season: true }).本季.增量?.星蕾节奏 ?? '', /已满/);
  const g3 = guardSeasonSettlement(third, { bud: { parents: ['光', '触碰'], name: '温影', p: 10, k: 10, m: 15, theme: '触光' } });
  assert.equal(g3.settlement.bud, undefined);
  assert.ok(g3.auditLog.some((line) => line.includes('已满')));

  // 4. Exhausted solo destination pool rejects duplicate drops and directs player elsewhere.
  let shop = E.startNewRun();
  while (shop.run.slice < 21) {
    shop = E.soloOuting(shop, 'street', 'narrative');
    shop = E.advanceSlice(E.enterWebStep(settleNarrativeRoom(shop, 'pool')), {});
  }
  assert.equal(shop.run.items.filter((i) => i.dest === 'street').length, 6);
  const exhausted = E.forecastAction(shop, { kind: 'outing', dest: 'street', mode: 'solo' }, 'narrative');
  assert.equal(exhausted.allowed, false);
  assert.match(exhausted.reason ?? '', /悉数带回/);
  assert.equal(E.soloOuting(shop, 'street', 'narrative'), shop);
  assert.equal(E.forecastAction(shop, { kind: 'outing', dest: 'shoal', mode: 'solo' }, 'narrative').allowed, true);
});

test('C7-C8 late-game fixed cards stay reachable under shrinking caps, honor sliceRange, fire 4-5 times, and reset on Run 2', async () => {
  const { isJargonConcept } = await import('../src/llm/cognition-guard.ts');
  const { matchesEventCard } = await import('../src/game/event-director.ts');
  const lateIds = [
    'fixed-doorframe-below-mark',
    'fixed-institute-cycle-notice',
    'fixed-shore-too-far',
    'fixed-paper-crease',
    'fixed-light-brass-case',
    'fixed-before-the-last-tide',
  ];
  for (const id of lateIds) {
    const card = eventById(id);
    assert.ok(card, `missing late card ${id}`);
    assert.equal(card.kind, 'fixed');
    assert.equal(card.scope, 'run');
    if (id === 'fixed-before-the-last-tide') {
      assert.equal(card.writerContext, undefined, 'Card 29《潮尽前夜》 omits fixed writerContext');
      assert.match(card.brief, /read_episode/);
      assert.match(card.brief, /inspect_state/);
    } else {
      assert.ok(card.writerContext && card.writerContext.length > 20, id);
      assert.equal(isJargonConcept(card.writerContext), false);
    }
  }
  const brass = eventById('fixed-light-brass-case');
  assert.doesNotMatch(brass.writerContext ?? '', /带她出门|提箱外出/);
  assert.match(brass.writerContext ?? '', /圆玻璃缸|透明玻璃盒/);
  const lastTide = eventById('fixed-before-the-last-tide');
  assert.deepEqual(lastTide.sliceRange, [40, 41]);

  // Verify last-tide card is blocked at S38-S39 and allowed at S40-S41
  const mkState = (slice, lastFixed) => {
    const base = E.startNewRun();
    const cap = capOf(slice);
    return {
      ...base,
      run: {
        ...base.run,
        slice,
        cycle: slice >= 38 ? 8 : 7,
        phase: 'brief',
        turn: null,
        seasonBrief: briefOf(slice),
        vitals: { ...base.run.vitals, hydCap: cap, pressCap: cap, hyd: cap, press: 0, basePress: 0 },
        lastEventSlice: lastFixed ? { fixed: lastFixed } : undefined,
      },
    };
  };
  assert.equal(matchesEventCard(mkState(38), lastTide), false);
  assert.equal(matchesEventCard(mkState(39), lastTide), false);
  assert.equal(matchesEventCard(mkState(40), lastTide), true);
  assert.equal(matchesEventCard(mkState(41), lastTide), true);

  // Cards 27 and 43 share a draw, even after a load. Card 28 still gets the next free slot.
  const crease = eventById('fixed-paper-crease');
  const shore = eventById('fixed-shore-too-far');
  assert.deepEqual(crease.rooms, ['wetdeck']);
  assert.match(crease.writerContext, /那道印子就平了/);
  assert.doesNotMatch(crease.writerContext, /冷幽默|泡一下呢|需要接受治疗/);
  assert.match(crease.brief, /需要接受治疗/);
  const variants = new Set();
  for (const runIndex of [1, 4]) {
    const state = mkState(37);
    state.run = {...state.run, runIndex, seenRunEventIds:lateIds.slice(0,2)};
    const cue = rollSliceCue(state);
    assert.equal(cue.room, 'wetdeck');
    variants.add(cue.eventId);
    state.run.activeEventCue = cue;
    const loaded = parseGame(E.serializeGame(settleNarrativeRoom(state, cue.room)));
    assert.deepEqual(loaded.run.seenRunEventIds, [...lateIds.slice(0,2), cue.eventId]);
    assert.equal(matchesEventCard(loaded, shore), false);
    assert.equal(matchesEventCard(loaded, crease), false);
    const next = mkState(39, 37);
    next.run.seenRunEventIds = loaded.run.seenRunEventIds;
    assert.equal(rollSliceCue(next).eventId, brass.id);
  }
  assert.deepEqual(variants, new Set([shore.id, crease.id]));

  // Simulate S33..S41 both without and with an S32 event: must fire 4-5 late cards with zero deadlocks
  for (const hadS32Event of [false, true]) {
    let s = mkState(33, hadS32Event ? 32 : undefined);
    const fired = [];
    for (let slice = 33; slice <= 41; slice++) {
      const cap = capOf(slice);
      s = {
        ...s,
        run: {
          ...s.run,
          slice,
          cycle: slice >= 38 ? 8 : 7,
          phase: 'brief',
          turn: null,
          seasonBrief: briefOf(slice),
          vitals: { ...s.run.vitals, hydCap: cap, pressCap: cap, hyd: cap, press: 0, basePress: 0 },
          activeEventCue: undefined,
        },
      };
      const cue = rollSliceCue(s);
      if (cue) {
        fired.push({ slice, eventId: cue.eventId, room: cue.room });
        s = { ...s, run: { ...s.run, activeEventCue: cue } };
        s = settleNarrativeRoom(s, cue.room);
      }
    }
    assert.ok(fired.length >= 4 && fired.length <= 5, `expected 4-5 late cards (hadS32=${hadS32Event}), got ${fired.length}: ${JSON.stringify(fired)}`);
    assert.ok(fired.some((f) => f.eventId === 'fixed-before-the-last-tide' && f.slice >= 40), JSON.stringify(fired));
    assert.ok(fired.some((f) => f.eventId === 'fixed-doorframe-below-mark' && f.slice <= 35), JSON.stringify(fired));
    // All scope:'run' cards go to run.seenRunEventIds, NOT profile.seenEventIds
    assert.equal(s.profile.seenEventIds, undefined);
    assert.equal(s.run.seenRunEventIds?.length, fired.length);
    // Serialization round-trip preserves seenRunEventIds
    const roundTrip = parseGame(JSON.stringify(s));
    assert.deepEqual(roundTrip?.run.seenRunEventIds, s.run.seenRunEventIds);
  }

  // On startNextRun (Run 2), run-scoped C7-8 cards are fresh again
  let run1 = mkState(33);
  const cue33 = rollSliceCue(run1);
  assert.ok(cue33 && lateIds.includes(cue33.eventId));
  run1 = settleNarrativeRoom({ ...run1, run: { ...run1.run, activeEventCue: cue33 } }, cue33.room);
  assert.deepEqual(run1.run.seenRunEventIds, [cue33.eventId]);
  assert.equal(run1.profile.seenEventIds, undefined);
  const cap42 = capOf(42);
  const base42 = {
    ...run1,
    run: {
      ...run1.run,
      slice: 42,
      cycle: 8,
      phase: 'brief',
      turn: null,
      seasonBrief: briefOf(42),
      vitals: { ...run1.run.vitals, hydCap: cap42, pressCap: cap42, hyd: cap42, press: 0, basePress: 0 },
    },
  };
  const endReady = { ...base42, run: { ...base42.run, phase: 'summary', lastDecay: E.previewNextDecay(base42) } };
  const sealed = E.finalizeRun(endReady, { intent: 'none', nodeIds: [] }, 456);
  assert.ok(sealed.run.ending);
  const run2 = E.startNextRun(sealed, []);
  assert.equal(run2.run.seenRunEventIds, undefined);
  const run2At33 = {
    ...run2,
    run: {
      ...run2.run,
      slice: 33,
      cycle: 7,
      phase: 'brief',
      turn: null,
      seasonBrief: briefOf(33),
      vitals: { ...run2.run.vitals, hydCap: 85, pressCap: 85, hyd: 85, press: 0, basePress: 0 },
    },
  };
  assert.equal(matchesEventCard(run2At33, eventById(cue33.eventId)), true);
});

test('Batch 6 catalog groupings (41+7), zero jargon, minRunIndex gating, urgency protection & legacy seenEventIds migration', async () => {
  const { isJargonConcept } = await import('../src/llm/cognition-guard.ts');
  const { matchesEventCard } = await import('../src/game/event-director.ts');
  const fixed = EVENT_CARDS.filter((c) => c.kind === 'fixed');
  const incidents = EVENT_CARDS.filter((c) => c.kind === 'incident');
  assert.equal(EVENT_CARDS.length, 48);
  assert.equal(fixed.length, 41);
  assert.equal(incidents.length, 7);

  const growthFixed = fixed.filter((c) => c.cycleRange[0] < 7);
  const waningFixed = fixed.filter((c) => c.cycleRange[0] >= 7);
  assert.equal(growthFixed.length, 35);
  assert.equal(waningFixed.length, 6);
  assert.equal(growthFixed.filter((c) => (c.scope ?? 'profile') === 'profile' && !c.trigger).length, 17);
  assert.equal(growthFixed.filter((c) => c.scope === 'run' && !c.trigger && !c.minRunIndex).length, 14);
  assert.equal(growthFixed.filter((c) => c.scope === 'run' && (c.minRunIndex ?? 1) >= 2).length, 3);
  assert.equal(growthFixed.filter((c) => c.trigger === 'first_solo').length, 1);

  for (const card of EVENT_CARDS) {
    assert.equal(isJargonConcept(card.title), false, `jargon in title: ${card.id}`);
    assert.equal(isJargonConcept(card.teaser), false, `jargon in teaser: ${card.id}`);
    if (card.writerContext) assert.equal(isJargonConcept(card.writerContext), false, `jargon in writerContext: ${card.id}`);
  }

  // Content spot checks per §七.2
  assert.doesNotMatch(eventById('fixed-institute-letter')?.brief ?? '', /便携水箱/);
  assert.deepEqual(eventById('fixed-clear-nutrient-pour')?.lore, ['habitat/diet-taste']);
  assert.deepEqual(eventById('fixed-stamped-sea-crate')?.lore, ['nova/elmia', 'nova/nova-geography-craft']);
  assert.match(eventById('fixed-stamped-sea-crate')?.brief ?? '', /courier/);
  assert.deepEqual(eventById('fixed-blue-tower-dry-marsh')?.lore, ['nova/arcadia']);
  assert.doesNotMatch(eventById('fixed-blue-tower-dry-marsh')?.writerContext ?? '', /水母/);
  assert.deepEqual(eventById('fixed-budget-receipt-notes')?.lore, ['norrens/institute-hq']);
  assert.deepEqual(eventById('fixed-fog-night-window-lamps')?.lore, ['norrens/faye-sweets']);

  // Reincarnation cards: blocked in Run 1, eligible in Run 2, urgency-protected at endSlice - 1
  const reincIds = ['fixed-hand-without-dial', 'fixed-old-numbered-ledger', 'fixed-knowing-tide-falls'];
  const r1At28 = { ...E.startNewRun(), run: { ...E.startNewRun().run, slice: 28, cycle: 6 } };
  for (const id of reincIds) {
    assert.equal(eventById(id)?.minRunIndex, 2);
    assert.equal(eventById(id)?.scope, 'run');
    assert.equal(matchesEventCard(r1At28, eventById(id)), false);
  }
  const r2At31 = {
    ...E.startNewRun(),
    run: {
      ...E.startNewRun().run,
      runIndex: 2,
      slice: 31,
      cycle: 6,
      lastEventSlice: { fixed: 29 },
      history: [{ slice: 30, cycle: 6, room: 'wetdeck', summary: 'x', quote: 'x' }],
    },
  };
  const urgentCue = rollSliceCue(r2At31);
  assert.equal(urgentCue?.eventId, 'fixed-knowing-tide-falls', 'urgency protection prioritizes Card 42 at S31');

  // Legacy pre-Batch-6 save with run-scoped card (14) stored only in profile.seenEventIds
  const legacyRun = E.startNewRun();
  const withLegacySeen = {
    ...legacyRun,
    profile: { ...legacyRun.profile, seenEventIds: ['fixed-ether-lamp-craft', 'fixed-coastal-seabird'] },
  };
  assert.equal(matchesEventCard(withLegacySeen, eventById('fixed-coastal-seabird')), false);
  const pre42 = {
    ...withLegacySeen,
    run: {
      ...withLegacySeen.run,
      slice: 42,
      cycle: 8,
      phase: 'brief',
      turn: null,
      vitals: { ...withLegacySeen.run.vitals, hydCap: 25, pressCap: 25, hyd: 25, press: 0, basePress: 0 },
    },
  };
  const base42 = { ...pre42, run: { ...pre42.run, phase: 'summary', lastDecay: E.previewNextDecay(pre42) } };
  const sealed = E.finalizeRun(base42, { intent: 'none', nodeIds: [] }, 123);
  assert.ok(sealed.run.ending);
  const run2 = E.startNextRun(sealed, []);
  assert.deepEqual(run2.profile.seenEventIds, ['fixed-ether-lamp-craft']);
  assert.equal(matchesEventCard(run2, eventById('fixed-coastal-seabird')), true);
  const run2C3 = { ...run2, run: { ...run2.run, cycle: 3, slice: 10 } };
  assert.equal(matchesEventCard(run2C3, eventById('fixed-ether-lamp-craft')), false);
});

test('Run 1 S5 uses the main-pool early opening pool and shifts craft/letter general cards to C3+', async () => {
  const { matchesEventCard } = await import('../src/game/event-director.ts');
  const fresh = E.startNewRun();
  assert.equal(fresh.run.activeEventCue?.eventId, 'fixed-hidden-pool-nook');
  assert.equal(fresh.run.activeEventCue?.room, 'pool');

  // If the first opening card is already recorded in profile, rotate to the remaining pool openers.
  const seen1 = { ...fresh, profile: { ...fresh.profile, seenEventIds: ['fixed-hidden-pool-nook'] } };
  assert.equal(rollSliceCue(seen1)?.eventId, 'fixed-clear-nutrient-pour');
  const seen2 = {
    ...fresh,
    profile: { ...fresh.profile, seenEventIds: ['fixed-hidden-pool-nook', 'fixed-clear-nutrient-pour'] },
  };
  assert.equal(rollSliceCue(seen2)?.eventId, 'fixed-half-silhouette-in-light');

  // General craft/letter cards stay out of Year 2 and unlock cleanly in Year 3, and all playable cards supply writerContext.
  const lamp = eventById('fixed-ether-lamp-craft');
  const letter = eventById('fixed-institute-letter');
  assert.deepEqual(lamp?.cycleRange, [3, 6]);
  assert.deepEqual(letter?.cycleRange, [3, 5]);
  assert.ok(lamp?.writerContext && lamp.writerContext.length > 20);
  for (const card of EVENT_CARDS) {
    if (card.id === 'fixed-before-the-last-tide') continue;
    assert.ok(card.writerContext && card.writerContext.length > 20, `${card.id} missing writerContext`);
  }
  assert.match(eventById('fixed-clear-nutrient-pour')?.writerContext ?? '', /一日三餐/);
  assert.match(eventById('fixed-unnoticed-scuff')?.writerContext ?? '', /局部表皮痛觉/);
  assert.equal(matchesEventCard(fresh, lamp), false);
  assert.equal(matchesEventCard(fresh, letter), false);
  const c3 = { ...fresh, run: { ...fresh.run, cycle: 3, slice: 10 } };
  assert.equal(matchesEventCard(c3, lamp), true);
  assert.equal(matchesEventCard(c3, letter), true);
});
