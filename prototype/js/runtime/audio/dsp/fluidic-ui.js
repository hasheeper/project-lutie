import { clamp } from "../core/params.js";
import { filter, level, mode, osc } from "./excitation.js";
export const minnaertHz = (radiusMetres) => 3.26 / Math.max(0.0001, radiusMetres);
export function bubbleMinnaert(v, at, radius, amp = 0.4, _random) {
    const hz = minnaertHz(radius);
    const duration = clamp(radius * 9.5, 0.048, 0.125);
    mode(v, at, hz * 0.88, hz * 1.16, duration, amp * 0.82, 0.004);
    mode(v, at + 0.001, hz * 1.85, hz * 2.15, duration * 0.58, amp * 0.2, 0.0035);
}
const VOICE_SCALE = [493.88, 587.33, 659.25, 739.99, 880.0]; // B4, D5, E5, F#5, A5
/**
 * Far-focus fluidic capsule, physical thick-acrylic knock, dewdrop, and Lutie's
 * singing underwater harmonic voice. Strictly zero broadband static/noise bursts;
 * tuned harmoniously into D major-9th so every touch feels luminous and alive.
 */
export function fluidic(id, v, viscosity, warmth, random, variant) {
    const at = v.at;
    if (id === 'gelPress') {
        // Buoyant translucent water-filled glass capsule press (rounded liquid cushion + pearl glint)
        const dur = 0.095 + 0.025 * viscosity;
        const smooth = filter(v, 'lowpass', 1280 - 240 * warmth, 0.65);
        smooth.connect(v.out);
        mode(v, at, 369.99, 293.66, dur, 0.34, 0.005, smooth);
        mode(v, at + 0.004, 440.0, 493.88, dur * 1.15, 0.18, 0.006, smooth);
        mode(v, at + 0.002, 739.99, 756.0, 0.048, 0.06, 0.004, smooth);
    }
    else if (id === 'gelRelease') {
        // Gentle upward liquid-pearl lift (only triggered on deliberate press-and-hold)
        const smooth = filter(v, 'lowpass', 1180 - 200 * warmth, 0.65);
        smooth.connect(v.out);
        mode(v, at, 293.66, 369.99, 0.088, 0.24, 0.005, smooth);
        mode(v, at + 0.002, 440.0, 466.0, 0.065, 0.1, 0.005, smooth);
    }
    else if (id === 'glassTap') {
        // 10cm thick aquarium acrylic knuckle-knock:
        // 1) crisp glassy surface contact  2) hollow thick-wall cavity  3) deep water-tank resonance
        mode(v, at, 840, 818, 0.032, 0.17, 0.0025);
        mode(v, at + 0.0005, 1360, 1320, 0.02, 0.085, 0.002);
        mode(v, at + 0.0008, 268, 246, 0.115, 0.36, 0.0035);
        mode(v, at + 0.0012, 424, 404, 0.072, 0.2, 0.003);
        mode(v, at + 0.002, 146.83, 132, 0.21, 0.3, 0.006);
    }
    else if (id === 'dialTick') {
        // A damped brass detent. Keep the return contact softer than the first.
        const value = Number(variant);
        const pitch = Number.isFinite(value) ? 0.982 + 0.036 * clamp(value) : 1;
        mode(v, at, 440 * pitch, 440 * pitch, 0.056, 0.25, 0.002);
        mode(v, at, 880 * pitch, 880 * pitch, 0.027, 0.09, 0.0018);
        mode(v, at + 0.011, 369.99 * pitch, 369.99 * pitch, 0.041, 0.092, 0.002);
    }
    else if (id === 'sampleDrop') {
        bubbleMinnaert(v, at, 3.26 / 659.25, 0.36);
        mode(v, at + 0.023, 440, 440, 0.29, 0.11, 0.025);
        mode(v, at + 0.062, 293.66, 293.66, 0.34, 0.08, 0.04);
    }
    else if (id === 'submerge') {
        const weight = variant === 'sand' ? 0.64 : variant === 'decor' ? 0.82 : 1;
        mode(v, at, 220, 146.83, 0.32, 0.35 * weight, variant === 'sand' ? 0.042 : 0.012);
        mode(v, at + 0.007, 293.66, 220, 0.19, 0.17 * weight, 0.016);
        bubbleMinnaert(v, at + 0.09, 3.26 / 440, 0.15 * weight);
        bubbleMinnaert(v, at + 0.21 + random() * 0.04, 3.26 / 554.37, 0.1);
        if (variant !== 'sand')
            bubbleMinnaert(v, at + 0.398, 3.26 / 739.99, 0.065);
    }
    else if (id === 'orbBloop') {
        mode(v, at, 220, 369.99, 0.17, 0.19, 0.012);
        mode(v, at + 0.014, 369.99, 554.37, 0.12, 0.098, 0.01);
    }
    else if (id === 'hatch') {
        // Stagger the Dmaj9 voices so the high partials open after the warm centre.
        mode(v, at, 146.83, 146.83, 1.62, 0.19, 0.24);
        mode(v, at + 0.08, 220, 220, 1.52, 0.155, 0.29);
        mode(v, at + 0.21, 369.99, 369.99, 1.55, 0.105, 0.36);
        mode(v, at + 0.42, 554.37, 554.37, 1.42, 0.065, 0.38);
        mode(v, at + 0.64, 659.25, 659.25, 1.28, 0.046, 0.36);
    }
    else if (id === 'gelTouch') {
        // Warm, affectionate silicone-palm glass press + tiny luminous rising pearl
        const smooth = filter(v, 'lowpass', 1050 - 180 * warmth, 0.65);
        smooth.connect(v.out);
        mode(v, at, 196.0, 146.83, 0.135, 0.34, 0.014, smooth);
        mode(v, at + 0.004, 293.66, 246.94, 0.095, 0.16, 0.01, smooth);
        mode(v, at + 0.052, 587.33, 659.25, 0.092, 0.14, 0.008, smooth);
    }
    else if (id === 'typewriterPip') {
        // Lutie's shy, singing underwater harmonic voice (completely distinct from knocking:
        // slow 28ms singing vocal swell, high lyrical pentatonic register, subtle organic vibrato)
        const bright = variant === 'happy' || variant === 'curious' || variant === 'playful' || variant === 'wonder';
        const wistful = variant === 'drowsy' || variant === 'hollow' || variant === 'sad' || variant === 'dim';
        const pool = bright
            ? [587.33, 659.25, 739.99, 880.0]
            : wistful
                ? [440.0, 493.88, 587.33, 659.25]
                : VOICE_SCALE;
        const base = pool[Math.floor(random() * pool.length)];
        const dur = 0.165 + 0.04 * random();
        const fromHz = bright ? base * 0.955 : wistful ? base * 1.03 : base * 0.98;
        const toHz = bright ? base * 1.045 : wistful ? base * 0.945 : base * 1.022;
        const lead = mode(v, at, fromHz, toHz, dur, 0.34, 0.028);
        // Gentle organic vocal micro-vibrato so Lutie sounds alive rather than a static sine beep
        osc(v, 5.2 + 0.9 * random(), at, dur, level(v, 3.4, lead.frequency));
        // Soft upper vocal formant (sculpted gracefully by engine's pane voiceFilter)
        mode(v, at + 0.006, fromHz * 2, toHz * 2, dur * 0.8, 0.13, 0.032);
        // Tender warm undertone for rounded vocal body
        mode(v, at + 0.008, fromHz * 0.5, toHz * 0.5, dur * 0.88, 0.11, 0.034);
    }
    else if (id === 'bubbleMinnaert') {
        // Pure crystal dewdrop splash
        const r = 0.0056 + 0.0018 * random();
        bubbleMinnaert(v, at, r, 0.38, random);
        bubbleMinnaert(v, at + 0.046 + 0.016 * random(), r * 0.72, 0.18, random);
    }
    else {
        throw Error('Unknown fluidic synth ' + id);
    }
}
