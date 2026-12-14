import { compareId, liveStars, starMetrics } from './concept-graph.ts';
import type { EndingRecord, EndingBeat, EndingIntent, EndingStageSheet, FinaleChoice, GameV3, SceneLocation, StageId, StageSnapshot } from './core-types.ts';
import { validBeat } from './providers.ts';
import { buildCore } from './profile-v3.ts';
import { sceneBeats, sceneSelection } from './scenes-v3.ts';
import { EPS } from './spectrum.ts';

type Stage = {
  title: string;
  theme: string;
  beats: readonly EndingBeat[];
};
const stages: Readonly<Record<Exclude<StageId, 'NORLENS'>, Stage>> = {
  STILL_WATER: {
    title: '静水归初', theme: 'still-water',
    beats: [
      { speaker: 'inner', text: '最后一股水纹绕过了空置的手记，循环泵回到最轻的低鸣。', expression: 'drowsy', body: 'sway', glow: 'soft' },
      { speaker: 'inner', text: '她的伞缘随着水流缓慢开合，透明的边沿接住一丝淡蓝的天光。', expression: 'calm', body: 'rest' },
      { speaker: 'inner', text: '我把手贴回玻璃，她向那点熟悉的暖意慢慢转过身来。', expression: 'curious', body: 'peek', glassTouch: { active: true, press: 0.76 } },
      { speaker: 'lutie', text: '……光。暖暖的。', expression: 'calm', body: 'open', glow: 'soft', glassTouch: { active: true, press: 0.82 } },
      { speaker: 'inner', text: '窗外的亮色一点点落到水底，不再需要任何词去命名。', expression: 'drowsy', body: 'sleep' },
      { speaker: 'inner', text: '我在这里坐了很久，听水回到最初的声音。', expression: 'calm', body: 'rest' },
    ],
  },
  LETTING_GO: {
    title: '释怀与余响', theme: 'afterglow',
    beats: [
      { speaker: 'inner', text: '我把提箱放在桌边，搭扣落下的声响轻得几乎融进水声里。', expression: 'calm', body: 'pause' },
      { speaker: 'inner', text: '翻开手记念到那一页时，我停了下来，听见池水拍过玻璃的回音。', expression: 'puzzled', body: 'peek', glow: 'soft' },
      { speaker: 'inner', text: '她在水里缓缓转了一圈，又停在曾经贴过手掌的那一小块光晕前。', expression: 'happy', body: 'sway', glassTouch: { active: true, press: 0.84 } },
      { speaker: 'lutie', text: '……还在。这里，我都记得一点。', expression: 'happy', body: 'nod', pulse: true, glow: 'warm', glassTouch: { active: true, press: 0.88 } },
      { speaker: 'inner', text: '我让那一页一直敞着，直到晚潮退去，纸面上只剩下柔和的窗光。', expression: 'squeeze', body: 'nestle', glow: 'soft' },
      { speaker: 'inner', text: '后来每次听见水波晃动的声音，我都会在玻璃前多站一会儿。', expression: 'calm', body: 'open' },
    ],
  },
  PRIVATE_GARDEN: {
    title: '箱庭私藏', theme: 'lamplight',
    beats: [
      { speaker: 'inner', text: '这一晚，客厅的落地灯留在了她最习惯的那一格亮度。', expression: 'calm', body: 'rest', glow: 'warm' },
      { speaker: 'inner', text: '我把盛过果冻的小勺搁在桌沿，柄轻轻朝向她靠近的方向。', expression: 'curious', body: 'peek' },
      { speaker: 'inner', text: '门帘外的人来过一次，又顺着楼梯另一头慢慢走远，没有再敲门。', expression: 'puzzled', body: 'pause' },
      { speaker: 'lutie', text: '……是回来的灯。你没有走远。', expression: 'happy', body: 'nestle', pulse: true, glow: 'warm', glassTouch: { active: true, press: 0.86 } },
      { speaker: 'inner', text: '我把写满私记的那一册留在她一眼就能望见的地方。', expression: 'squeeze', body: 'open', glow: 'warm' },
      { speaker: 'inner', text: '深湾外面雾色正浓，而这里仍有一盏灯，等着一双认路的手。', expression: 'happy', body: 'sway' },
    ],
  },
  FOG_SEA: {
    title: '放归迷雾海', theme: 'fog-sea',
    beats: [
      { speaker: 'inner', text: '西北浅滩浮着低雾，涨起的潮水比上一次更贴近栈桥木柱。', expression: 'curious', body: 'open', glow: 'soft' },
      { speaker: 'inner', text: '我半蹲下来，把便携水箱的开口朝向海面，轻轻拨开最后一道搭扣。', expression: 'calm', body: 'pause' },
      { speaker: 'inner', text: '她在淡水与海水交汇的那条清亮水线边停了一停，回头望向岸上。', expression: 'sparkle', body: 'sway', glow: 'bright' },
      { speaker: 'lutie', text: '……那边的水，也在动。没有玻璃边了。', expression: 'sparkle', body: 'open', pulse: true, glow: 'bright' },
      { speaker: 'inner', text: '海面下亮起一小点轻盈的荧光，随着远潮缓缓游向开阔处。', expression: 'happy', body: 'bounce', glow: 'soft' },
      { speaker: 'inner', text: '我站在雾气里没有催促，只把她最后回望的地方记进了手记。', expression: 'calm', body: 'rest' },
    ],
  },
  REVERSAL: {
    title: '逆转之刹那', theme: 'turning-tide',
    beats: [
      { speaker: 'inner', text: '第八年的清潮退去后，水底暗处竟还亮着不止一粒微光。', expression: 'puzzled', body: 'pause', glow: 'soft' },
      { speaker: 'inner', text: '我重新核对全部观测记录，把手稳稳按在足以改写水流的阀门上。', expression: 'curious', body: 'peek', glassTouch: { active: true, press: 0.86 } },
      { speaker: 'inner', text: '另一侧的玻璃微微亮起，我停住呼吸，等她自己决定要不要游过来。', expression: 'sparkle', body: 'open', pulse: true, glow: 'bright' },
      { speaker: 'lutie', text: '……下一次醒来的时候，你还在玻璃那边吗？', expression: 'sparkle', body: 'peek', pulse: true, glow: 'bright', glassTouch: { active: true, press: 0.95 } },
      { speaker: 'inner', text: '阀针越过平日止步的刻度，水面退开一寸，旧周期的回声随之停住。', expression: 'happy', body: 'nod', glow: 'warm' },
      { speaker: 'inner', text: '我把这一次逆潮的选择写在空白页首，连同所有尚待回答的明天。', expression: 'calm', body: 'open' },
    ],
  },
  UNCLASSIFIED: {
    title: '未归档的余响', theme: 'wild-memory',
    beats: [
      { speaker: 'inner', text: '归档表翻到最后一页，仍找不到与她留下的词相合的任何一栏。', expression: 'curious', body: 'peek', glow: 'soft' },
      { speaker: 'inner', text: '我沿着手记一页页往回找，回到那个词第一次在水中发亮的下午。', expression: 'puzzled', body: 'sway' },
      { speaker: 'inner', text: '那一点不按目录生长的微光穿过旧页，安静地停在了她指尖之前。', expression: 'sparkle', body: 'open', glassTouch: { active: true, press: 0.82 } },
      { speaker: 'lutie', text: '……这个。不是书上的，是我自己的。', expression: 'sparkle', body: 'nod', pulse: true, glow: 'warm', glassTouch: { active: true, press: 0.9 } },
      { speaker: 'inner', text: '我把原先印好的分类标签慢慢揭下来，在封面留出一块干干净净的空白。', expression: 'happy', body: 'nestle', glow: 'warm' },
      { speaker: 'inner', text: '那片空白里不再写编号，只写下属于她自己的词。', expression: 'calm', body: 'open' },
    ],
  },
};

