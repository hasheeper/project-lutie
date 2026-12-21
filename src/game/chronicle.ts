import { activeStar, currentName, liveStars } from './concept-graph.ts';
import type {
  EndingArchiveView,
  EndingRecord,
  EndingStageSheet,
  GameV3,
  Profile,
  RunChronicle,
  RunChronicleEntry,
  RunChronicleProposal,
  RunV3,
} from './core-types.ts';
import { DESTINATIONS } from './outings.ts';
import { cycleOfV3 } from './season-v3.ts';
import { isRoom, ROOM_NAMES } from './state.ts';

export function personaLabelOf(run: Pick<RunV3, 'persona'>): string {
  if (run.persona.archetype === 'candid') return '清澈直言';
  if (run.persona.archetype === 'clingy') return '黏近依赖';
  return '均衡沉静';
}

export function endingRecordId(record: Pick<EndingRecord, 'runIndex' | 'completedAt' | 'stage'>): string {
  return `ending-${record.runIndex}-${record.stage.stageId}-${record.completedAt}`;
}

export function allEndingRecords(profile: Profile): EndingRecord[] {
  const all = [
    ...Object.values(profile.canonArchive).flat(),
    ...profile.wildArchive,
  ];
  return all.sort(
    (a, b) =>
      a.runIndex - b.runIndex ||
      a.completedAt - b.completedAt ||
      (a.stage.stageId < b.stage.stageId ? -1 : a.stage.stageId > b.stage.stageId ? 1 : 0),
  );
}

export function findEndingRecord(profile: Profile, id: string): EndingRecord | undefined {
  return allEndingRecords(profile).find(rec => endingRecordId(rec) === id);
}

export function summarizeEndingRecord(record: EndingRecord): EndingArchiveView {
  const { stage, runChronicle } = record;
  const thumbLocation = stage.location ?? stage.keySnapshots.find(c => c.location)?.location;
  return {
    id: endingRecordId(record),
    replaySummary: true,
    runIndex: record.runIndex,
    completedAt: record.completedAt,
    coreIds: record.coreIds,
    ...(record.snapshotQuote && { snapshotQuote: record.snapshotQuote }),
    ...(record.gmNote && { gmNote: record.gmNote }),
    ...(runChronicle && {
      runChronicle: {
        runIndex: runChronicle.runIndex,
        endingTitle: runChronicle.endingTitle,
        personaLabel: runChronicle.personaLabel,
        headline: runChronicle.headline,
        entries: [],
      },
    }),
    stage: {
      stageId: stage.stageId,
      isWild: stage.isWild,
      title: stage.title,
      subtitleNode: stage.subtitleNode,
      visualTheme: stage.visualTheme,
      toneGuardrail: '',
      ...(stage.caption && { caption: stage.caption }),
      ...(thumbLocation && { location: thumbLocation }),
      ...(stage.wildStyle && { wildStyle: stage.wildStyle }),
      ...(stage.endingGenre && { endingGenre: stage.endingGenre }),
      ...(stage.allowLutieSpeech !== undefined && { allowLutieSpeech: stage.allowLutieSpeech }),
      ...(stage.tier !== undefined && { tier: stage.tier }),
      keySnapshots: [],
      fallbackBeats: [],
    },
    beats: [],
  };
}

const cleanLine = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed) return undefined;
  return [...trimmed].slice(0, max).join('');
};

export function validateChronicleProposal(raw: unknown): RunChronicleProposal | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const headline = cleanLine(obj.headline, 140);
  if (!headline || !Array.isArray(obj.entries)) return undefined;
  const entries: RunChronicleEntry[] = [];
  for (const item of obj.entries) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const story = cleanLine(row.story, 260);
    if (!story) continue;
    const keywords = Array.isArray(row.keywords)
      ? [...new Set(row.keywords.map(k => cleanLine(k, 16)).filter((k): k is string => !!k))].slice(0, 5)
      : [];
    if (!keywords.length) continue;
    entries.push({ index: entries.length + 1, keywords, story });
    if (entries.length >= 12) break;
  }
  return { headline, entries };
}

