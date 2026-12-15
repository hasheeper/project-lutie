import type { AssemblyItem, LoreCatalog, Json, ReadingBlock, SequenceNode, WriterAssembly, ZoneState } from '@koma/protocol'
import { cleanModelText, extractXmlBlocks, parseWhisper, parseWriterTurn } from '../llm/codec.ts'
import { DEFAULT_WRITER_PRESET, WHISPER_ANTI_CLICHE } from '../llm/preset.ts'
import { galgameStyle, expRule, lutieExamples, statusGuidance, roomVoice, whisperPrompt,
  reviewDirection, budDirection, reunionDirection, waningDirection, endingDirection } from '../llm/prompts.ts'
import type { RunV3 } from '../game/core-types.ts'
import {projectBooks} from './lorebooks.ts'
import { compileWordContext, loreTextFilter, writerText, scenePerformance } from '../llm/context.ts'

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
  const here=words(fields.身边的东西)
  const known=words(fields.已认识的信物).filter(name=>!here.some(text=>text.includes(name)))
  if (known.length) add('known-items','已认识的信物','已认识的信物：'+known.join('、'))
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
  if (Array.isArray(fields.留影)) {
    const heading = [fields.标题,fields.副题,fields.氛围].map(sentence).filter(Boolean).join(' · ')
    add('finale','尾声舞台',[heading,'意向：'+sentence(fields.意向),'封存的星：'+(words(fields.封存的星).join('、') || '空封')].join('\n'))
    fields.留影.forEach((card,index)=>{
      if (card && typeof card === 'object') add('snapshot-'+index,'关键留影',sentence(card.来源)+' · '+sentence(card.文字))
    })
  }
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
export function reviewAssembly(run: RunV3, nodeId: string): WriterAssembly {
  const context = compileWordContext(run, [nodeId])
  const star = context.星[0]
  const placement = {kind:'sequence'} as const
  return {
    preset: {schemaVersion:1, presetId:'review', codecRef:'lutie/review', generationProfileRef:'fast', uiDensity:'compact',
      sequence:[
        {id:'review',title:'驻留温习',kind:'text',role:'system',text:reviewDirection,placement},
        {id:'format',title:'题词格式',kind:'marker',marker:'output_protocol',role:'system',placement},
        {id:'history',title:'对话历史',kind:'marker',marker:'chat_history',role:'user',placement},
      ]},
    history:[], slots:{}, format:'<review_word>一行短词</review_word>',
    input:[star.名称, ...star.印象, ...context.共同经历].join('\n'),
  }
}
const beatFormat = '<beat speaker="inner|lutie|yuma|npc"><text>正文</text><exp-think>简析</exp-think><cue expr="calm" body="rest" glow="steady" pulse="false" glass="false"/></beat> 可多幕交错。仅当场景确有外部人物在场搭话（如外出市集/浅滩/研究所，或事件卡明确有来客）时，克制使用 speaker="npc" name="简短称呼" silhouette="researcher|courier|vendor|felinid|envoy"（离场时在旁白幕附 silhouette="none"，仅隔门传声可省略 silhouette）；室内双人独处严禁无故加入 NPC。'
const interactionFormat = '阶段：ongoing。'+beatFormat+'末尾附 <choices>[{"label":"4～10字简要意图","hint":"4～10字侧重","tendency":"gentle|guide|bold","think":"calm|excited|sad"}]</choices>（2～3 项，均紧扣当前正在聊的这一个话题，给出不同的行动方式、回应态度或切入角度；think 为玩家选该项后露缇思考回应时的情绪底色；若画面已进入安静余韵，则转为轻声回味或柔和收整）。当眼前这件小事已经抵达值得记住的温暖落点时，放慢收气并在末尾附 <suggest_close>true</suggest_close>。'
export const formats = {
  whisper:'用 1 个 <lutie>放露缇说的一两句自然轻语</lutie>（仅当情境明确适合轻停半拍再补一句极短追问或尾音时，最多拆成 2 个 <lutie>…</lutie>；绝不写旁白、舞台动作或替 Yuma 说话）。另附一个 <cue expr="calm" body="peek" glow="steady" water="none" glass="false"/>。',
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
    ? [layer('whisper','观察窗声线',whisperPrompt(run.cycle,'',false)), layer('whisper-anti-cliche','防八股与自然口语',WHISPER_ANTI_CLICHE)]
    : [
        ...DEFAULT_WRITER_PRESET.filter(p=>p.enabled && p.id!=='eventCadence' && p.id!=='twoStepCot')
          .map(p=>layer(p.id,p.name,p.content)),
        layer('voice','角色与玩家的声线',roomVoice.split('\n').slice(0,3).join('\n')),
        layer('prose','叙事文风',galgameStyle), layer('beat','分幕与表情差分',expRule),
        layer('vitals','身体与语气',statusGuidance), layer('performance','表演准则',scenePerformance(run)),
        layer('example','原版演出示例',lutieExamples),
      ]
  const special = run.turn?.special?.kind
  if (mode !== 'whisper') {
    if (run.cycle >= 7) voice.push(layer('waning','退潮',waningDirection))
    if (special === 'bud') voice.push(layer('bud','星蕾顿悟',budDirection))
    if (special === 'reunion') voice.push(layer('reunion','晶核重逢',reunionDirection))
    if (run.turn?.finale) voice.push(layer('finale','尾声',endingDirection+'\n'+sentence(context.语气)))
  }
  const completedTurns = history.filter(h => h.role === 'assistant').length
  const tailText = mode === 'opening'
    ? '<depth_anchor>本轮指定 opening。先用短旁白铺出当下房间画面与起手小动静，顺着氛围演到自然出现值得玩家接手的位置停笔；末尾选项紧扣眼前话题，提供不同的行动或回应角度。</depth_anchor>'
    : mode === 'continue'
      ? completedTurns >= 3
        ? '<depth_anchor>本轮指定 continue。你们已经聊了一阵，在玩家方向内按实际停笔点弹性决定幕数（可三五幕短切，方向清晰时也可十来幕舒展演透，单幕保持短句轻快，不必对齐上轮幕数）；如果眼前这件事刚好落在一个舒服、值得记住的瞬间，就顺势放慢收气并在末尾附 <suggest_close>true</suggest_close>，还没聊透就继续自然往下走。末尾选项紧扣当前话题，给出不同的行动或回应角度。</depth_anchor>'
        : '<depth_anchor>本轮指定 continue。在玩家给出的方向内按实际停笔点弹性决定幕数（可三五幕利落短切，方向清晰时也可十来幕舒展演透，单幕保持短句轻快，不必对齐上轮幕数）；末尾选项紧扣当前话题，给出不同的行动或回应角度。</depth_anchor>'
      : mode === 'whisper'
        ? '<depth_anchor>本轮指定 whisper。平时用 1 个 <lutie>自然轻柔的完整应答</lutie>；仅在迎门好奇或留有轻呼吸尾音时最多拆成 2 个短 <lutie>…</lutie>（避免滥用省略号或破折号硬拼电报碎片），另附一个 <cue expr="..." body="..." glow="..." water="..." glass="..."/>。</depth_anchor>'
        : '<depth_anchor>本轮指定 close。温和收束当前互动，每幕保留完整表演差分（<cue expr="..." body="..." glow="..." pulse="..." glass="..."/>），末尾只附 <snapshot> 与 <journal>，不出 <choices>。</depth_anchor>'
  const slots:WriterAssembly['slots'] = {character_and_scene:sceneText(context),gm_notes:(special === 'reunion' ? [] : zone?.injections ?? []).map((note,i)=>({
    id:'note-'+i,title:'第 '+note.turn+' 轮场记',role:'system',turn:note.turn,text:writerText(run,note.text),
  }))}
  const foreground = words(context.前景)
  if (foreground.length && special !== 'reunion') slots.gm_notes!.push({
    id:'scene-focus',title:'本场前景',role:'system',text:'本场前景：'+foreground.join('\n'),
  })
  const sequence:SequenceNode[] = [...voice,marker('output_protocol','演出格式','system'),
    marker('world_lore_before','世界书 · 角色设定前'),marker('character_and_scene','角色与现场'),
    marker('world_lore_after','世界书 · 角色设定后'),
    marker('gm_notes','本场场记','system',{kind:'in_chat',depth:history.length,order:0}),
    marker('chat_history','对话历史'),
    {kind:'text',id:'direction',title:'本轮尾锚',text:tailText,
      role:'user',placement:{kind:'user_suffix'}},
    ...(mode !== 'whisper' && cotLayer ? [layer(cotLayer.id, cotLayer.name, cotLayer.content)] : []),
  ]
  return {preset:{schemaVersion:1,presetId:mode,codecRef:'lutie/'+mode,...(mode==='whisper'&&{generationProfileRef:'whisper_writer'}),uiDensity:mode==='whisper'?'compact':'stage',sequence},slots,loreBooks:projectBooks(catalog,run,context,mode==='whisper',zone),history,input,format:formats[mode]}
}