const stageForIntent: Record<Exclude<EndingIntent, 'none'>, keyof typeof stages> = {
  reverse: 'REVERSAL', release: 'FOG_SEA', keep: 'PRIVATE_GARDEN', farewell: 'LETTING_GO',
};

function survivingMinds({ run }: GameV3) {
  return liveStars(run.web).map(node => ({
    node, ...starMetrics(run.web, node.id), mature: node.role === 'fruit' &&
      Object.hasOwn(run.web.fruitMaturedAt, node.id),
  })).sort((a, b) => b.reinforcement - a.reinforcement || compareId(a.node.id, b.node.id));
}

const awaitingEnding = ({ run }: GameV3) => run.phase === 'summary' && run.slice === 42 && run.lastDecay?.slice === 42 && !run.ending;

export function finaleOptions(state: GameV3) {
  const { run } = state;
  const intents: EndingIntent[] = ['none', 'farewell'];
  const minds = survivingMinds(state);
  const mature = minds.filter(entry => entry.mature);
  if (minds.filter(entry => entry.mature || entry.isMind).length >= 2) intents.push('reverse');
  if (mature.some(entry => entry.node.id === 'freedom' || entry.node.id === 'identity') &&
    run.history.some(entry => entry.outing?.dest === 'shoal' && entry.outing.mode === 'carry')) intents.push('release');
  if (mature.some(entry => entry.node.id === 'home')) intents.push('keep');
  const candidates = awaitingEnding(state) ? minds.flatMap(({ node }) => {
    const core = buildCore(run, node.id, 0);
    return core ? [{ id: node.id, name: core.name, isWild: core.isWild, isMind: core.isMind }] : [];
  }) : [];
  return { intents: awaitingEnding(state) ? intents : [], candidates, ending: run.ending };
}

