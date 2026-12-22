import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../src/game/engine-v3.ts';
import { parseGame, serializeGame } from '../src/game/save-v3.ts';
import { readGame } from '../src/game/view-v3.ts';
import { buildRunChronicle, endingRecordId, fallbackChronicle, findEndingRecord } from '../src/game/chronicle.ts';
import { finishEndingScene, localEndingOpening } from '../src/game/endings.ts';
import { compileDirectorContext, compileRoomSceneContext, compileWhisperContext, writerSceneBrief } from '../src/llm/context.ts';
import { parseEndingArchiveNote } from '../src/llm/codec.ts';
import { runEndingArchiveNote } from '../src/llm/gm-agent.ts';
import { lutieState, readMemory } from '../src/llm/state-vfs.ts';
import { priorRunFilter, reunionFilter } from '../src/llm/perception.ts';
import { recallFor } from '../src/llm/recall.ts';
import { extension } from '../dist-koma/lutie.koma-app/server/index.mjs';
import { writerAssembly } from '../src/koma-app/text-pipeline.ts';

function restore(state) {
  const first = parseGame(serializeGame(state));
  assert.ok(first, 'first parseGame failed');
  const second = parseGame(serializeGame(first));
  assert.ok(second, 'second parseGame failed');
  return second;
}

function makeSliceEndState(base, quote, room = 'pool', slice = 42) {
  let s = E.commitAction(base, { kind: 'room', room }, 'narrative');
  s = E.playScene(s, {
    id: `${room}-${s.run.slice}`,
    where: room === 'pool' ? '主水池' : '客厅',
    beats: [{ speaker: 'inner', text: quote, choices: [{ label: '看着她', hint: '静静陪着' }] }],
  });
  s = E.applyChoice(s, 0, {
    kind: 'close',
    afterBeat: 0,
    beats: [{ speaker: 'inner', text: quote }],
    snapshotQuote: quote,
    journal: { entry: quote },
    settlement: {},
  });
  s = E.settleSlice(E.supplySceneSettlement(s, s.run.turn, {}));
  s = E.advanceSlice(E.enterWebStep(s), {});
  const pre42 = {
    ...s,
    run: {
      ...s.run,
      slice,
      cycle: 8,
      phase: 'brief',
      turn: null,
      vitals: { ...s.run.vitals, hydCap: 25, pressCap: 25, hyd: 25, press: 0, basePress: 0 },
    },
  };
  return {
    ...pre42,
    run: {
      ...pre42.run,
      phase: 'summary',
      lastDecay: E.previewNextDecay(pre42),
    },
  };
}

function finishBranchEnding(summaryState, { intent, nodeIds, gmNote, runChronicle, completedAt }) {
  const selection = { intent, nodeIds };
  const preview = E.previewEnding(summaryState, selection);
  const opening = localEndingOpening(preview);
  let s = E.beginEndingScene(summaryState, selection, completedAt, opening, { localEnding: true });
  while (s.run.turn && s.run.turn.choice === null) {
    const beat = s.run.turn.script?.beats?.[s.run.turn.beat];
    if (beat?.choices?.length) {
      s = E.applyChoice(s, 0, {
        kind: 'close',
        afterBeat: s.run.turn.beat,
        beats: [{ speaker: 'inner', text: '水面缓缓平息。' }],
        snapshotQuote: gmNote.slice(0, 24),
        journal: { entry: gmNote },
        settlement: null,
      });
      break;
    }
    const next = E.setBeat(s, s.run.turn.beat + 1);
    if (next === s) break;
    s = next;
  }
  while (s.run.turn) {
    const next = E.setBeat(s, s.run.turn.beat + 1);
    if (next === s) break;
    s = next;
  }
  s = E.supplySceneSettlement(s, s.run.turn, { gmNote, ...(runChronicle && { runChronicle }) });
  s = finishEndingScene(s);
  assert.ok(s.run.ending, 'ending should be archived');
  return restore(s);
}

