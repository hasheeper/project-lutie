import type { AssemblyItem, LoreCatalog, Json, ReadingBlock, SequenceNode, WriterAssembly, ZoneState } from '@koma/protocol'
import { cleanModelText, extractXmlBlocks, parseWhisper, parseWriterTurn } from '../llm/codec.ts'
import { DEFAULT_WRITER_PRESET } from '../llm/preset.ts'
import { galgameStyle, expRule, lutieExamples, statusGuidance, roomVoice, whisperPrompt } from '../llm/prompts.ts'
import type { RunV3 } from '../game/core-types.ts'
import {projectBooks} from './lorebooks.ts'
import { writerText, scenePerformance } from '../llm/context.ts'

type Fields=Record<string,unknown>
const meaningful=(s:string)=>/[\p{L}\p{N}]/u.test(s)
const words=(v:unknown):string[]=>Array.isArray(v)?v.filter((s):s is string=>typeof s==='string' && meaningful(s)):[]
const sentence=(v:unknown)=>typeof v==='string' && meaningful(v)?v.trim():''
/** The scene marker carries transient direction. Location, age and memories live in the books. */
function sceneText(fields:Fields) {
  const rows:{id:string;title:string;role:'user';text:string}[]=[]
  function add(id:string,title:string,text:string) {if(text) rows.push({id,title,text,role:'user'})}
  add('body','身体读数',words(fields.身体).join(''))
  add('air','舱内工况',sentence(fields.工况))
  const brief=fields.起手
  if(brief && typeof brief==='object') {
    const lines=Object.entries(brief).flatMap(([key,value])=>{
      const label:Record<string,string>={focus:'本轮焦点',direction:'演出方向',tone:'语气',relatedStars:'关联印象'}
      const text=sentence(value)||words(value).join('、')
      return label[key] && text ? [label[key]+'：'+text] : []
    })
    add('brief','导演简报',lines.join('\n'))
  }
  if(fields.舱外 && sentence(fields.地点)) add('place','当轮地点','此刻身在'+fields.地点+'。')
  const bud=fields.顿悟
  if(bud && typeof bud==='object') {
    const lines=Object.entries(bud).map(([key,value])=>{
      const text=sentence(value)||words(value).join('、')
      return text?key+'：'+text:''
    }).filter(Boolean)
    add('insight','顿悟',lines.join('\n'))
  }
  for(const name of ['重逢','池边水箱']) add(name,name,sentence(fields[name]))
  if(fields.原本想去 && fields.原本想去!==fields.地点) add('intended','原定行程','原本打算去'+fields.原本想去+'。')
  return rows
}

