/** A knock can discover Pulse independently of Lutie's current performance. */
export function knock(mode: string, onControl: boolean) {
  if (onControl || mode === 'map' || mode === 'web' || mode === 'archive') return null;
  return { discovery: 'pulse' } as const;
}
