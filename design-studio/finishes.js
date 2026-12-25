import * as T from './vendor/three.module.js';

// The HUD displays a depth diagram on glass. The backplate, partitions
// and samples share the console's sea tint, with a single bright upper lip.
function displayGlass(tint,opacity,{base=false}={}) {
  return new T.ShaderMaterial({
    defines:base?{GLASS_BASE:1}:{},
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color(tint)},density:{value:opacity}},
    vertexShader:`
      varying vec3 facing;
      varying vec2 local;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        // A pane's narrow top face is often less than one pixel across.
        // Give it one value instead of compressing the full lip into that pixel.
        local=abs(normal.y)>.99 ? vec2(.5) : uv;
        facing=normalMatrix*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 facing;
      varying vec2 local;
      varying vec3 world;
      uniform vec3 tint;
      uniform float density;
      void main(){
        float facingLen=length(facing);
        float angle=clamp(1.-(facingLen>1e-6?abs(facing.z/facingLen):1.),0.,1.);
        vec2 uvLocal=clamp(local,0.,1.);
        float wash=clamp(.5+.5*cos(.83*world.x+.51*world.z-.42*world.y),0.,1.);
        float w2=wash*wash;float w4=w2*w2;float gleam=w4*w4*wash;
        float y2=uvLocal.y*uvLocal.y;float y4=y2*y2;float y8=y4*y4;float lip=y8*y8*y2*uvLocal.y;
        float edge=angle*angle*angle;
        float alpha=density+.13*edge+.16*lip;
        vec3 light=tint*(.66+.36*wash+.31*uvLocal.y);
        light+=vec3(.25,.52,.58)*(.12*edge+(.13+.58*gleam)*lip);
        #ifdef GLASS_BASE
          // Fade the rear edge under the upper rooms so it never cuts across a floor.
          float distanceToRim=min(6.45-abs(world.x),4.2-abs(world.z));
          float bevel=smoothstep(-2.5,-2.335,world.y);
          light*=.30+.67*bevel;
          light+=vec3(.014,.034,.037)*gleam;
          float rim=exp(-18.*max(0.,distanceToRim));
          light+=vec3(.06,.135,.17)*rim*bevel;
          alpha+=rim*.27;
          float back=min(6.45-world.x,4.2-world.z);
          float front=min(6.45+world.x,4.2+world.z);
          alpha*=mix(1.,smoothstep(0.,2.4,back),smoothstep(.6,2.5,front));
          float returnLight=exp(-125.*abs(distanceToRim-.095));
          light+=vec3(.13,.33,.36)*returnLight*bevel*(.24+.76*gleam);
          light+=vec3(.047,.088,.092)*exp(-front*2.2)*bevel*wash;
        #else
          // Fade towards the foot and catch more light near the ends.
          float endSpan=clamp(abs(2.*uvLocal.x-1.),0.,1.);
          float ends=endSpan*endSpan*endSpan;
          alpha*=.51+.39*smoothstep(0.,.94,uvLocal.y)+.16*ends;
          light*=.76+.26*ends;
        #endif
        gl_FragColor=vec4(light,alpha);
      }`,
  });
}

