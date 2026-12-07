export const dbfs = (amplitude) => 20 * Math.log10(Math.max(1e-8, amplitude));
// Iterative radix-2 FFT. The caller reuses the window and scratch arrays for the entire recording.
function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        while (j & bit) {
            j ^= bit;
            bit >>= 1;
        }
        j ^= bit;
        if (i < j) {
            const t = re[i];
            re[i] = re[j];
            re[j] = t;
        }
    }
    for (let size = 2; size <= n; size *= 2) {
        const angle = (-2 * Math.PI) / size, wr = Math.cos(angle), wi = Math.sin(angle);
        for (let i = 0; i < n; i += size) {
            let r = 1, s = 0;
            for (let j = i; j < i + size / 2; j++) {
                const k = j + size / 2, a = re[k] * r - im[k] * s, b = re[k] * s + im[k] * r;
                re[k] = re[j] - a;
                im[k] = im[j] - b;
                re[j] += a;
                im[j] += b;
                const next = r * wr - s * wi;
                s = r * wi + s * wr;
                r = next;
            }
        }
    }
}
export function analyse(pcm) {
    const { length, sampleRate, numberOfChannels: channels } = pcm;
    const n = 2048, re = new Float64Array(n), im = new Float64Array(n);
    const window = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((i * 2 * Math.PI) / (n - 1)));
    const power = new Float64Array(n / 2 + 1);
    const frame = Math.max(1, Math.round(0.05 * sampleRate));
    const frames = new Float64Array(Math.ceil(length / frame));
    let bad = 0, peak = 0, tail = 0, square = 0, dc = 0;
    for (let ch = 0; ch < channels; ch++) {
        const data = pcm.getChannelData(ch);
        let sum = 0;
        for (let i = 0; i < length; i++) {
            const x = data[i];
            if (!Number.isFinite(x)) {
                bad++;
                continue;
            }
            const sq = x * x;
            peak = Math.max(peak, Math.abs(x));
            sum += x;
            square += sq;
            frames[Math.floor(i / frame)] += sq;
            if (i >= length - frame)
                tail += sq;
        }
        dc = Math.max(dc, Math.abs(sum / length));
        for (let offset = -n / 2; offset < length; offset += n / 2) {
            let energy = 0;
            for (let i = 0; i < n; i++) {
                const x = data[offset + i];
                re[i] = Number.isFinite(x) ? x * window[i] : 0;
                energy += re[i] * re[i];
            }
            if (!energy)
                continue;
            im.fill(0);
            fft(re, im);
            for (let i = 0; i < power.length; i++)
                power[i] += (re[i] * re[i] + im[i] * im[i]) * (i === 0 || i === n / 2 ? 1 : 2);
        }
    }
    let all = 0, warm = 0, fatigue = 0, high = 0, silent = 0;
    for (let i = 0; i < power.length; i++) {
        const hz = (i * sampleRate) / n, e = power[i];
        all += e;
        if (hz >= 120 && hz <= 450)
            warm += e;
        if (hz >= 1000 && hz <= 4000)
            fatigue += e;
        if (hz > 1500)
            high += e;
    }
    for (let i = 0; i < frames.length; i++) {
        const samples = Math.min(frame, length - i * frame);
        if (dbfs(Math.sqrt(frames[i] / (samples * channels))) <= -48)
            silent += samples;
    }
    return {
        bad,
        peakDb: dbfs(peak),
        rmsDb: dbfs(Math.sqrt(square / (length * channels))),
        dc,
        tailDb: dbfs(Math.sqrt(tail / (Math.min(length, frame) * channels))),
        fatigue: all ? fatigue / all : 0,
        warm: all ? warm / all : 0,
        high: all ? high / all : 0,
        silence: silent / length,
    };
}
export function wav(pcm) {
    const channels = pcm.numberOfChannels, bytes = pcm.length * channels * 2;
    const out = new ArrayBuffer(44 + bytes), view = new DataView(out);
    const tag = (s, at) => {
        for (let i = 0; i < s.length; i++)
            view.setUint8(at + i, s.charCodeAt(i));
    };
    tag('RIFF', 0);
    view.setUint32(4, 36 + bytes, true);
    tag('WAVEfmt ', 8);
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, pcm.sampleRate, true);
    view.setUint32(28, pcm.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    tag('data', 36);
    view.setUint32(40, bytes, true);
    for (let ch = 0; ch < channels; ch++) {
        const data = pcm.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
            const x = Math.max(-1, Math.min(1, data[i]));
            view.setInt16(44 + 2 * (i * channels + ch), Math.round(x * (x < 0 ? 32768 : 32767)), true);
        }
    }
    return new Blob([out], { type: 'audio/wav' });
}
