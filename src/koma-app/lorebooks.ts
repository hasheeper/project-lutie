import {projectLore,type LoreCatalog,type ZoneState} from '@koma/protocol'
import type {RunV3} from '../game/core-types.ts'
import {scenePlace} from '../game/scenes-v3.ts'
import {loreTextFilter} from '../llm/context.ts'

type Fields=Record<string,unknown>
export function projectBooks(catalog:LoreCatalog,run:RunV3,fields:Fields,whisper:boolean,zone?:ZoneState|null) {
  const place=whisper ? 'window' : scenePlace(run)
  return projectLore(catalog,{place,cycle:run.cycle,slice:run.slice,air:run.air},fields,zone?.activeLore ?? [],loreTextFilter(run))
}