// The two end plates carry the same fine circular marks as the console.
// Draw the transparent liquid and the outline in a single pass between them.
function cultureGlass({plate=false}={}) {
  return new T.ShaderMaterial({
    defines:plate?{PLATE:1}:{},
    transparent:true,depthWrite:plate,
    vertexShader:`
      varying vec3 viewNormal;
      varying vec2 surface;
      void main(){
        viewNormal=normalMatrix*normal;
        surface=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 viewNormal;
      varying vec2 surface;
      float stroke(float distanceToLine,float width){
        float aa=max(.0001,fwidth(distanceToLine)*.58);
        return 1.-smoothstep(width-aa,width+aa,abs(distanceToLine));
      }
      void main(){
        float nLen=length(viewNormal);
        vec3 n=nLen>1e-6?viewNormal/nLen:vec3(0.,0.,1.);
        float h=clamp(surface.y,0.,1.);
        const vec3 ice=vec3(.48,.84,.87);
        const vec3 mint=vec3(.23,1.,.86);
        #ifdef PLATE
          vec2 p=surface*2.-1.;
          float r=length(p);
          float ring=stroke(r-.78,.018);
          float rim=stroke(r-.98,.02);
          if(dot(n,viewMatrix[1].xyz)>.95){
            vec3 face=mix(vec3(.042,.159,.193),vec3(.083,.239,.273),smoothstep(.34,.82,r));
            face+=ice*(.57*rim+.16*ring+.10*smoothstep(.76,.81,r));
            float arc=smoothstep(.29,.45,p.y-p.x);
            face+=mint*(ring*arc+.04*smoothstep(-.6,1.35,p.y-p.x));
            gl_FragColor=vec4(face,.83);
          }else{
            float nx2=n.x*n.x;
            vec3 side=vec3(.055,.145,.179)+ice*(.09*h+.13*nx2*nx2*nx2);
            gl_FragColor=vec4(side,.74);
          }
        #else
          float chord=sqrt(max(0.,1.-n.x*n.x));
          float edge=1.-chord;
          float level=.91-.017*edge;
          float filled=1.-smoothstep(level-.012,level,h);
          float foot=exp(-8.*h);
          float top=exp(-13.*(1.-h));
          vec3 sea=mix(vec3(.024,.10,.16),vec3(.021,.236,.275),chord*filled);
          sea+=mint*(.53*foot+.32*top);
          float line=.44*stroke(h-level,.003)
                    +.72*stroke(h-.986,.004)
                    +stroke(h-.007,.005);
          sea+=ice*(.58*edge*edge+.07*edge)+mint*line;
          gl_FragColor=vec4(sea,.35+.09*filled+.26*edge+.19*foot+line*.19);
        #endif
      }`,
  });
}

