import type { Config } from '../browser/preferences.ts';
import type { EndingStageSheet, GameV3, RunV3, ChoicePick } from '../game/core-types.ts';
import type { RoomId } from '../game/state.ts';
import { compileEndingContext, compileWhisperContext, compileWordContext, compileRoomSceneContext } from './context.ts';
import { parseEdgeText, parseReviewWord, parseWriterTurn, parseWhisper, runWithFormatRepair, WATERS, WHISPER_GLOWS } from './parser.ts';
import { budDirection, endingDirection, reunionDirection, waningDirection, edgeDirection, reviewDirection, whisperPrompt, roomPrompt } from './prompts.ts';
import { requestModel, type Message } from './providers.ts';

const whisperFormat = '<lutie>只放露缇说的话</lutie>。表演可另附 <cue>{"expr":"curious","glow":"steady","water":"none","glass":false}</cue>，可选 body。' +
  'glow 可用 ' + WHISPER_GLOWS.join('/') + '；water 可用 ' + WATERS.join('/') + '。';
export async function requestWhisperReply(config: Config, run: RunV3, place: RoomId | '', input: string, signal?: AbortSignal) {
  const context = compileWhisperContext(run, place, input);
  const initial = await requestModel(config, 'fast', {
    system: [whisperPrompt(run.cycle, config.stylePrompt), whisperFormat].join('\n'),
    user: JSON.stringify({ 此刻: context, Yuma: input }),
  }, signal);
  const { value: reply, diagnostic } = await runWithFormatRepair(config, initial, parseWhisper, whisperFormat, signal);
  return { reply, diagnostic };
}


async function requestWord(config: Config, run: RunV3, ids: readonly string[], tag: 'edge_text' | 'review_word', signal?: AbortSignal) {
  const format = '<'+tag+'>一行题词</'+tag+'>';
  const edge = tag === 'edge_text';
  const initial = await requestModel(config, 'fast', {
    system:[edge ? edgeDirection : reviewDirection, config.stylePrompt, format].filter(Boolean).join('\n'),
    user:JSON.stringify(compileWordContext(run, ids)),
  }, signal);
  return runWithFormatRepair(config, initial, edge ? parseEdgeText : parseReviewWord, format, signal);
}
export const requestEdgeBridge = (config: Config, run: RunV3, from: string, to: string, signal?: AbortSignal) =>
  requestWord(config,run,[from,to],'edge_text',signal);
export const requestReviewWord = (config: Config, run: RunV3, nodeId: string, signal?: AbortSignal) =>
  requestWord(config,run,[nodeId],'review_word',signal);

const sceneFormat = '<beat speaker="inner|yuma|lutie" expr="calm" body="rest" glow="soft" glass="false">一幕正文</beat> 可重复。互动时最后附 <choices>[{"label":"回应","hint":"提示","tendency":"gentle|guide|bold"}]</choices>。';
function direction(config:Config,run:RunV3,stage?:EndingStageSheet) {
  const special = run.turn?.special?.kind;
  return [roomPrompt(run.cycle,config.stylePrompt),run.cycle >= 7 && waningDirection,
    special === 'bud' && budDirection,special === 'reunion' && reunionDirection,stage && endingDirection,
    stage?.toneGuardrail].filter(Boolean).join('\n');
}
async function opening(config:Config, system:string, context:unknown, id:string, where:string, signal?:AbortSignal) {
  const format=sceneFormat+' 开场必须留下选项。';
  const initial=await requestModel(config,'writer',{system:system+'\n'+format,user:JSON.stringify(context)},signal);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,true),format,signal);
  if (value.kind!=='continue') throw new Error('缺少开场选项');
  return {value:{id,where,beats:value.beats},diagnostic};
}
export function requestSceneOpening(config:Config,run:RunV3,signal?:AbortSignal) {
  const context = compileRoomSceneContext(run);
  return opening(config,direction(config,run),context,'room-'+run.turn!.target+'-'+run.slice,context.地点,signal);
}
export function requestEndingOpening(config:Config,state:GameV3,stage:EndingStageSheet,signal?:AbortSignal) {
  return opening(config,direction(config,state.run,stage),compileEndingContext(state,stage),'ending-'+stage.stageId,stage.title,signal);
}
export function requestEndingTurn(config:Config,state:GameV3,stage:EndingStageSheet,pick:ChoicePick,signal?:AbortSignal) {
  return continuation(config,state.run,pick,direction(config,state.run,stage),compileEndingContext(state,stage),signal);
}
export function requestSceneTurn(config:Config,run:RunV3,pick:ChoicePick,signal?:AbortSignal) {
  return continuation(config,run,pick,direction(config,run),compileRoomSceneContext(run),signal);
}
async function continuation(config:Config,run:RunV3,pick:ChoicePick,system:string,context:unknown,signal?:AbortSignal) {
  const turn=run.turn!, script=turn.script!, options=script.beats.at(-1)!.choices!;
  const format=sceneFormat+' 自然收尾时以 <snapshot>留影原句</snapshot><journal>观察手记</journal> 替代选项。';
  const messages:Message[]=[{role:'user',content:JSON.stringify(context)}];
  let start=0;
  for (const decision of turn.decisions ?? []) {
    messages.push({role:'assistant',content:JSON.stringify(script.beats.slice(start,decision.afterBeat+1))},
      {role:'user',content:decision.label});
    start=decision.afterBeat+1;
  }
  messages.push({role:'assistant',content:JSON.stringify(script.beats.slice(start))},
    {role:'user',content:typeof pick==='number' ? options[pick].label : pick.text});
  const initial=await requestModel(config,'writer',{system:system+'\n'+format,messages},signal);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,parseWriterTurn,format,signal);
  return {value:{...value,afterBeat:script.beats.length-1},diagnostic};
}
