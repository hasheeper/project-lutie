export const SOIL_AXES = ['boundary', 'attachment', 'self', 'horizon'];
export const FRUIT_AXES = {
    boundary: 'boundary', home: 'attachment', identity: 'self', freedom: 'horizon',
};
const PLACES = {
    pool: { boundary: .55, attachment: .25, self: .15, horizon: .05 },
    office: { boundary: .25, attachment: .12, self: .35, horizon: .28 },
    support: { boundary: .20, attachment: .08, self: .62, horizon: .10 },
    living: { boundary: .10, attachment: .65, self: .10, horizon: .15 },
    outing: { boundary: .12, attachment: .13, self: .15, horizon: .60 },
};
// The impression an item brings home can differ from the room where she learns its name.
const SEEDS = {
    water: PLACES.pool, light: PLACES.pool, touch: PLACES.living,
    glass: { boundary: .55, attachment: .12, self: .23, horizon: .10 },
    pain: { boundary: .40, attachment: .20, self: .32, horizon: .08 },
    pulse: { boundary: .28, attachment: .27, self: .18, horizon: .27 },
    name: PLACES.living, pudding: PLACES.living, window: PLACES.office,
    kin: PLACES.support, mimic: PLACES.support, mirror: PLACES.support,
    crowd: PLACES.outing, sky: PLACES.outing, sea: PLACES.outing, book: PLACES.outing,
    wind: PLACES.outing, shell: PLACES.outing, echo: PLACES.outing,
};
export const seedSoil = (id, place) => ({ ...(SEEDS[id] ?? PLACES[place]) });
export function inheritSoil(place, parents) {
    const gene = { ...PLACES[place] };
    if (!parents.length)
        return gene;
    for (const axis of SOIL_AXES) {
        gene[axis] = .4 * gene[axis] + .6 * parents.reduce((sum, parent) => sum + parent.soilGene[axis], 0) / parents.length;
    }
    const sum = SOIL_AXES.reduce((value, axis) => value + gene[axis], 0);
    for (const axis of SOIL_AXES)
        gene[axis] /= sum;
    return gene;
}
