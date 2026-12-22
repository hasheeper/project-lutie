import type { RegexRule } from '../browser/preferences.ts';
import { validateChronicleProposal } from '../game/chronicle.ts';
import { BODY_CUES, activeExpression, BEAT_GLOWS, GUEST_SILHOUETTE_STATES, isSceneExitChoice, MAX_SCENE_CHOICES, THINK_MODES, type Beat } from '../game/providers.ts';
import { nodeWord, validName } from '../game/concept-graph.ts';
import type { WhisperReply } from '../game/whisper.ts';

export function cleanModelText(raw: string, rules: readonly RegexRule[]) {
  // Strip properly closed <think>...</think> blocks first so inline tag mentions
  // (e.g. `<planning>` or `<beat>`) inside thinking text never terminate the match early.
  let text = raw
    .replace(/<think\b[^>]*>[\s\S]*?<\/think\s*>/gi, '')
    .replace(
      /<think\b[^>]*>[\s\S]*?(?=<(?:planning|scene_plan|beat|lutie|scene_brief|scene_settle|season_settlement|tool|edge_text|review_word)\b|$)/gi,
      '',
    );
  const warnings: string[] = [];
  for (const rule of rules) {
    if (!rule.enabled || !rule.pattern) continue;
    try { text = text.replace(new RegExp(rule.pattern, 'gu'), rule.replacement); }
    catch { warnings.push('已跳过无效正则 · ' + (rule.name || rule.pattern)); }
  }
  return { text, warnings };
}

// Match complete strings first so punctuation inside a JSON string stays literal.
export function parseLooseJson(source: string): unknown {
  const unfenced = source.trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i, '$1');
  return JSON.parse(unfenced.replace(/"(?:\\.|[^"\\])*"|,(\s*[}\]])/g, (match, close) => close ?? match));
}

function member<T extends string>(values: readonly T[], value: unknown): T | undefined {
  return values.find(v => v === value);
}
export const WHISPER_GLOWS = BEAT_GLOWS;
function readGlow(value: unknown) {
  return value === 'gentle' ? 'soft' : member(BEAT_GLOWS, value);
}
export const WATERS = ['none', 'ripple', 'warm'] as const;

function parseTagAttrs(raw: string): Record<string, string> {
  return Object.fromEntries([...raw.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"'/]+))/g)]
    .map(a => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4]]));
}
function mergeCueJson(target: Record<string, string>, raw: string) {
  if (!raw.trim()) return;
  try {
    const data = parseLooseJson(raw);
    if (!isObject(data)) return;
    for (const [key, value] of Object.entries(data)) {
      const k = key.toLowerCase();
      if (typeof value === 'string') target[k] = value;
      else if (typeof value === 'boolean') target[k] = value ? 'true' : 'false';
    }
  } catch { /* A performance cue is optional. */ }
}

// Older writers emitted <cue> or put the performance directly on <beat>.
const cueTag = /<(lutie_cue|cue)(?=[\s/>])([^>]*?)(?:\/>|>([\s\S]*?)<\/\1\s*>)/gi;
function readCue(match: RegExpMatchArray) {
  const cue = parseTagAttrs(match[2]);
  if (match[3]) mergeCueJson(cue, match[3]);
  return cue;
}

export function normalizeBeat(attrs: Record<string, string>, text: string): Beat {
  const speaker = member(['inner', 'yuma', 'lutie', 'npc'] as const, attrs.speaker);
  if (!speaker || !text.trim()) throw new SyntaxError('幕缺少说话者或正文。');
  const rawName = (attrs.name ?? attrs.npc ?? '').trim();
  const name = speaker === 'npc' ? ([...(rawName || '来客')].slice(0, 24).join('')) : undefined;
  const silhouette = member(GUEST_SILHOUETTE_STATES, attrs.silhouette ?? attrs.guest);
  const body = member(BODY_CUES, attrs.body);
  const glow = readGlow(attrs.glow);
  const expression = activeExpression(attrs.expr ?? attrs.expression);
  const glass = attrs.glass ?? attrs.glasstouch;
  return { speaker, ...(name && { name }), ...(silhouette && { silhouette }), text: text.trim(),
    ...(expression && { expression }),
    ...(body && { body }), ...(glow && { glow }),
    ...(['true', 'false'].includes(attrs.pulse) && { pulse: attrs.pulse === 'true' }),
    ...(['true', 'false'].includes(glass) && { glassTouch: glass === 'true' }) };
}

