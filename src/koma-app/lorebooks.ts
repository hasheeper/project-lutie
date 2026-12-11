import {projectLore,type LoreCatalog,type ZoneState} from '@koma/protocol'
import type {RunV3} from '../game/core-types.ts'
import {sceneLocation} from '../game/scenes-v3.ts'
import {loreTextFilter} from '../llm/context.ts'

type Fields=Record<string,unknown>
export function projectBooks(catalog:LoreCatalog,run:RunV3,fields:Fields,whisper:boolean,zone?:ZoneState|null) {
  const location=run.turn && sceneLocation(run.turn,run.cycle)
  const place=whisper || location?.kind==='window'?'window':location?.kind==='room'?location.room:location?.kind==='outing'?location.dest:'pool'
  return projectLore(catalog,{place,cycle:run.cycle,slice:run.slice,air:run.air},fields,zone?.activeLore ?? [],loreTextFilter(run))
}
