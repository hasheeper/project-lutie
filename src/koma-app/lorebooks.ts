import {projectLore,type LoreCatalog,type LoreEntry,type ZoneState} from '@koma/protocol'
import type {RunV3} from '../game/core-types.ts'
import {eventById} from '../game/event-director.ts'
import {scenePlace} from '../game/scenes-v3.ts'
import {loreTextFilter,yumaPerspectiveText} from '../llm/context.ts'

type Fields=Record<string,unknown>
export function projectBooks(catalog:LoreCatalog,run:RunV3,fields:Fields,whisper:boolean,zone?:ZoneState|null) {
  const place=whisper ? 'window' : scenePlace(run)
  const lost=fields.已经想不起的词
  const recent=fields.上次退潮刚失去的词
  if (Array.isArray(lost) && Array.isArray(recent) && recent.length) {
    fields={...fields,已经想不起的词:lost.map(word=>recent.includes(word) ? word+'（上次退潮）' : word)}
  }
  const clean = loreTextFilter(run)
  const bookClean = (text: string, field?: string) =>
    field === undefined ? yumaPerspectiveText(run, text) : clean(text, field)
  const lens = new Map(zone?.lens?.filter(x=>x.target==='book').map(x=>[x.id,x]))
  const lights = [...(zone?.activeLore ?? [])]
  if (!whisper && run.turn?.eventId) {
    for (const ref of eventById(run.turn.eventId)?.lore ?? []) {
      const slash = ref.indexOf('/')
      if (slash <= 0 || slash >= ref.length - 1) continue
      const bookId = ref.slice(0, slash), entryId = ref.slice(slash + 1)
      if (!lights.some(item => item.bookId === bookId && item.entryId === entryId)) {
        lights.push({ bookId, entryId, turn: 0 })
      }
    }
  }
  for (const book of catalog) {
    const mode = lens.get(book.bookId)?.mode
    if (book.scope !== 'auxiliary' || book.enabled===false || (mode!=='select' && mode!=='emphasize')) continue
    for (const entry of book.entries) if (entry.activation==='gm') {
      lights.push({bookId:book.bookId,entryId:entry.id,turn:(zone?.zoneTurn ?? 0)+1})
    }
  }
  const books = projectLore(catalog,{place,cycle:run.cycle,slice:run.slice,air:run.air},fields,lights,bookClean)
  for (const book of books) {
    const setting = lens.get(book.bookId)
    if (book.scope !== 'auxiliary' || !setting || !book.enabled) continue
    const boundary = new Set(catalog.find(b=>b.bookId===book.bookId)?.entries
      .filter(e=>e.sourceField==='已经想不起的词').map(e=>e.id))
    let first = true
    book.entries = book.entries.map((entry):LoreEntry=>{
      if (!entry.active || boundary.has(entry.id)) return entry
      const {content,active,...info} = entry
      if (setting.mode==='suppress') return {...info,active:false,reason:'本场屏蔽'}
      if (setting.mode==='de_emphasize') {
        const short = [...content].slice(0,36).join('')
        return {...entry,content:'背景 · '+short+(short===content?'':'…'),reason:'本场背景'}
      }
      if (setting.mode==='emphasize' && first) {
        first = false
        const hint = setting.hint && run.turn?.special?.kind!=='reunion' ? clean(setting.hint) : ''
        return {...entry,content:['本场前景',hint,content].filter(Boolean).join(' · '),reason:'本场前景'}
      }
      return entry
    })
  }
  return books
}