test('Both standalone and Hosted persist RunChronicle, enforce fallback grounding, and survive double round-trip', async (t) => {
  const summary = makeSliceEndState(E.startNewRun(), '她第一次把手指贴在玻璃上数水纹。');
  const proposal = {
    headline: '在主水池边慢慢学会了光与触碰，这一世安静落幕。',
    entries: [
      { index: 1, keywords: ['玻璃', '水纹'], story: '她第一次把手指贴在玻璃上数水纹，笑着抬头看过来。' },
      { index: 2, keywords: ['凝润', '余烬'], story: '晚年潮落时两人仍守在浅水边，把最亮的余烬收进了静置柜。' },
    ],
  };

  // Standalone codec & online GM archive note
  const xml = `<scene_settle>${JSON.stringify({ gmNote: '水光沉静下来。', runChronicle: proposal })}</scene_settle>`;
  const parsed = parseEndingArchiveNote(xml);
  assert.equal(parsed.gmNote, '水光沉静下来。');
  assert.equal(parsed.runChronicle?.headline, proposal.headline);
  assert.equal(parsed.runChronicle?.entries.length, 2);

  // Invalid runChronicle falls back cleanly without breaking gmNote
  const badParsed = parseEndingArchiveNote('<scene_settle>{"gmNote":"仅批注","runChronicle":{"headline":"","entries":[]}}</scene_settle>');
  assert.equal(badParsed.gmNote, '仅批注');
  assert.equal(badParsed.runChronicle, undefined);

  // Standalone runEndingArchiveNote sends 本局事实摘要 and parses runChronicle
  const config = {
    mode: 'online',
    providers: [{ id: 'p', name: 'GM', baseUrl: 'https://lutie.invalid', model: 'gm', protocol: 'openai', apiKey: 'mock' }],
    slots: { gm: { providerId: 'p', model: 'gm' }, fast: {} },
    regexRules: [],
  };
  let capturedBody = '';
  t.mock.method(globalThis, 'fetch', async (_url, opts) => {
    capturedBody = String(opts?.body ?? '');
    return Response.json({ choices: [{ message: { content: xml } }] });
  });
  // Call runEndingArchiveNote while the ending turn is active (just before finishEndingScene)
  const preFinishPreview = E.previewEnding(summary, { intent: 'none', nodeIds: [] });
  let activeTurn = E.beginEndingScene(summary, { intent: 'none', nodeIds: [] }, 1001, localEndingOpening(preFinishPreview), { localEnding: true });
  while (activeTurn.run.turn && activeTurn.run.turn.choice === null) {
    const beat = activeTurn.run.turn.script?.beats?.[activeTurn.run.turn.beat];
    if (beat?.choices?.length) {
      activeTurn = E.applyChoice(activeTurn, 0, {
        kind: 'close',
        afterBeat: activeTurn.run.turn.beat,
        beats: [{ speaker: 'inner', text: '水面缓缓平息。' }],
        snapshotQuote: '水光沉静下来。',
        journal: { entry: '水光沉静下来。' },
        settlement: null,
      });
      break;
    }
    const next = E.setBeat(activeTurn, activeTurn.run.turn.beat + 1);
    if (next === activeTurn) break;
    activeTurn = next;
  }
  const noteRes = await runEndingArchiveNote(config, activeTurn, preFinishPreview);
  assert.match(capturedBody, /本局事实摘要/, 'standalone archive prompt includes factual summary');
  assert.equal(noteRes.value.runChronicle?.entries.length, 2);

  const archived = finishBranchEnding(summary, {
    intent: 'none',
    nodeIds: [],
    gmNote: noteRes.value.gmNote ?? '水光沉静下来。',
    runChronicle: noteRes.value.runChronicle,
    completedAt: 1001,
  });

  // Verify stored RunChronicle engine-stamped fields (empty cradle allowed)
  const stored = archived.run.ending.runChronicle;
  assert.ok(stored);
  assert.equal(stored.runIndex, 1);
  assert.equal(stored.endingTitle, archived.run.ending.stage.title);
  assert.equal(stored.personaLabel, '均衡沉静');
  assert.deepEqual(stored.entries.map((e) => e.index), [1, 2]);
  assert.deepEqual(archived.run.ending.coreIds, []);

  // Fallback chronicle when GM omits proposal uses ONLY real snapshots/items/gmNote (never fallback beats)
  const fakeStage = {
    ...archived.run.ending.stage,
    keySnapshots: [{ memoryId: 'fb', quote: '虚假底本占位台词', source: 'fallback' }],
  };
  const fb = fallbackChronicle(summary.run, fakeStage, '潮落之后只剩淡淡水声。');
  assert.ok(fb.headline.length > 0);
  assert.equal(JSON.stringify(fb).includes('虚假底本占位台词'), false, 'fallback never copies fallback beats');
  assert.equal(JSON.stringify(fb).includes('她第一次把手指贴在玻璃上数水纹'), true, 'fallback grounds in real run quote');
  assert.ok(buildRunChronicle(summary.run, archived.run.ending.stage, undefined, '潮落之后。').headline.length > 0);
});

