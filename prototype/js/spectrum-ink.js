// One thin exposure between the two existing WEB orbits. It never moves a socket or a body.
const colours = [[140, 208, 255], [255, 202, 124], [218, 204, 241]];
const axes = ['p','k','m'];
const tau = 2 * Math.PI, start = -Math.PI/2;
const mix = (a,b,k) => a.map((v,i) => v + (b[i]-v)*k);
const rgba = (c, alpha) => 'rgba('+c.map(Math.round).join(',')+','+alpha+')';

export function spectrumColour(s) {
  if (!s) return null;
  const sum = s.p+s.k+s.m;
  return sum ? colours[0].map((_,i) => axes.reduce((v,a,j) => v+s[a]*colours[j][i],0)/sum) : [180,206,225];
}

export function spectrumInk(source) {
  let previous = new Map(), changed = -Infinity;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function current(id, settled) {
    const next = source.get().readings.get(id)?.spectrum;
    if (!next || settled) return next;
    const t = reduce.matches ? 1 : Math.min(1,(performance.now()-changed)/760);
    const old = previous.get(id);
    if (t >= 1 || !old) return next;
    const k = t*t*(3-2*t);
    const lerp = axis => old[axis] + (next[axis]-old[axis])*k;
    return {p:lerp('p'),k:lerp('k'),m:lerp('m'),empty:lerp('empty')};
  }
  source.subscribe((next, old) => {
    // A second comparison can start while the first exposure is still receding.
    const t = reduce.matches ? 1 : Math.min(1,(performance.now()-changed)/760);
    const k = t*t*(3-2*t);
    const from = new Map();
    for (const [id,n] of old.readings) {
      const prior = previous.get(id);
      from.set(id,prior && t < 1 ? Object.fromEntries([...axes,'empty'].map(a => [a,prior[a]+(n.spectrum[a]-prior[a])*k])) : n.spectrum);
    }
    previous=from; changed=performance.now();
  });
  return {
    tone(id, settled = false) {
      return spectrumColour(current(id, settled));
    },
    caption(id) {
      const star=source.get().readings.get(id);
      return star?.frozenSlice ? '已霜封' : star?.texture.label;
    },
    orbit(ctx,id,x,y,r,alpha,settled = false) {
      const s=current(id, settled); if (!s) return;
      const arcs=axes.filter(k => s[k] > 0), full=s.empty <= 1e-6;
      const finish=start+tau*(full ? 1 : 1-s.empty);
      ctx.save(); ctx.translate(x,y);
      if (!full) {
        ctx.setLineDash([1,3.8]); ctx.strokeStyle='rgba(163,193,207,.22)'; ctx.globalAlpha=Math.min(1,alpha);
        ctx.lineWidth=.75; ctx.beginPath(); ctx.arc(0,0,r,finish,start+tau); ctx.stroke(); ctx.setLineDash([]);
      }
      if (arcs.length) {
        const gradient=ctx.createConicGradient(start,0,0);
        const color=a => colours[axes.indexOf(a)];
        const stop=(t,c,a=1) => gradient.addColorStop(Math.min(1,t),rgba(c,a));
        let at=0;
        arcs.forEach((a,i) => {
          const v=s[a], c=color(a), feather=Math.min(.024,v/3);
          stop(at,i||full ? mix(color(arcs[(i+arcs.length-1)%arcs.length]),c,.5) : c, i || full ? 1 : .15);
          stop(at+feather,c); stop(at+v-feather,c);
          const continues = i<arcs.length-1 || full;
          stop(at+v,continues ? mix(c,color(arcs[(i+1)%arcs.length]),.5) : c, continues ? 1 : .15);
          at+=v;
        });
        ctx.lineCap='round';ctx.strokeStyle=gradient;ctx.beginPath();ctx.arc(0,0,r,start,finish);
        ctx.globalAlpha=Math.min(1,alpha*.075);ctx.lineWidth=3;ctx.stroke();
        ctx.globalAlpha=Math.min(1,alpha*.50);ctx.lineWidth=1;ctx.stroke();
      }
      ctx.restore();
    },
  };
}
