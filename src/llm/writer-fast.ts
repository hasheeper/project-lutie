import type { Config } from '../browser/preferences.ts';
import type { EndingStageSheet, Frozen, GameV3, RunV3, ChoicePick } from '../game/core-types.ts';
import type { SliceScript } from '../game/providers.ts';
import type { RoomId } from '../game/state.ts';
import { sceneVoice } from '../game/cognitive-tier.ts';
import { hasObservationGlass } from '../game/scenes-v3.ts';
import { scenePerformance, writerText, compileEndingContext, compileWhisperContext, compileWordContext, compileRoomSceneContext } from './context.ts';
import { parseReviewWord, parseWriterTurn, parseWhisper, runWithFormatRepair, WATERS, WHISPER_GLOWS } from './parser.ts';
import { buildOpeningAnchor, buildTurnAnchor } from './preset.ts';
import { beatFormat, performanceMatrix, budDirection, endingDirection, reunionDirection, waningDirection, reviewDirection, whisperPrompt, roomPrompt } from './prompts.ts';
import { personaText } from './persona-tiers.ts';
import habitat from './habitat.generated.json' with { type: 'json' };
import { requestModel, type Message } from './providers.ts';

const whisperCue = '表演可另附 <lutie_cue>{"expr":"curious","glow":"steady","water":"none","glass":false}</lutie_cue>，可选 body。' +
  'glow 可用 ' + WHISPER_GLOWS.join('/') + '；water 可用 ' + WATERS.join('/') + '。';
export async function requestWhisperReply(config: Config, run: RunV3, place: RoomId | '', input: string, signal?: AbortSignal) {
  const context = compileWhisperContext(run, place, input);
  const persona = personaText(run, true);
  const whisperFormat = '<lutie>只放露缇说的话</lutie>。' + whisperCue;
  const initial = await requestModel(config, 'fast', {
    system: [whisperPrompt(run.cycle, config.stylePrompt, true, run.turn?.voice ?? sceneVoice(run)), persona.description,
      ...habitat.after.map(note => writerText(run, note)), whisperFormat].join('\n\n'),
    user: JSON.stringify({ 此刻: context, Yuma: input }),
  }, signal);
  const { value: reply, diagnostic } = await runWithFormatRepair(config, initial, parseWhisper, whisperFormat, signal);
  return { reply, diagnostic };
}

export async function requestReviewWord(config: Config, run: RunV3, nodeId: string, signal?: AbortSignal) {
  const format = '<review_word>一行短词</review_word>';
  const initial = await requestModel(config, 'fast', {
    system:[reviewDirection,config.stylePrompt,format].filter(Boolean).join('\n'),
    user:JSON.stringify(compileWordContext(run,[nodeId])),
  }, signal);
  return runWithFormatRepair(config,initial,parseReviewWord,format,signal);
}

const sceneFormat = beatFormat + '互动时最后附 <choices>[{"label":"回应","hint":"提示","tendency":"gentle|guide|bold"}]</choices>。';
export function serializeBeatsXml(beats: Frozen<SliceScript>['beats'], visible = (s:string)=>s) {
  const blocks = beats.map(beat => {
    const glass = typeof beat.glassTouch === 'object' ? beat.glassTouch.active : beat.glassTouch;
    const beatAttrs = [
      'speaker="' + beat.speaker + '"',
      ...(beat.name ? ['name="' + visible(beat.name) + '"'] : []),
      ...(beat.silhouette ? ['silhouette="' + beat.silhouette + '"'] : []),
    ].join(' ');
    const cueAttrs = [
      ...(beat.expression ? ['expr="' + beat.expression + '"'] : []),
      ...(beat.body ? ['body="' + beat.body + '"'] : []),
      ...(beat.glow ? ['glow="' + beat.glow + '"'] : []),
      ...(beat.pulse !== undefined ? ['pulse="' + beat.pulse + '"'] : []),
      ...(glass !== undefined ? ['glass="' + glass + '"'] : []),
    ].join(' ');
    return '<beat ' + beatAttrs + '>\n<text>' + visible(beat.text) + '</text>\n<lutie_cue' + (cueAttrs ? ' ' + cueAttrs : '') + '/>\n</beat>';
  });
  const lastChoices = beats.at(-1)?.choices;
  if (lastChoices?.length) {
    blocks.push('<choices>' + JSON.stringify(lastChoices.map(c => ({
      label: visible(c.label), hint: visible(c.hint), ...(c.tendency && { tendency: c.tendency }),
    }))) + '</choices>');
  }
  return blocks.join('\n');
}

