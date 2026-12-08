import type { Config, RegexRule, Role } from '../browser/preferences.ts';
import { BODY_CUES, EXPRESSIONS, type Beat } from '../game/providers.ts';
import { validName } from '../game/concept-graph.ts';
import type { WhisperReply } from '../game/whisper.ts';
import { LlmError, requestModel, type CallTrace, type DiagnosticRecord } from './providers.ts';

export function cleanModelText(raw: string, rules: readonly RegexRule[]) {
  let text = raw.replace(/<think\b[^>]*>[\s\S]*?(?:<\/think\s*>|$)/gi, '');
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
export const WHISPER_GLOWS = ['steady', 'pulse', 'flicker'] as const;
export const WATERS = ['none', 'ripple', 'warm'] as const;
const beatGlows = [...WHISPER_GLOWS, 'soft', 'warm', 'bright'];

export function normalizeBeat(attrs: Record<string, string>, text: string): Beat {
  const speaker = member(['inner', 'yuma', 'lutie'] as const, attrs.speaker);
  if (!speaker || !text.trim()) throw new SyntaxError('幕缺少说话者或正文。');
  const body = member(BODY_CUES, attrs.body), glow = member(beatGlows, attrs.glow);
  return { speaker, text: text.trim(), expression: member(EXPRESSIONS, attrs.expr) ?? 'calm',
    ...(body && { body }), ...(glow && { glow }),
    ...(['true', 'false'].includes(attrs.glass) && { glassTouch: attrs.glass === 'true' }) };
}

export function parseWhisper(text: string): WhisperReply {
  const body = /<lutie\s*>([\s\S]*?)<\/lutie\s*>/i.exec(text)?.[1].trim();
  if (!body || /<\/?(?:lutie|cue|think|beat)\b/i.test(body)) throw new SyntaxError('低语正文缺失或损坏。');
  const block = /<cue\s*>([\s\S]*?)<\/cue\s*>/i.exec(text);
  let cue: Record<string, unknown> = {};
  if (block) {
    try {
      const data = parseLooseJson(block[1]);
      if (data && typeof data === 'object' && !Array.isArray(data)) cue = data as typeof cue;
    } catch { /* A performance cue is optional. */ }
  }
  const movement = member(BODY_CUES, cue.body);
  return { text: body, expression: member(EXPRESSIONS, cue.expr) ?? 'calm', ...(movement && { body: movement }),
    glow: member(WHISPER_GLOWS, cue.glow) ?? 'steady', water: member(WATERS, cue.water) ?? 'none', glassTouch: cue.glass === true };
}

export async function runWithFormatRepair<T>(config: Config, initial: CallTrace, parse: (text: string) => T,
    format: string, signal?: AbortSignal) {
  const diagnostic: DiagnosticRecord = { initial, repairTrace: [] };
  const repairRole: Role = config.slots.fast.providerId ? 'fast' : initial.role;
  let call = initial;
  for (;;) {
    signal?.throwIfAborted();
    const { text, warnings } = cleanModelText(call.raw, config.regexRules);
    call.cleaned = text;
    call.warnings = warnings;
    try { return { value: parse(text), diagnostic }; }
    catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
      call.failure = e.message;
      if (diagnostic.repairTrace.length === 2) {
        const error = new LlmError('parse', e.message, call);
        error.diagnostic = diagnostic;
        throw error;
      }
    }
    try {
      call = await requestModel(config, repairRole, {
        system: '仅修复所给文本的输出格式，保留原文内容与语言。输出约定：' + format,
        user: initial.cleaned ?? text,
      }, signal);
      diagnostic.repairTrace.push(call);
    } catch (error) {
      if (error instanceof LlmError) {
        diagnostic.repairTrace.push(error.diagnostic.initial);
        error.diagnostic = diagnostic;
      }
      throw error;
    }
  }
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
  const word = extractXmlBlock(text, tag);
  if (!validName(word) || /<\/?[a-z][^>]*>/i.test(word)) throw new SyntaxError('题词正文损坏');
  return word;
}
export const parseEdgeText = (text: string) => shortWord(text, 'edge_text');
export const parseReviewWord = (text: string) => shortWord(text, 'review_word');

export function parseSceneBrief(text: string) {
  const brief = objectJson(extractXmlBlock(text, 'scene_brief'));
  if (!['focus','direction','tone'].every(k => typeof brief[k] === 'string' && (brief[k] as string).trim()) ||
      !Array.isArray(brief.relatedStars) || !brief.relatedStars.every(n => typeof n === 'string'))
    throw new SyntaxError('起手单缺少焦点、关联星、方向或基调');
  return brief as {focus:string; relatedStars:string[]; direction:string; tone:string};
}
export const parseSceneSettle = (text: string) => objectJson(extractXmlBlock(text, 'scene_settle'));
export function parseEndingArchiveNote(text: string) {
  const { gmNote } = parseSceneSettle(text);
  if (typeof gmNote !== 'string' || !gmNote.trim()) throw new SyntaxError('缺少归档批注');
  return { gmNote: gmNote.trim() };
}
export const parseSeasonSettlement = (text: string) => objectJson(extractXmlBlock(text, 'season_settlement'));

export function parseWriterTurn(text: string, opening = false) {
  const bodies = extractXmlBlocks(text, 'beat');
  if (!bodies.length) throw new SyntaxError('缺少正文');
  const beats = [...text.matchAll(/<beat(?=[\s>])([^>]*)>/gi)].map((m, index) => {
    const attrs = Object.fromEntries([...m[1].matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/g)]
      .map(a => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4]]));
    return normalizeBeat(attrs, bodies[index]);
  });
  if (extractXmlBlocks(text, 'choices').length) {
    if (extractXmlBlocks(text, 'snapshot').length || extractXmlBlocks(text, 'journal').length) throw new SyntaxError('续演与收尾同时出现');
    const data = parseLooseJson(extractXmlBlock(text, 'choices'));
    if (!Array.isArray(data) || !data.length) throw new SyntaxError('缺少可选回应');
    const choices = data.map(c => {
      if (!isObject(c) || typeof c.label !== 'string' || !c.label.trim() || typeof c.hint !== 'string') throw new SyntaxError('选项缺少正文或提示');
      const tendency = member(['gentle','guide','bold'] as const, c.tendency);
      return {label:c.label.trim(), hint:c.hint, ...(tendency && {tendency})};
    });
    return {kind:'continue' as const, beats:[...beats.slice(0,-1), {...beats.at(-1)!, choices}]};
  }
  if (opening) throw new SyntaxError('开场缺少选项');
  return {kind:'close' as const, beats, settlement:null, snapshotQuote:extractXmlBlock(text,'snapshot'), journal:{entry:extractXmlBlock(text,'journal')}};
}