// Differentiate upper faces and shaded sides with the same soft edge
// treatment on the furniture and the service equipment.
function frostLight(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float elevation;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nelevation=(modelMatrix*vec4(transformed,1.)).y;'
    );
    shader.fragmentShader='varying float elevation;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float side=dot(normal,viewMatrix[1].xyz);
      float crown=smoothstep(.4,1.,side);
      float skimBase=clamp(1.-abs(dot(normal,geometryViewDir)),0.,1.);
      float skim=skimBase*skimBase*skimBase;
      float height=smoothstep(.04,.88,elevation);
      vec3 shade=mix(vec3(.62,.75,.84),vec3(1.,1.,.96),crown);
      outgoingLight*=shade*(.76+.22*height);
      outgoingLight+=vec3(.47,.7,.75)*.46*skim;
      #include <opaque_fragment>
    `);
  };
}

function displayFinishes(physical,screen) {
  // Frosted silhouettes stay readable against either a bright or dark room.
  const frost={transparent:true,opacity:.72,roughness:.9,specularIntensity:.055,emissive:0x719fab,emissiveIntensity:.08};
  const deck={roughness:.68,specularIntensity:.16,transparent:true,opacity:.5,
    emissive:0x286776,emissiveIntensity:.14};
  const M={
    base:displayGlass(0x46798c,.36,{base:true}),
    floor:physical(0x304c57,deck),
    wet:physical(0x497482,deck),
    pool:physical(0x2a626f,{...deck,opacity:.78}),
    slab:physical(0x375869,{...deck,opacity:.76}),
    panel:physical(0x3c5867,{...frost,opacity:.76}),
    wood:physical(0xb4c1bc,{...frost,opacity:.84}),
    soft:physical(0x99b8b7,{...frost,opacity:.91}),
    linen:physical(0xdedbce,{...frost,opacity:.93}),
    white:physical(0xb5cbca,frost),
    metal:physical(0x7796a0,{...frost,opacity:.85}),
    brass:physical(0xb1a997,{...frost,opacity:.83}),
    dark:physical(0x253945,{...frost,opacity:.87}),
    screen:physical(0xffffff,{map:screen,roughness:.6,emissive:0xffffff,emissiveMap:screen,emissiveIntensity:.72}),
    warm:physical(0xb99565,{roughness:.86,emissive:0xffc076,emissiveIntensity:2.35}),
    glass:displayGlass(0x6eabb3,.082),
    wall:displayGlass(0x66a4b2,.135),
    vessel:displayGlass(0x7fb4b8,.18),
    cultureGlass:cultureGlass(),
    collar:cultureGlass({plate:true}),
    sample:createHologramMaterial(0x92ffe3,{body:1.08,rim:3.1,power:1.35,opacity:.85}),
  };
  for(const [name,material] of Object.entries(M))material.name=name;
  for(const material of [M.metal,M.brass,M.soft,M.linen,M.panel,M.white,M.wood,M.dark])frostLight(material);
  return M;
}

// Local, deterministic surface textures: no image downloads or canvas dependency.
export function createFinishes({map=false}={}) {
  const textures=new Set(),materials=new Set();
  const texture=(size,sample,color=false)=>{
    const pixels=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)pixels.set(sample(x,y,size),(y*size+x)*4);
    const map=new T.DataTexture(pixels,size,size);map.wrapS=map.wrapT=T.RepeatWrapping;
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
    if(color)map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;textures.add(map);return map;
  };
  const noise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
  const screen=texture(256,(x,y,size)=>{
    const u=x/size,v=y/size,r=Math.hypot((u-.29)*1.8,v-.5);
    const ring=Math.abs(r-.27)<.007||Math.abs(r-.21)<.003;
    const graph=u>.55&&u<.93&&Math.abs(v-(.48+Math.sin(u*43)*.07+Math.cos(u*17)*.09))<.008;
    const grid=(x%32===0||y%32===0)&&u>.06&&u<.95&&v>.1&&v<.9;
    return ring||graph?[89,192,213,255]:grid?[22,66,83,255]:[7,27,38,255];
  },true);
  const physical=(color,options={})=>{const material=new T.MeshPhysicalMaterial({color,roughness:.5,envMapIntensity:.65,specularIntensity:.8,...options});materials.add(material);return material;};
  if(map)return {M:displayFinishes(physical,screen),textures,materials};
  const grain=texture(128,(x,y)=>{const v=160+Math.round(noise(x,y)*65);return [v,v,v,255];});
  grain.repeat.set(7,7);
  const brushed=texture(128,(x,y)=>{const v=150+Math.round(noise(0,y)*70+noise(x,y)*15);return [v,v,v,255];});
  brushed.repeat.set(2,5);
  // The building is cast glass, cool and clear; what people use is frosted and pale, lit a little from within;
  // only three things give light of their own — samples (glow), screens, and lamps (warm).
  const M={
    slab:physical(0x275a78,{roughness:.5,metalness:0}),
    wall:physical(0x6ca0b5,{roughness:.16,metalness:0,side:T.DoubleSide,specularIntensity:1,envMapIntensity:.9}),
    panel:physical(0x4c7e94,{roughness:.5,metalness:0}),
    floor:physical(0x1b4560,{roughness:.2,metalness:0,clearcoat:.3,clearcoatRoughness:.25}),
    wet:physical(0x26768f,{roughness:.22,metalness:0,clearcoat:.35}),
    glass:physical(0xa9dae2,{transparent:true,opacity:.1,depthWrite:true,side:T.DoubleSide,roughness:.085,metalness:0,ior:1.46,specularIntensity:1,envMapIntensity:1.1}),
    // A vessel is glass too, but round and small: it is drawn as itself, so it can be seen through a wall of glass.
    vessel:physical(0xbfe9ee,{transparent:true,opacity:.14,depthWrite:false,roughness:.08,metalness:0,specularIntensity:1,envMapIntensity:1.1}),
    wood:physical(0x9fb8c0,{roughness:.36,metalness:.03,emissive:0x6f98a3,emissiveIntensity:.06}),
    soft:physical(0xc9d9db,{roughness:.45,metalness:0,sheen:.08,sheenColor:new T.Color(0xe8f5f6),sheenRoughness:.85,emissive:0x9fb9bd,emissiveIntensity:.1}),
    linen:physical(0xdfeaea,{roughness:.45,sheen:.08,sheenColor:new T.Color(0xeef6f4),sheenRoughness:.85,emissive:0xa9c0c2,emissiveIntensity:.1}),
    metal:physical(0x98b8c0,{roughness:.5,metalness:.08,bumpMap:brushed,bumpScale:.001}),
    dark:physical(0x1b3f57,{roughness:.5,metalness:0}),
    rock:physical(0x2b4a52,{roughness:.88,bumpMap:grain,bumpScale:.05}),
    white:physical(0xbccfd2,{roughness:.5,metalness:0,emissive:0x8fb0b6,emissiveIntensity:.07}),
    brass:physical(0xa3bcc2,{roughness:.4,metalness:.08}),
    glow:physical(0x7ceaf0,{roughness:.3,emissive:0x25d7e8,emissiveIntensity:2.1}),
    screen:physical(0xffffff,{map:screen,roughness:.3,emissive:0xffffff,emissiveMap:screen,emissiveIntensity:1.1}),
    warm:physical(0xffe2a2,{roughness:.55,emissive:0xffc541,emissiveIntensity:3.2}),
  };
  for(const [name,material] of Object.entries(M))material.name=name;
  // This is an architectural illustration: translucent mass, not a metal/glass product render. Everything
  // writes depth, so a thing hides what is inside it and what it stands in front of; the little that
  // shows through is its own colour.
  for(const [name,opacity] of Object.entries({slab:.8,wall:.26,panel:.7,floor:.78,wet:.8,wood:.72,metal:.74,dark:.86,white:.76,brass:.7,soft:.84,linen:.86})){
    const material=M[name],depthWrite=true;
    material.transparent=true;material.opacity=opacity;material.depthWrite=depthWrite;
    material.userData.presentationOpacity=opacity;material.userData.presentationDepthWrite=depthWrite;
  }
  M.wall.userData.massShell=true;
  M.wall.userData.opticalDensity=.28;M.glass.userData.opticalDensity=.08;
  return {M,textures,materials};
}

/**
 * What is alive is shown as a projection: light where the form turns away
 * from the eye, nearly clear where it faces it. `body` is the light of the
 * facing surface, `rim` of the outline, `power` how tightly the outline is drawn.
 */
export function createHologramMaterial(color,{body=.2,rim=1.5,power=2.2,opacity=.4}={}) {
  return new T.ShaderMaterial({
    uniforms:{hologramColor:{value:new T.Color(color)},hologramLook:{value:new T.Vector4(body,rim,power,opacity)}},
    transparent:true,depthWrite:false,clipping:true,toneMapped:false,
    vertexShader:`
      varying vec3 vNormal;
      varying vec3 vView;
      #include <clipping_planes_pars_vertex>
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        vNormal=normalize(normalMatrix*normal);
        vView=isOrthographic?vec3(0.,0.,1.):normalize(-mvPosition.xyz);
        gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:`
      uniform vec3 hologramColor;
      uniform vec4 hologramLook;
      varying vec3 vNormal;
      varying vec3 vView;
      #include <clipping_planes_pars_fragment>
      void main(){
        #include <clipping_planes_fragment>
        float nLen=length(vNormal);vec3 n=nLen>1e-6?vNormal/nLen:vec3(0.,0.,1.);
        float vLen=length(vView);vec3 v=vLen>1e-6?vView/vLen:vec3(0.,0.,1.);
        float rimBase=clamp(1.-abs(dot(n,v)),0.,1.);
        float outline=rimBase>0.?pow(rimBase,hologramLook.z):0.;
        float lit=.7+.3*n.y;                 // a little more light on what faces up
        gl_FragColor=vec4(hologramColor*(hologramLook.x*lit+hologramLook.y*outline),mix(hologramLook.w,1.,outline));
      }`,
  });
}