export function validRunChronicle(value: unknown, expectedRunIndex?: number): value is RunChronicle {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Record<string, unknown>;
  if (
    !Number.isInteger(c.runIndex) || (c.runIndex as number) < 1 ||
    (expectedRunIndex !== undefined && c.runIndex !== expectedRunIndex) ||
    typeof c.endingTitle !== 'string' || !c.endingTitle.trim() ||
    typeof c.personaLabel !== 'string' || !c.personaLabel.trim() ||
    typeof c.headline !== 'string' || !c.headline.trim() ||
    !Array.isArray(c.entries) || c.entries.length > 12
  ) return false;
  return c.entries.every((entry, idx) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    const row = entry as Record<string, unknown>;
    return (
      row.index === idx + 1 &&
      typeof row.story === 'string' && !!row.story.trim() &&
      Array.isArray(row.keywords) && row.keywords.length >= 1 && row.keywords.length <= 5 &&
      row.keywords.every(k => typeof k === 'string' && !!k.trim())
    );
  });
}

export function validChronicleProposal(value: unknown): value is RunChronicleProposal {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Record<string, unknown>;
  if (typeof c.headline !== 'string' || !c.headline.trim() || !Array.isArray(c.entries) || c.entries.length > 12) return false;
  return c.entries.every(entry => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    const row = entry as Record<string, unknown>;
    return (
      Number.isInteger(row.index) && (row.index as number) >= 1 &&
      typeof row.story === 'string' && !!row.story.trim() &&
      Array.isArray(row.keywords) && row.keywords.length >= 1 && row.keywords.length <= 5 &&
      row.keywords.every(k => typeof k === 'string' && !!k.trim())
    );
  });
}

// Grounded fallback built strictly from real observations, recognized items, and archived notes.
// Never pulls template fallback beats, unfulfilled character wishes, or invented quotes.
export function fallbackChronicle(
  run: RunV3,
  stage: EndingStageSheet,
  gmNote?: string,
  snapshotQuote?: string,
): RunChronicle {
  const personaLabel = personaLabelOf(run);
  const endingTitle = stage.title;
  const headline = gmNote?.trim()
    ? `第 ${run.runIndex} 次观察（${personaLabel} · 《${endingTitle}》）：${cleanLine(gmNote, 96)}`
    : `第 ${run.runIndex} 次观察 · ${personaLabel} · 落幕于《${endingTitle}》`;
  const entries: RunChronicleEntry[] = [];
  const push = (keywords: string[], story: string) => {
    const kw = [...new Set(keywords.map(k => cleanLine(k, 16)).filter((k): k is string => !!k))].slice(0, 4);
    const body = cleanLine(story, 220);
    if (kw.length && body) entries.push({ index: entries.length + 1, keywords: kw, story: body });
  };
  const realSnapshots = run.snapshots.filter(s => s.quote && s.quote.trim());
  const picks = [
    realSnapshots[0],
    realSnapshots.length > 2 ? realSnapshots[Math.floor(realSnapshots.length / 2)] : undefined,
    realSnapshots.length > 1 ? realSnapshots.at(-1) : undefined,
  ].filter((m, i, arr): m is NonNullable<typeof m> => !!m && arr.findIndex(x => x?.id === m.id) === i);
  for (const snap of picks) {
    const place = snap.outing
      ? DESTINATIONS[snap.outing.dest]
      : isRoom(snap.room)
        ? ROOM_NAMES[snap.room]
        : '观察窗';
    const star = run.web.nodes[snap.nodeId];
    const kw = [star ? currentName(star.name) : place, `第${cycleOfV3(snap.slice)}年`];
    push(kw, `第 ${cycleOfV3(snap.slice)} 年在${place}留下的实录：「${snap.quote.trim()}」`);
  }
  const recognizedItems = run.items.filter(
    item => item.source === 'scene' || run.recognitions?.some(r => r.itemId === item.id),
  );
  if (recognizedItems.length) {
    const names = recognizedItems.slice(0, 4).map(i => i.name);
    push(names.slice(0, 3), `这一世她亲手认下或留存的物件有：${names.join('、')}。`);
  }
  if (snapshotQuote && snapshotQuote.trim() && !picks.some(p => p.quote === snapshotQuote.trim())) {
    push([endingTitle, '尾声'], `终局实录：「${snapshotQuote.trim()}」`);
  }
  return {
    runIndex: run.runIndex,
    endingTitle,
    personaLabel,
    headline,
    entries,
  };
}

export function buildRunChronicle(
  run: RunV3,
  stage: EndingStageSheet,
  proposal?: RunChronicleProposal,
  gmNote?: string,
  snapshotQuote?: string,
): RunChronicle {
  const valid = validateChronicleProposal(proposal);
  if (valid) {
    return {
      runIndex: run.runIndex,
      endingTitle: stage.title,
      personaLabel: personaLabelOf(run),
      headline: valid.headline,
      entries: valid.entries,
    };
  }
  return fallbackChronicle(run, stage, gmNote, snapshotQuote);
}

