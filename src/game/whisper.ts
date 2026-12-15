import { NODES } from './catalog.ts';
import type { Beat } from './providers.ts';
import type { HydBand, PressBand } from './readings.ts';

export interface WhisperStar {
  readonly id: string;
  readonly name: string;
}
export interface WhisperContext {
  readonly cycle: number;
  readonly hydBand: HydBand;
  readonly pressBand: PressBand;
  readonly litNodes: readonly string[];
  readonly extinguishedNodes: readonly string[];
  readonly liveStars?: readonly WhisperStar[];
  readonly extinguishedStars?: readonly WhisperStar[];
  readonly recent: readonly string[];
}
export interface WhisperReply {
  text: string;
  followUp?: string;
  expression: Beat['expression'];
  body?: Beat['body'];
  glassTouch?: boolean;
  glow?: 'pulse' | 'steady' | 'flicker';
  water?: 'ripple' | 'warm' | 'none';
}
export interface WhisperProvider {
  reply(input: string, ctx: WhisperContext, signal?: AbortSignal): Promise<WhisperReply>;
}

interface Word {
  id: string;
  match: RegExp;
  echo: string;
  fragment: string;
  known: string[];
  newWord: string[];
}
const words: Word[] = [
  {id:'pudding', match:/布丁|果冻|甜/, echo:'布、丁', fragment:'……布丁。软。', known:['……布丁。是你给的，那种甜。','勺子一晃，它也会晃。'], newWord:['……软软的？','……布丁？能碰吗？']},
  {id:'glass', match:/玻璃|边缘|^边$/, echo:'玻、璃', fragment:'……玻璃。凉。', known:['……玻璃，是边。你在那边。','把手贴上来。这里能感觉到。'], newWord:['……凉凉的。','……透明的，也能摸到？']},
  {id:'lamp', match:/灯/, echo:'灯', fragment:'……灯。还亮。', known:['……你拧了一下，灯就醒了。','灯暗下来，你还在吗？'], newWord:['……那里亮了。','……那一点会亮？']},
  {id:'light', match:/光|亮/, echo:'亮、亮', fragment:'……光。在那。', known:['……光，从你那边来。','闭上眼，还看得见一点。'], newWord:['……亮亮的。','……眼睛里，有一点白。']},
  {id:'pain', match:/痛|疼|伤/, echo:'疼', fragment:'……痛。记得。', known:['……碰到玻璃，会痛一下。你也会吗？','上次疼的地方，已经好了。'], newWord:['……痛？是什么？','……会躲开，是这样吗？']},
  {id:'name', match:/名字|露缇/, echo:'露、缇', fragment:'……露缇。是……我？', known:['……露缇。是我。','你这样叫，我就知道该回头了。'], newWord:['……露、缇？','……是在叫我吗？']},
  {id:'water', match:/水|渴|干/, echo:'水', fragment:'……水。托着。', known:['……水托着我。听，你的声音也在里面。','在水里，手可以很轻。'], newWord:['……凉。','……从指缝里溜走了。']},
];
// Specific concepts such as 水壶 remain distinct from the perception 水.
const namesByLength = [...NODES].sort((a, b) => b.zh.length - a.zh.length);
const ordinary: [RegExp, string[]][] = [
  [/晚安|睡/, ['……晚安。再陪我一会儿。','我闭上眼了。明天见。']],
  [/你好|早安|早上好/, ['……你好。今天也认得你的声音。','嗯。你来了。']],
  [/喜欢/, ['……喜欢。想再待一会儿。','听见你的声音，就想靠近一点。']],
  [/外面|外边/, ['……外面，也有这样轻的声音吗？','你看见的天空，是什么颜色？']],
];

function pick(lines: readonly string[], recent: readonly string[]) {
  return lines.find(line => !recent.includes(line)) ??
    [...lines].sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b))[0];
}

export class LocalWhisperProvider implements WhisperProvider {
  async reply(input: string, ctx: WhisperContext, signal?: AbortSignal): Promise<WhisperReply> {
    signal?.throwIfAborted();
    const answer = (lines: string[], extra: Partial<WhisperReply> = {}): WhisperReply =>
      ({ text: pick(lines, ctx.recent), expression: 'curious', glow: 'steady', water: 'none', ...extra });
    if (ctx.pressBand === 'overload') return answer(['……唔……','……停……'], {expression:'overload', body:'flinch', glow:'flicker'});
    if (ctx.hydBand === 'critical') return answer(ctx.cycle === 1 ? ['……呜……'] : ['……干……','……好累……'], {expression:'drowsy'});
    if (ctx.cycle === 1) return answer(['……咕噜？','……啵。','……呜？'], {glassTouch:true, water:'ripple'});
    const starPool = new Map<string, { zh: string; dynamic: boolean }>();
    for (const node of namesByLength) starPool.set(node.id, { zh: node.zh, dynamic: false });
    for (const star of [...(ctx.extinguishedStars ?? []), ...(ctx.liveStars ?? [])]) {
      if (star?.id && star?.name) starPool.set(star.id, { zh: star.name, dynamic: !starPool.has(star.id) });
    }
    const named = [...starPool.entries()]
      .map(([id, info]) => ({ id, zh: info.zh, dynamic: info.dynamic }))
      .sort((a, b) => b.zh.length - a.zh.length || Number(b.dynamic) - Number(a.dynamic))
      .find(node => input.includes(node.zh));
    const alias = words.find(w => w.match.test(input));
    const aliasLength = alias?.match.exec(input)?.[0].length ?? 0;
    const preferNamed = named && (named.zh.length > aliasLength || (named.dynamic && named.zh.length >= aliasLength));
    const word = preferNamed ? words.find(w => w.id === named.id) : alias;
    const id = word?.id ?? named?.id;
    const isLit = (nodeId: string) =>
      ctx.litNodes.includes(nodeId) || (ctx.liveStars?.some(star => star.id === nodeId) ?? false);
    const isExtinguished = (nodeId: string) =>
      ctx.extinguishedNodes.includes(nodeId) || (ctx.extinguishedStars?.some(star => star.id === nodeId) ?? false);
    if (ctx.cycle >= 7) {
      if (id && isExtinguished(id)) return answer(['……以前……叫什么……','……好像……忘了。'], {expression:'drowsy', glow:'flicker'});
      if (id && isLit(id)) return answer([word?.fragment ?? ('……' + named!.zh + '。'), '……还记得……一点。']);
      if (id) return answer(['……嗯？……什么？','……这个……？']);
      return answer(['……你……还在？','……刚才……是谁？','……听不清了……'], {expression:'drowsy'});
    }
    if (ctx.cycle === 2) {
      const echo = word?.echo ?? named?.zh ?? Array.from(input.trim()).slice(0, 2).join('、');
      return answer(echo ? ['……' + echo + '。','……' + echo + '？'] : ['……嗯？'], {glassTouch:true});
    }
    if (word) return answer(isLit(word.id) ? word.known : word.newWord, {glassTouch:true, glow:'pulse', water:'ripple'});
    if (named) return answer(isLit(named.id)
      ? ['……' + named.zh + '。我还记得。', '嗯。你以前说给我听过。']
      : ['……' + named.zh + '？', '……你再说一遍，好吗？']);
    const lines = ordinary.find(([match]) => match.test(input))?.[1];
    return answer(lines ?? ['……听见了。你的声音，在这里。','再说一句吧。我在听。'], {expression:'calm', water:'warm'});
  }
}