export type Mode = 'whisper' | 'opening' | 'continue' | 'close'
const beatFormat = '<beat speaker="inner|lutie|yuma"><text>正文</text><exp-think>简析</exp-think><cue expr="calm"/></beat> 可多幕交错。'
const interactionFormat = '阶段：ongoing。'+beatFormat+'末尾附 <choices>[{"label":"4～10字简要意图","hint":"4～10字侧重","tendency":"gentle|guide|bold"}]</choices>（2～3 项，均紧扣当前正在聊的这一个话题，给出不同的行动方式、回应态度或切入角度；若画面已进入安静余韵，则转为轻声回味或柔和收整）。当眼前这件小事已经抵达值得记住的温暖落点时，放慢收气并在末尾附 <suggest_close>true</suggest_close>。'
export const formats = {
  whisper:'<lutie>只放露缇说的话</lutie>。可另附 <cue expr="calm" body="peek"/>。',
  opening:interactionFormat,
  continue:interactionFormat,
  close:'阶段：closing。'+beatFormat+'末尾附 <snapshot>留影原句</snapshot><journal>观察手记</journal>。',
}
export function writerAssembly(mode:Mode,run:RunV3,context:Record<string,unknown>,history:WriterAssembly['history'],input:string,zone?:ZoneState|null,catalog:LoreCatalog=[]):WriterAssembly {
  const relative = {kind:'sequence'} as const
  const layer = (id:string, title:string, text:string):SequenceNode => ({id,title,text,role:'system',kind:'text',placement:relative})
  const marker = (id:Extract<SequenceNode,{kind:'marker'}>['marker'], title:string, role:AssemblyItem['role']='user',
    placement:SequenceNode['placement']=relative):SequenceNode => ({id,title,role,kind:'marker',marker:id,placement})
  const cotLayer = DEFAULT_WRITER_PRESET.find(p => p.enabled && p.id === 'twoStepCot')
  const voice = mode === 'whisper'
    ? [layer('whisper','观察窗声线',whisperPrompt(run.cycle,'',false))]
    : [
        ...DEFAULT_WRITER_PRESET.filter(p=>p.enabled && p.id!=='eventCadence' && p.id!=='twoStepCot')
          .map(p=>layer(p.id,p.name,p.content)),
        layer('voice','角色与玩家的声线',roomVoice.split('\n').slice(0,3).join('\n')),
        layer('prose','叙事文风',galgameStyle), layer('beat','分幕与表情差分',expRule),
        layer('vitals','身体与语气',statusGuidance), layer('performance','表演准则',scenePerformance(run)),
        layer('example','原版演出示例',lutieExamples),
      ]
  const completedTurns = history.filter(h => h.role === 'assistant').length
  const tailText = mode === 'opening'
    ? '<depth_anchor>本轮指定 opening。先用短旁白铺出当下房间画面与起手小动静，顺着氛围演到自然出现值得玩家接手的位置停笔；末尾选项紧扣眼前话题，提供不同的行动或回应角度。</depth_anchor>'
    : mode === 'continue'
      ? completedTurns >= 3
        ? '<depth_anchor>本轮指定 continue。你们已经聊了一阵，在玩家方向内按实际停笔点弹性决定幕数（可三五幕短切，方向清晰时也可十来幕舒展演透，单幕保持短句轻快，不必对齐上轮幕数）；如果眼前这件事刚好落在一个舒服、值得记住的瞬间，就顺势放慢收气并在末尾附 <suggest_close>true</suggest_close>，还没聊透就继续自然往下走。末尾选项紧扣当前话题，给出不同的行动或回应角度。</depth_anchor>'
        : '<depth_anchor>本轮指定 continue。在玩家给出的方向内按实际停笔点弹性决定幕数（可三五幕利落短切，方向清晰时也可十来幕舒展演透，单幕保持短句轻快，不必对齐上轮幕数）；末尾选项紧扣当前话题，给出不同的行动或回应角度。</depth_anchor>'
      : '<depth_anchor>本轮指定 '+mode+'。遵循本轮格式。</depth_anchor>'
  const slots:WriterAssembly['slots'] = {character_and_scene:sceneText(context),gm_notes:(zone?.injections ?? []).map((note,i)=>({
    id:'note-'+i,title:'第 '+note.turn+' 轮场记',role:'system',turn:note.turn,text:writerText(run,note.text),
  }))}
  const sequence:SequenceNode[] = [...voice,marker('output_protocol','演出格式','system'),
    marker('world_lore_before','世界书 · 角色设定前'),marker('character_and_scene','角色与现场'),
    marker('world_lore_after','世界书 · 角色设定后'),
    marker('gm_notes','本场场记','system',{kind:'in_chat',depth:history.length,order:0}),
    marker('chat_history','对话历史'),
    {kind:'text',id:'direction',title:'本轮尾锚',text:tailText,
      role:'user',placement:{kind:'user_suffix'}},
    ...(mode !== 'whisper' && cotLayer ? [layer(cotLayer.id, cotLayer.name, cotLayer.content)] : []),
  ]
  return {preset:{schemaVersion:1,presetId:mode,codecRef:'lutie/'+mode,uiDensity:mode==='whisper'?'compact':'stage',sequence},slots,loreBooks:projectBooks(catalog,run,context,mode==='whisper',zone),history,input,format:formats[mode]}
}

/** Works on the committed codec value and also reads releases that predate published pages. */
export function displayReading(presetId:string, value:Json): ReadingBlock[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []
  const frames = presetId === 'whisper' ? [value] : value.beats
  if (!Array.isArray(frames)) return []
  return frames.flatMap(frame => {
    if (!frame || typeof frame !== 'object' || Array.isArray(frame) || typeof frame.text !== 'string') return []
    const cues:Record<string,string> = {}
    for (const key of ['expression','body','glow','water','pulse','glassTouch']) {
      if (Object.hasOwn(frame,key)) cues[key] = typeof frame[key] === 'object' ? JSON.stringify(frame[key]) : String(frame[key])
    }
    return [{speaker:typeof frame.speaker === 'string' ? frame.speaker : 'lutie', text:frame.text,cues}]
  })
}
export function serializeHistoryTurn(run:RunV3):WriterAssembly['history'] {
  const t=run.turn
  if (!t?.script) return []
  const turns:WriterAssembly['history']=[]
  let start=0, round=1
  const speakerLine=(speaker:string, text:string)=>speaker==='inner' ? text : (speaker==='yuma' ? 'Yuma：' : '露缇：') + text
  const append=(end:number)=>{
    const lines=t.script!.beats.slice(start,end).map(b=>speakerLine(b.speaker, writerText(run,b.text)))
    if (lines.length) turns.push({role:'assistant',turn:round,content:lines.join('\n')})
    start=end
  }
  for (const d of t.decisions ?? []) {
    append(d.afterBeat+1)
    round++
    turns.push({role:'user',turn:round,content:writerText(run,d.label)})
  }
  append(t.script.beats.length)
  return turns
}
export function clean(raw:string) {
  const source=cleanModelText(raw,[]).text
  extractXmlBlocks(source,'planning')
  return source.replace(/<planning\b[^>]*>[\s\S]*?<\/planning\s*>/gi,'')
}
export function parsePresentation(raw:string,mode:Exclude<Mode,'whisper'>, allowGlass = true) {
  const source=clean(raw)
  const turn=parseWriterTurn(source,mode==='opening',true,allowGlass)
  if (turn.kind==='continue' && /<(?:snapshot|journal)(?=[\s>])/i.test(source)) throw new SyntaxError('续演夹带了收尾记录')
  if ((turn.kind==='close')!==(mode==='close')) throw new SyntaxError('演出与指定收尾决定不一致')
  return turn
}
export const decodeWhisper=(raw:string)=>parseWhisper(clean(raw))
