import type {
  NurseryConfig, NurseryConstitution, NurserySelection, NurseryTankRecord, NurseryTrace, Profile, SoilGene,
} from './core-types.ts';
import { chooseImpression, durableItems, emptyTrace, sensoryPrompt, validTrace } from './nursery-memory.ts';
import { soloStock } from './outings.ts';
import type { PlacedItem } from './state.ts';

export const substrates = [
  { id: 'white', name: '细白海砂', axis: 'attachment' },
  { id: 'basalt', name: '深湾玄武砾', axis: 'boundary' },
  { id: 'ether', name: '柔光以太砂', axis: 'self' },
] as const;

export const waterSamples = [
  { id: 'bay', name: '静湾回水', axis: 'boundary', tint: '#83b9c3' },
  { id: 'shoal', name: '暖灯浅滩水', axis: 'attachment', tint: '#ffc98d' },
  { id: 'well', name: '深井培养液', axis: 'self', tint: '#9bf5da' },
  { id: 'tide', name: '远海潮汐样', axis: 'horizon', tint: '#627bbc' },
] as const;

export const firstGestures = [
  { id: 'palm', name: '把手贴在玻璃上' },
  { id: 'knock', name: '轻敲两下玻璃' },
  { id: 'lamp', name: '调暖灯光' },
  { id: 'watch', name: '静静看着她' },
] as const;

const basicDecor = [
  { id: 'pebble', name: '磨圆浅滩砾', kind: 'touch', hostId: 'touch', p: 8 },
  { id: 'shard', name: '折光旧玻璃片', kind: 'light', hostId: 'glass', p: 4 },
  { id: 'ring', name: '低鸣小铜环', kind: 'sound', hostId: 'water', p: 7 },
] as const;

// Only hosts present on the newborn web can receive an impression.
const hostBySense = {
  touch: 'touch', light: 'glass', ether: 'light', taste: 'water', sound: 'water',
} satisfies Record<PlacedItem['kind'], string>;
const keepsakes = Object.values(soloStock).flat();
export const nurseryDecor = [
  ...basicDecor,
  ...keepsakes.map(({ templateId, name, kind }) => ({
    id: templateId, templateId, name, kind, hostId: hostBySense[kind], p: 6,
  })),
];

// Resolve from the full local profile before Hosted shortens its replay data.
// Ranking by run and then catalogue order is stable across profile merges.
export function nurseryDecorIds(profile?: Profile): string[] {
  const ids: string[] = basicDecor.map(item => item.id);
  if (!profile) return ids;
  const lastSeen = new Map<string, number>();
  function inspect(run: number, text: string) {
    for (const item of keepsakes) {
      if ((lastSeen.get(item.templateId) ?? 0) >= run) continue;
      if (text.includes(item.name) || item.aliases.some(alias => text.includes(alias))) {
        lastSeen.set(item.templateId, run);
      }
    }
  }
  const archives = [profile.wildArchive, ...Object.values(profile.canonArchive)].flat();
  const recorded = new Set(archives.filter(a => a.heirlooms !== undefined).map(a => a.runIndex));
  for (const core of profile.cabinet) {
    if (recorded.has(core.runIndex)) continue;
    inspect(core.runIndex, [core.name, ...core.parentAnchors, core.snapshot.quote].join('\n'));
  }
  for (const entry of archives) {
    if (entry.heirlooms === undefined) {
      inspect(entry.runIndex, [entry.snapshotQuote, ...entry.stage.keySnapshots.map(s => s.quote)].join('\n'));
      continue;
    }
    for (const item of entry.heirlooms) {
      lastSeen.set(item.templateId, Math.max(entry.runIndex, lastSeen.get(item.templateId) ?? 0));
    }
  }
  const unlocked = durableItems.filter(item => lastSeen.has(item.templateId));
  unlocked.sort((a, b) => lastSeen.get(b.templateId)! - lastSeen.get(a.templateId)!);
  return ids.concat(unlocked.map(item => item.templateId));
}

export const constitutionFactors = {
  balanced: { hydration: 1, stimulus: 1 },
  dense: { hydration: .85, stimulus: 1.08 },
  delicate: { hydration: 1.15, stimulus: .90 },
} as const;