export function parseWhisper(text: string): WhisperReply {
  const cueMatch = text.matchAll(cueTag).next().value;
  const openCount = [...text.matchAll(/<lutie\s*>/gi)].length;
  const closeCount = [...text.matchAll(/<\/lutie\s*>/gi)].length;
  const lutieBlocks = [...text.matchAll(/<lutie\s*>([\s\S]*?)<\/lutie\s*>/gi)]
    .map(m => m[1].trim())
    .filter(Boolean);
  if ((openCount || closeCount) && (openCount !== closeCount || !lutieBlocks.length)) {
    throw new SyntaxError('低语正文缺失或损坏。');
  }
  let body: string | undefined = lutieBlocks[0];
  let followUp: string | undefined = lutieBlocks[1];
  if (followUp && followUp === body) followUp = undefined;
  if (!body && cueMatch && !/<\/?lutie\b/i.test(text)) {
    const bare = text
      .replace(/<exp-think\b[^>]*>[\s\S]*?<\/exp-think\s*>/gi, '')
      .replace(cueTag, '')
      .trim();
    if (bare && !/[<>]/.test(bare)) body = bare;
  }
  const badTag = /<\/?(?:lutie|lutie_cue|cue|think|exp-think|beat)\b/i;
  if (!body || badTag.test(body) || (followUp && badTag.test(followUp))) throw new SyntaxError('低语正文缺失或损坏。');
  const cue = cueMatch ? readCue(cueMatch) : {};
  const movement = member(BODY_CUES, cue.body);
  const glow = readGlow(cue.glow);
  const expression = activeExpression(cue.expr ?? cue.expression);
  const glass = cue.glass ?? cue.glasstouch;
  return {
    text: body,
    ...(followUp ? { followUp } : {}),
    ...(expression && { expression }),
    ...(movement && { body: movement }),
    ...(glow && { glow }),
    water: member(WATERS, cue.water) ?? (glass === 'true' || cue.glow === 'pulse' ? 'ripple' : 'none'),
    glassTouch: glass === 'true',
  };
}

export function extractXmlBlocks(text: string, tag: string): string[] {
  if (!/^[a-z_]+$/i.test(tag)) throw new Error('无效的区块名');
  const open = new RegExp('<' + tag + '(?=[\\s>])[^>]*>', 'gi');
  const close = new RegExp('</' + tag + '\\s*>', 'gi');
  const block = new RegExp(open.source + '([\\s\\S]*?)' + close.source, 'gi');
  const matches = [...text.matchAll(block)];
  if (matches.length !== [...text.matchAll(open)].length || matches.length !== [...text.matchAll(close)].length)
    throw new SyntaxError(tag + ' 区块没有成对闭合');
  return matches.map(m => m[1].trim());
}
export function extractXmlBlock(text: string, tag: string): string {
  const values = extractXmlBlocks(text, tag);
  if (values.length !== 1 || !values[0]) throw new SyntaxError('需要一个非空 ' + tag);
  return values[0];
}
export function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function objectJson(text: string) {
  const value = parseLooseJson(text);
  if (!isObject(value)) throw new SyntaxError('需要对象');
  return value;
}
export function parseToolCalls(text: string) {
  return extractXmlBlocks(text, 'tool').map(block => {
    const tool = objectJson(block);
    if (typeof tool.name !== 'string' || !isObject(tool.args)) throw new SyntaxError('查图缺少名称或参数');
    return {name: tool.name, args: tool.args};
  });
}
function shortWord(text: string, tag: string) {
  const word = nodeWord(extractXmlBlock(text, tag));
  if (!validName(word) || /<\/?[a-z][^>]*>/i.test(word)) throw new SyntaxError('题词正文损坏');
  return word;
}
export const parseEdgeText = (text: string) => shortWord(text, 'edge_text');
export const parseReviewWord = (text: string) => shortWord(text, 'review_word');

export function parseSceneBrief(text: string) {
  const brief = objectJson(extractXmlBlock(text, 'scene_brief'));
  const focus = typeof brief.focus === 'string' ? brief.focus.trim() : '';
  const direction = typeof brief.direction === 'string' ? brief.direction.trim() : '';
  const tone = typeof brief.tone === 'string' ? brief.tone.trim() : '';
  const relatedStars = Array.isArray(brief.relatedStars)
    ? brief.relatedStars.filter((n): n is string => typeof n === 'string' && !!n.trim()).map(n => n.trim())
    : focus ? [focus] : [];
  if (!focus || !direction || !tone || !relatedStars.length)
    throw new SyntaxError('起手单缺少焦点、关联星、方向或基调');
  return { focus, relatedStars, direction, tone, ...(typeof brief.wildStyle==='string' && /^[ABCD]$/.test(brief.wildStyle) && {wildStyle:brief.wildStyle}) };
}
export function parseSceneSettle(text: string) {
  const result = objectJson(extractXmlBlock(text, 'scene_settle'));
  const item = result.newItem;
  if (item === undefined) return result;
  const fields = ['name','kind','sensory','originLabel','linkedStar'];
  const allowed = [...fields,'room','evidenceTurn','iconHint'];
  if (!isObject(item) || Object.keys(item).some(key => !allowed.includes(key)) ||
      fields.some(key => typeof item[key] !== 'string') || !Number.isSafeInteger(item.evidenceTurn) ||
      (item.room !== undefined && typeof item.room !== 'string') ||
      !['touch','light','taste','sound','ether'].includes(String(item.kind))) {
    throw new SyntaxError('newItem 需按信物提案格式提交单件物品');
  }
  return result;
}
export function parseEndingArchiveNote(text: string) {
  const { gmNote, runChronicle } = parseSceneSettle(text);
  if (typeof gmNote !== 'string' || !gmNote.trim()) throw new SyntaxError('缺少归档批注');
  const validated = runChronicle !== undefined ? validateChronicleProposal(runChronicle) : undefined;
  return { gmNote: gmNote.trim(), ...(validated && { runChronicle: validated }) };
}
export const parseSeasonSettlement = (text: string) => objectJson(extractXmlBlock(text, 'season_settlement'));

