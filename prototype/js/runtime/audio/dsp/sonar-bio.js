import { clamp, linearFrom, rampExpSafe, setTargetSafe } from "../core/params.js";
import { envelope, filter, level, mode, noise, osc } from "./excitation.js";
/**
 * Cohesive D-major-9th luminous glass-water terminal & constellation acoustics.
 * Hover (soft D4/E4 meniscus touch) resolves naturally into Click (bright A4+D5 crystal lock).
 * Zero broadband static, zero double-hit slapback, rich breathable musical decay.
 */
export function sonar(id, v, random) {
    const at = v.at;
    if (id === 'hoverPip') {
        // Feather-light silky water-glass meniscus touch (D4/E4, warm core >94%, zero static!)
        const hz = random() < 0.5 ? 293.66 : 329.63;
        mode(v, at, hz * 0.96, hz * 1.03, 0.088, 0.36, 0.006);
        mode(v, at + 0.001, hz * 2, hz * 2.04, 0.044, 0.055, 0.005);
    }
    else if (id === 'sonarConfirm') {
        // ONE luminous crystalline glass-water chime lock (A4+D5 resolving hover's D4/E4!)
        mode(v, at, 434.0, 440.0, 0.165, 0.38, 0.003);
        mode(v, at + 0.0006, 581.0, 587.33, 0.125, 0.22, 0.0028);
        mode(v, at + 0.001, 880.0, 886.0, 0.058, 0.11, 0.0025);
        mode(v, at + 0.0012, 1174.66, 1180.0, 0.028, 0.045, 0.0022);
    }
    else if (id === 'dive') {
        // Lush submerged glass chord wash into LUTIE OS
        mode(v, at, 293.66, 220.0, 0.28, 0.3, 0.016);
        mode(v, at + 0.003, 440.0, 329.63, 0.24, 0.18, 0.018);
        mode(v, at + 0.006, 659.25, 493.88, 0.19, 0.08, 0.02);
    }
    else if (id === 'surface') {
        // Weightless ascending glass release back to observation window
        mode(v, at, 220.0, 293.66, 0.2, 0.26, 0.012);
        mode(v, at + 0.003, 329.63, 440.0, 0.17, 0.16, 0.014);
        mode(v, at + 0.006, 493.88, 587.33, 0.13, 0.075, 0.014);
    }
    else if (id === 'perception') {
        // Perception (P · Blue): luminous liquid-glass E4+B4+E5 harmonic drop
        mode(v, at, 326.0, 329.63, 0.25, 0.34, 0.004);
        mode(v, at + 0.001, 490.0, 493.88, 0.19, 0.18, 0.004);
        mode(v, at + 0.0018, 659.25, 663.0, 0.11, 0.085, 0.0035);
    }
    else if (id === 'knowledge') {
        // Knowledge (K · Gold): warm amber celesta-glass D4+A4+F#5 chord
        mode(v, at, 293.66, 293.66, 0.28, 0.34, 0.004);
        mode(v, at + 0.001, 440.0, 440.0, 0.23, 0.2, 0.004);
        mode(v, at + 0.0018, 739.99, 739.99, 0.14, 0.095, 0.0038);
    }
    else if (id === 'connect') {
        // Rewarding crystalline Dmaj9 harp-glass bloom when a star thread locks in
        mode(v, at, 293.66, 293.66, 0.4, 0.32, 0.004);
        mode(v, at + 0.0015, 440.0, 440.0, 0.36, 0.22, 0.005);
        mode(v, at + 0.016, 659.25, 659.25, 0.32, 0.14, 0.007);
        mode(v, at + 0.024, 739.99, 739.99, 0.26, 0.1, 0.008);
    }
    else if (id === 'mind') {
        // Mind (M · Prismatic): serene luminous bioluminescent Dmaj9 halo
        const halo = envelope(v, at, 0.09, 1.02, 0.34, v.out);
        const shimmer = level(v, 0.88, halo);
        osc(v, 0.52, at, 1.02, level(v, 0.12, shimmer.gain));
        for (const [hz, weight, delay] of [
            [293.66, 0.44, 0],
            [440.0, 0.28, 0.016],
            [659.25, 0.17, 0.032],
            [739.99, 0.11, 0.048],
        ]) {
            osc(v, hz, at + delay, 1.02 - delay, level(v, weight, shimmer));
        }
    }
    else if (id === 'deadPing') {
        // Cycle 7–8 Dead Ping: bone-dry hollow vacuum thud + mournful muffled collapse
        mode(v, at, 146.83, 130.0, 0.075, 0.38, 0.0035);
        mode(v, at + 0.001, 88.0, 78.0, 0.065, 0.2, 0.004);
        const choke = filter(v, 'lowpass', 260, 0.9);
        rampExpSafe(choke.frequency, 260, 95, at + 0.045, 0.34);
        choke.connect(v.out);
        mode(v, at + 0.045, 162, 68, 0.34, 0.34, 0.01, choke);
    }
    else if (id === 'cancel') {
        // Quiet downward water-silk sigh
        mode(v, at, 329.63, 246.94, 0.105, 0.18, 0.006);
    }
    else if (id === 'agentReady') {
        // Clear ascending observatory chime (A4 -> D5 glass-bell resolution) so background listeners immediately know the scene is ready.
        mode(v, at, 438.0, 440.0, 0.19, 0.34, 0.004);
        mode(v, at + 0.001, 659.25, 659.25, 0.13, 0.14, 0.0035);
        mode(v, at + 0.0015, 880.0, 880.0, 0.08, 0.06, 0.003);
        const second = at + 0.095;
        mode(v, second, 585.0, 587.33, 0.33, 0.36, 0.0035);
        mode(v, second + 0.001, 440.0, 440.0, 0.27, 0.16, 0.004);
        mode(v, second + 0.0015, 739.99, 739.99, 0.22, 0.13, 0.004);
        mode(v, second + 0.002, 1174.66, 1174.66, 0.055, 0.04, 0.0025);
    }
    else if (id === 'agentError') {
        // Distinct descending damped instrument fault (D4 -> Bb3): unmistakably blocked without harsh alarm fatigue.
        const body = filter(v, 'lowpass', 1050, 0.72);
        body.connect(v.out);
        mode(v, at, 296.0, 288.0, 0.14, 0.36, 0.005, body);
        mode(v, at + 0.001, 440.0, 430.0, 0.075, 0.11, 0.004, body);
        mode(v, at + 0.0015, 146.83, 142.0, 0.14, 0.18, 0.006, body);
        const second = at + 0.135;
        mode(v, second, 236.0, 226.0, 0.29, 0.38, 0.006, body);
        mode(v, second + 0.001, 349.23, 338.0, 0.1, 0.09, 0.005, body);
        mode(v, second + 0.0015, 116.54, 112.0, 0.27, 0.2, 0.007, body);
    }
    else {
        throw Error('Unknown sonar synth ' + id);
    }
}
/**
 * Weightless crystalline silk-thread shimmer (Studio pad preview & audit only;
 * disabled during live star dragging in lutie-bridge.ts per user preference).
 */