export function validSeal(cores: readonly { isMind: boolean }[]) {
  return !cores.length || (cores.length === 1 ? cores[0].isMind : cores.length <= 3 && cores.every(core => !core.isMind));
}

function selectedCores(state: GameV3, choice: FinaleChoice, at: number) {
  if (!awaitingEnding(state) || !Number.isFinite(at) || at < 0 || !Array.isArray(choice?.nodeIds) ||
      !finaleOptions(state).intents.includes(choice.intent) || choice.nodeIds.length > 3 ||
      new Set(choice.nodeIds).size !== choice.nodeIds.length) return null;
  const cores = choice.nodeIds.map(id => buildCore(state.run, id, at));
  if (cores.some(core => !core)) return null;
  const valid = cores.filter(core => core !== null);
  return validSeal(valid) ? valid : null;
}

function snapshotCards({ run }: GameV3, nodeId: string | undefined, stage: Stage): EndingStageSheet['keySnapshots'] {
  const related = run.snapshots.slice().reverse().find(entry => entry.nodeId === nodeId);
  const ranked = [run.snapshots[0], related, run.snapshots.at(-1), ...run.snapshots];
  const selected = [...new Map(ranked.filter(entry => entry !== undefined).map(entry => [entry.id, entry])).values()]
    .slice(0, 3).sort((a, b) => a.slice - b.slice);
  const cards: StageSnapshot[] = selected.map(entry => ({ quote: entry.quote, source: 'observation', memoryId: entry.id, ...(entry.location && { location: entry.location }) }));
  while (cards.length < 3) cards.push({ quote: stage.beats[cards.length % stage.beats.length].text, source: 'fallback' });
  return [cards[0], cards[1], cards[2]];
}

function routeEnding(state: GameV3, choice: FinaleChoice): EndingStageSheet {
  const minds = survivingMinds(state);
  const fruit = minds.filter(entry => entry.mature);
  const wild = minds.filter(entry => entry.node.role === 'dynamic' && entry.isMind);
  const anchored = wild.filter(entry => choice.nodeIds.includes(entry.node.id));
  const anchoredWild = anchored.length > 0 && anchored.length === choice.nodeIds.length;
  let stageId: keyof typeof stages = choice.intent === 'none'
    ? fruit.length || state.run.caseRecalled ? 'LETTING_GO' : 'STILL_WATER'
    : stageForIntent[choice.intent];
  let subtitle = wild[0]?.node ?? fruit[0]?.node;
  const activeCanon = choice.intent === 'reverse' || choice.intent === 'release' || choice.intent === 'keep';
  if (!activeCanon && wild.length && (!fruit.length || wild[0].reinforcement + EPS >= 1.3 * fruit[0].reinforcement || anchoredWild)) {
    stageId = 'UNCLASSIFIED';
    subtitle = (anchoredWild ? anchored[0] : wild[0]).node;
  }
  const stage = stages[stageId];
  const sheet: EndingStageSheet = {
    stageId, isWild: stageId === 'UNCLASSIFIED', title: stage.title,
    subtitleNode: subtitle ? { id: subtitle.id, name: subtitle.name } : null,
    visualTheme: stage.theme, toneGuardrail: '保留露缇的选择与感官经验，让告别、照护及干预各自承担情感重量。',
    keySnapshots: snapshotCards(state, subtitle?.id, stage),
    fallbackBeats: stage.beats,
  };
  if (endingLocation(sheet).kind === 'window') return sheet;
  return { ...sheet, fallbackBeats: stage.beats.map(({glassTouch, ...beat}) => beat) };
}