// Read-only chronicle view for legacy archived endings that predate RunChronicle.
export function chronicleOfRecord(record: EndingRecord): RunChronicle {
  if (record.runChronicle) return record.runChronicle;
  const entries: RunChronicleEntry[] = [];
  const realCards = record.stage.keySnapshots.filter(s => s.source === 'observation' && s.quote.trim());
  for (const card of realCards) {
    entries.push({
      index: entries.length + 1,
      keywords: [record.stage.title, '留影'],
      story: `「${card.quote.trim()}」`,
    });
  }
  if (record.snapshotQuote && record.snapshotQuote.trim() && !realCards.some(c => c.quote === record.snapshotQuote)) {
    entries.push({
      index: entries.length + 1,
      keywords: [record.stage.title, '尾声'],
      story: `「${record.snapshotQuote.trim()}」`,
    });
  }
  const headline = record.gmNote?.trim()
    ? `第 ${record.runIndex} 次观察（《${record.stage.title}》）：${cleanLine(record.gmNote, 96)}`
    : `第 ${record.runIndex} 次观察 · 落幕于《${record.stage.title}》`;
  return {
    runIndex: record.runIndex,
    endingTitle: record.stage.title,
    personaLabel: '历史归档',
    headline,
    entries,
  };
}

function selectChronicleSnapshots(run: RunV3, focusStage: EndingStageSheet | undefined, limit: number) {
  const real = run.snapshots.filter(s => s.quote?.trim());
  if (real.length <= limit) return real;
  const sealedIds = run.turn?.finale?.choice.nodeIds ?? run.pendingEnding?.choice.nodeIds ?? [];
  const focusIds = new Set<string>([
    ...(focusStage?.subtitleNode?.id ? [focusStage.subtitleNode.id] : []),
    ...sealedIds,
  ]);
  const focusName = focusStage?.subtitleNode?.name ? currentName(focusStage.subtitleNode.name) : '';
  const picked = new Map<string, RunV3['snapshots'][number]>();
  const add = (snap: RunV3['snapshots'][number] | undefined) => {
    if (snap && !picked.has(snap.id) && picked.size < limit) picked.set(snap.id, snap);
  };
  const focusMatches = real.filter(s =>
    focusIds.has(s.nodeId) ||
    (focusName && (s.quote.includes(focusName) || s.anchorKeys.some(k => k.includes(focusName)))),
  );
  const focusBudget = Math.min(focusMatches.length, Math.max(3, Math.floor(limit * 0.4)));
  if (focusMatches.length <= focusBudget) {
    for (const snap of focusMatches) add(snap);
  } else {
    const headCount = Math.ceil(focusBudget / 2);
    const tailCount = focusBudget - headCount;
    for (const snap of focusMatches.slice(0, headCount)) add(snap);
    for (const snap of focusMatches.slice(-tailCount)) add(snap);
  }
  const earlyBudget = limit >= 12 ? 4 : 2;
  for (const snap of real.slice(0, earlyBudget)) add(snap);
  const lateBudget = limit >= 12 ? 10 : 2;
  for (const snap of real.slice(-lateBudget)) add(snap);
  if (picked.size < limit) {
    const remaining = real.filter(s => !picked.has(s.id));
    const slots = limit - picked.size;
    for (let i = 0; i < slots && i < remaining.length; i++) {
      const idx = Math.floor(((i + 0.5) * remaining.length) / slots);
      add(remaining[idx]);
    }
  }
  return [...picked.values()].sort((a, b) => a.slice - b.slice);
}

function describeStarOrigin(run: RunV3, coreId: string | undefined): string | undefined {
  if (!coreId) return undefined;
  const node = run.web.nodes[coreId];
  if (!node) return undefined;
  const parents = (node.parentIds ?? [])
    .map(id => run.web.nodes[id])
    .filter(Boolean)
    .map(n => currentName(n.name));
  const sats = Object.values(run.web.satellites).filter(
    s => s.attachment.kind === 'star' && s.attachment.starId === node.id,
  );
  const liveSats = sats.filter(s => s.status === 'attached').map(s => s.name);
  const fadedSats = sats.filter(s => s.status === 'lost').map(s => s.name);
  const parts = [`第 ${cycleOfV3(node.bornSlice)} 年生出`];
  if (parents.length) parts.push(`亲星：${parents.join('、')}`);
  if (liveSats.length) parts.push(`现存伴星：${liveSats.slice(0, 5).join('、')}`);
  if (fadedSats.length) parts.push(`曾有旧伴星（已随潮退淡）：${fadedSats.slice(0, 5).join('、')}`);
  if (node.yumaNote?.trim()) parts.push(`Yuma 批注：${node.yumaNote.trim()}`);
  return `「${currentName(node.name)}」（${parts.join('；')}）`;
}

