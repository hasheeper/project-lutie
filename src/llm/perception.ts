import type { RunV3 } from '../game/core-types.ts';
import { NODES } from '../game/catalog.ts';
import { eventBoundItem } from '../game/event-director.ts';
import { itemTemplate } from '../game/outings.ts';
import { hydBand, pressBand } from '../game/readings.ts';
import type { PlacedItem } from '../game/state.ts';
import { hydCues, pressureCues } from './prompts.ts';

export const airLabels: Record<RunV3['air'], string> = {
  still: '静水恒温（室内平稳安静）',
  mist: '水雾弥漫（空气湿润、视线微朦）',
  tide: '潮汐涌动（海流与以太波动较活跃）',
};

export function lostWords(run: RunV3) {
  if (run.cycle < 7) return [];
  const nodes = Object.values(run.web.nodes), satellites = Object.values(run.web.satellites);
  const remembered = new Set([...nodes.filter(n => n.alive), ...satellites.filter(s => s.status === 'attached')].map(n => n.name));
  return [...new Set([...nodes.filter(n => !n.alive), ...satellites.filter(s => s.status === 'lost')]
    .map(n => n.name).filter(name => name && !remembered.has(name)))].sort((a, b) => b.length - a.length);
}

export function compilePhysiologyCue(run: RunV3) {
  return [hydCues[hydBand(run.vitals)], pressureCues[pressBand(run.vitals)]];
}
const senses: Record<PlacedItem['kind'], string> = {
  touch: '指腹能试出边缘和表面的纹理', light: '转过一点，映在水面的亮斑就挪了一点',
  taste: '靠近时，水里有一丝味道', sound: '轻轻碰一下，细小的振动顺着水传过来',
  ether: '靠近它，身体里有一处跟着微微发亮',
};
type HeldItem = RunV3['items'][number];
const conceptNames = new Map<string,string>(NODES.map(n => [n.id,n.zh]));
export const recognized = (run: RunV3, item: HeldItem) => run.recognitions?.some(r=>r.templateId===item.templateId);
export function presentedUnrecognizedItem(run: RunV3): HeldItem | undefined {
  if (run.cycle >= 7 || run.turn?.finale || !run.turn?.presentedItemId) return undefined;
  const item = run.items.find(entry => entry.id === run.turn!.presentedItemId);
  if (!item || recognized(run, item)) return undefined;
  const lost = new Set(lostWords(run));
  if (lost.has(item.name)) return undefined;
  return item;
}
export function compileItemSensory(item: HeldItem, run: RunV3) {
  const sensation = itemTemplate(item.templateId)?.sensory ?? senses[item.kind] ?? '一件陌生的东西';
  return recognized(run,item) ? item.name + ' · ' + sensation : sensation;
}

// Director notes, replay lines and old whispers are input evidence. The current player's own words bypass this projection.
export function writerText(run: RunV3, text: string) {
  return maskWriterWords(text, hiddenWords(run));
}
function eventFocusedUnrecognizedItem(run: RunV3): HeldItem | undefined {
  if (run.cycle >= 7 || run.turn?.finale) return undefined;
  const item = eventBoundItem(run);
  if (!item || recognized(run, item)) return undefined;
  const lost = new Set(lostWords(run));
  return lost.has(item.name) ? undefined : item;
}
// Within a room scene where Yuma explicitly presents an item (or an item-bound event focuses a room item),
// Yuma's spoken/note perspective keeps that item's display name intact while still masking lost words,
// internal IDs, and other unseen items.
export function sceneDialogueText(run: RunV3, text: string) {
  const active = presentedUnrecognizedItem(run) ?? eventFocusedUnrecognizedItem(run);
  if (!active) return writerText(run, text);
  return maskWriterWords(text, hiddenWords(run, active.id));
}
export function loreTextFilter(run: RunV3) {
  const hidden=hiddenWords(run), lost=new Set(lostWords(run));
  const negative=hidden.filter(word=>!lost.has(word));
  return (text:string,field?:string)=>maskWriterWords(text,field==='已经想不起的词'?negative:hidden);
}
function hiddenWords(run: RunV3, allowPresentedItemId?: string) {
  const concealed = new Set(lostWords(run));
  const lost = new Set(concealed);
  for (const item of run.items) {
    if (recognized(run,item)) continue;
    const template = itemTemplate(item.templateId);
    const keepDisplayName = allowPresentedItemId !== undefined && item.id === allowPresentedItemId;
    if (keepDisplayName) {
      for (const internal of [item.templateId, item.id]) if (internal) concealed.add(internal);
      if (template && !run.web.nodes[template.target]?.alive && !run.recognitions?.some(r=>itemTemplate(r.templateId)?.target===template.target)) {
        concealed.add(template.target);
      }
      continue;
    }
    for (const word of [item.name,template?.name,item.templateId,item.id]) if (word) concealed.add(word);
    if (template) {
      for (const alias of template.aliases) concealed.add(alias);
      const concept = conceptNames.get(template.target);
      if (!run.web.nodes[template.target]?.alive && !run.recognitions?.some(r=>itemTemplate(r.templateId)?.target===template.target)) {
        concealed.add(template.target);
        if (concept && !lost.has(concept)) concealed.add(concept);
        else if (concept) concealed.add(concept);
      }
    }
  }
  return [...concealed].sort((a,b)=>b.length-a.length);
}
function maskWriterWords(text: string, words: readonly string[]) {
  for (const word of words) {
    if (/^[\w-]+$/u.test(word)) {
      text=text.replace(new RegExp('(?<![\\w-])'+word+'(?![\\w-])','giu'),'……');
    } else text=text.replaceAll(word,'……');
  }
  return text;
}
export function writerFields<T>(run: RunV3, fields: T): T {
  const words=hiddenWords(run);
  function project(value: unknown): unknown {
    if (typeof value === 'string') return maskWriterWords(value,words);
    if (Array.isArray(value)) return value.map(project);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) =>
      [k, k === '已经想不起的词' || k === '上次退潮刚失去的词' ? v : project(v)]));
    return value;
  }
  return project(fields) as T;
}