test('G6 Memory Isolation: forked branches, Run 1->2->3 drill-down, newObservation, Writer zero-leak & Hosted lightweight replay', () => {
  const quoteA = '分支甲独有暗语·海盐蓝铃';
  const quoteB = '分支乙独有暗语·琥珀旧笺';
  const baseSummary = makeSliceEndState(E.startNewRun(), '共同早年记忆·窗边听雨');
  const candidateId = baseSummary.run.lastDecay?.candidates?.[0]?.id;

  // Fork two different endings from the exact same Run 1 end
  const branchAEnd = finishBranchEnding(baseSummary, {
    intent: 'none',
    nodeIds: candidateId ? [candidateId] : [],
    gmNote: `甲线尾声：${quoteA}`,
    runChronicle: {
      headline: `甲线总纲：${quoteA}`,
      entries: [{ index: 1, keywords: ['蓝铃', '海盐'], story: `甲线独有事记：${quoteA}，约定明年再看潮。` }],
    },
    completedAt: 2001,
  });
  const branchBEnd = finishBranchEnding(baseSummary, {
    intent: 'none',
    nodeIds: [],
    gmNote: `乙线尾声：${quoteB}`,
    runChronicle: {
      headline: `乙线总纲：${quoteB}`,
      entries: [{ index: 1, keywords: ['旧笺', '琥珀'], story: `乙线独有事记：${quoteB}，把旧纸折进了抽屉。` }],
    },
    completedAt: 2002,
  });

  // Branch A enters Run 2 with sealed core; Branch B enters Run 2 with empty cradle
  const coreAId = branchAEnd.profile.cabinet[0]?.id;
  const run2A = restore(E.startNextRun(branchAEnd, coreAId ? [coreAId] : []));
  const run2B = restore(E.startNextRun(branchBEnd, []));
  assert.equal(run2A.run.runIndex, 2);
  assert.equal(run2B.run.runIndex, 2);

  // 1. GM sees ONLY its own branch's prior chronicle at LOD 0 (context, anchor, and State VFS)
  const dirA = JSON.stringify(compileDirectorContext(run2A));
  const dirB = JSON.stringify(compileDirectorContext(run2B));
  assert.ok(dirA.includes(quoteA), 'Branch A GM context sees Branch A chronicle');
  assert.ok(!dirA.includes(quoteB), 'Branch A GM context never sees Branch B chronicle');
  assert.ok(dirB.includes(quoteB), 'Branch B GM context sees Branch B chronicle');
  assert.ok(!dirB.includes(quoteA), 'Branch B GM context never sees Branch A chronicle');

  const anchorA = JSON.stringify(extension.agent.projectAnchor({ game: run2A, prologueSeen: true }, []));
  const anchorB = JSON.stringify(extension.agent.projectAnchor({ game: run2B, prologueSeen: true }, []));
  assert.ok(anchorA.includes(quoteA) && !anchorA.includes(quoteB));
  assert.ok(anchorB.includes(quoteB) && !anchorB.includes(quoteA));

  // VFS: GM sees /profile/lineage at LOD 0 and /cabinet/<coreId> at LOD 0; Writer sees NEITHER!
  const vfsNodesA = [...lutieState(run2A.run, { profile: run2A.profile })];
  const lineageNode = vfsNodesA.find((n) => n.path === '/profile/lineage');
  assert.ok(lineageNode);
  assert.equal(lineageNode.visibility, 'gm_only');
  assert.equal(lineageNode.focusable, false);
  assert.ok(JSON.stringify(lineageNode.read[0]()).includes(quoteA));
  if (coreAId) {
    const coreNode = vfsNodesA.find((n) => n.path === `/cabinet/${coreAId}`);
    assert.ok(coreNode);
    assert.equal(coreNode.visibility, 'masked');
    assert.ok(coreNode.read[0], '/cabinet/<coreId> readable at LOD 0 for GM');
  }
  const writerVfs = JSON.stringify(readMemory(run2A.run, { profile: run2A.profile }, 'writer'));
  assert.ok(!writerVfs.includes(quoteA), 'Writer VFS never sees prior-run chronicle');

  // 2. Run 3: LOD 0 carries Run 2 chronicle + Run 1 index; /profile/chronicles/1 drills down at LOD 2!
  const quoteA2 = '第二世独有暗语·浅阶微灯';
  const run2ASummary = makeSliceEndState(run2A, '第二世切片·浅阶微灯');
  const run2AEnd = finishBranchEnding(run2ASummary, {
    intent: 'none',
    nodeIds: [],
    gmNote: `第二世批注：${quoteA2}`,
    runChronicle: {
      headline: `第二世总纲：${quoteA2}`,
      entries: [{ index: 1, keywords: ['微灯'], story: `第二世小故事：${quoteA2}` }],
    },
    completedAt: 3001,
  });
  const run3A = restore(E.startNextRun(run2AEnd, []));
  assert.equal(run3A.run.runIndex, 3);
  const dir3A = compileDirectorContext(run3A);
  const dir3AStr = JSON.stringify(dir3A);
  assert.ok(dir3AStr.includes(quoteA2), 'Run 3 GM LOD 0 includes Run 2 chronicle');
  assert.ok(!dir3AStr.includes('约定明年再看潮'), 'Run 3 GM LOD 0 does not bloat with Run 1 full story');
  assert.ok(dir3AStr.includes('/profile/chronicles/1'), 'Run 3 GM LOD 0 exposes drill-down path for Run 1');
  const vfs3A = [...lutieState(run3A.run, { profile: run3A.profile })];
  const oldVol = vfs3A.find((n) => n.path === '/profile/chronicles/1');
  assert.ok(oldVol && oldVol.visibility === 'gm_only' && oldVol.focusable === false);
  assert.ok(JSON.stringify(oldVol.read[2]()).includes('约定明年再看潮'), 'Run 3 GM can drill down to Run 1 full story at LOD 2');

  // 3. newObservation (parentless restartObservation) preserves profile archives & projectReplay works!
  const restarted = restore(E.restartObservation(run2AEnd));
  assert.equal(restarted.run.runIndex, 3);
  const recA1 = branchAEnd.run.ending;
  const recA1Id = endingRecordId(recA1);
  assert.ok(findEndingRecord(restarted.profile, recA1Id));
  const replayed = extension.projectReplay({ game: restarted, prologueSeen: true }, recA1Id);
  assert.ok(replayed && replayed.runChronicle?.headline.includes(quoteA));

  // 4. Writer Isolation across ordinary opening, mid-scene brief, whisper, reunion, add_zone_note & ask_gm (recallFor)
  const roomRun = E.commitAction(run2A, { kind: 'room', room: 'pool' }, 'narrative').run;
  const roomCtx = JSON.stringify(compileRoomSceneContext(roomRun, '今天屋里很安静。', [], [], undefined, run2A.profile));
  assert.ok(!roomCtx.includes(quoteA));
  const whisperCtx = JSON.stringify(compileWhisperContext(run2A.run, 'pool', '你在想什么？'));
  assert.ok(!whisperCtx.includes(quoteA));

  // Even if GM tries to slip prior-run private quote or meta terms into SceneBrief, priorRunFilter scrubs them!
  const dirtyBrief = {
    focus: `上一世她曾说过${quoteA}，二周目 Yuma 忍不住愣了一下，手指轻轻碰了碰水面。`,
    direction: `前世纪事：${quoteA}。她微微歪头，顺着灯光往前凑了半步。`,
    tone: '清澈平实，留出呼吸感。',
    relatedStars: ['水'],
  };
  const briefClean = writerSceneBrief(roomRun, dirtyBrief, run2A.profile);
  const briefStr = JSON.stringify(briefClean);
  assert.equal('arc' in briefClean, false);
  assert.ok(!briefStr.includes(quoteA), 'priorRunFilter strips prior-run private quote from Writer brief');
  assert.ok(!/上一世|前世|二周目|轮回/.test(briefStr), 'priorRunFilter strips meta reincarnation words');
  assert.ok(briefStr.includes('顺着灯光往前凑了半步'), 'safe in-scene sensory note survives');

  // Hosted text-pipeline gm_notes filtering via writerAssembly + priorRunFilter directly
  const filt = priorRunFilter(roomRun, run2A.profile);
  const scrubbedNote = filt(`前世约定：${quoteA}。此刻灯影轻轻晃着。`);
  assert.ok(!scrubbedNote.includes(quoteA) && !scrubbedNote.includes('前世'));
  const dirtyZone = {
    id: 'z-1',
    lens: [],
    lore: [],
    injections: [
      { turn: 1, text: `上一世约定：${quoteA}` },
      { turn: 1, text: '水面安安静静地晃动着。' },
    ],
  };
  const assembly = writerAssembly('opening', roomRun, compileRoomSceneContext(roomRun, '', [], [], undefined, run2A.profile), [], '你好', dirtyZone, [], undefined, run2A.profile);
  const assemblyStr = JSON.stringify(assembly);
  assert.ok(!assemblyStr.includes(quoteA), 'Hosted writerAssembly scrubs prior-run quote from gm_notes');
  assert.ok(!/上一世|前世|二周目|轮回/.test(assemblyStr), 'Hosted writerAssembly scrubs meta words from gm_notes');
  assert.ok(assemblyStr.includes('水面安安静静地晃动着'), 'safe zone note survives');

  // Reunion filter also scrubs runChronicle stories
  const rFilt = reunionFilter(roomRun, run2A.profile);
  assert.ok(!rFilt(`甲线独有事记：${quoteA}`).includes(quoteA));

  // Re-learning / recalling in Run 2 cites ONLY Run 2 memories (never Run 1!)
  const run2WithMem = makeSliceEndState(run2A, '第二世新学的海风气息', 'pool', 10);
  const recalled = recallFor(run2WithMem.run, quoteA, { scope: 'ordinary' }, [], [], [], run2WithMem.profile);
  const recalledStr = JSON.stringify(recalled);
  assert.ok(!recalledStr.includes(quoteA), 'recallFor never leaks Run 1 chronicle/quote to Writer');

  // Core reunion scene context never leaks Run 1 chronicle stories
  if (coreAId) {
    const readyState = {
      ...run2A,
      run: {
        ...run2A.run,
        cycle: 4,
        slice: 16,
        cradle: run2A.run.cradle.map((c) => (c.coreId === coreAId ? { ...c, status: 'ready_to_awaken' } : c)),
      },
    };
    const reunionState = E.reserveReunion(readyState, coreAId);
    assert.equal(reunionState.run.turn?.target, 'core_reunion');
    const reunionCtx = JSON.stringify(compileRoomSceneContext(reunionState.run, '', [], [], undefined, reunionState.profile));
    assert.ok(!reunionCtx.includes(quoteA), 'core_reunion Writer context never leaks prior-run chronicle quote');
  }

  // 5. Hosted lightweight HUD archive summary + on-demand projectReplay
  const hostedView = readGame(run2A, true);
  const standaloneView = readGame(run2A, false);
  const hostedRecs = [...Object.values(hostedView.canonArchive).flat(), ...hostedView.wildArchive];
  const standaloneRecs = [...Object.values(standaloneView.canonArchive).flat(), ...standaloneView.wildArchive];
  assert.equal(hostedRecs.length, 1);
  assert.equal(standaloneRecs.length, 1);
  assert.equal(hostedRecs[0].replaySummary, true);
  assert.equal(hostedRecs[0].beats.length, 0);
  assert.equal(hostedRecs[0].stage.keySnapshots.length, 0);
  assert.equal(hostedRecs[0].runChronicle.entries.length, 0);
  assert.ok(hostedRecs[0].runChronicle.headline.includes(quoteA));
  assert.equal(standaloneRecs[0].runChronicle.entries.length, 1);
  assert.ok(hostedRecs[0].id === standaloneRecs[0].id);

  // On-demand Hosted projectReplay restores full EndingRecord with entries & beats
  const fetched = extension.projectReplay({ game: run2A, prologueSeen: true }, hostedRecs[0].id);
  assert.ok(fetched);
  assert.equal(fetched.runChronicle.entries.length, 1);
  assert.ok(fetched.runChronicle.entries[0].story.includes(quoteA));
});