function describeFocusStar(run: RunV3, focusStage?: EndingStageSheet): string | undefined {
  const sealedIds = run.turn?.finale?.choice.nodeIds ?? run.pendingEnding?.choice.nodeIds ?? [];
  return describeStarOrigin(run, focusStage?.subtitleNode?.id ?? sealedIds[0]);
}

// Compact Yuma-side factual grounding for 1-2 focused learned stars across all cycles (C2-C8).
// Supplies each star's concise origin (yumaNote or 1 key quote) + matching promise status so
// Writer never guesses from naked satellite labels and never receives a menu-reciting dump.
export function compileStarGroundTruth(run: RunV3, candidateIds: readonly string[]) {
  const notes: string[] = [];
  const seenIds = new Set<string>();
  const pickedNames: string[] = [];
  for (const id of candidateIds) {
    if (seenIds.has(id) || notes.length >= 2) continue;
    const node = run.web.nodes[id];
    if (!node || node.isInstinctBase) continue;
    const name = currentName(node.name);
    const bornYear = cycleOfV3(node.bornSlice);
    const yumaNote = node.yumaNote?.trim();
    if (yumaNote) {
      notes.push(`「${name}」（第 ${bornYear} 年）：${yumaNote}`);
      seenIds.add(id);
      pickedNames.push(name);
      continue;
    }
    const snap = run.snapshots.find(s => s.quote?.trim() && (s.nodeId === id || s.anchorKeys.includes(name)));
    if (snap) {
      const place = snap.outing ? DESTINATIONS[snap.outing.dest] : isRoom(snap.room) ? ROOM_NAMES[snap.room] : '观察窗';
      notes.push(`「${name}」（第 ${cycleOfV3(snap.slice)} 年 · ${place}）：「${snap.quote.trim()}」`);
      seenIds.add(id);
      pickedNames.push(name);
    }
  }
  const statusLabels: Record<string, string> = {
    open: '尚未实现',
    echoed: '曾再提过、尚未实现',
    fulfilled: '已兑现',
  };
  const promises = pickedNames.length
    ? (run.promises ?? [])
        .filter(p => (p.kind === 'promise' || p.status === 'fulfilled' || p.status === 'echoed') &&
          pickedNames.some(name => p.summary.includes(name) || p.keywords.some(k => name.includes(k) || k.includes(name))))
        .slice(-2)
        .map(p => `${p.kind === 'promise' ? '约定' : '心愿'}（${statusLabels[p.status] ?? p.status}）：${p.summary}`)
    : [];
  if (!notes.length && !promises.length) return undefined;
  return {
    ...(notes.length && { 来历: notes }),
    ...(promises.length && { 约定: promises }),
  };
}

export function compileEndingNotebook(run: RunV3, stage: EndingStageSheet) {
  const coreOrigin = describeFocusStar(run, stage);
  const pages = selectChronicleSnapshots(run, stage, 6).map(s => {
    const place = s.outing ? DESTINATIONS[s.outing.dest] : isRoom(s.room) ? ROOM_NAMES[s.room] : '观察窗';
    const star = run.web.nodes[s.nodeId] ? currentName(run.web.nodes[s.nodeId].name) : s.nodeId;
    return `第 ${cycleOfV3(s.slice)} 年 · ${place}（星：${star}）：「${s.quote.trim()}」`;
  });
  const statusLabels: Record<string, string> = { open: '仍记着', echoed: '曾呼应', fulfilled: '已兑现' };
  const promises = (run.promises ?? [])
    .filter(p => p.kind === 'promise' || p.status === 'fulfilled' || p.status === 'echoed')
    .slice(-4)
    .map(p => `${p.kind === 'promise' ? '玩家约定' : '心愿'}（${statusLabels[p.status] ?? p.status}）：${p.summary}`);
  const items = run.items
    .filter(item => item.source === 'scene' || run.recognitions?.some(r => r.itemId === item.id))
    .slice(0, 6)
    .map(item => {
      const origin = item.originLabel || (item.dest ? DESTINATIONS[item.dest] : '舱内留念');
      const year = item.slice !== undefined ? ` · 第 ${cycleOfV3(item.slice)} 年` : '';
      return `${item.name}（${origin}${year}）`;
    });
  if (!coreOrigin && !pages.length && !promises.length && !items.length) return undefined;
  return {
    ...(coreOrigin && { 核心星来历: coreOrigin }),
    ...(pages.length && { 历年旧页: pages }),
    ...(promises.length && { 约定实录: promises }),
    ...(items.length && { 留存旧物: items }),
  };
}

