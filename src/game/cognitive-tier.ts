import { findConcept, liveEdges, liveStars, starMetrics } from './concept-graph.ts';
import type { CognitiveTier, PersonaSignal, PersonaState, RunV3, SceneVoice } from './core-types.ts';

export const personaSignals = ['candid', 'clingy'] as const satisfies readonly PersonaSignal[];

export function isPersonaSignal(value: unknown): value is PersonaSignal {
  return personaSignals.some(signal => signal === value);
}

export function computeCognitiveTier({ cycle, web, tides }: Pick<RunV3, 'cycle' | 'web' | 'tides'>): CognitiveTier {
  if (cycle === 1) return 0;
  const stars = liveStars(web);
  const learned = stars.filter(star => !star.isInstinctBase).length;
  const lines = liveEdges(web).length;
  const minds = stars.filter(star => (cycle < 8 || !star.isInstinctBase) && starMetrics(web, star.id).isMind).length;
  if (!lines || !learned) return 0;
  if (learned === 1) return cycle === 8 && minds > 0 ? 1 : 0;
  // Compare with the opening network, so even a large web feels the loss of most of its words.
  const retained = cycle === 8 && tides?.learned ? learned / tides.learned : 1;
  if (cycle === 2 || learned < 4 || lines < 4 || retained < 1/3) return 1;
  // A crystallized bud stays in the ledger after the concept has faded.
  const crystal = cycle < 7 && web.buds.some(bud => !bud.fruitId && bud.status === 'crystallized' && findConcept(web, bud.concept.name)?.alive);
  if (cycle >= 4 && retained >= .75 && learned >= 6 && lines >= 7 && (minds >= 2 || crystal)) return 3;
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
