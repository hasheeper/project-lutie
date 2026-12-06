// Liquid shell around a turning ether crystal. The view switch supplies its actual cut.
const responseSweepMs = 1120;

const vertex = `
  attribute vec2 position;
  varying vec2 point;
  void main() {
    point = position * 1.035;
    gl_Position = vec4(position, 0., 1.);
  }`;

const fragment = planeCount => `
  precision highp float;
  varying vec2 point;
  uniform float time, amber, pixel, frozen;
  uniform vec3 eventLight; // inward pulse, response wave position (-1 when idle), completion glint
  uniform vec4 planes[${planeCount}];
  uniform mat3 turn;
  mat2 rotation(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
  }
  float hash(vec2 cell) {
    vec3 h=fract(vec3(cell.xyx)*.1031);
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float noise(vec2 p) {
    vec2 cell=floor(p), u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),u.x),
               mix(hash(cell+vec2(0.,1.)),hash(cell+1.),u.x),u.y);
  }
  // A broad S-shaped sheet folds around the chamber of fluid. Successive
  // warps bend the fine striations with the sheet instead of sliding a pattern.
  float field(vec3 p, float t) {
    p.xz *= rotation(.22*sin(t*.23));
    p.xy *= rotation(.47 + .82*p.z + .19*sin(t*.29));
    p.x += .47*sin(2.95*p.y + 1.6*p.z - t*.55);
    p.y += .27*sin(3.6*p.x - 1.8*p.z + t*.36);
    p.x += .095*sin(6.3*p.y + 2.1*p.z + t*.46);
    p.y += .033*sin(11.*p.x + 5.*p.z - t*.41);
    return p.y + .37*sin(3.2*p.x + p.z*2.3 - t*.32)
               + .074*sin(7.0*p.x + 1.9*p.z + t*.37)
               + .065*(noise(p.xy*13.+vec2(t*.24,p.z))-.5);
  }
  // Thin-film colours recur only along a moving caustic and in the facets it crosses.
  vec3 nacre(float phase) {
    vec3 spectrum=.52+.48*cos(6.28318*(phase+vec3(.04,.71,.40)));
    return .28+.72*spectrum;
  }
  // Reflections of the window and the narrow lamps above the tank.
  vec3 chamber(vec3 d) {
    float water = .5+.5*cos(5.*atan(d.x,d.z)+2.1*d.y);
    vec3 sky=mix(vec3(.09,.24,.29),vec3(.63,.86,.87),smoothstep(-.6,.85,d.y));
    sky *= .36+.64*smoothstep(.12,.92,water);
    sky += vec3(1.,.95,.79)*pow(max(0.,dot(d,vec3(-.5003,.7204,.4803))),24.)*1.7;
    return sky;
  }

  // Only the response adds this oblique reflection to the finished material.
  float responseSweep(vec2 p, float t) {
    if (t < 0.) return 0.;
    float travel=smoothstep(0.,1.,t);
    float distanceToLight=p.y+.25*p.x-mix(-1.18,1.18,travel);
    float fade=smoothstep(0.,.24,t)*(1.-smoothstep(.60,1.,t));
    float ends=1.-.5*smoothstep(.16,1.,abs(p.x));
    return .42*fade*ends*exp(-21.*distanceToLight*distanceToLight);
  }
  void main() {
    float r=length(point), edge=1.-smoothstep(1.-pixel,1.+pixel,r);
    if(edge<=0.) { gl_FragColor=vec4(0.); return; }
    float z=sqrt(max(0.,1.-dot(point,point)));
    vec3 shell=normalize(vec3(point,z));
    vec3 eye=vec3(0.,0.,-1.), lamp=vec3(-.5003,.7204,.4803);
    float rim=pow(1.-z,2.), reflection=pow(max(0.,dot(shell,normalize(lamp-eye))),64.);
    vec3 icy=mix(vec3(.69,.91,.94),vec3(.97,.87,.68),amber);
    vec3 col=mix(vec3(.13,.38,.46),icy,rim*.64+reflection*.32);
    float alpha=.19+.36*rim;
    // Intersect the same crown, bezel and pavilion planes as the view crystal.
    vec3 origin=vec3(point/.86,2.)*turn, ray=eye*turn;
    float enter=-100., leave=100., runner=-100.;
    vec3 nearN=vec3(0.,0.,1.), farN=-nearN;
    for (int i=0;i<${planeCount};i++) {
      vec3 normal=planes[i].xyz;
      float denom=dot(normal,ray), slack=planes[i].w-dot(normal,origin);
      if (denom < -.0001) {
        float d=slack/denom;
        if (d>enter) { runner=enter; enter=d; nearN=normal; }
        else runner=max(runner,d);
      } else if (denom>.0001) {
        float d=slack/denom;
        if (d<leave) { leave=d; farN=normal; }
      } else if (slack<0.) { leave=-100.; }
    }
    vec2 bend=vec2(0.);
    float chord=leave-enter, crystal=0.;
    float wave=responseSweep(point,eventLight.y);
    if (chord>0.) {
      vec3 n=turn*nearN, back=turn*farN;
      vec3 through=refract(eye,n,1./1.72);
      vec3 inner=reflect(through,-back);
      float cut=smoothstep(0.,pixel*5.,chord);
      crystal=cut;
      bend=(through.xy*.27+back.xy*.08)*cut;
      vec3 front=chamber(reflect(eye,n)), deep=chamber(inner);
      float facetEdge=exp(-38.*(enter-runner));
      float polish=pow(max(0.,dot(n,normalize(lamp-eye))),14.);
      vec3 prism=nacre(.37+.22*back.x+.13*n.y+.072*sin(time*.22));
      float thickness=smoothstep(.0,.9,chord);
      vec3 facet=vec3(.035,.14,.20)+.24*front+.87*deep*mix(vec3(1.),prism,.53);
      facet+=prism*(.14*thickness+.44*facetEdge)+icy*.22*polish;
      facet+=icy*(eventLight.z*(.11+.8*polish+.44*facetEdge)+wave*(.15+.42*facetEdge));
      col=mix(col,facet,cut);
      alpha=mix(alpha,.66+.21*thickness+.09*polish,cut);
    }
    // Wide and narrow folds share a field, so their strands stay together as
    // they turn. The far fold is visible through clear water and bends at the cut.
    vec2 liquid=point+bend;
    float f=field(vec3(liquid,z*.54),time*.67);
    float backFold=field(vec3(point*.93-bend*.42+vec2(.16,-.17),-z*.71),time*.46)-.16;
    float fibres=noise(vec2(f*40.,liquid.x*3.+time*.12));
    float veil=exp(-36.*f*f)*(.35+.60*fibres);
    float vein=exp(-40.*abs(f-.046-.025*fibres));
    float far=exp(-48.*backFold*backFold)*(.68-.42*crystal);
    float phase=.77+.29*liquid.x-.32*liquid.y+.14*sin(2.*liquid.x+time*.20);
    vec3 silk=nacre(phase);
    col+=silk*(.74*veil+.35*vein)+nacre(phase+.24)*.59*far;
    col+=icy*.14*vein;
    alpha+=.39*veil+.24*vein+.25*far;
    vec2 heart=point-vec2(-.035,.046);
    float pin=exp(-26.*length(heart));
    float flare=exp(-abs(heart.x)*130.-abs(heart.y)*14.)+exp(-abs(heart.y)*125.-abs(heart.x)*16.);
    col+=icy*(pin+flare*.39)*(.54+1.9*eventLight.z);
    alpha+=pin*.34+flare*(.08+.45*eventLight.z);
    float lip=exp(-abs(r-.981)*133.);
    float light=reflection+.47*lip+.38*eventLight.x*exp(-10.*abs(r-.76))+.20*wave;
    col+=icy*light; alpha+=light*.65;
    col=col/(.85+.29*col);
    float gray=dot(col,vec3(.2126,.7152,.0722));
    col=mix(col,vec3(gray*.82+.055),frozen);
    alpha=clamp(alpha,0.,.98)*edge;
    gl_FragColor=vec4(clamp(col,0.,1.)*alpha,alpha);
  }`;

