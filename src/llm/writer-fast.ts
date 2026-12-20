import type { Config } from '../browser/preferences.ts';
import type { EndingStageSheet, Frozen, GameV3, RunV3, ChoicePick } from '../game/core-types.ts';
import type { SliceScript } from '../game/providers.ts';
import type { RoomId } from '../game/state.ts';
import { sceneVoice } from '../game/cognitive-tier.ts';
import { hasObservationGlass, scenePlace } from '../game/scenes-v3.ts';
import { scenePerformance, writerText, compileEndingContext, compileWhisperContext, compileWordContext, compileRoomSceneContext } from './context.ts';
import { parseReviewWord, parseWriterTurn, parseWhisper, runWithFormatRepair, WATERS, WHISPER_GLOWS } from './parser.ts';
import { buildOpeningAnchor, buildTurnAnchor } from './preset.ts';
import { beatFormat, performanceMatrix, budDirection, endingDirection, reunionDirection, reviewDirection, whisperPrompt, roomPrompt } from './prompts.ts';
import { personaText } from './persona-tiers.ts';
import habitat from './habitat.generated.json' with { type: 'json' };
import { requestModel, type Message } from './providers.ts';
import { queryHint, verification, verificationInstruction, writerQuestion } from '../hosted/state-vfs.ts';
import { openingQuery, recallFor, searchHistory, type RecallCue } from './recall.ts';

async function localDraft(config:Config,run:RunV3,input:string,cue:RecallCue,system:string,messages:Message[],role:'fast'|'writer',signal?:AbortSignal) {
  const mode=role==='fast' ? 'direct' : 'planning';
  const attach=(rows:{text:string}[],hint:string)=>{
    const last=messages.at(-1)!;
    const data=rows.length ? '与此刻相连的旧事（备查）\n'+rows.map(row=>row.text).join('\n') : '';
    return {...last,content:[last.content,data,hint].filter(Boolean).join('\n\n')};
  };
  const request=(last:Message)=>({system,messages:[...messages.slice(0,-1),last]});
  const view=request(attach(recallFor(run,input,cue).slice(0,2),queryHint(mode)));
  const first=await requestModel(config,role,view,signal);
  const question=writerQuestion(first.raw,mode);
  if (!question) return first;
  const candidates=searchHistory(run,question+' '+input,[],[],[],true);
  const checked=await requestModel(config,'gm',{system:verificationInstruction,user:JSON.stringify({
    question,writerView:view,candidates:candidates.map(({text},i)=>({number:i+1,text})),
  })},signal);
  signal?.throwIfAborted();
  const {sources,note}=verification(checked.raw,candidates.length);
  const last=attach(sources.map(i=>candidates[i-1]),note+' 直接交付正文。');
  const draft=await requestModel(config,role,request(last),signal);
  writerQuestion(draft.raw);
  return draft;
}

const whisperCue = '表演可另附 <lutie_cue>{"expr":"curious","glow":"steady","water":"none","glass":false}</lutie_cue>，可选 body。' +
  'glow 可用 ' + WHISPER_GLOWS.join('/') + '；water 可用 ' + WATERS.join('/') + '。';