/**
 * Small lights: bubbles, grains in rock. Each point may carry a `phase`
 * (0‥1), which sets its size and the pace at which it brightens and dims.
 */
export function createSparkMaterial(color,{size=3}={}) {
  const material=new T.ShaderMaterial({
    uniforms:{sparkColor:{value:new T.Color(color)},sparkSize:{value:size},pixelRatio:{value:2},time:{value:0}},
    transparent:true,depthWrite:false,clipping:true,toneMapped:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float phase;
      uniform float sparkSize;
      uniform float pixelRatio;
      uniform float time;
      varying float glint;
      #include <clipping_planes_pars_vertex>
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        glint=.6+.4*sin(time*(.5+phase)+phase*40.);
        gl_PointSize=sparkSize*pixelRatio*(.7+.6*phase);
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:`
      uniform vec3 sparkColor;
      varying float glint;
      #include <clipping_planes_pars_fragment>
      void main(){
        #include <clipping_planes_fragment>
        float r=length(gl_PointCoord*2.-1.);
        gl_FragColor=vec4(sparkColor*1.6,exp(-r*r*4.5)*smoothstep(1.,.75,r)*glint);
      }`,
  });
  material.userData.spark=true;
  return material;
}

// A studio of large luminous panels supplies real specular reflections to PBR materials.
export function createReflectionEnvironment(renderer,{map=false}={}) {
  const environment=new T.Scene();environment.background=new T.Color(0x102e40);
  const cards=[];
  function card(color,intensity,w,h,position,target){
    const material=new T.MeshBasicMaterial({color,side:T.DoubleSide});material.color.multiplyScalar(intensity);
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);mesh.position.set(...position);mesh.lookAt(...target);environment.add(mesh);cards.push(mesh);
  }
  if(map){
    // The broad skylight and narrow window returns show up at different angles on the metalwork.
    environment.background.set(0x27414b);
    card(0xc1ecf7,3.2,17,6,[2,8,6],[0,0,0]);
    card(0x9adce6,2.6,13,2,[0,2,-8],[0,0,0]);
    card(0xffe0bf,1.8,5,4,[-8,3,1],[0,0,0]);
    card(0x73bcd3,1.8,4,8,[8,1,-3],[0,0,0]);
  }else{
    card(0xcbeff5,3.6,11,5,[-6,10,-6],[0,0,0]);
    card(0xffe9c9,2,9,5,[1,8,9],[0,0,0]);
    card(0x96e9ef,2.2,3,7,[8,3,-5],[0,0,0]);
  }
  const generator=new T.PMREMGenerator(renderer),target=generator.fromScene(environment,.025,.1,50);
  generator.dispose();for(const mesh of cards){mesh.geometry.dispose();mesh.material.dispose();}
  return target;
}