export function tuningAt(flow: number) {
  const d = Math.round(flow * 100) - 50;
  const label = d === 0 ? '均衡' : d > 0 ? (d >= 38 ? '致密' : '偏致密') : (d <= -38 ? '柔敏' : '偏柔敏');
  return { label, hydration: 1 - .003 * d, stimulus: 1 + (d >= 0 ? .0016 : .002) * d };
}

// Only the change from the balanced cost carries over. Keep decimal ties
// stable when the multiplier is represented just below an exact half.
export function tuningDelta(raw: number, factor: number, carry: number) {
  const delta = Math.round((raw * (factor - 1) + carry) * 1e10) / 1e10;
  const whole = Math.round(delta);
  return { whole, remainder: delta - whole };
}

export function deriveConstitution(flow: number, lumen: number, version?: 2): NurseryConstitution {
  if (version === 2) return flow === .5 ? 'balanced' : flow > .5 ? 'dense' : 'delicate';
  // The difference of two dial stops (e.g. .70 - .50) can round below .20.
  if (flow >= .65 && flow - lumen >= .20 - Number.EPSILON) return 'dense';
  if (lumen >= .65 && lumen - flow >= .20 - Number.EPSILON) return 'delicate';
  return 'balanced';
}

const skippedTank: NurseryTankRecord = {
  substrate: 'white', decorId: null, sampleId: null, firstGesture: 'watch',
  flow: .5, lumen: .5, skipped: true,
};
export function defaultSkippedNursery(): NurseryConfig {
  return { constitution: 'balanced', tank: { ...skippedTank } };
}

const dial = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
function selectionParts(value: Record<string, unknown>) {
  if (!dial(value.flow) || !dial(value.lumen)
      || !firstGestures.some(g => g.id === value.firstGesture)) return;
  if (Object.hasOwn(value, 'version')) {
    const tick = Math.round(value.flow * 100);
    const hasTemperature = Object.hasOwn(value, 'temperature');
    if (hasTemperature && value.temperature !== 19 && value.temperature !== 20 && value.temperature !== 21) return;
    if (value.version !== 2 || Object.keys(value).length !== (hasTemperature ? 8 : 7) ||
        value.flow !== tick / 100 || value.lumen !== (100 - tick) / 100) return;
  } else if (Object.keys(value).length !== 6) return;
  const substrate = substrates.find(s => s.id === value.substrate);
  const sample = waterSamples.find(s => s.id === value.sampleId);
  const decor = nurseryDecor.find(d => d.id === value.decorId);
  if (substrate && sample && decor) return { substrate, sample, decor };
}

export function validNurseryTank(value: unknown): value is NurseryTankRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const tank = value as Record<string, unknown>;
  if (tank.skipped === true) {
    return Object.keys(tank).length === Object.keys(skippedTank).length
      && Object.entries(skippedTank).every(([key, v]) => tank[key] === v);
  }
  return !!selectionParts(tank);
}

export type NurseryDraft = NurserySelection | Readonly<{ skipped: true }>;

export function compileNurseryConfig(draft: NurseryDraft, trace: NurseryTrace | null = emptyTrace, proposal?: unknown): NurseryConfig {
  if (draft.skipped === true) {
    if (Object.keys(draft).length !== 1) throw new RangeError('跳过塑形时无法指定选项');
    return defaultSkippedNursery();
  }
  const parts = selectionParts(draft);
  if (!parts || (draft.version === 2 && trace && (draft.decorId === 'caramel-cup' || !validTrace(draft, trace)))) {
    throw new RangeError('生态缸选择无效');
  }
  const { substrate, sample, decor } = parts;
  const origin = draft.version === 2 && trace
    ? { trace, impression: chooseImpression(sensoryPrompt(draft, trace), proposal) } : undefined;
  const soilBias: Partial<Record<keyof SoilGene, number>> = { [substrate.axis]: .06 };
  soilBias[sample.axis] = (soilBias[sample.axis] ?? 0) + .22;
  return {
    tank: { ...draft },
    constitution: deriveConstitution(draft.flow, draft.lumen, draft.version),
    soilBias,
    ...(origin && { origin }),
    bonusSatellites: origin ? [{
      hostId: decor.id === 'shard' ? 'light' : decor.hostId, name: origin.impression.word, points: { p: 10, k: 0, m: 0 },
    }] : [{
      hostId: decor.hostId, name: decor.name, points: { p: decor.p, k: 10 - decor.p, m: 0 },
    }],
  };
}
