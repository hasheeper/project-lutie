import {twoBeat} from '../game/endings.ts'
import {currentName} from '../game/concept-graph.ts'
import {nextKnotStage, pendingKnot, type KnotAction} from '../game/waning.ts'
import {knotChoiceRule, knotOpeningRule, knotPushbackCue, knotResolvedCue, ritualFormat, silentEndingRule} from '../llm/prompts.ts'
import type { AssemblyItem, LoreCatalog, Json, ReadingBlock, SequenceNode, WriterAssembly, ZoneState } from '@koma/protocol'
import { cleanModelText, extractXmlBlocks, parseWhisper, parseWriterTurn } from '../llm/codec.ts'
import { DEFAULT_WRITER_PRESET, WHISPER_ANTI_CLICHE, boldChoiceGuidance, buildRitualCot, buildTwoStepCot, buildVisualNovelStyle } from '../llm/preset.ts'
import { personaText } from '../llm/persona-tiers.ts'
import { priorRunFilter, reunionFilter, yumaPerspectiveText } from '../llm/perception.ts'
import { expRule, performanceReminder, whisperCue, groundedChoices, beatFormat, statusGuidance, roomPerspective, whisperPrompt,
  reviewDirection, budDirection, reunionDirection, endingDirection } from '../llm/prompts.ts'
import type { Profile, RunV3 } from '../game/core-types.ts'
import { sceneVoice } from '../game/cognitive-tier.ts'
import { eventPremise } from '../game/event-director.ts'
import {projectBooks} from './lorebooks.ts'
import { glassReminder, styleCadenceReminder, compileItemSensory, compileWordContext, loreTextFilter, presentedUnrecognizedItem, sceneDialogueText, scenePerformance } from '../llm/context.ts'

type Fields=Record<string,unknown>
const meaningful=(s:string)=>/[\p{L}\p{N}]/u.test(s)
const words=(v:unknown):string[]=>Array.isArray(v)?v.filter((s):s is string=>typeof s==='string' && meaningful(s)):[]
const sentence=(v:unknown)=>typeof v==='string' && meaningful(v)?v.trim():''
/** The scene marker carries transient direction. Location, age and memories live in the books. */
function sceneText(fields:Fields, briefKeys: readonly string[] = ['focus', 'direction', 'tone', 'relatedStars']) {
  const rows:{id:string;title:string;role:'user';text:string}[]=[]
  function add(id:string,title:string,text:string) {if(text) rows.push({id,title,text,role:'user'})}
  add('body','身体读数',words(fields.身体).join(''))
  add('waning-body','第八年',sentence(fields.眼下的她))
  add('air','舱内工况',sentence(fields.工况))
  add('anchor','此刻牵挂',[sentence(fields.牵挂),sentence(fields.直面)].filter(Boolean).join(' '))
  const brief=fields.起手
  if(brief && typeof brief==='object') {
    const allowed = new Set(briefKeys)
    const label:Record<string,string>={focus:'眼前小事',direction:'现场状况',tone:'气氛',relatedStars:'关联印象'}
    const lines=Object.entries(brief).flatMap(([key,value])=>{
      if (!allowed.has(key)) return []
      const text=sentence(value)||words(value).join('、')
      return label[key] && text ? [label[key]+'：'+text] : []
    })
    add('brief','现场起手',lines.join('\n'))
  }
  if(fields.舱外 && sentence(fields.地点)) add('place','当轮地点','此刻身在'+fields.地点+'。')
  if (Array.isArray(fields.留影)) {
    const heading = [fields.标题,fields.副题,fields.氛围].map(sentence).filter(Boolean).join(' · ')
    add('finale','尾声舞台',[heading,'意向：'+sentence(fields.意向),'封存的星：'+(words(fields.封存的星).join('、') || '空封')].join('\n'))
    fields.留影.forEach((card,index)=>{
      if (card && typeof card === 'object') add('snapshot-'+index,'关键留影',sentence(card.来源)+' · '+sentence(card.文字))
    })
  }
  const notebook=fields.手记旧页
  if (notebook && typeof notebook === 'object' && !Array.isArray(notebook)) {
    const rec=notebook as Record<string,unknown>
    const parts=[
      '【Yuma 的八年手记实录】以下为 Yuma 亲手记下的八年观测本实录（Yuma 与观测本记得清清楚楚，可在旁白翻页、动作与回望中具体落笔；露缇的台词只使用她还记得的词与当前认知阶位，不要让她说出已忘的词，也不要把聊过的愿望或画中想象写成亲身经历过）：',
      ...(sentence(rec.核心星来历) ? ['核心星来历：'+sentence(rec.核心星来历)] : []),
      ...(words(rec.历年旧页).length ? ['历年旧页：\n'+words(rec.历年旧页).map(line=>'- '+line).join('\n')] : []),
      ...(words(rec.约定实录).length ? ['约定实录：\n'+words(rec.约定实录).map(line=>'- '+line).join('\n')] : []),
      ...(words(rec.留存旧物).length ? ['留存旧物：'+words(rec.留存旧物).join('、')] : []),
    ]
    if (parts.length > 1) add('ending-notebook','Yuma 的八年手记实录',parts.join('\n'))
  }
  const anchorMem=fields.Yuma记得的旧事
  if (anchorMem && typeof anchorMem === 'object' && !Array.isArray(anchorMem)) {
    const rec=anchorMem as Record<string,unknown>
    const focusLines=[...words(rec.来历), ...words(rec.约定)].map(line=>'- '+line)
    const bgLines=[...words(rec.备查), ...words(rec.备查约定)].map(line=>'- '+line)
    const blocks:string[]=[]
    if (focusLines.length) {
      blocks.push(['Yuma 记得的本场相关旧事（供 Yuma 视角参考，不要让露缇说出她已忘的词）：', ...focusLines].join('\n'))
    }
    if (bgLines.length) {
      blocks.push(['Yuma 记得的其他旧事（只在对方主动问及时参考，没有聊到时不要主动提起）：', ...bgLines].join('\n'))
    }
    if (blocks.length) add('yuma-anchor-memory','Yuma 记得的来历',blocks.join('\n\n'))
  }
  const bud=fields.顿悟
  if(bud && typeof bud==='object') {
    const lines=Object.entries(bud).map(([key,value])=>{
      const text=sentence(value)||words(value).join('、')
      return text?key+'：'+text:''
    }).filter(Boolean)
    add('insight','顿悟',lines.join('\n'))
  }
  add('重逢','重逢',sentence(fields.重逢))
  if(fields.原本想去 && fields.原本想去!==fields.地点) add('intended','原定行程','原本打算去'+fields.原本想去+'。')
  return rows
}