function crystalTurn(t) {
  const yaw=.58+t*.19, pitch=.33+.055*Math.sin(t*.22), roll=.29;
  const ca=Math.cos(yaw), sa=Math.sin(yaw), cb=Math.cos(pitch), sb=Math.sin(pitch), cg=Math.cos(roll), sg=Math.sin(roll);
  return [cg*ca-sg*sb*sa, sg*ca+cg*sb*sa, -cb*sa, -sg*cb, cg*cb, sb, cg*sa+sg*sb*ca, sg*sa-cg*sb*ca, cb*ca];
}

function shaderSurface(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:false, depth:false});
  if (!gl) return null;
  const planes = window.Lutie.Crystal.cut();
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex], [gl.FRAGMENT_SHADER,fragment(planes.length/4)]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.bindAttribLocation(program, 0, 'position');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uniform = name => gl.getUniformLocation(program, name);
  gl.uniform4fv(uniform('planes[0]'),planes);
  const time=uniform('time'), light=uniform('eventLight'), warm=uniform('amber'), gray=uniform('frozen');
  const turn=uniform('turn'), pixel=uniform('pixel');
  return (t, start, response, complete, amber, frozen) => {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniformMatrix3fv(turn,false,crystalTurn(t));
    gl.uniform1f(time,t); gl.uniform3f(light,start,response,complete);
    gl.uniform1f(warm,amber); gl.uniform1f(gray,Number(frozen));
    gl.uniform1f(pixel,1.035/canvas.width);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// A live vector surface for browsers without WebGL or after a context loss.
function vectorSurface(canvas) {
  const ctx = canvas.getContext('2d');
  // Two staggered octagons and their poles form the near and far facets.
  const ring = (y,r,phase) => Array.from({length:8},(_,k) => {
    const a=k*Math.PI/4+phase;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  });
  const waist=ring(.03,.66,0), crown=ring(.56,.31,.15), pavilion=ring(-.37,.42,Math.PI/8);
  const faces=[];
  for (let i=0;i<8;i++) {
    const j=(i+1)%8;
    faces.push([[0,.86,0],crown[i],crown[j]],[crown[i],waist[i],waist[j]],[crown[i],waist[j],crown[j]],
      [waist[i],pavilion[i],waist[j]],[waist[j],pavilion[i],pavilion[j]],[pavilion[i],[0,-.86,0],pavilion[j]]);
  }
  return (t, start, response, complete, amber, frozen) => {
    function tint(r,g,b,a) {
      if (frozen) r=g=b=Math.round((r*.2126+g*.7152+b*.0722)*.82+14);
      return 'rgba('+r+','+g+','+b+','+Math.min(1,a)+')';
    }
    const radius=canvas.width/2.07, m=crystalTurn(t);
    ctx.setTransform(radius,0,0,-radius,canvas.width/2,canvas.height/2);
    ctx.clearRect(-1.04,-1.04,2.08,2.08);
    ctx.save(); ctx.beginPath(); ctx.arc(0,0,1,0,Math.PI*2); ctx.clip();
    const body=ctx.createRadialGradient(-.12,.16,.08,0,0,1);
    body.addColorStop(0,tint(44,104,115,.21)); body.addColorStop(.77,tint(70,134,149,.23));
    body.addColorStop(1,tint(145,198,209,.46));
    ctx.fillStyle=body; ctx.fillRect(-1,-1,2,2);
    const facets=faces.map(face=>face.map(([x,y,z])=>[m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z]));
    const depth=face=>face[0][2]+face[1][2]+face[2][2];
    facets.sort((a,b)=>depth(a)-depth(b));
    const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
    const sweepY=2.36*smooth(response)-1.18;
    const sweepGain=.42*smooth(response/.24)*(1-smooth((response-.60)/.40));
    for (const [a,b,c] of facets) {
      const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
      const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
      const key=Math.max(0,(-nx*.50+ny*.72+nz*.48)/Math.hypot(nx,ny,nz));
      const x=(a[0]+b[0]+c[0])/3, y=(a[1]+b[1]+c[1])/3;
      const distanceToLight=y+.25*x-sweepY;
      const wave=sweepGain*(1-.5*smooth((Math.abs(x)-.16)/.84))*Math.exp(-21*distanceToLight*distanceToLight);
      const grad=ctx.createLinearGradient(a[0],a[1],c[0],c[1]);
      const hue=(nx/Math.hypot(nx,ny,nz)+1)*1.8+t*.12;
      const channel=(phase,base,range)=>Math.round(base+range*Math.cos(hue+phase));
      grad.addColorStop(0,tint(channel(0,164,32),channel(2,202,25),channel(4,218,23),.36+.47*key+.27*wave+.30*complete*key));
      grad.addColorStop(1,tint(channel(0,72,21),channel(2,125,17),channel(4,146,27),.30+.24*key));
      ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fill();
    }
    const silk=ctx.createLinearGradient(-.88,-.29,.95,.37);
    silk.addColorStop(0,tint(92,190,237,.25));silk.addColorStop(.28,tint(144,142,233,.43));
    silk.addColorStop(.53,tint(236,175,217,.42));silk.addColorStop(.70,tint(242,205,160,.36));
    silk.addColorStop(1,tint(120,228,206,.37));
    ctx.strokeStyle=silk;
    for(let i=0;i<19;i++) {
      const d=(i-9)*.014, phase=Math.sin(t*.31);
      ctx.globalAlpha=.17+.39*Math.pow(Math.cos((i-9)*.15),2);
      ctx.beginPath();ctx.moveTo(-1.1,-.32+d);
      ctx.bezierCurveTo(-.41,-.69+phase*.24+d,.26,.48+d,1.09,.29+phase*.22+d*.48);
      ctx.lineWidth=.028+.009*Math.sin(i*2.2);ctx.stroke();
    }
    ctx.globalAlpha=1;
    const core=ctx.createRadialGradient(-.035,.046,0,-.035,.046,.24);
    core.addColorStop(0,tint(239,253,250,.68+complete*.32)); core.addColorStop(.13,tint(211,244,245,.36+complete*.52));
    core.addColorStop(1,tint(182,229,234,0));ctx.fillStyle=core;ctx.fillRect(-.3,-.3,.6,.6);
    ctx.restore();
    ctx.strokeStyle=tint(183+Math.round(50*amber),219,227,.65+start*.3);ctx.lineWidth=.011;
    ctx.beginPath();ctx.arc(0,0,.989,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle=tint(222,245,245,.82);ctx.lineWidth=.018;
    ctx.beginPath();ctx.arc(0,0,.96,1.84,2.36);ctx.stroke();
  };
}

const tracks = [
  {rx:185,ry:61,angle:-16,period:48}, {rx:166,ry:74,angle:30,period:-64}, {rx:163,ry:86,angle:-53,period:59},
];
const svgNS='http://www.w3.org/2000/svg';
function svg(tag, attrs) {
  const el=document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  return el;
}

export function createPresenceOrb(host) {
  const layers = [0,1].map(() => svg('svg',{viewBox:'-200 -200 400 400','aria-hidden':'true'}));
  const canvas=document.createElement('canvas');
  host.append(layers[0],canvas,layers[1]);
  let surface=canvas, draw=shaderSurface(canvas);
  if (!draw) useVector();
  function useVector() {
    surface=document.createElement('canvas');
    canvas.replaceWith(surface);
    draw=vectorSurface(surface);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (surface === canvas) useVector();
    refresh();
  }, {once:true});
  const drops=[];
  for (const [i,{rx,ry,angle}] of tracks.entries()) {
    for(const [front,layer] of layers.entries()) {
      const g=svg('g',{transform:'rotate('+angle+')'});
      const path=svg('path',{d:'M '+(-rx)+' 0 A '+rx+' '+ry+' 0 0 '+(front?'0':'1')+' '+rx+' 0',fill:'none',
        stroke:front?'#95cce1':'#86a4d2','stroke-width':front?1.05:.9,opacity:i===2?.18:front?.33:.23});
      if(i===2) path.setAttribute('stroke-dasharray','1 4');
      g.append(path); layer.append(g);
    }
    for(let j=0;j<2;j++) {
      const bead=svg('g',{}), size=2.8+i*.32-j*.4;
      bead.append(svg('circle',{r:size,fill:'#3b788e','fill-opacity':.76,stroke:'#b0ddea','stroke-width':.8}),
        svg('circle',{cx:-size*.28,cy:-size*.37,r:size*.31,fill:'#edfaff'}));
      drops.push({bead,track:i,phase:i*.86+j*2.93+.48});
    }
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const ring=host.querySelector('.presence-pulse');
  const at={start:-Infinity, response:-Infinity, complete:-Infinity};
  let visible=false, frozen=false, tone=0, elapsed=0, frame=0, last=0, active=0, speed=.32;
  function paint(now=performance.now()) {
    const side=Math.round(269*Math.min(window.devicePixelRatio||1,1.5));
    if (surface.width!==side || surface.height!==side) surface.width=surface.height=side;
    const dt=last?Math.min((now-last)/1000,.08):0;
    last=now;
    const phase=(type,duration)=> {
      const n=(now-at[type])/duration;
      return !frozen && !motion.matches && n>=0 && n<1 ? n : -1;
    };
    const start=Math.sin(Math.PI*Math.max(0,phase('start',520)));
    const response=phase('response',responseSweepMs);
    const complete=Math.sin(Math.PI*Math.max(0,phase('complete',660)));
    const target=active ? 1+.24*Math.min(active-1,3) : .32;
    speed=target+(speed-target)*Math.exp(-dt*3.8);
    if (!frozen && !motion.matches) elapsed+=dt*(speed+start*.48);
    draw(elapsed,start,response,complete,tone,frozen);
    for(const {bead,track,phase} of drops) {
      const {rx,ry,angle,period}=tracks[track], a=phase+elapsed*2*Math.PI/period, tilt=angle*Math.PI/180;
      const x=rx*Math.cos(a), y=ry*Math.sin(a), front=Math.sin(a)>0, layer=layers[Number(front)];
      if(bead.parentNode!==layer) layer.append(bead);
      bead.setAttribute('transform', 'translate('+(x*Math.cos(tilt)-y*Math.sin(tilt))+' '+(x*Math.sin(tilt)+y*Math.cos(tilt))+')');
      bead.setAttribute('opacity', front?.82:.46);
    }
  }
  function tick(now) {
    frame=0; paint(now);
    if (!motion.matches && !frozen) frame=requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame); frame=0; last=0;
    if (visible && !document.hidden) tick(performance.now());
  }
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('resize',refresh);
  function inward(value=1) {
    if (!visible || frozen || motion.matches) return;
    at.start=performance.now();
    ring.getAnimations().forEach(a=>a.cancel());
    ring.animate([{opacity:0,transform:'scale(1.12)'},{opacity:.27*Math.min(1,Math.max(0,value)),offset:.38},{opacity:0,transform:'scale(.85)'}],
      {duration:520,easing:'ease-out'});
  }
  return {
    show(warm) {
      visible=true; frozen=false; active=0; speed=.32; tone=warm ? .35 : 0;
      at.start=at.response=at.complete=-Infinity;
      host.dataset.activity='idle'; host.dataset.activeCount='0';
      ring.getAnimations().forEach(a=>a.cancel()); refresh();
    },
    activity(type,count) {
      if (!visible || frozen) return;
      active=count;
      host.dataset.activity=type; host.dataset.activeCount=String(count);
      if (type==='start') inward();
      else {
        const now=performance.now();
        // Let a wave travel even when chunks arrive faster than it can cross the stone.
        if (now-at[type]>(type==='response'?responseSweepMs:660)) at[type]=now;
      }
    },
    pulse:inward,
    freeze() {
      frozen=true; host.dataset.activity='stopped';
      ring.getAnimations().forEach(a=>a.cancel()); refresh();
    },
    stop() {visible=false; ring.getAnimations().forEach(a=>a.cancel()); refresh();},
  };
}