export function parseWriterTurn(text: string, opening = false, hosted = false, allowGlass = true, allowLutieSpeech = true, ritual = false) {
  const source = text
    .replace(/<planning\b[^>]*>[\s\S]*?<\/planning\s*>/gi, '')
    .replace(/<scene_plan\b[^>]*>[\s\S]*?<\/scene_plan\s*>/gi, '');
  if (/<\/?(?:planning|scene_plan)\b/i.test(source)) throw new SyntaxError('幕前场景规划标签未闭合');
  const bodies = extractXmlBlocks(source, 'beat');
  if (!bodies.length) throw new SyntaxError('缺少正文');
  const beats = [...source.matchAll(/<beat(?=[\s>])([^>]*)>/gi)].map((m, index) => {
    const attrs = parseTagAttrs(m[1]);
    const content = bodies[index].replace(/<exp-think\b[^>]*>[\s\S]*?<\/exp-think\s*>/gi, '');
    for (const match of content.matchAll(cueTag)) {
      const cue = readCue(match);
      // A performance cannot reassign speaker, NPC name or silhouette.
      for (const key of ['expr', 'expression', 'body', 'glow', 'pulse', 'glass', 'glasstouch']) {
        if (Object.hasOwn(cue, key)) attrs[key] = cue[key];
      }
    }
    const raw = content.replace(cueTag, '').trim();
    if (/<\/?(?:exp-think|planning|scene_plan|lutie_cue|cue)\b/i.test(raw)) throw new SyntaxError('幕内控制标签未闭合');
    const lineText = /<text\b/i.test(raw) ? extractXmlBlock(raw, 'text') : raw;
    if (/<\/?(?:exp-think|cue|text|beat|planning|scene_plan)\b/i.test(lineText)) throw new SyntaxError('幕正文含有未闭合的控制标签');
    if (!allowGlass) attrs.glass = 'false';
    return normalizeBeat(attrs, lineText);
  });
  if (!allowLutieSpeech && beats.some(b=>b.speaker==='lutie')) throw new SyntaxError('当前终局体裁露缇已无言语，禁止输出 speaker="lutie"');
  if (extractXmlBlocks(source, 'choices').length) {
    if (ritual && !opening) throw new SyntaxError('收束动作已选，必须直接落幕');
    if (extractXmlBlocks(source, 'snapshot').length || extractXmlBlocks(source, 'journal').length) throw new SyntaxError('续演与收尾同时出现');
    const data = parseLooseJson(extractXmlBlock(source, 'choices'));
    if (!Array.isArray(data) || !data.length) throw new SyntaxError('缺少可选回应');
    const choices = [];
    for (const c of data) {
      if (!ritual && hosted && c?.intent === 'close') continue;
      if (!isObject(c) || typeof c.label !== 'string' || !c.label.trim() || typeof c.hint !== 'string') throw new SyntaxError('选项缺少正文或提示');
      const tendency = member(['gentle','guide','bold'] as const, c.tendency);
      const think = member(THINK_MODES, c.think);
      const knot = member(['keep','release'] as const, c.knot);
      const choice = {label:c.label.trim(), hint:c.hint, ...(tendency && {tendency}), ...(think && {think}), ...(knot && {knot}), ...(c.intent==='close' && {intent:'close' as const})};
      if (!ritual && hosted && !knot && isSceneExitChoice(choice)) continue;
      choices.push(choice);
      if (ritual && choices.length===2) break;
      if (hosted && choices.length === MAX_SCENE_CHOICES) break;
    }
    if (!choices.length) throw new SyntaxError('缺少推进当前互动的选项');
    const suggestClose = hosted && extractXmlBlocks(source, 'suggest_close').some(value => value === 'true');
    return {kind:'continue' as const, beats:[...beats.slice(0,-1), {...beats.at(-1)!, choices}], ...(suggestClose && {suggestClose})};
  }
  if (opening) throw new SyntaxError('开场缺少选项');
  const snapshotQuote=allowLutieSpeech ? extractXmlBlock(source,'snapshot')
    : extractXmlBlocks(source,'snapshot')[0]?.trim() || [...beats].reverse().find(b=>b.speaker==='inner')?.text || beats.at(-1)!.text;
  return {kind:'close' as const, beats, settlement:null, snapshotQuote, journal:{entry:extractXmlBlock(source,'journal')}};
}
