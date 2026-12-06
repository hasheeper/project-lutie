const yearStarts = [1, 5, 10, 15, 21, 27, 33, 38];
export const DEMO_START_SLICE = yearStarts[1];
export function cycleOfV3(slice) {
    return yearStarts.reduce((year, start, i) => slice >= start ? i + 1 : year, 1);
}
export function inspirationSupply(run) {
    if (run.cycle >= 7)
        return 0;
    return run.inspirationCarried + Number(run.cycle >= 4) + run.inspirationBonus + Number(run.air === 'tide');
}
export function carryLimit(run) {
    return run.research.claimed.includes('ether_tuning_fork') ? 2 : 1;
}
export function carryForward(run) {
    return cycleOfV3(run.slice + 1) >= 7 ? 0 : Math.min(carryLimit(run), run.inspiration);
}
