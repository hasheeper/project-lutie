import { guardPrompt, yumaPerspectiveText } from './perception.ts';
import { roomFocusInput } from './state-vfs.ts';
import { currentName } from '../game/concept-graph.ts';
import { choiceKnot, choiceKnotStage, nextKnotStage, pendingKnot, type KnotAction, type KnotStage } from '../game/waning.ts';
import {twoBeat} from '../game/endings.ts';
import {knotChoiceRule, knotOpeningRule, knotPushbackCue, knotResolvedCue, ritualFormat, silentEndingRule} from './prompts.ts';
import type { Config } from '../browser/preferences.ts';
import type { EndingStageSheet, Frozen, GameV3, RunV3, ChoicePick } from '../game/core-types.ts';
import type { SliceScript } from '../game/providers.ts';
import type { RoomId } from '../game/state.ts';
import { sceneVoice } from '../game/cognitive-tier.ts';
import { hasObservationGlass, scenePlace } from '../game/scenes-v3.ts';
import { glassReminder, styleCadenceReminder, scenePerformance, writerText, compileEndingContext, compileWhisperContext, compileWordContext, compileRoomSceneContext } from './context.ts';
import { parseReviewWord, parseWriterTurn, parseWhisper, runWithFormatRepair } from './parser.ts';
import { buildOpeningAnchor, buildRitualCot, buildTurnAnchor } from './preset.ts';
import { groundedChoices, beatFormat, performanceMatrix, performanceReminder, whisperCue, budDirection, endingDirection, reunionDirection, reviewDirection, whisperPrompt, roomPrompt } from './prompts.ts';
import { personaText } from './persona-tiers.ts';
import habitat from './habitat.generated.json' with { type: 'json' };
import { requestModel, type Message } from './providers.ts';
import { queryHint, verification, verificationInstruction, writerQuestion } from '../hosted/state-vfs.ts';
import { openingQuery, recallFor, searchHistory, type RecallCue } from './recall.ts';