test('G0 real-save S10 (642eb8e4) Hosted HUD archive shrinks dramatically while projectReplay restores full 47-beat finale', () => {
  const path = '/tmp/lutie-g1-RBG39s/642eb8e4.json';
  if (!fs.existsSync(path)) return;
  const raw = JSON.parse(fs.readFileSync(path, 'utf8'));
  const loaded = restore(raw.game);
  const fullView = readGame(loaded, false);
  const lightView = readGame(loaded, true);

  const fullArchiveBytes = Buffer.byteLength(JSON.stringify({ c: fullView.canonArchive, w: fullView.wildArchive }));
  const lightArchiveBytes = Buffer.byteLength(JSON.stringify({ c: lightView.canonArchive, w: lightView.wildArchive }));
  assert.ok(fullArchiveBytes > 8000, `expected heavy legacy archive >8KB, got ${fullArchiveBytes}`);
  assert.ok(lightArchiveBytes < 2500, `expected lightweight Hosted archive <2.5KB, got ${lightArchiveBytes}`);

  const lightRecs = [...Object.values(lightView.canonArchive).flat(), ...lightView.wildArchive];
  assert.ok(lightRecs.length >= 1);
  assert.equal(lightRecs[0].replaySummary, true);
  const fullRec = extension.projectReplay({ game: loaded, prologueSeen: true }, lightRecs[0].id);
  assert.ok(fullRec && fullRec.beats.length >= 40, `expected full replay >=40 beats, got ${fullRec?.beats?.length}`);
});