export type Mode = 'whisper' | 'opening' | 'continue' | 'close'
export type PickedKnot =
  | { stage: 'probe'; action: KnotAction }
  | { stage: 'commit'; action: KnotAction }
  | { stage: 'free' }
const personaTitles: Record<string, string> = {
  base: '露缇 · 原档基础性格',
  voiceprint: '露缇 · 说话风格指纹', cognition: '理解与表达',
  temperament: '露缇 · 气质', waning: '露缇 · 退潮余韵', guidance: '对白示例说明',
  response: '低语应答', tone: '露缇 · 低语气质', examples: '低语示例',
}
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
const interactionFormatFor = (boldHint: string, knotPrompt = '') =>
  '阶段：ongoing。' + beatFormat + groundedChoices + (knotPrompt ? '\n' + knotPrompt : '') +
  `末尾附 <choices>[{"label":"${knotPrompt ? '6～14字带「」短台词或场景意向' : '带「」的6～14字短台词，或不带「」的6～14字举动或意图'}","hint":"4～10字侧重","tendency":"gentle|guide|bold","think":"calm|excited|sad"${knotPrompt ? ',"knot":"keep|release(仅前两项)"' : ''}}]</choices>（2～3 项，单条只用台词或意图其中一种，不把台词与动作叠在一起写长，每轮随场景自然混搭；按此刻气氛从${boldHint}、轻缓陪伴、顺势追问、安静留白等她先动、顺势动手或借眼前物件试试等方向中自由组合，避免全写成科普或摆弄物件，不重复上一轮已给过的同类选项；hint 与 label 一致且勿原样照抄 label；tendency 只按写好后的力度归类（gentle 为放缓安抚，guide 为顺着眼前的事自然推进，bold 为顺着话头的轻松打趣、善意调侃或有活气的新尝试），不必强行凑齐三种；think 为选定该项后露缇思考回应时的情绪倾向）。${knotPrompt ? '本场心结尚未收束，暂不附 <suggest_close>。' : '眼前这件小事告一段落、没有未完动作时在末尾附 <suggest_close>true</suggest_close>，此时优先只给 2 项自然延伸。'}`