async function localDraft(config:Config,run:RunV3,input:string,cue:RecallCue,system:string,messages:Message[],role:'fast'|'writer',signal?:AbortSignal,profile?:GameV3['profile']) {
  const mode=role==='fast' ? 'direct' : 'planning';
  const attach=(rows:{text:string}[],hint:string)=>{
    const last=messages.at(-1)!;
    const data=rows.length ? '与此刻相连的旧事（备查）\n'+rows.map(row=>row.text).join('\n') : '';
    return {...last,content:[last.content,data,hint].filter(Boolean).join('\n\n')};
  };
  const request=(last:Message)=>({system,messages:[...messages.slice(0,-1),last]});
  const view=request(attach(recallFor(run,input,cue,[],[],[],profile).slice(0,2),queryHint(mode)));
  const first=await requestModel(config,role,view,signal);
  const question=writerQuestion(first.raw,mode);
  if (!question) return first;
  const candidates=searchHistory(run,question+' '+input,[],[],[],true,false,profile);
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

// This is a reaction to an already committed guard, with no player input or GM escalation.
export async function requestGuardReply(config:Config,run:RunV3,signal:AbortSignal) {
  const cue=guardPrompt(run);
  const format='<lutie>只放露缇说的话</lutie>。'+whisperCue;
  const model=await requestModel(config,'fast',{
    system:[whisperPrompt(run.cycle,config.stylePrompt,true,sceneVoice(run)),personaText(run,true).description,format].join('\n'),
    user:JSON.stringify({此刻:compileWhisperContext(run,'pool',cue),现场情境:cue}),
  },signal);
  return runWithFormatRepair(config,model,parseWhisper,format,signal);
}

export async function requestReviewWord(config: Config, run: RunV3, nodeId: string, signal?: AbortSignal) {
  const format = '<review_word>一行短词</review_word>';
  const initial = await requestModel(config, 'fast', {
    system:[reviewDirection,config.stylePrompt,format].filter(Boolean).join('\n'),
    user:JSON.stringify(compileWordContext(run,[nodeId])),
  }, signal);
  return runWithFormatRepair(config,initial,parseReviewWord,format,signal);
}

const sceneFormatFor = (knotPrompt = '') =>
  beatFormat + groundedChoices + (knotPrompt ? '\n' + knotPrompt : '') +
  `互动时最后附 <choices>[{"label":"${knotPrompt ? '6～14字带「」短台词或场景意向' : '带「」的6～14字短台词，或不带「」的4～10字简要意图'}","hint":"4～10字侧重","tendency":"gentle|guide|bold"${knotPrompt ? ',"knot":"keep|release(仅前两项)"' : ''}}]</choices>（单条只用台词或意图其一，不混在一起写长；tendency 只按写好后的力度归类：gentle 放缓安抚、guide 平常推进、bold 带点活气或新意）。`;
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
    const cue = cueAttrs ? '\n<lutie_cue ' + cueAttrs + '/>' : '';
    return '<beat ' + beatAttrs + '>\n<text>' + visible(beat.text) + '</text>' + cue + '\n</beat>';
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
  if (twoBeat(stage)) return [endingDirection,stage!.toneGuardrail,stage!.wildStyle && '本场只演演法 '+stage!.wildStyle,
    stage!.allowLutieSpeech===false && silentEndingRule].filter(Boolean).join('\n');
  return [roomPrompt(run.cycle,config.stylePrompt,personaText(run)).replace(performanceMatrix,scenePerformance(run)),
    setting && writerText(run, setting),
    special === 'bud' && budDirection,special === 'reunion' && reunionDirection,stage && endingDirection,
    stage && writerText(run,stage.toneGuardrail),
    ...habitat.after.map(note => writerText(run, note))].filter(Boolean).join('\n\n');
}
async function opening(config:Config, run:RunV3, system:string, context:unknown, id:string, where:string,
    anchor:string, signal?:AbortSignal, allowGlass = true, profile?:GameV3['profile'], stage?:EndingStageSheet) {
  const activeKnot = !stage ? pendingKnot(run) : undefined;
  const knotNode = activeKnot ? run.web.nodes[activeKnot.nodeId] : undefined;
  const knotName = knotNode ? currentName(knotNode.name) : '';
  const knotFrozen = !!knotNode?.frozenSlice;
  const knotOpen = activeKnot && knotNode ? knotOpeningRule(knotName, knotFrozen) : '';
  const knotPrompt = activeKnot && knotNode ? knotChoiceRule(knotName, knotFrozen, 'probe') : '';
  const zeroMemory = stage?.stageId === 'STILL_WATER';
  const format=twoBeat(stage)?ritualFormat(true,stage?.allowLutieSpeech===false,zeroMemory):sceneFormatFor(knotPrompt)+' 开场必须留下选项。';
  const user=JSON.stringify(context)+'\n\n'+[knotOpen, knotPrompt, anchor].filter(Boolean).join('\n');
  const initial=await localDraft(config,run,openingQuery(run),'opening',system+'\n\n'+format,[{role:'user',content:user}],'writer',signal,profile);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,true,false,allowGlass,stage?.allowLutieSpeech,twoBeat(stage)),format,signal);
  if (value.kind!=='continue') throw new Error('缺少开场选项');
  if (twoBeat(stage) && !stage?.isWild && stage?.actions) value.beats.at(-1)!.choices=stage.actions.map(label=>({label,hint:''}));
  return {value:{id,where,beats:value.beats},diagnostic};
}
const briefFieldText = (context: unknown, field: 'focus' | 'direction') => {
  const brief = context && typeof context === 'object' && '起手' in context ? (context as { 起手?: unknown }).起手 : undefined;
  return brief && typeof brief === 'object' && field in brief && typeof (brief as Record<string, unknown>)[field] === 'string' &&
    ((brief as Record<string, string>)[field]).trim() ? ((brief as Record<string, string>)[field]).trim() : undefined;
};
export function requestSceneOpening(config:Config,run:RunV3,signal?:AbortSignal,profile?:GameV3['profile']) {
  const context = compileRoomSceneContext(run,'',undefined,undefined,undefined,profile);
  const anchor = buildOpeningAnchor(briefFieldText(context, 'direction'), run.cycle, run.turn?.voice);
  return opening(config,run,direction(config,run),context,'room-'+run.turn!.target+'-'+run.slice,context.地点,[glassReminder(run),anchor].filter(Boolean).join('\n'),signal,hasObservationGlass(run),profile);
}
export function requestEndingOpening(config:Config,state:GameV3,stage:EndingStageSheet,signal?:AbortSignal) {
  const context = compileEndingContext(state,stage);
  const anchor = buildOpeningAnchor(briefFieldText(context, 'direction'), state.run.cycle, state.run.turn?.voice);
  const ritualCot = buildRitualCot(true, stage.allowLutieSpeech === false, stage.stageId === 'STILL_WATER');
  return opening(config,state.run,direction(config,state.run,stage),context,'ending-'+stage.stageId,stage.title,twoBeat(stage)?ritualCot:anchor,signal,context.隔窗,state.profile,stage);
}
export function requestEndingTurn(config:Config,state:GameV3,stage:EndingStageSheet,pick:ChoicePick,signal?:AbortSignal) {
  const close=(pick as {kind?:string})?.kind==='close';
  const yumaFinale = stage.stageId !== 'STILL_WATER' && !!stage.endingGenre;
  const input = close ? {kind:'choice' as const,text:'合上手记'} : turnInput(state.run,pick,yumaFinale);
  return continuation(config,state.run,input,direction(config,state.run,stage),compileEndingContext(state,stage),true,signal,undefined,close,stage);
}
export function requestSceneTurn(config:Config,run:RunV3,pick:ChoicePick,signal?:AbortSignal,profile?:GameV3['profile']) {
  const input = turnInput(run,pick);
  const context = compileRoomSceneContext(run,roomFocusInput(run,input.text),undefined,undefined,undefined,profile);
  return continuation(config,run,input,direction(config,run),context,false,signal,profile);
}
function turnInput(run:RunV3,pick:ChoicePick,yumaFinale=false): { kind: 'choice' | 'custom'; text: string; knot?: KnotAction; knotStage?: KnotStage; knotFree?: true } {
  if (typeof pick !== 'number') {
    return nextKnotStage(run) === 'probe' ? { ...pick, knotFree: true as const } : pick;
  }
  const option = run.turn!.script!.beats.at(-1)!.choices![pick];
  const knot = choiceKnot(option);
  const knotStage = knot ? choiceKnotStage(option) : undefined;
  return {kind:'choice' as const, text:(yumaFinale ? yumaPerspectiveText : writerText)(run,option.label), ...(knot && {knot, ...(knotStage && {knotStage})})};
}
async function continuation(config:Config,run:RunV3,input:ReturnType<typeof turnInput>,system:string,context:unknown,isEnding:boolean,signal?:AbortSignal,profile?:GameV3['profile'],explicitClose=false,stage?:EndingStageSheet) {
  const turn=run.turn!, script=turn.script!;
  const ritual=twoBeat(turn.finale) || explicitClose;
  const zeroMemory = stage?.stageId === 'STILL_WATER';
  const yumaFinale = !!stage && !zeroMemory && !!stage.endingGenre;
  const activeKnot = !ritual && !isEnding ? pendingKnot(run) : undefined;
  const knotNode = activeKnot ? run.web.nodes[activeKnot.nodeId] : undefined;
  const knotName = knotNode ? currentName(knotNode.name) : '';
  const knotFrozen = !!knotNode?.frozenSlice;
  const knotResolvedNow = input.knot && input.knotStage !== 'probe';
  const knotStageCue = knotResolvedNow
    ? knotResolvedCue(input.knot!)
    : activeKnot && knotNode && input.knot && input.knotStage === 'probe'
      ? knotPushbackCue(knotName, knotFrozen, input.knot)
      : activeKnot && knotNode && input.knotFree
        ? knotPushbackCue(knotName, knotFrozen, 'free')
        : '';
  const knotOutputStage = activeKnot && knotNode && !knotResolvedNow
    ? (input.knotStage === 'probe' || input.knotFree ? 'commit' : nextKnotStage(run) ?? 'probe')
    : undefined;
  const knotPrompt = knotOutputStage ? knotChoiceRule(knotName, knotFrozen, knotOutputStage) : '';
  const cadence = knotPrompt
    ? ' 心结尚未收束，除非玩家明确离场，本轮保留选项供玩家确认或改主意。'
    : ' 自然收尾时以 <snapshot>从本场前文露缇对白中摘一句最鲜活的原话（无合适原话则写一句本场具体画面）</snapshot><journal>观察手记</journal> 替代选项。';
  const format = ritual ? ritualFormat(false,turn.finale?.allowLutieSpeech===false,zeroMemory) : sceneFormatFor(knotPrompt) + cadence;
  const messages:Message[]=[{role:'user',content:JSON.stringify(context)}];
  const visible=(s:string)=>(yumaFinale ? yumaPerspectiveText : writerText)(run,s);
  let start=0;
  for (const decision of turn.decisions ?? []) {
    messages.push({role:'assistant',content:serializeBeatsXml(script.beats.slice(start,decision.afterBeat+1),visible)},
      {role:'user',content:visible(decision.label)});
    start=decision.afterBeat+1;
  }
  const turnIndex = (turn.decisions?.length ?? 0) + 1;
  const briefFocus = briefFieldText(context, 'focus');
  const anchor = ritual ? buildRitualCot(false, turn.finale?.allowLutieSpeech === false, zeroMemory) : buildTurnAnchor({ turnIndex, direction: briefFocus, cycle: run.cycle, voice: run.turn?.voice, isCustomInput: input.kind === 'custom', isEnding });
  const inputLine = explicitClose && !twoBeat(turn.finale) && input.text === '合上手记'
    ? '系统收束意图：玩家准备结束本场相处。直接顺着上一幕的状态安静切幕收尾，保持眼前物件与位置不变，不必另找事务起身离开、道别，也不要机械合拢原本摊开或立着的观察本。'
    : 'Yuma 此刻的言行意图：<interactive_input>' + input.text + '</interactive_input>';
  messages.push({role:'assistant',content:serializeBeatsXml(script.beats.slice(start),visible)},
    {role:'user',content:inputLine + '\n\n' + [knotStageCue, knotPrompt, glassReminder(run,input.text), styleCadenceReminder(run,input.text), performanceReminder(script.beats), anchor].filter(Boolean).join('\n')});
  const initial=await localDraft(config,run,input.text,input.kind==='custom' ? 'free' : 'choice',system+'\n\n'+format,messages,'writer',signal,profile);
  const {value,diagnostic}=await runWithFormatRepair(config,initial,t=>parseWriterTurn(t,false,false,hasObservationGlass(run),turn.finale?.allowLutieSpeech,ritual),format,signal);
  return {value:{...value,afterBeat:script.beats.length-1},diagnostic};
}
