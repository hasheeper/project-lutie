export function createPlaybackContext() {
    try {
        return new AudioContext({ sampleRate: 48000 });
    }
    catch {
        return new AudioContext();
    }
}