const interactionFormat = interactionFormatFor('带点活气的回应')
export const formats = {
  whisper:'用 1 个 <lutie>放露缇随口说的一小句短轻语</lutie>（简短自然，仅话头确有自然续句时最多拆 2 个 <lutie>；绝不写旁白、舞台动作或替 Yuma 说话）。' + whisperCue,
  opening:interactionFormat,
  continue:interactionFormat,
  close:'阶段：closing。'+beatFormat+'末尾附 <snapshot>从本场前文露缇对白中摘一句最鲜活的原话（无合适原话则写一句本场具体画面）</snapshot><journal>观察手记</journal>。',
}
export function writerAssembly(mode:Mode,run:RunV3,context:Record<string,unknown>,history:WriterAssembly['history'],input:string,zone?:ZoneState|null,catalog:LoreCatalog=[],brief?:Fields,profile?:Profile,pickedKnot?:PickedKnot,stageId?:string):WriterAssembly {
  const relative = {kind:'sequence'} as const
  const layer = (id:string, title:string, text:string):SequenceNode => ({id,title,text,role:'system',kind:'text',placement:relative})
  const marker = (id:Extract<SequenceNode,{kind:'marker'}>['marker'], title:string, role:AssemblyItem['role']='user',
    placement:SequenceNode['placement']=relative):SequenceNode => ({id,title,role,kind:'marker',marker:id,placement})
  const finale=run.turn?.finale
  const ritual=twoBeat(finale)
  const silent=finale?.allowLutieSpeech===false
  const zeroMemory=stageId ? stageId==='STILL_WATER' : !!finale?.endingGenre && !context.手记旧页 && context.标题==='如初'
  const yumaFinale=!!finale?.endingGenre && !zeroMemory
  const persona = personaText(run, mode === 'whisper')
  const personaLayers = persona.sections.map(({id, text}) => layer(
    id === 'cognition' || id === 'voiceprint' ? id : 'persona-' + id,
    personaTitles[id] ?? id,
    text,
  ))
  const activeVoice = run.turn?.voice ?? sceneVoice(run)
  const voice = mode === 'whisper'
    ? [
        layer('whisper','观察窗声线',whisperPrompt(run.cycle,'',false,activeVoice)),
        ...personaLayers,
        layer('whisper-anti-cliche','防八股与自然口语',WHISPER_ANTI_CLICHE),
      ]
    : [
        ...DEFAULT_WRITER_PRESET.filter(p=>p.enabled && p.id!=='eventCadence' && p.id!=='twoStepCot')
          .map(p=>layer(p.id,p.name,p.id==='visualNovelStyle' ? buildVisualNovelStyle(activeVoice.waning) : p.content)),
        layer('voice','Yuma 与露缇的声线',roomPerspective),
        layer('beat','分幕与表情差分',silent ? silentEndingRule : expRule),
        layer('vitals','身体与语气',statusGuidance), layer('performance','表演准则',scenePerformance(run)),
        ...personaLayers,
        ...(!ritual && persona.examples.trim() ? [layer('example','本场演出示例',persona.examples)] : []),
      ]
  const special = run.turn?.special?.kind
  if (mode !== 'whisper') {
    if (special === 'bud') voice.push(layer('bud','星蕾顿悟',budDirection))
    if (special === 'reunion') voice.push(layer('reunion','晶核重逢',reunionDirection))
    if (finale) voice.push(layer('finale','尾声',[endingDirection,sentence(context.语气),finale.wildStyle && '本场只演演法 '+finale.wildStyle,
      silent && silentEndingRule].filter(Boolean).join('\n')))
  }
  const completedTurns = history.filter(h => h.role === 'assistant').length
  const boldHint = boldChoiceGuidance({ tier: activeVoice.tier, cycle: run.cycle, waning: activeVoice.waning })
  const activeKnot = !ritual && (mode === 'opening' || mode === 'continue') ? pendingKnot(run) : undefined
  const knotNode = activeKnot ? run.web.nodes[activeKnot.nodeId] : undefined
  const knotName = knotNode ? currentName(knotNode.name) : ''
  const knotFrozen = !!knotNode?.frozenSlice
  const knotResolvedNow = pickedKnot?.stage === 'commit'
  const knotOutputStage = activeKnot && knotNode && !knotResolvedNow
    ? (mode === 'opening'
      ? 'probe'
      : pickedKnot?.stage === 'probe' || pickedKnot?.stage === 'free'
        ? 'commit'
        : nextKnotStage(run) ?? 'probe')
    : undefined
  const knotPrompt = knotOutputStage ? knotChoiceRule(knotName, knotFrozen, knotOutputStage) : ''
  const whisperAnchor = '<depth_anchor>本轮指定 whisper。像平时隔窗随口搭一句短话，1 个 <lutie>…</lutie>、十来字到一小句即可，贴合此刻具体细节直白开口，演出只写变化。</depth_anchor>'
  const ritualAnchor = mode === 'opening'
    ? zeroMemory
      ? '<depth_anchor>本轮指定终局开场（静水归零）。安静铺出 8～12 幕，不提旧事与旧记忆；单框 1～2 句短句，末尾只留 1～2 个极简物理收尾动作选项。</depth_anchor>'
      : '<depth_anchor>本轮指定终局开场。从「Yuma 的八年手记实录」与现场起手里具体带出本局 2～3 笔真实旧事、旧物或约定内容，与第 8 年水边形成对照，安静铺出 10～15 幕（单框保持 1～2 句轻快短句，避免脱离记忆的空洞描写；记住忘词的是露缇不是 Yuma，露缇台词只使用她还记得的词与当前认知阶位）；末尾只给 1～2 个情感侧重真正不同的收尾动作选项，不要同义互换。</depth_anchor>'
    : zeroMemory
      ? '<depth_anchor>本轮指定终局落幕（静水归零）。把玩家选的物理动作完整演出来，安静输出 4～6 幕落幕，不总结意义、不出选项，末尾附 <snapshot> 与 <journal>。</depth_anchor>'
      : '<depth_anchor>本轮指定终局落幕。把玩家选的动作完整演出来，5～8 幕安静落幕，不刻意抒情、不总结意义、不出选项，末尾附 <snapshot> 与 <journal>。</depth_anchor>'
  const considerClose = !knotPrompt && (completedTurns >= 2 || knotResolvedNow)
  const tailText = ritual ? ritualAnchor : mode === 'opening'
    ? '<depth_anchor>本轮指定 opening。先铺房间画面与起手小事再自然展开互动；末尾结合本场在场事物给 2～3 个不同走向的选项（单条只用带「」短台词或简要意图其一）。</depth_anchor>'
    : mode === 'continue'
      ? `<depth_anchor>本轮指定 continue。接住玩家刚才的行动，写清它让对方有了什么新反应。玩家另起话题就跟过去。结合本场在场事物给 2～3 个不同走向的选项（单条只用带「」短台词或简要意图其一），别靠挪动物件或逐页看图拖轮数。${considerClose ? '双方已经接住这件事、没有新方向时附 <suggest_close>true</suggest_close>（此时优先只给 2 项）。' : ''}</depth_anchor>`
      : mode === 'whisper'
        ? whisperAnchor
        : '<depth_anchor>本轮指定 close。紧接上幕状态，用 2～4 幕简短画面原位自然收尾（可以只留光线、水面或细小动作，露缇不必强行再开口，Yuma 也不必起身离场）；延续露缇的神情时省略指令，前后物件状态一致，不写晚安叮嘱或抒情总结，末尾附 <snapshot>（优先直接摘取本场前文露缇的一句原话）与 <journal>。</depth_anchor>'
  const briefKeys = ['focus', 'tone', 'relatedStars']
  if (mode === 'opening') briefKeys.push('direction')
  const characterAndScene = sceneText(context, briefKeys)
  const transient:string[]=[]
  if (mode === 'opening' && activeKnot && knotNode) transient.push(knotOpeningRule(knotName, knotFrozen))
  if (mode === 'continue' && activeKnot && knotNode && pickedKnot?.stage === 'probe') {
    transient.push(knotPushbackCue(knotName, knotFrozen, pickedKnot.action))
  } else if (mode === 'continue' && activeKnot && knotNode && pickedKnot?.stage === 'free') {
    transient.push(knotPushbackCue(knotName, knotFrozen, 'free'))
  } else if (knotResolvedNow && (mode === 'continue' || mode === 'close')) {
    transient.push(knotResolvedCue(pickedKnot.action))
  }
  const reminder = (mode === 'opening' || mode === 'continue') && glassReminder(run,input)
  if (reminder) transient.push(reminder)
  const styleHint = (mode === 'continue' || mode === 'close') && styleCadenceReminder(run,input)
  if (styleHint) transient.push(styleHint)
  if (brief) for (const row of sceneText({起手:brief})) {
    transient.push(yumaFinale ? yumaPerspectiveText(run,row.text) : sceneDialogueText(run,row.text))
  }
  const previous = run.turn?.script?.beats
  if (mode === 'continue' && !ritual && !knotPrompt && previous?.length) {
    const prevChoices = previous.at(-1)?.choices
    if (prevChoices?.length) {
      const filter = yumaFinale ? yumaPerspectiveText : sceneDialogueText
      const labels = prevChoices.map(c => filter(run, c.label).trim()).filter(Boolean)
      if (labels.length) {
        transient.push('上一轮已给出的选项：' + labels.join(' / ') + '（本轮避开同类重复）。')
      }
    }
  }
  if ((mode === 'continue' || mode === 'close') && previous?.length) {
    transient.push(performanceReminder(previous))
  }
  if (mode !== 'whisper' && !run.turn?.finale) {
    const carried=run.turn?.anchor?.itemId && run.items.find(i=>i.id===run.turn?.presentedItemId)
    if (carried) characterAndScene.push({id:'yuma-presented-item',title:'Yuma 带进房的物件',role:'user',
      text:'Yuma 亲手递到面前的旧物：'+compileItemSensory(carried,run)})
    const presented = presentedUnrecognizedItem(run)
    if (presented) {
      const sensory = compileItemSensory(presented, run)
      characterAndScene.push({
        id: 'yuma-presented-item',
        title: 'Yuma 带进房的物件',
        role: 'user',
        text: `这次 Yuma 亲手带进房递到露缇面前的是「${presented.name}」。Yuma 知道它的名字；露缇此刻尚未认识，她只察觉到：${sensory}。在 Yuma 亲口说出名称前，露缇只凭感官或自己的说法回应；Yuma 何时顺势告诉她名字，或沿用她的称呼，随互动自然决定。`,
      })
    }
    const premise = eventPremise(run)
    if (premise) {
      characterAndScene.push({
        id: 'event-premise',
        title: '本场现场',
        role: 'user',
        text: sceneDialogueText(run, premise),
      })
    }
  }
  const cleanNote = special === 'reunion'
    ? reunionFilter(run,profile)
    : (text:string)=>priorRunFilter(run,profile)(yumaFinale ? yumaPerspectiveText(run,text) : sceneDialogueText(run,text))
  const slots:WriterAssembly['slots'] = {character_and_scene:characterAndScene,gm_notes:(zone?.injections ?? []).map((note,i)=>({
    id:'note-'+i,title:'第 '+note.turn+' 轮场记',role:'system' as const,turn:note.turn,text:cleanNote(note.text),
  })).filter(note=>note.text)}
  const foreground = words(context.前景)
  if (foreground.length) slots.gm_notes!.push({
    id:'scene-focus',title:'本场前景',role:'system',text:'本场前景：'+foreground.join('\n'),
  })
  const sequence:SequenceNode[] = [
    ...voice,
    marker('output_protocol','演出格式','system'),
    marker('world_lore_before','世界书 · 角色设定前'),marker('character_and_scene','角色与现场'),
    marker('world_lore_after','世界书 · 角色设定后'),
    marker('gm_notes','本场场记','user',{kind:'user_suffix'}),
    marker('chat_history','对话历史'),
    {kind:'text',id:'direction',title:'本轮尾锚',text:[...transient,tailText].join('\n'),
      role:'user',placement:{kind:'user_suffix'}},
    ...(mode !== 'whisper' ? [
      {kind:'text' as const,id:'twoStepCot',title:'两步思维链（法语思考 + 动作与台词校准）',
        text:ritual ? buildRitualCot(mode === 'opening', silent, zeroMemory) : buildTwoStepCot(mode === 'close' ? 'close' : 'ongoing'),
        role:'user' as const,placement:{kind:'user_suffix' as const}},
    ] : []),
  ]
  const inputLabel = mode === 'continue' || mode === 'close' ? 'Yuma 此刻的言行意图' : '本轮互动方向'
  const currentInput = mode === 'close' && !ritual && input === '合上手记'
    ? '系统收束意图：玩家准备结束本场相处。直接顺着上一幕的状态安静切幕收尾，保持眼前物件与位置不变，不必另找事务起身离开、道别，也不要机械合拢原本摊开或立着的观察本。'
    : input ? inputLabel + '：' + input : ''
  const format = ritual ? ritualFormat(mode==='opening',silent,zeroMemory) : mode === 'opening' || mode === 'continue' ? interactionFormatFor(boldHint, knotPrompt) : formats[mode]
  // Stage selects the offline Writer sample by generation profile, too.
  const generationProfile = mode === 'whisper' ? 'whisper_writer' : silent && ritual ? 'silent_' + mode : undefined
  return {preset:{schemaVersion:1,presetId:mode,codecRef:'lutie/'+mode,...(generationProfile && {generationProfileRef:generationProfile}),uiDensity:mode==='whisper'?'compact':'stage',sequence},slots,
    tailLore:zone?.activeLore?.filter(entry=>entry.turn>1),
    loreBooks:projectBooks(catalog,run,context,mode==='whisper',zone),history,input:currentInput,format}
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
    return [{role:record.speaker==='inner' ? 'narrator' as const : 'character' as const,speaker:typeof record.speaker === 'string' ? record.speaker : 'lutie', text:frame.text,cues}]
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
    if (!replyText) return
    if (entry.source === 'player' && userText) turns.push({ role: 'user', turn, content: userText })
    if (entry.source === 'hover_glass') turns.push({ role: 'user', turn, content: '[玩家手势] '+userText })
    turns.push({ role: 'assistant', turn, content: `<lutie>${replyText}</lutie>` })
  })
  return turns
}
export function serializeHistoryTurn(run:RunV3, yumaFinale=false):WriterAssembly['history'] {
  const t=run.turn
  if (!t?.script) return []
  const filter=yumaFinale ? yumaPerspectiveText : sceneDialogueText
  const turns:WriterAssembly['history']=[]
  let start=0, round=1
  const speakerLine=(beat:{speaker:string; name?:string}, text:string)=>beat.speaker==='inner' ? text : (beat.speaker==='yuma' ? 'Yuma：' : beat.speaker==='npc' ? (beat.name || '来客') + '：' : '露缇：') + text
  const append=(end:number)=>{
    const lines=t.script!.beats.slice(start,end).map(b=>speakerLine(b, filter(run,b.text)))
    if (lines.length) turns.push({role:'assistant',turn:round,content:lines.join('\n')})
    start=end
  }
  for (const d of t.decisions ?? []) {
    append(d.afterBeat+1)
    round++
    turns.push({role:'user',turn:round,content:filter(run,d.label)})
  }
  append(t.script.beats.length)
  return turns
}
export function clean(raw:string) {
  const source=cleanModelText(raw,[]).text
  extractXmlBlocks(source,'planning')
  return source.replace(/<planning\b[^>]*>[\s\S]*?<\/planning\s*>/gi,'')
}
// An incomplete closing tag is repairable. Planning, cues, choices and notes
// alone never supply a line of dialogue for the repair model to write.
export function repairSource(raw:string, mode:Mode):string[] {
  const scene=cleanModelText(raw,[]).text
    .replace(/<(planning|scene_plan|exp-think)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
  if (/<\/?(?:planning|scene_plan|exp-think)\b/i.test(scene)) return []
  const lines:string[]=[]
  const blocks=mode==='whisper' ? scene.split(/<lutie\s*>/i) : scene.split(/<beat\b[^>]*>/i)
  for (const block of blocks.slice(1)) {
    const body=block.split(/<\/(?:beat|lutie)\s*>|<(?:choices|snapshot|journal|suggest_close)\b/i,1)[0]
      .replace(/<(lutie_cue|cue)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1\s*>)/gi,'')
    const line=(body.match(/<text\b[^>]*>([^<]*)/i)?.[1] ?? body).trim()
    if (line && !/[<>]/.test(line)) lines.push(line)
  }
  return lines
}
export function parsePresentation(raw:string,mode:Exclude<Mode,'whisper'>, allowGlass = true, finale?:import('../game/core-types.ts').EndingStageSheet | null) {
  const source=clean(raw)
  const turn=parseWriterTurn(source,mode==='opening',true,allowGlass,finale?.allowLutieSpeech,twoBeat(finale))
  if (twoBeat(finale) && turn.kind==='continue' && !finale?.isWild && finale?.actions) {
    turn.beats.at(-1)!.choices=finale.actions.map(label=>({label,hint:''}))
  }
  if (turn.kind==='continue' && /<(?:snapshot|journal)(?=[\s>])/i.test(source)) throw new SyntaxError('续演夹带了收尾记录')
  if ((turn.kind==='close')!==(mode==='close')) throw new SyntaxError('演出与指定收尾决定不一致')
  return turn
}
export const decodeWhisper=(raw:string)=>parseWhisper(clean(raw))
