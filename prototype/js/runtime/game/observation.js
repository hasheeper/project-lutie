/** A knock can discover Pulse independently of Lutie's current performance. */
export function knock(mode, onControl) {
    if (onControl || mode === 'map' || mode === 'web' || mode === 'archive')
        return null;
    return { discovery: 'pulse' };
}
