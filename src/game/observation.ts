/** Every accepted knock gets a reaction, even when Pulse is already known. */
export function knock(mode: string, onControl: boolean) {
  if (onControl || mode === 'map' || mode === 'web' || mode === 'archive') return null;
  return { discovery: 'pulse', mood: 'curious', seconds: 4, line: 'tap' } as const;
}
