import { compareId, liveStars, starMetrics } from './concept-graph.ts';
import type { CanonStage, EndingBeat, EndingIntent, EndingStageSheet, FinaleChoice, GameV3, StageId, StageSnapshot } from './core-types.ts';
import { EXPRESSIONS, BODY_CUES } from './providers.ts';
import { buildCore } from './profile-v3.ts';
import { EPS } from './spectrum.ts';

type Stage = { title: string; theme: string; lines: readonly [string, string, string, string, string, string] };
const stages: Readonly<Record<StageId, Stage>> = {
  STILL_WATER: {
    title: '静水归初', theme: 'still-water',
    lines: ['最后一股水纹绕过了空置的手记。', '她的伞缘随着水流缓慢开合。', '我把手贴回玻璃，她向那点暖意转去。', '……光。', '窗外的亮色一点点落到水底。', '我在这里坐了一会儿，听水回到原来的声音。'],
  },
  LETTING_GO: {
    title: '释怀与余响', theme: 'afterglow',
    lines: ['我把提箱放在桌边，搭扣轻得几乎没有声响。', '我翻开手记，念到那一页的时候停了下来。', '她在水里转了一圈，经过曾经贴过手掌的位置。', '……还在。这里。', '我让那一页敞着，直到纸面上只剩窗光。', '后来每次听到水声，我都会多站一会儿。'],
  },
  PRIVATE_GARDEN: {
    title: '箱庭私藏', theme: 'lamplight',
    lines: ['这一晚，客厅的灯留在她习惯的亮度。', '我把勺子搁在桌上，柄朝着她。', '帘子外的人来过，又从楼梯另一头走远了。', '……是回来的灯。', '我把私记留在她够得到的地方。', '这里仍有一盏灯，等着一双认路的手。'],
  },
  NORLENS: {
    title: '献给诺伦斯', theme: 'institute',
    lines: ['研究所的接应灯穿过雾，缓缓停在门外。', '交接单上，我把她的名字写在了样本编号之前。', '新水槽调到她习惯的温度，记录仪隔在另一间房。', '……你也，记得这里？', '我听见另一位研究员逐字读出她的名字。', '离开时，我把下一次来访写进了自己的手记。'],
  },
  FOG_SEA: {
    title: '放归迷雾海', theme: 'fog-sea',
    lines: ['浅滩浮着雾，水线比上次更靠近栈桥。', '我把提箱的口朝向潮水，松开搭扣。', '她在淡水与海水相遇的地方停了一停。', '……那边，也在动。', '水中有一小点亮色，随潮影走远。', '我站在岸上，把她最后停过的地方记了下来。'],
  },
  REVERSAL: {
    title: '逆转之刹那', theme: 'turning-tide',
    lines: ['清潮过后，暗处还有不止一粒光。', '我重新核对记录，把手放到能改变水流的阀门上。', '另一侧的玻璃亮起时，我等她看向我。', '……下一次，还在吗？', '阀针越过平常停住的地方，水面退了一寸。', '我把这次选择写在空页上，连同尚不能回答的事。'],
  },
  UNCLASSIFIED: {
    title: '未归档的余响', theme: 'wild-memory',
    lines: ['归档表翻到最后，仍找不到与她留下的词相合的一栏。', '我沿着手记回到它第一次被说出的地方。', '那一点光穿过旧页，在她面前停住。', '……这个。我记得。', '我把原来的标签揭了下来，留出一块空白。', '那片空白里，写的是她自己的词。'],
  },
};

const stageForIntent: Record<Exclude<EndingIntent, 'none'>, CanonStage> = {
  reverse: 'REVERSAL', institute: 'NORLENS', release: 'FOG_SEA', keep: 'PRIVATE_GARDEN', farewell: 'LETTING_GO',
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
  const disclosed = Object.values(run.institute.reports).includes('report');
  if (mature.length && disclosed) intents.push('institute');
  if (mature.some(entry => entry.node.id === 'freedom' || entry.node.id === 'identity') &&
    run.history.some(entry => entry.outing?.dest === 'shoal' && entry.outing.mode === 'carry')) intents.push('release');
  if (mature.some(entry => entry.node.id === 'home') && !disclosed) intents.push('keep');
  const candidates = awaitingEnding(state) ? minds.flatMap(({ node }) => {
    const core = buildCore(run, node.id, 0);
    return core ? [{ id: node.id, name: core.name, isWild: core.isWild, isMind: core.isMind }] : [];
  }) : [];
  return { intents: awaitingEnding(state) ? intents : [], candidates, ending: run.ending };
}

function selectedCores(state: GameV3, choice: FinaleChoice, at: number) {
  if (!awaitingEnding(state) || !Number.isFinite(at) || at < 0 || !Array.isArray(choice?.nodeIds) ||
      !finaleOptions(state).intents.includes(choice.intent) || choice.nodeIds.length > 3 ||
      new Set(choice.nodeIds).size !== choice.nodeIds.length) return null;
  const cores = choice.nodeIds.map(id => buildCore(state.run, id, at));
  if (cores.some(core => !core)) return null;
  const valid = cores.filter(core => core !== null);
  if (!valid.length || (valid.length === 1 && valid[0].isMind) ||
    (valid.length >= 2 && valid.every(core => !core.isMind))) return valid;
  return null;
}

