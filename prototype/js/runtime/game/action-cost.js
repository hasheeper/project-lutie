import { sampleReserve } from "./nursery-memory.js";
import { anchorFor } from "./waning.js";
import { simulateDecay } from "./decay-v3.js";
import { afterDepletion, basePressure, loadPlan, floatingCost, roomLoad } from "./cognitive-load.js";
import { outingBase } from "./outing-load.js";
import { constitutionFactors, tuningAt, tuningDelta } from "./nursery.js";
import { DESTINATIONS, canCarryItem, checkOuting, hasUncollectedOutingItem } from "./outings.js";
import { changeReading, hydBand, pressBand } from "./readings.js";
import { AIR, ROOMS, clamp } from "./state.js";
export const actionPhase = (phase) => phase === 'brief' || phase === 'choose';
export function entryAnchor(run, action) {
    if (run.tides?.version !== 3 || (!action.itemId && !action.anchorNodeId))
        return;
    const forecast = action.itemId ? simulateDecay(run.web, run.slice, run.review, run.tides).report : null;
    const anchor = anchorFor(run, action, forecast);
    if (anchor?.indirect && action.confirmedNodeId !== anchor.nodeId)
        return;
    return anchor;
}
export function actionProblem(run, action) {
    if (!actionPhase(run.phase))
        return '本季行动已选';
    if (action.kind === 'outing') {
        if (!Object.hasOwn(DESTINATIONS, action.dest))
            return '未知外出地点';
        const base = checkOuting(run, action.mode).reason;
        if (base)
            return base;
        if (action.mode === 'solo' && !hasUncollectedOutingItem(action.dest, 'solo', run.items)) {
            return '此处小物已悉数带回，可换一处看看';
        }
        return undefined;
    }
    if (action.kind !== 'room' || !Object.hasOwn(ROOMS, action.room))
        return '未知观测区域';
    const room = ROOMS[action.room];
    if (run.vitals.hydCap < room.need || (room.shore && run.vitals.hyd <= 20))
        return '凝润不足';
    if (run.tides?.version === 3 && (action.itemId || action.anchorNodeId || action.confirmedNodeId)) {
        return entryAnchor(run, action) ? undefined : '牵挂已经变了，请重新选取；已立锚的念头可在场外续护';
    }
    if (action.anchorNodeId || action.confirmedNodeId)
        return '还无法携念入场';
    if (action.itemId && !run.items.some(item => item.id === action.itemId && canCarryItem(item, action.room)))
        return '信物不在此处';
}
export function entryDelta(run, action) {
    const entry = ordinaryEntry(run, action);
    const reserve = sampleReserve(run);
    if (!reserve || action.kind !== 'room')
        return entry;
    const { hyd, hydCap } = run.vitals;
    const sample = run.nurseryTank?.sampleId;
    const after = hyd + entry.hyd;
    let used = 0;
    if (sample === 'shoal' && ['wetdeck', 'living', 'dining', 'bedroom'].includes(action.room) && after > 0 && after < hydCap) {
        used = Math.min(reserve, hydCap - after);
    }
    if (sample === 'well' && hyd === hydCap && entry.hyd < 0)
        used = Math.min(reserve, -entry.hyd);
    return used ? { ...entry, hyd: entry.hyd + used, used } : entry;
}
function ordinaryEntry(run, action) {
    if (action.kind === 'outing')
        return { hyd: 0 };
    const room = roomLoad[action.room];
    if (action.room === 'pool')
        return { hyd: room.hyd + (run.seasonBrief.modifiers.poolRefillBonus ?? 0) };
    if (action.room === 'wetdeck')
        return { hyd: room.hyd };
    const mist = run.research.claimed.includes('local_mist_seat') ? .8 : 1;
    const dry = room.hyd * AIR[run.air].shore * (run.seasonBrief.modifiers.shoreHydMul ?? 1) * mist;
    if (run.nurseryTank?.version === 2) {
        const { hydration } = tuningAt(run.nurseryTank.flow);
        const change = tuningDelta(-dry, hydration, run.tuningRemainders.hydration);
        return { hyd: Math.round(dry) - change.whole, remainder: change.remainder };
    }
    return { hyd: Math.round(dry * constitutionFactors[run.constitution ?? 'balanced'].hydration) };
}
// Only for a restored turn which paid the former entry price.
export function legacyClimateDelta(run, target) {
    const air = run.air === 'still' && target !== 'pool' ? 0 : AIR[run.air].press;
    const fork = run.air === 'tide' && run.research.claimed.includes('ether_tuning_fork') ? 8 : 0;
    return { press: air - fork + (run.seasonBrief.modifiers.pressDelta ?? 0) };
}
export function applyVitalDelta(vitals, delta) {
    const hyd = clamp(vitals.hyd + (delta.hyd ?? 0), 0, vitals.hydCap);
    const knotFloat = vitals.knotFloat === undefined ? undefined : Math.max(0, vitals.knotFloat + (delta.press ?? 0));
    const press = clamp(knotFloat === undefined ? vitals.press + (delta.press ?? 0) : vitals.basePress + knotFloat, vitals.basePress, vitals.pressCap);
    return {
        ...vitals, hyd, press, ...(knotFloat !== undefined && { knotFloat }),
        zeroHydTriggered: vitals.zeroHydTriggered || (hyd === 0 && vitals.hyd > 0),
        overloadTriggered: vitals.overloadTriggered || press === vitals.pressCap,
    };
}
export function readImpact(before, ...steps) {
    const after = steps.at(-1) ?? before;
    const hyd = changeReading('hyd', after.hyd - before.hyd, after.hydCap);
    const press = changeReading('press', after.press - before.press, after.pressCap);
    const critical = steps.some(step => hydBand(step) === 'critical');
    const overload = steps.some(step => pressBand(step) === 'overload');
    const risk = critical && overload ? 'both' : critical ? 'critical' : overload ? 'overload' : undefined;
    return {
        hydration: { kind: hyd.tone, label: hyd.label }, pressure: { kind: press.tone, label: press.label },
        hydrationFill: after.hyd / after.hydCap, pressureFill: after.press / after.pressCap,
        hydrationMagnitude: hyd.level, pressureMagnitude: press.level, ...(risk ? { risk } : {}),
    };
}
export function forecastAction({ run }, action, rules) {
    const reason = actionProblem(run, action);
    if (reason)
        return { allowed: false, reason };
    const settled = projectAction(run, action, rules);
    const impact = { ...readImpact(run.vitals, settled.entered, settled.after) };
    if (settled.used && run.nurseryTank?.sampleId) {
        const hints = {
            bay: '静湾回水 · 余颤渐平', shoal: '暖灯浅滩 · 膜上补润',
            well: '深井余润 · 少耗水', tide: '远海潮汐 · 缓和新刺激',
        };
        impact.sampleHint = hints[run.nurseryTank.sampleId];
    }
    if (run.nurseryTank?.version === 2 && run.nurseryTank.flow !== .5) {
        const baseline = projectAction({ ...run, nurseryTank: { ...run.nurseryTank, flow: .5, lumen: .5 }, tuningRemainders: { hydration: 0, stimulus: 0 }, constitution: 'balanced' }, action, rules).after;
        const differences = [];
        if (settled.after.hyd !== baseline.hyd)
            differences.push(settled.after.hyd > baseline.hyd ? '少耗水' : '多耗水');
        if (settled.after.press !== baseline.press)
            differences.push(settled.after.press > baseline.press ? '心绪起伏更大' : '心绪更平缓');
        if (differences.length) {
            const constitutionHint = tuningAt(run.nurseryTank.flow).label + ' · 比平常' + differences.join('，');
            return { allowed: true, impact: { ...impact, constitutionHint } };
        }
    }
    return { allowed: true, impact };
}
function projectAction(run, action, rules) {
    const entry = entryDelta(run, action);
    const entered = applyVitalDelta(run.vitals, entry);
    const trip = action.kind === 'outing' ? action : undefined;
    const plan = loadPlan(run, action.kind === 'room' ? action.room : 'outing', trip);
    let basePress = entered.basePress;
    if (trip)
        basePress = run.outingBases?.[trip.dest]?.[trip.mode] ?? outingBase(run, trip, rules === 'narrative');
    if (action.kind === 'room' && entered.hyd === 0 && run.vitals.hyd > 0) {
        basePress = run.dryBase ?? basePressure(afterDepletion(run, action.room));
    }
    const cost = floatingCost(plan, 0, 0, 0, entered.pressCap - basePress);
    const settled = applyVitalDelta({ ...entered, basePress, press: basePress, knotFloat: undefined }, { press: cost.amount });
    return { entered, after: settled, used: entry.used || cost.used };
}