export function compileRunFactSummary(state: GameV3, focusStage?: EndingStageSheet) {
  const { run } = state;
  const snapshots = selectChronicleSnapshots(run, focusStage, 20)
    .map(s => ({
      切面: s.slice,
      年: cycleOfV3(s.slice),
      地点: s.outing ? DESTINATIONS[s.outing.dest] : isRoom(s.room) ? ROOM_NAMES[s.room] : '观察窗',
      星: run.web.nodes[s.nodeId] ? currentName(run.web.nodes[s.nodeId].name) : s.nodeId,
      原句: s.quote,
    }));
  const items = run.items
    .filter(item => item.source === 'scene' || run.recognitions?.some(r => r.itemId === item.id))
    .map(item => ({
      名称: item.name,
      来源: item.originLabel || (item.dest ? DESTINATIONS[item.dest] : '舱内留念'),
      切面: item.slice,
    }));
  const promises = (run.promises ?? [])
    .filter(p => p.kind === 'promise' || p.status === 'fulfilled' || p.status === 'echoed')
    .map(p => ({
      类型: p.kind === 'promise' ? '玩家约定' : p.status === 'fulfilled' ? '已实现心愿' : '呼应过的念想',
      状态: p.status,
      摘要: p.summary,
      ...(p.keywords.length && { 关键词: p.keywords }),
    }));
  const survivingStars = liveStars(run.web)
    .filter(n => !n.isInstinctBase)
    .map(n => currentName(n.name));
  const anchored = (run.waningAnchors ?? [])
    .map(a => run.web.nodes[a.nodeId])
    .filter(Boolean)
    .map(n => currentName(n.name));
  const released = (run.knots ?? [])
    .filter(k => k.outcome === 'release')
    .map(k => run.web.nodes[k.nodeId])
    .filter(Boolean)
    .map(n => currentName(n.name));
  const finaleDecisions = (run.turn?.decisions ?? []).map(d => d.label);
  const sealedIds = run.turn?.finale?.choice.nodeIds ?? run.pendingEnding?.choice.nodeIds ?? [];
  const coreOrigin = describeFocusStar(run, focusStage);
  return {
    周目: run.runIndex,
    气质: personaLabelOf(run),
    ...(coreOrigin && { 核心星来历: coreOrigin }),
    幸存后天星: survivingStars,
    退潮立锚: anchored,
    主动释怀: released,
    已封存晶核数: sealedIds.length,
    已识或留存信物: items,
    约定与兑现: promises,
    尾声玩家选择: finaleDecisions,
    本局实录留影: snapshots,
  };
}

export type ProfileLineage = Readonly<{
  周目: number;
  历世结局: readonly Readonly<{
    runIndex: number;
    id: string;
    标题: string;
    阶段: string;
    未归档?: true;
    总纲: string;
    封存晶核数: number;
  }>[];
  上一世纪事?: RunChronicle;
  更早卷宗路径: readonly string[];
}>;

// Shared gm_only projection for compileDirectorContext, projectAnchor, and State VFS.
export function compileLineage(run: RunV3, profile?: Profile): ProfileLineage | undefined {
  const records = profile ? allEndingRecords(profile) : [];
  if (run.runIndex <= 1 && !records.length) return undefined;
  const past = records.filter(r => r.runIndex < run.runIndex || (run.runIndex === 1 && !run.ending));
  const index = past.map(rec => {
    const ch = chronicleOfRecord(rec);
    return {
      runIndex: rec.runIndex,
      id: endingRecordId(rec),
      标题: rec.stage.title,
      阶段: rec.stage.stageId,
      ...(rec.stage.isWild && { 未归档: true as const }),
      总纲: ch.headline,
      封存晶核数: rec.coreIds.length,
    };
  });
  const latest = past.at(-1);
  const earlierPaths = [...new Set(past.filter(r => r !== latest).map(r => `/profile/chronicles/${r.runIndex}`))];
  return {
    周目: run.runIndex,
    历世结局: index,
    ...(latest && { 上一世纪事: chronicleOfRecord(latest) }),
    更早卷宗路径: earlierPaths,
  };
}

export function activeRunKeywords(run: RunV3): Set<string> {
  const active = new Set<string>();
  for (const node of Object.values(run.web.nodes)) {
    if (activeStar(node)) {
      active.add(node.name);
      active.add(currentName(node.name));
    }
  }
  return active;
}