export class DragFilamentVoice {
    voice;
    root;
    fifth;
    tone;
    constructor(v) {
        this.voice = v;
        const at = v.at;
        this.tone = filter(v, 'lowpass', 950, 0.65);
        this.tone.connect(v.out);
        const masterEnv = level(v, 0, this.tone);
        linearFrom(masterEnv.gain, 0, 0.07, at, 0.08);
        this.root = osc(v, 329.63, at, Infinity, level(v, 0.78, masterEnv));
        this.fifth = osc(v, 493.88, at, Infinity, level(v, 0.22, masterEnv));
    }
    tension(value, at) {
        const t = clamp(value);
        const rootHz = 329.63 + 110.37 * t; // pure crystalline E4 → A4
        setTargetSafe(this.root.frequency, rootHz, at, 0.06);
        setTargetSafe(this.fifth.frequency, rootHz * 1.5, at, 0.06);
        setTargetSafe(this.tone.frequency, 820 + 680 * t, at, 0.06);
    }
    stop(at) {
        this.voice.release(at, 0.07);
    }
}
export function heartbeat(v, random) {
    // Deep gelatinous lub-dub for overload states
    for (const [offset, fromHz, toHz, dur, amp] of [
        [0, 54, 34, 0.16, 0.48],
        [0.19, 46, 30, 0.13, 0.3],
    ]) {
        mode(v, v.at + offset, fromHz, toHz, dur, amp, 0.012);
        const thump = filter(v, 'lowpass', 95, 0.8);
        thump.connect(envelope(v, v.at + offset, 0.012, dur * 0.85, amp * 0.34, v.out));
        noise(v, v.at + offset, dur, thump, 'brown', random);
    }
}
