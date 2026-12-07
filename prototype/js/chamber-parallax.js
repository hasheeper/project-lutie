// The portrait and bubbles sit in front of the plants. Only the corner rocks occlude them.
const manifestURL = new URL('../../references/game-hud/backgrounds/observation/plates.json', import.meta.url);
const assets = [
  new URL('../../references/game-hud/backgrounds/observation/l01.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l02.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l03.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l04.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l05.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l06.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l07.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l08.webp', import.meta.url),
  new URL('../../references/game-hud/backgrounds/observation/l09.webp', import.meta.url),
];
// The camera carries the room. Only the small disparity about the brass window plane
// can reveal underpaint. The beam, wall and foot of the wall share a single plane.
const depth = [3.2, 3.2, 0, 0, 0, -1.8, -3.2, -3.2, -7.2];
// Nearly linear near the centre; bank gently at the edges, even with the system slider raised.
const cameraTravel = v => v / Math.sqrt(1 + .25*v*v);
const blendTime = .18;

const vertex = `
  attribute vec2 uv;
  uniform vec4 rect, crop;
  uniform vec2 shift;
  uniform float time, bend;
  varying vec2 point;
  void main() {
    point = uv;
    vec2 pos = rect.xy + uv * rect.zw;
    float tip = (1.0 - uv.y) * (1.0 - uv.y);
    float current = sin(time * .72 + rect.x * .012 + uv.y * .8)
                  + .28 * sin(time * 1.19 + pos.x * .017 - uv.y);
    pos.x += bend * tip * current;
    vec2 screen = (pos + shift - crop.xy) / crop.zw;
    gl_Position = vec4(screen * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  }`;

const fragment = `
  precision highp float;
  uniform sampler2D plate;
  uniform vec2 texel;
  uniform float water, softness, time;
  varying vec2 point;
  void main() {
    vec4 base = texture2D(plate, point);
    if (water > 0. && base.a > .001) {
      vec2 px = point / texel;
      float swell = sin(dot(px, vec2(.013, .031)) - time * .79);
      float ripple = sin(dot(px, vec2(-.024, .091)) + time * 1.16 + swell * .67);
      vec2 wave = vec2(4.2*swell + 2.4*ripple,
                       1.85*sin(dot(px, vec2(.019, .041)) + time*.69) + 1.05*ripple);
      // Sample the original matte below the fragment; taper the moving water into the curved beam.
      float bank = .32*texture2D(plate, point + vec2(0.,5.)*texel).a
                 + .38*texture2D(plate, point + vec2(0.,12.)*texel).a
                 + .30*texture2D(plate, point + vec2(0.,21.)*texel).a;
      float flow = water * bank * smoothstep(.6, 1., base.a);
      vec4 wet = texture2D(plate, point + wave * texel * flow);
      float silver = smoothstep(.43, .78, dot(wet.rgb, vec3(.22,.65,.13)));
      wet.rgb *= 1. + .044 * silver * ripple * flow;
      base.rgb = mix(base.rgb, wet.rgb, smoothstep(.97, 1., wet.a) * flow);
    } else if (softness > 0.) {
      vec2 d = softness * texel;
      base = .5 * base + .125 * (texture2D(plate, point + d) + texture2D(plate, point - d)
           + texture2D(plate, point + vec2(d.x, -d.y)) + texture2D(plate, point + vec2(-d.x, d.y)));
    }
    gl_FragColor = base;
  }`;