function snapshotCards({ run }: GameV3, nodeId: string | undefined, stage: Stage): EndingStageSheet['keySnapshots'] {
  const related = run.snapshots.slice().reverse().find(entry => entry.nodeId === nodeId);
  const ranked = [run.snapshots[0], related, run.snapshots.at(-1), ...run.snapshots];
  const selected = [...new Map(ranked.filter(entry => entry !== undefined).map(entry => [entry.id, entry])).values()]
    .slice(0, 3).sort((a, b) => a.slice - b.slice);
  const cards: StageSnapshot[] = selected.map(entry => ({ quote: entry.quote, source: 'observation', memoryId: entry.id, ...(entry.location && { location: entry.location }) }));
  while (cards.length < 3) cards.push({ quote: stage.lines[cards.length], source: 'fallback' });
  return [cards[0], cards[1], cards[2]];
}

function routeEnding(state: GameV3, choice: FinaleChoice): EndingStageSheet {
  const minds = survivingMinds(state);
  const fruit = minds.filter(entry => entry.mature);
  const wild = minds.filter(entry => entry.node.role === 'dynamic' && entry.isMind);
  const anchored = wild.filter(entry => choice.nodeIds.includes(entry.node.id));
  const anchoredWild = anchored.length > 0 && anchored.length === choice.nodeIds.length;
  let stageId: StageId = choice.intent === 'none'
    ? fruit.length || state.run.caseRecalled ? 'LETTING_GO' : 'STILL_WATER'
    : stageForIntent[choice.intent];
  let subtitle = wild[0]?.node ?? fruit[0]?.node;
  const activeCanon = choice.intent === 'reverse' || choice.intent === 'institute' || choice.intent === 'release' || choice.intent === 'keep';
  if (!activeCanon && wild.length && (!fruit.length || wild[0].reinforcement + EPS >= 1.3 * fruit[0].reinforcement || anchoredWild)) {
    stageId = 'UNCLASSIFIED';
    subtitle = (anchoredWild ? anchored[0] : wild[0]).node;
  }
  const stage = stages[stageId];
  return {
    stageId, isWild: stageId === 'UNCLASSIFIED', title: stage.title,
    subtitleNode: subtitle ? { id: subtitle.id, name: subtitle.name } : null,
    visualTheme: stage.theme, toneGuardrail: '保留露缇的选择与感官经验，让告别、照护及干预各自承担情感重量。',
    keySnapshots: snapshotCards(state, subtitle?.id, stage),
    fallbackBeats: stage.lines.map((text, index) => ({ text, speaker: index === 3 ? 'lutie' : 'inner', expression: 'calm' })),
  };
}

export function previewEnding(state: GameV3, choice: FinaleChoice): EndingStageSheet | null {
  return selectedCores(state, choice, 0) ? routeEnding(state, choice) : null;
}

export function validEndingBeats(beats: unknown): beats is readonly EndingBeat[] {
  return Array.isArray(beats) && beats.length >= 6 && beats.length <= 8 && beats.every(beat =>
    beat && typeof beat.text === 'string' && !!beat.text.trim() && ['inner', 'yuma', 'lutie'].includes(beat.speaker) &&
    EXPRESSIONS.includes(beat.expression) && (beat.body === undefined || BODY_CUES.includes(beat.body)) &&
    (beat.glow === undefined || typeof beat.glow === 'string') &&
    (beat.pulse === undefined || typeof beat.pulse === 'boolean') &&
    (beat.glassTouch === undefined || typeof beat.glassTouch === 'boolean' ||
      (beat.glassTouch && typeof beat.glassTouch.active === 'boolean' &&
        (beat.glassTouch.press === undefined || Number.isFinite(beat.glassTouch.press)))) &&
    beat.choices === undefined
  );
}

export function finalizeRun(state: GameV3, choice: FinaleChoice, createdAt: number,
  renderedBeats?: readonly EndingBeat[]): GameV3 {
  const cores = selectedCores(state, choice, createdAt);
  if (!cores || (renderedBeats !== undefined && !validEndingBeats(renderedBeats))) return state;
  const { run } = state;
  const stage = routeEnding(state, choice);
  const ending = {
    runIndex: run.runIndex, stage, beats: renderedBeats ? structuredClone(renderedBeats) : stage.fallbackBeats,
    coreIds: cores.map(core => core.id), completedAt: createdAt,
  };
  const profile = { ...state.profile, cabinet: [...state.profile.cabinet, ...cores.filter(core => !state.profile.cabinet.some(entry => entry.id === core.id))] };
  if (stage.stageId === 'UNCLASSIFIED') profile.wildArchive = [...profile.wildArchive, ending];
  else profile.canonArchive = { ...profile.canonArchive, [stage.stageId]: [...profile.canonArchive[stage.stageId], ending] };
  return { ...state, run: { ...run, ending }, profile };
}
