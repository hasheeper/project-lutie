// Self-contained module. Delay lengths and stereo pickup positions use Dattorro's 29.761 kHz reference clock.
export const processorSource = `
class Line {
  constructor(length) {
    this.data = new Float32Array(length + 4);
    this.size = this.data.length;
    this.index = 0;
  }
  tap(delay) {
    let pos = this.index - delay;
    if (pos < 0) pos += this.size;
    const i = Math.floor(pos), j = i + 1 === this.size ? 0 : i + 1;
    return this.data[i] + (pos - i) * (this.data[j] - this.data[i]);
  }
  write(x) {
    this.data[this.index] = x;
    if (++this.index === this.size) this.index = 0;
  }
  pass(x, delay, gain) {
    const z = this.tap(delay);
    const y = z - gain * x;
    this.write(x + gain * y);
    return y;
  }
}
class Chamber extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [['preDelay',.018,0,.15],['bandwidth',.62,.03,1],
      ['inputDiffusion1',.75,0,.85],['inputDiffusion2',.625,0,.85],
      ['decay',.66,0,.995],['decayDiffusion1',.70,0,.82],['decayDiffusion2',.5,0,.8],
      ['damping',.52,.01,.99],['excursion',.35,0,1]].map(([name,defaultValue,minValue,maxValue]) =>
        ({name,defaultValue,minValue,maxValue,automationRate:'k-rate'}));
  }
  constructor() {
    super();
    this.running = true;
    this.port.onmessage = () => { this.running = false; };
    this.scale = sampleRate / 29761;
    this.lengths = [142,107,379,277,672,4453,1800,3720,908,4217,2656,3163].map(n=>Math.max(1,Math.round(n*this.scale)));
    this.lines = this.lengths.map(n=>new Line(n + Math.ceil(.003*sampleRate)));
    this.predelay = new Line(Math.ceil(.15*sampleRate)+1);
    this.band = this.left = this.right = this.dampL = this.dampR = this.phase = 0;
    this.step = 2*Math.PI*.37/sampleRate;
  }
  process(inputs, outputs, p) {
    if (!this.running) return false;
    const out = outputs[0], input = inputs[0], a = input[0], b = input[1];
    const l = this.lines, d = this.lengths, s = this.scale;
    const pred = p.preDelay[0]*sampleRate, bw = p.bandwidth[0], damping = 1-p.damping[0];
    const i1 = p.inputDiffusion1[0], i2 = p.inputDiffusion2[0];
    const t1 = -p.decayDiffusion1[0], t2 = p.decayDiffusion2[0], feedback = p.decay[0];
    const excursion = p.excursion[0]*.0015*sampleRate;
    for(let i=0; i<out[0].length; i++) {
      const tiny = (i & 1) ? 1e-20 : -1e-20;
      const x = (a ? (b ? .5*(a[i]+b[i]) : a[i]) : 0) + tiny;
      const delayed = pred >= 1 ? this.predelay.tap(pred) : x;
      this.predelay.write(x);
      this.band += bw*(delayed-this.band) + tiny;
      let v = l[0].pass(this.band,d[0],i1);
      v = l[1].pass(v,d[1],i1); v = l[2].pass(v,d[2],i2); v = l[3].pass(v,d[3],i2);
      const left = l[4].pass(v+this.right*feedback,d[4]+excursion*Math.sin(this.phase),t1);
      const right = l[8].pass(v+this.left*feedback,d[8]+excursion*Math.cos(this.phase),t1);
      const longL = l[5].tap(d[5]), longR = l[9].tap(d[9]);
      l[5].write(left); l[9].write(right);
      this.dampL += damping*(longL-this.dampL)+tiny;
      this.dampR += damping*(longR-this.dampR)+tiny;
      const diffuseL = l[6].pass(this.dampL*feedback,d[6],t2);
      const diffuseR = l[10].pass(this.dampR*feedback,d[10],t2);
      this.left = l[7].tap(d[7]); this.right = l[11].tap(d[11]);
      l[7].write(diffuseL); l[11].write(diffuseR);
      out[0][i] = .20*(l[9].tap(266*s)+l[9].tap(2974*s)-l[10].tap(1913*s)+l[11].tap(1996*s)-l[5].tap(1990*s)-l[6].tap(187*s)-l[7].tap(1066*s));
      if(out.length>1) out[1][i] = .20*(l[5].tap(353*s)+l[5].tap(3627*s)-l[6].tap(1228*s)+l[7].tap(2673*s)-l[9].tap(2111*s)-l[10].tap(335*s)-l[11].tap(121*s));
      this.phase += this.step;
      if(this.phase >= 2*Math.PI) this.phase -= 2*Math.PI;
    }
    return true;
  }
}
registerProcessor('koma-dattorro-v1',Chamber);
`;