function direction(config:Config,run:RunV3,stage?:EndingStageSheet) {
  const special = run.turn?.special?.kind;
  return [roomPrompt(run.cycle,config.stylePrompt,personaText(run)).replace(performanceMatrix,scenePerformance(run)),run.cycle >= 7 && waningDirection,
    special === 'bud' && budDirection,special === 'reunion' && reunionDirection,stage && endingDirection,
    stage && writerText(run,stage.toneGuardrail),
    ...habitat.after.map(note => writerText(run, note))].filter(Boolean).join('\n\n');
}
async function opening(config:Config, system:string, context:unknown, id:string, where:string,
    anchor:string, signal?:AbortSignal, allowGlass = true) {
  const format=sceneFormat+' 开场必须留下选项。';
  const user=JSON.stringify(context)+'\n\n'+anchor;
  const initial=await requestModel(config,'writer',{system:system+'\n\n'+format,user},signal);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,true,false,allowGlass),format,signal);
  if (value.kind!=='continue') throw new Error('缺少开场选项');
  return {value:{id,where,beats:value.beats},diagnostic};
}
const briefDirectionText = (context: unknown) => {
  const brief = context && typeof context === 'object' && '起手' in context ? (context as { 起手?: unknown }).起手 : undefined;
  return brief && typeof brief === 'object' && 'direction' in brief && typeof (brief as { direction?: unknown }).direction === 'string' &&
    (brief as { direction: string }).direction.trim() ? (brief as { direction: string }).direction.trim() : undefined;
};
export function requestSceneOpening(config:Config,run:RunV3,signal?:AbortSignal) {
  const context = compileRoomSceneContext(run);
  const anchor = buildOpeningAnchor(briefDirectionText(context), run.cycle, run.turn?.voice);
  return opening(config,direction(config,run),context,'room-'+run.turn!.target+'-'+run.slice,context.地点,anchor,signal,hasObservationGlass(run));
}
export function requestEndingOpening(config:Config,state:GameV3,stage:EndingStageSheet,signal?:AbortSignal) {
  const context = compileEndingContext(state,stage);
  const anchor = buildOpeningAnchor(briefDirectionText(context), state.run.cycle, state.run.turn?.voice);
  return opening(config,direction(config,state.run,stage),context,'ending-'+stage.stageId,stage.title,anchor,signal,context.隔窗);
}
export function requestEndingTurn(config:Config,state:GameV3,stage:EndingStageSheet,pick:ChoicePick,signal?:AbortSignal) {
  const input = turnInput(state.run,pick);
  return continuation(config,state.run,input,direction(config,state.run,stage),compileEndingContext(state,stage,input.text),true,signal);
}
export function requestSceneTurn(config:Config,run:RunV3,pick:ChoicePick,signal?:AbortSignal) {
  const input = turnInput(run,pick);
  return continuation(config,run,input,direction(config,run),compileRoomSceneContext(run,input.text),false,signal);
}
function turnInput(run:RunV3,pick:ChoicePick) {
  if (typeof pick !== 'number') return pick;
  const label = run.turn!.script!.beats.at(-1)!.choices![pick].label;
  return {kind:'choice' as const, text:writerText(run,label)};
}
async function continuation(config:Config,run:RunV3,input:ReturnType<typeof turnInput>,system:string,context:unknown,isEnding:boolean,signal?:AbortSignal) {
  const turn=run.turn!, script=turn.script!;
  const format=sceneFormat+' 自然收尾时以 <snapshot>留影原句</snapshot><journal>观察手记</journal> 替代选项。';
  const messages:Message[]=[{role:'user',content:JSON.stringify(context)}];
  const visible=(s:string)=>writerText(run,s);
  let start=0;
  for (const decision of turn.decisions ?? []) {
    messages.push({role:'assistant',content:serializeBeatsXml(script.beats.slice(start,decision.afterBeat+1),visible)},
      {role:'user',content:writerText(run,decision.label)});
    start=decision.afterBeat+1;
  }
  const turnIndex = (turn.decisions?.length ?? 0) + 1;
  const briefDirection = briefDirectionText(context);
  const anchor = buildTurnAnchor({ turnIndex, direction: briefDirection, cycle: run.cycle, voice: run.turn?.voice, isCustomInput: input.kind === 'custom', isEnding });
  messages.push({role:'assistant',content:serializeBeatsXml(script.beats.slice(start),visible)},
    {role:'user',content:'Yuma 此刻的言行意图：<interactive_input>' + input.text + '</interactive_input>\n\n' + anchor});
  const initial=await requestModel(config,'writer',{system:system+'\n\n'+format,messages},signal);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,false,false,hasObservationGlass(run)),format,signal);
  return {value:{...value,afterBeat:script.beats.length-1},diagnostic};
}
