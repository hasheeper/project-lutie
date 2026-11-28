export function clampLight(value) {
    return Math.max(0.04, Math.min(1, value));
}
export function lightFeedback(light) {
    if (light > 0.9)
        return { mood: 'overload', line: 'overload' };
    if (light < 0.2)
        return { mood: 'drowsy', line: 'dim' };
    return { mood: 'calm', line: light > 0.72 ? 'bright' : 'soft' };
}
const presets = [0.28, 0.62, 0.96];
export function care(action, light) {
    switch (action) {
        case 'light':
            return { kind: 'light', light: presets.find(value => value > light + 0.02) ?? presets[0] };
        case 'water':
            return { kind: 'water', discovery: 'cold', mood: 'curious', seconds: 4, line: 'water', pulseDelay: 0 };
        case 'feed':
            return { kind: 'feed', mood: 'curious', seconds: 6, line: 'feed', lineDelay: 2600, pulseDelay: 2100 };
    }
}
