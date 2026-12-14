import type { Action, GameV3, Impact, RunV3 } from './core-types.ts';
import { DESTINATIONS, canCarryItem, checkOuting, outingCost } from './outings.ts';
import { changeReading, hydBand, pressBand } from './readings.ts';
import { AIR, ROOMS, clamp, type Vitals } from './state.ts';

export type VitalDelta = { hyd?: number; press?: number };
export const actionPhase = (phase: RunV3['phase']) => phase === 'brief' || phase === 'choose';

export function actionProblem(run: RunV3, action: Action): string | undefined {
  if (!actionPhase(run.phase)) return '本季行动已选';
  if (action.kind === 'outing') {
    if (!Object.hasOwn(DESTINATIONS, action.dest)) return '未知外出地点';
    return checkOuting(run, action.mode).reason || undefined;
  }
  if (action.kind !== 'room' || !Object.hasOwn(ROOMS, action.room)) return '未知观测区域';
  const room = ROOMS[action.room];
  if (run.vitals.hydCap < room.need || (room.shore && run.vitals.hyd <= 20)) return '凝润不足';
  if (action.itemId && !run.items.some(item => item.id === action.itemId && canCarryItem(item, action.room))) return '信物不在此处';
}

export function entryDelta(run: RunV3, action: Action): VitalDelta {
  if (action.kind === 'outing') {
    const cost = outingCost(run, action.dest, action.mode);
    return action.mode === 'carry' && run.research.claimed.includes('soundproof_carrier')
      ? { ...cost, press: cost.press - 8 } : cost;
  }
  const room = ROOMS[action.room];
  if (action.room === 'wetdeck') return { hyd: room.hyd, press: room.press };
  const air = AIR[run.air];
  const mist = room.shore && run.research.claimed.includes('local_mist_seat') ? 0.8 : 1;
  return {
    hyd: action.room === 'pool' ? air.pool + (run.seasonBrief.modifiers.poolRefillBonus ?? 0)
      : Math.round(room.hyd * air.shore * (run.seasonBrief.modifiers.shoreHydMul ?? 1) * mist),
    press: room.press,
  };
}

export function climateDelta(run: RunV3, target: string): VitalDelta {
  const air = run.air === 'still' && target !== 'pool' ? 0 : AIR[run.air].press;
  const fork = run.air === 'tide' && run.research.claimed.includes('ether_tuning_fork') ? 8 : 0;
  return { press: air - fork + (run.seasonBrief.modifiers.pressDelta ?? 0) };
}

export function applyVitalDelta(vitals: Readonly<Vitals>, delta: VitalDelta): Vitals {
  const hyd = clamp(vitals.hyd + (delta.hyd ?? 0), 0, vitals.hydCap);
  const press = clamp(vitals.press + (delta.press ?? 0), vitals.basePress, vitals.pressCap);
  return {
    ...vitals, hyd, press,
    zeroHydTriggered: vitals.zeroHydTriggered || (hyd === 0 && vitals.hyd > 0),
    overloadTriggered: vitals.overloadTriggered || press === vitals.pressCap,
  };
}

export function readImpact(before: Readonly<Vitals>, ...steps: readonly Readonly<Vitals>[]): Impact {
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

export function forecastAction({ run }: GameV3, action: Action): Readonly<{ allowed: boolean; reason?: string; impact?: Impact }> {
  const reason = actionProblem(run, action);
  if (reason) return { allowed: false, reason };
  const entered = applyVitalDelta(run.vitals, entryDelta(run, action));
  if (action.kind === 'outing' && action.mode === 'solo') {
    return { allowed: true, impact: readImpact(run.vitals, entered) };
  }
  const settled = applyVitalDelta(entered, climateDelta(run, action.kind === 'room' ? action.room : 'outing'));
  return { allowed: true, impact: readImpact(run.vitals, entered, settled) };
}
