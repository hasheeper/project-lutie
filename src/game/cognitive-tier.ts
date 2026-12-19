import { findConcept, liveEdges, liveStars, starMetrics } from './concept-graph.ts';
import type { CognitiveTier, PersonaSignal, PersonaState, RunV3, SceneVoice } from './core-types.ts';

export const personaSignals = ['candid', 'clingy'] as const satisfies readonly PersonaSignal[];

export function isPersonaSignal(value: unknown): value is PersonaSignal {
  return personaSignals.some(signal => signal === value);
}

export function computeCognitiveTier({ cycle, web }: Pick<RunV3, 'cycle' | 'web'>): CognitiveTier {
  if (cycle === 1) return 0;
  const stars = liveStars(web);
  const learned = stars.filter(star => !star.isInstinctBase).length;
  const lines = liveEdges(web).length;
  if (learned < 2 || lines < 1) return 0;
  if (cycle === 2 || learned < 4 || lines < 4) return 1;
  const minds = stars.filter(star => starMetrics(web, star.id).isMind).length;
  // A crystallized bud stays in the ledger after the concept has faded.
  const crystal = web.buds.some(bud => !bud.fruitId && bud.status === 'crystallized' && findConcept(web, bud.concept.name)?.alive);
  if (cycle >= 4 && learned >= 6 && lines >= 7 && (minds >= 2 || crystal)) return 3;
  return minds >= 1 ? 2 : 1;
}

export function sceneVoice(run: RunV3): SceneVoice {
  const tier = computeCognitiveTier(run);
  const waning = run.cycle >= 7;
  const keepVoice = tier === 3 || (waning && tier === 2);
  return { tier, waning, archetype: keepVoice ? run.persona.archetype : 'none' };
}

export function canProposePersona({ turn, persona }: RunV3) {
  return turn?.voice?.tier === 3 && !turn.outing && persona.archetype === 'none';
}

export function nextPersona(run: RunV3, signal?: PersonaSignal): PersonaState {
  const { persona, slice } = run;
  if (persona.archetype !== 'none') return persona;
  if (!canProposePersona(run) || !isPersonaSignal(signal)) return { archetype: 'none' };
  if (persona.pendingCandidate === signal && persona.updatedAtSlice === slice - 1) {
    return { archetype: signal, updatedAtSlice: slice };
  }
  return { archetype: 'none', pendingCandidate: signal, updatedAtSlice: slice };
}