// Project light through the same ripples that break up the surface reflection.
// Where neighbouring rays converge the bottom brightens. Bake this once per pool.
function poolLight(size,normals,caustics){
  const energy=new Float32Array(size*size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size*Math.PI*2,v=j/size*Math.PI*2;
    const swell=Math.cos(4*u+3*v+1.5*Math.sin(u-3*v));
    const cross=Math.cos(5*u-6*v+1.9*Math.sin(2*u+v));
    const ripple=Math.cos(3*u+10*v+2.1*Math.sin(4*u-v));
    const fine=Math.cos(12*u-4*v+2.4*Math.cos(5*v));
    const dx=.21*swell+.14*cross+.04*ripple+.085*fine;
    const dz=.16*swell-.17*cross+.14*ripple-.028*fine;
    const length=Math.hypot(dx,dz,1);
    normals.set([127.5*(1-dx/length),127.5*(1-dz/length),127.5*(1+1/length),255],4*(j*size+i));

    const x=i+size*(1+.105*dx),y=j+size*(1+.105*dz);
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const row=(iy%size)*size,next=((iy+1)%size)*size;
    energy[row+ix%size]+=(1-fx)*(1-fy);
    energy[row+(ix+1)%size]+=fx*(1-fy);
    energy[next+ix%size]+=(1-fx)*fy;
    energy[next+(ix+1)%size]+=fx*fy;
  }
  for(let i=0;i<energy.length;i++){
    const light=Math.min(1,Math.max(0,(energy[i]-.88)*.18));
    caustics.set([157,240,233,Math.round(light*255)],i*4);
  }
}

export function createWaterTextures({map=false}={}) {
  const size=256,normalPixels=new Uint8Array(size*size*4),causticPixels=new Uint8Array(size*size*4);
  const fract=n=>n-Math.floor(n),hash=(x,y,s)=>fract(Math.sin(((x%8+8)%8)*127.1+((y%8+8)%8)*311.7+s)*43758.5453);
  if(map)poolLight(size,normalPixels,causticPixels);
  else for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size*Math.PI*2,v=j/size*Math.PI*2,k=(j*size+i)*4;
    const dx=.32*Math.cos(u*3+Math.sin(v*2))+.16*Math.cos(u*7-v*4);
    const dz=.29*Math.cos(v*4+Math.sin(u*2))-.16*Math.cos(u*7-v*4);
    const norm=new T.Vector3(-dx,-dz,1).normalize();
    normalPixels.set([Math.round((norm.x*.5+.5)*255),Math.round((norm.y*.5+.5)*255),Math.round((norm.z*.5+.5)*255),255],k);
    const x=i/size*8+.38*Math.sin(v*3+Math.sin(u*2)),y=j/size*8+.38*Math.sin(u*2+Math.cos(v*3));
    let first=10,second=10;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
      const cx=Math.floor(x)+a,cy=Math.floor(y)+b;
      const distance=Math.hypot(cx+.2+.6*hash(cx,cy,0)-x,cy+.2+.6*hash(cx,cy,9)-y);
      if(distance<first){second=first;first=distance;}else if(distance<second)second=distance;
    }
    const ridge=Math.exp(-Math.pow((second-first)*21,2));
    causticPixels.set([164,246,238,Math.round(ridge*255)],k);
  }
  const make=(pixels,color=false)=>{
    const texture=new T.DataTexture(pixels,size,size);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
    if(color)texture.colorSpace=T.SRGBColorSpace;return texture;
  };
  const normals=make(normalPixels),caustics=make(causticPixels,true);
  normals.repeat.set(1.5,1.3);caustics.repeat.set(1.4,1.2);
  return {normals,caustics};
}