export function previewEnding(state: GameV3, choice: FinaleChoice): EndingStageSheet | null {
  return selectedCores(state, choice, 0) ? routeEnding(state, choice) : null;
}

export function matchesEndingReservation({ run }: GameV3, choice: FinaleChoice, createdAt: number) {
  const pending = run.pendingEnding;
  return !pending || (pending.createdAt === createdAt && pending.choice.intent === choice.intent &&
    pending.choice.nodeIds.length === choice.nodeIds.length && pending.choice.nodeIds.every((id, i) => id === choice.nodeIds[i]));
}

export function endingSheet(state: GameV3): EndingStageSheet | null {
  const { run } = state;
  if (run.pendingEnding) return previewEnding(state, run.pendingEnding.choice);
  return run.turn?.finale ? previewEnding({ ...state, run: { ...run, turn: null, phase: 'summary' } }, run.turn.finale.choice) : null;
}

export function endingLocation(stage: EndingStageSheet): SceneLocation {
  switch (stage.visualTheme) {
    case 'wild-memory': return stage.keySnapshots.find(card => card.location)?.location ?? { kind: 'window' };
    case 'lamplight': return { kind: 'room', room: 'living' };
    case 'fog-sea': return { kind: 'outing', dest: 'shoal' };
    case 'institute': return { kind: 'outing', dest: 'institute' }; // Archived NORLENS readings.
    default: return { kind: 'window' };
  }
}

export function validEndingBeats(beats: unknown): beats is readonly EndingBeat[] {
  return Array.isArray(beats) && beats.length > 0 && beats.every(b => validBeat(b) && b.choices === undefined);
}

export function finalizeRun(state: GameV3, choice: FinaleChoice, createdAt: number,
  renderedBeats?: readonly EndingBeat[]): GameV3 {
  return archiveEnding(state, choice, createdAt, renderedBeats);
}

export function finishEndingScene(state: GameV3): GameV3 {
  const turn = state.run.turn;
  if (state.run.phase !== 'theatre' || !turn?.finale || !turn.script || turn.choice === null || !turn.settlement) return state;
  const branch = sceneSelection(turn.script, turn.choice);
  if (!branch || !turn.decisions?.length) return state;
  const beats = sceneBeats(turn.script, branch);
  if (turn.beat !== beats.length - 1) return state;
  const summary = { ...state, run: { ...state.run, phase: 'summary' as const, turn: null } };
  const next = archiveEnding(summary, turn.finale.choice, turn.finale.createdAt, beats, {
    decisions: turn.decisions, snapshotQuote: branch.snapshotQuote, journal: turn.script.journal,
    ...(turn.settlement.gmNote !== undefined && { gmNote: turn.settlement.gmNote }),
  });
  return next === summary ? state : next;
}

function archiveEnding(state: GameV3, choice: FinaleChoice, createdAt: number, renderedBeats?: readonly EndingBeat[],
  interaction?: Pick<EndingRecord, 'decisions' | 'snapshotQuote' | 'journal' | 'gmNote'>): GameV3 {
  const cores = selectedCores(state, choice, createdAt);
  if (!cores || !matchesEndingReservation(state, choice, createdAt) || (renderedBeats !== undefined && !validEndingBeats(renderedBeats))) return state;
  const { pendingEnding: _pending, ...run } = state.run;
  const stage = routeEnding(state, choice);
  const ending = {
    runIndex: run.runIndex, stage, beats: renderedBeats ? structuredClone(renderedBeats) : stage.fallbackBeats,
    ...interaction, coreIds: cores.map(core => core.id), completedAt: createdAt,
  };
  const profile = { ...state.profile, cabinet: [...state.profile.cabinet, ...cores.filter(core => !state.profile.cabinet.some(entry => entry.id === core.id))] };
  const records = stage.stageId === 'UNCLASSIFIED' ? profile.wildArchive : profile.canonArchive[stage.stageId];
  const existing = records.find(entry => entry.runIndex === run.runIndex && entry.completedAt === createdAt);
  if (existing) return { ...state, run: { ...run, ending: existing } };
  if (stage.stageId === 'UNCLASSIFIED') profile.wildArchive = [...profile.wildArchive, ending];
  else profile.canonArchive = { ...profile.canonArchive, [stage.stageId]: [...profile.canonArchive[stage.stageId], ending] };
  return { ...state, run: { ...run, ending }, profile };
}