export async function requestWhisperReply(config: Config, run: RunV3, place: RoomId | '', input: string, signal?: AbortSignal) {
  const context = compileWhisperContext(run, place, input);
  const persona = personaText(run, true);
  const whisperFormat = '<lutie>只放露缇说的话</lutie>。' + whisperCue;
  const system = [whisperPrompt(run.cycle, config.stylePrompt, true, run.turn?.voice ?? sceneVoice(run)), persona.description,
      ...habitat.after.map(note => writerText(run, note)), whisperFormat].join('\n\n');
  const initial=await localDraft(config,run,input,'free',system,[{role:'user',content:JSON.stringify({此刻:context,Yuma:input})}],'fast',signal);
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

const sceneFormat = beatFormat + '互动时最后附 <choices>[{"label":"回应","hint":"提示","tendency":"gentle|guide|bold"}]</choices>（tendency 只标对露缇心绪的力度：gentle 放缓安抚、guide 平常推进、bold 带点刺激或活气）。';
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
  const place = scenePlace(run);
  const setting = !stage && Object.hasOwn(habitat.places, place) && habitat.places[place as keyof typeof habitat.places];
  return [roomPrompt(run.cycle,config.stylePrompt,personaText(run)).replace(performanceMatrix,scenePerformance(run)),
    setting && writerText(run, setting),
    special === 'bud' && budDirection,special === 'reunion' && reunionDirection,stage && endingDirection,
    stage && writerText(run,stage.toneGuardrail),
    ...habitat.after.map(note => writerText(run, note))].filter(Boolean).join('\n\n');
}
async function opening(config:Config, run:RunV3, system:string, context:unknown, id:string, where:string,
    anchor:string, signal?:AbortSignal, allowGlass = true) {
  const format=sceneFormat+' 开场必须留下选项。';
  const user=JSON.stringify(context)+'\n\n'+anchor;
  const initial=await localDraft(config,run,openingQuery(run),'opening',system+'\n\n'+format,[{role:'user',content:user}],'writer',signal);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,true,false,allowGlass),format,signal);
  if (value.kind!=='continue') throw new Error('缺少开场选项');
  return {value:{id,where,beats:value.beats},diagnostic};
}
const briefFieldText = (context: unknown, field: 'focus' | 'direction') => {
  const brief = context && typeof context === 'object' && '起手' in context ? (context as { 起手?: unknown }).起手 : undefined;
  return brief && typeof brief === 'object' && field in brief && typeof (brief as Record<string, unknown>)[field] === 'string' &&
    ((brief as Record<string, string>)[field]).trim() ? ((brief as Record<string, string>)[field]).trim() : undefined;
};
export function requestSceneOpening(config:Config,run:RunV3,signal?:AbortSignal) {
  const context = compileRoomSceneContext(run);
  const anchor = buildOpeningAnchor(briefFieldText(context, 'direction'), run.cycle, run.turn?.voice);
  return opening(config,run,direction(config,run),context,'room-'+run.turn!.target+'-'+run.slice,context.地点,anchor,signal,hasObservationGlass(run));
}
export function requestEndingOpening(config:Config,state:GameV3,stage:EndingStageSheet,signal?:AbortSignal) {
  const context = compileEndingContext(state,stage);
  const anchor = buildOpeningAnchor(briefFieldText(context, 'direction'), state.run.cycle, state.run.turn?.voice);
  return opening(config,state.run,direction(config,state.run,stage),context,'ending-'+stage.stageId,stage.title,anchor,signal,context.隔窗);
}
export function requestEndingTurn(config:Config,state:GameV3,stage:EndingStageSheet,pick:ChoicePick,signal?:AbortSignal) {
  const input = turnInput(state.run,pick);
  return continuation(config,state.run,input,direction(config,state.run,stage),compileEndingContext(state,stage),true,signal);
}
export function requestSceneTurn(config:Config,run:RunV3,pick:ChoicePick,signal?:AbortSignal) {
  const input = turnInput(run,pick);
  return continuation(config,run,input,direction(config,run),compileRoomSceneContext(run),false,signal);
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
  const briefFocus = briefFieldText(context, 'focus');
  const anchor = buildTurnAnchor({ turnIndex, direction: briefFocus, cycle: run.cycle, voice: run.turn?.voice, isCustomInput: input.kind === 'custom', isEnding });
  messages.push({role:'assistant',content:serializeBeatsXml(script.beats.slice(start),visible)},
    {role:'user',content:'Yuma 此刻的言行意图：<interactive_input>' + input.text + '</interactive_input>\n\n' + anchor});
  const initial=await localDraft(config,run,input.text,input.kind==='custom' ? 'free' : 'choice',system+'\n\n'+format,messages,'writer',signal);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,false,false,hasObservationGlass(run)),format,signal);
  return {value:{...value,afterBeat:script.beats.length-1},diagnostic};
}
