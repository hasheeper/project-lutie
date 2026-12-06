import type { FruitId, Place, SoilGene, Star } from './core-types.ts';

export const SOIL_AXES = ['boundary', 'attachment', 'self', 'horizon'] as const;
export const FRUIT_AXES: Readonly<Record<FruitId, typeof SOIL_AXES[number]>> = {
  boundary: 'boundary', home: 'attachment', identity: 'self', freedom: 'horizon',
};

const PLACES: Record<Place, SoilGene> = {
  pool:    { boundary: .55, attachment: .25, self: .15, horizon: .05 },
  office:  { boundary: .55, attachment: .12, self: .23, horizon: .10 },
  support: { boundary: .20, attachment: .08, self: .62, horizon: .10 },
  living:  { boundary: .10, attachment: .65, self: .10, horizon: .15 },
  outing:  { boundary: .12, attachment: .13, self: .15, horizon: .60 },
};

const SEEDS: Readonly<Partial<Record<string, Place>>> = {
  water: 'pool', light: 'pool', touch: 'living', pain: 'pool', glass: 'office',
  name: 'living', pudding: 'living', kin: 'support', mimic: 'support',
  crowd: 'outing', sky: 'outing', sea: 'outing', window: 'office',
};

export const seedSoil = (id: string, place: Place): SoilGene => ({ ...PLACES[SEEDS[id] ?? place] });

export function inheritSoil(place: Place, parents: readonly Pick<Star, 'soilGene'>[]): SoilGene {
  const gene = { ...PLACES[place] };
  if (!parents.length) return gene;
  for (const axis of SOIL_AXES) {
    gene[axis] = .4 * gene[axis] + .6 * parents.reduce((sum, parent) => sum + parent.soilGene[axis], 0) / parents.length;
  }
  const sum = SOIL_AXES.reduce((value, axis) => value + gene[axis], 0);
  for (const axis of SOIL_AXES) gene[axis] /= sum;
  return gene;
}