function makePane(canvas, onLost) {
  const gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:true, depth:false, stencil:false,
    antialias:false, powerPreference:'low-power'});
  if (!gl) throw new Error('WebGL unavailable');
  canvas.addEventListener('webglcontextlost', onLost);
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error(gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  // A plain quad for rigid pieces, a small mesh for a plant bent from its own root.
  const verts = [];
  function grid(columns,rows) {
    for (let y=0;y<rows;y++) for (let x=0;x<columns;x++) {
      const x0=x/columns, x1=(x+1)/columns, y0=y/rows, y1=(y+1)/rows;
      verts.push(x0,y0, x1,y0, x0,y1, x0,y1, x1,y0, x1,y1);
    }
  }
  grid(1,1);
  grid(6,16);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  const uv=gl.getAttribLocation(program,'uv');
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
  const uniform=Object.fromEntries(['rect','crop','shift','time','bend','water','softness','texel'].map(
    name=>[name,gl.getUniformLocation(program,name)]));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const parts=[];
  return {
    async upload(bitmap,box,layer) {
      const [x,y,right,bottom]=box, w=right-x, h=bottom-y;
      const whole = !x && !y && w===bitmap.width && h===bitmap.height;
      const tile=whole ? bitmap : await createImageBitmap(bitmap,x,y,w,h,{premultiplyAlpha:'premultiply'});
      try {
        const texture=gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile);
        if (gl.getError()!==gl.NO_ERROR) throw new Error('Texture allocation failed');
        parts.push({x,y,w,h,texture,layer});
      } finally { if (!whole) tile.close(); }
    },
    draw(crop,eyeX,eyeY,time,motion) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4fv(uniform.crop,crop);
      gl.uniform1f(uniform.time,time);
      for (const {x,y,w,h,texture,layer} of parts) {
        const grass=layer===2 || layer===8;
        const rootDepth=layer===8 && x<crop[2]*.5 ? depth[5] : depth[layer-1];
        gl.uniform2f(uniform.shift,eyeX*rootDepth,eyeY*rootDepth*.18);
        gl.uniform4f(uniform.rect,x,y,w,h);
        gl.uniform2f(uniform.texel,1/w,1/h);
        gl.uniform1f(uniform.bend,grass ? Math.min(h*.035,7)*motion : 0);
        gl.uniform1f(uniform.water,layer===3 ? motion : 0);
        gl.uniform1f(uniform.softness,layer<=2 || layer===9 ? .75*Math.max(Math.abs(eyeX),Math.abs(eyeY)) : 0);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.drawArrays(gl.TRIANGLES,grass?6:0,grass?6*16*6:6);
      }
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost',onLost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export function installChamber(stage,L) {
  const scene=stage.querySelector('.scene'), motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
  const camera=scene.parentElement, portrait=camera.querySelector('.lutie');
  const sceneDepth=Number(scene.dataset.depth), portraitDepth=Number(portrait.dataset.depth);
  let panes, loading, crop, sourceSize, sourceScale=1, panLimit=0, enabled=false, failed=false;
  let startTimer, freeTimer, elapsed=0, lastDraw=-1, lastX=0, lastY=0;
  let recentering=false, mix=0;
  function wanted() {
    return stage.dataset.route!=='title' && stage.dataset.mode==='observe' && stage.dataset.place==='window' && stage.dataset.view==='human'
      && !document.hidden && !motionQuery.matches && L.store.get('parallax')>0
      && (navigator.deviceMemory ?? 8)>2 && typeof createImageBitmap==='function';
  }
  function setMix(value) {
    mix=value;
    stage.toggleAttribute('data-chamber-blend', value<1);
    camera.style.setProperty('--chamber-opacity', value);
  }
  function deactivate() {
    stage.removeAttribute('data-chamber-layers');
    stage.removeAttribute('data-chamber-blend');
    camera.style.transform='';
    camera.style.removeProperty('--chamber-opacity');
    enabled=false;
    recentering=false;
  }
  function release() {
    deactivate();
    if (panes) for (const {canvas,renderer} of panes) { renderer.dispose(); canvas.remove(); }
    panes=null;
  }
  function suspend() {
    deactivate();
    if (panes) freeTimer=setTimeout(release, motionQuery.matches || document.hidden ? 0 : 10000);
  }
  function resize() {
    if (!panes) return;
    const box=scene.getBoundingClientRect();
    const [w,h]=sourceSize, cover=Math.max(box.width/w,box.height/h);
    const cw=box.width/cover,ch=box.height/cover;
    // Same cover and 50% 44% focal point as the static plate.
    crop=[(w-cw)*.5,(h-ch)*.44,cw,ch];
    sourceScale=scene.clientWidth/cw;
    // Leave enough real artwork outside the port for the nearest rock at maximum system gain.
    panLimit=Math.max(0,(scene.clientWidth-stage.clientWidth)/2 - 2 - 2*Math.abs(depth[8])*sourceScale);
    const dpr=Math.min(window.devicePixelRatio || 1, 1.25, w/box.width);
    const width=Math.max(1,Math.round(box.width*dpr)), height=Math.max(1,Math.round(box.height*dpr));
    for (const {canvas} of panes) if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width; canvas.height=height;
    }
    lastDraw=-1;
  }
  function activate() {
    enabled=true;
    elapsed=0;
    resize();
    for (const {renderer} of panes) renderer.draw(crop,0,0,0,0);
    setMix(0);
    stage.setAttribute('data-chamber-layers','');
  }
  async function load() {
    const request=new AbortController();
    loading=request;
    const built=[];
    try {
      const response=await fetch(manifestURL,{signal:request.signal});
      if (!response.ok) throw new Error('Missing chamber manifest');
      const {size,regions}=await response.json();
      if (regions.length!==9) throw new Error('Incomplete chamber plates');
      const lost=()=>{ if (!request.signal.aborted) { failed=true; request.abort(); release(); } };
      for (const name of ['back','near']) {
        const canvas=document.createElement('canvas');
        canvas.className='chamber__'+name;
        canvas.setAttribute('aria-hidden','true');
        built.push({canvas,renderer:makePane(canvas,lost)});
      }
      for (const [index,boxes] of regions.entries()) {
        const url=assets[index];
        const layer = index + 1;
        const pane = layer === 9 ? built[1] : built[0];
        const res=await fetch(url,{signal:request.signal});
        if (!res.ok) throw new Error('Missing '+url.pathname);
        const bitmap=await createImageBitmap(await res.blob(),{premultiplyAlpha:'premultiply'});
        try {
          if (bitmap.width!==size[0] || bitmap.height!==size[1]) throw new Error('Misaligned '+url.pathname);
          for (const box of boxes) {
            request.signal.throwIfAborted();
            await pane.renderer.upload(bitmap,box,layer);
          }
        } finally { bitmap.close(); }
      }
      request.signal.throwIfAborted();
      if (!wanted()) return;
      sourceSize=size;
      scene.append(built[0].canvas);
      stage.querySelector('.motes').after(built[1].canvas);
      panes=built;
      activate();
    } catch (error) {
      if (!request.signal.aborted) { failed=true; console.warn('Observation chamber uses the still plate.',error); }
    } finally {
      if (panes!==built) for (const {renderer,canvas} of built) { renderer.dispose(); canvas.remove(); }
      if (loading===request) loading=null;
    }
  }
  function sync() {
    clearTimeout(startTimer);
    clearTimeout(freeTimer);
    if (stage.dataset.route==='title') {
      loading?.abort();
      loading=null;
      release();
      return;
    }
    if (wanted() && !failed) {
      recentering=false;
      if (panes && !enabled) activate();
      else if (!panes && !loading) startTimer=setTimeout(load,120);
    } else {
      if (loading) { loading.abort(); loading=null; }
      if (enabled && stage.dataset.mode!=='observe' && stage.dataset.place==='window' && stage.dataset.view==='human'
        && !document.hidden && !L.reducedMotion && !motionQuery.matches) recentering=true;
      else suspend();
    }
  }
  const observer=new MutationObserver(sync);
  observer.observe(stage,{attributes:true,attributeFilter:['data-mode','data-place','data-view','data-route']});
  L.store.on('parallax',sync,true);
  motionQuery.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('pagehide',()=>{ clearTimeout(startTimer); clearTimeout(freeTimer); loading?.abort(); release(); });
  sync();
  return {
    get active() { return enabled; },
    resize,
    draw(t,dt,x,y) {
      if (!enabled) return;
      // Blend the two plates only once their framing nearly matches.
      if (!recentering || Math.max(Math.abs(x),Math.abs(y))<.012) {
        const next=recentering ? Math.max(0,mix-dt/blendTime) : Math.min(1,mix+dt/blendTime);
        if (next!==mix) setMix(next);
      }
      if (recentering && mix===0) { suspend(); return; }
      elapsed+=dt;
      const travelX=cameraTravel(x), travelY=cameraTravel(y);
      const moving=Math.max(Math.abs(travelX-lastX),Math.abs(travelY-lastY))>.008;
      if (t-lastDraw < 1/(moving ? 60 : 30)-.001) return;
      lastDraw=t;
      lastX=travelX; lastY=travelY;
      const strength=Math.min(1,elapsed/.45);
      const eyeX=travelX*strength, eyeY=travelY*strength;
      const panX=L.lerp(x*sceneDepth,Math.max(-panLimit,Math.min(panLimit,-eyeX*40*sourceScale)),mix);
      const panY=L.lerp(y*sceneDepth*.6,-eyeY*2.5*sourceScale,mix);
      const portraitX=L.lerp(x*portraitDepth-panX,-eyeX*3.4*sourceScale,mix);
      const portraitY=L.lerp(y*portraitDepth*.6-panY,-eyeY*.6*sourceScale,mix);
      camera.style.transform=`translate3d(${panX.toFixed(2)}px,${panY.toFixed(2)}px,0)`;
      portrait.style.transform=`translate3d(${portraitX.toFixed(2)}px,${portraitY.toFixed(2)}px,0)`;
      for (const {renderer} of panes) renderer.draw(crop,eyeX,eyeY,elapsed,strength);
    },
  };
}