/** Works on the committed codec value and also reads releases that predate published pages. */
export function displayReading(presetId:string, value:Json): ReadingBlock[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []
  const followUp: Record<string, Json>[] = presetId === 'whisper' && typeof value.followUp === 'string' && value.followUp.trim()
    ? [{ speaker: 'lutie', text: value.followUp.trim() }] : []
  const frames: unknown = presetId === 'whisper' ? [value, ...followUp] : value.beats
  if (!Array.isArray(frames)) return []
  return frames.flatMap(frame => {
    if (!frame || typeof frame !== 'object' || Array.isArray(frame) || typeof frame.text !== 'string') return []
    const record = frame as Record<string, unknown>
    const cues:Record<string,string> = {}
    for (const key of ['name','silhouette','expression','body','glow','water','pulse','glassTouch']) {
      if (Object.hasOwn(record,key)) cues[key] = typeof record[key] === 'object' ? JSON.stringify(record[key]) : String(record[key])
    }
    return [{speaker:typeof record.speaker === 'string' ? record.speaker : 'lutie', text:frame.text,cues}]
  })
}
export function serializeWhisperHistory(run: RunV3): WriterAssembly['history'] {
  const filter = loreTextFilter(run)
  const turns: WriterAssembly['history'] = []
  const recent = (run.whispersThisSlice ?? []).slice(-6)
  recent.forEach((entry, index) => {
    const turn = index + 1
    const userText = filter(entry.input).trim()
    const replyText = filter(entry.reply).trim()
    if (!userText || !replyText) return
    turns.push({ role: 'user', turn, content: userText })
    turns.push({ role: 'assistant', turn, content: `<lutie>${replyText}</lutie>` })
  })
  return turns
}
export function serializeHistoryTurn(run:RunV3):WriterAssembly['history'] {
  const t=run.turn
  if (!t?.script) return []
  const turns:WriterAssembly['history']=[]
  let start=0, round=1
  const speakerLine=(beat:{speaker:string; name?:string}, text:string)=>beat.speaker==='inner' ? text : (beat.speaker==='yuma' ? 'Yuma：' : beat.speaker==='npc' ? (beat.name || '来客') + '：' : '露缇：') + text
  const append=(end:number)=>{
    const lines=t.script!.beats.slice(start,end).map(b=>speakerLine(b, writerText(run,b.text)))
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
