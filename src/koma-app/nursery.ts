import { z } from '@koma/protocol';
import type { GameV3 } from '../game/core-types.ts';
import { nurseryDecorIds, validNurseryTank } from '../game/nursery.ts';
import { sensoryPrompt, validTrace } from '../game/nursery-memory.ts';

export const temperature = z.literal([19, 20, 21]).optional();
export const traceSchema = z.strictObject({
  touched: z.boolean(), absorbed: z.boolean(), answered: z.boolean(),
  lightReturn: z.literal(true).optional(), followed: z.literal(true).optional(),
});
const selection = z.strictObject({
  decorSlot: z.int().nonnegative(), coreSlots: z.array(z.int().nonnegative()).max(3),
  substrate: z.string(), sampleId: z.string(), firstGesture: z.string(),
  flow: z.number(), lumen: z.number(), temperature, trace: traceSchema,
});

// The host includes the command envelope in the director prompt. Resolve the
// shelf positions only against the original sealed checkpoint on the server.
export function nurseryLaunch(game: GameV3, payload: unknown) {
  const { decorSlot, coreSlots, trace, ...rest } = selection.parse(payload);
  const decorId = nurseryDecorIds(game.profile)[decorSlot];
  const draft = { ...rest, decorId, version: 2 as const };
  const coreIds = coreSlots.map(slot => game.profile.cabinet[slot]?.id);
  if (!game.run.ending || !validNurseryTank(draft) || !validTrace(draft, trace) ||
      !coreIds.every(Boolean) || new Set(coreIds).size !== coreIds.length) {
    throw new z.ZodError([]);
  }
  return { draft, coreIds, trace, prompt: sensoryPrompt(draft, trace) };
}
