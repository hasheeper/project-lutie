import * as T from './vendor/three.module.js';
import { createHologramMaterial, createSparkMaterial } from './finishes.js';
import { SITE } from './space.mjs';

// A stack of elliptical sections, from bottom to top. Offsetting their centres
// lets a lock of hair or the hem of a dress drift sideways in the water.
function drape(rows, waves=0) {
  const positions=[],indices=[];
  const sides=waves ? 32 : 12;
  for(const [height,rx,rz,x=0,z=0] of rows){
    const start=positions.length/3;
    for(let i=0;i<sides;i++){
      const angle=2*Math.PI*i/sides;
      const ripple=waves*Math.cos(angle*8)*rx;
      positions.push(x+(rx+ripple)*Math.cos(angle),height+ripple,z+(rz+ripple)*Math.sin(angle));
      if(start){
        const a=start+i,b=start+(i+1)%sides;
        indices.push(a-sides,a,b,b,b-sides,a-sides);
      }
    }
  }
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  return surface;
}

export function createMapLutie() {
  const figure=new T.Group();
  figure.name='lutie-mimic';
  // Local +Z looks up towards the viewing port. Keep the face clear of the hood.
  figure.rotation.set(-.43,-2.55,.055,'YXZ');
  const veil=createHologramMaterial(0x62ddeb,{body:.47,rim:2.25,power:1.5,opacity:.55});
  const gel=createHologramMaterial(0x80ffdf,{body:.78,rim:2.45,power:1.6,opacity:.77});
  const pearl=createHologramMaterial(0xbaffec,{body:1.28,rim:1.3,power:2,opacity:.96});
  const core=new T.MeshBasicMaterial({color:0xfff9d9,transparent:true,depthWrite:false});
  core.color.multiplyScalar(2.5);
  // Composite from the back of the hood towards the face, before the water.
  function layer(geometry,material,order){
    const mesh=new T.Mesh(geometry,material);
    mesh.renderOrder=order;
    figure.add(mesh);
    return mesh;
  }
  // The broad, scalloped mantle sits behind the head. The two long locks
  // frame a narrow waist and continue below the skirt.
  layer(drape([
    [.18,0,0,0,-.105],[.205,.29,.14,0,-.09],[.31,.305,.17,0,-.085],
    [.46,.23,.15,0,-.065],[.565,.12,.1,0,-.045],[.59,0,0],
  ],.065),veil,.1);
  for(const s of [-1,1]){
    layer(drape([
      [-.46,0,0,s*.35,-.18],[-.28,.052,.031,s*.30,-.14],[-.17,.092,.055,s*.24,-.12],
      [.065,.06,.065,s*.18,-.045],[.27,.054,.08,s*.152,.005],[.43,0,0,s*.105,.04],
    ]),veil,.1);
    layer(drape([
      [-.035,0,0,s*.165,.093],[.19,.035,.042,s*.143,.14],
      [.37,.04,.05,s*.116,.152],[.444,0,0,s*.05,.102],
    ]),gel,1.35);
    const lift=s>0 ? .085 : 0;
    layer(drape([
      [-.62+lift,0,0,s*.098,-.02],[-.567+lift,.037,.048,s*.092,0],
      [-.36,.038,.045,s*.07,.052],[-.12,.063,.062,s*.074,0],
    ]),gel,.35);
    layer(drape([
      [-.14+lift,0,0,s*.323,.12],[-.098+lift,.031,.032,s*.288,.115],
      [.004+lift*.6,.034,.037,s*.187,.08],[.156,.045,.05,s*.115,.03],[.18,0,0,s*.09,.03],
    ]),pearl,.9);
  }
  layer(drape([
    [-.24,0,0,0,-.045],[-.21,.24,.174,0,-.03],[-.135,.213,.16],
    [.015,.095,.087],[.13,.14,.096],[.185,.078,.064],[.24,.056,.058],
  ],.093),gel,.6);
  layer(new T.SphereGeometry(.166,20,14),gel,1).position.set(0,.327,.045);
  const face=layer(new T.SphereGeometry(.126,20,14),pearl,1.5);
  face.scale.set(.94,1,.73);
  face.position.set(0,.299,.138);
  layer(new T.SphereGeometry(.038,12,10),core,1.9).position.set(0,.075,.103);
  return figure;
}

// The caustics use a common world-space projection across the sand and the
// upper shelf. Only their texture offset changes while the map is open.
export function buildMapHabitat(groups,front,caustics) {
  const stone=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.97});
  const leaves=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.85,side:T.DoubleSide});
  const bed=SITE.poolBottom;
  const width=4.92,depth=front+3.8;
  const {sin,cos}=Math;

  function paint(geometry,shade){
    const {position,normal}=geometry.attributes;
    const colors=new Float32Array(position.count*3);
    const p=new T.Vector3(),n=new T.Vector3();
    for(let i=0;i<position.count;i++){
      shade(p.fromBufferAttribute(position,i),n.fromBufferAttribute(normal,i)).toArray(colors,i*3);
    }
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  }
  function terrain(geometry,material,order){
    const mesh=new T.Mesh(geometry,material);
    mesh.renderOrder=order;
    groups.structure.add(mesh);
  }
  function illuminate(geometry){
    const {position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      uv.setXY(i,(position.getX(i)+6.06)/width,(front-position.getZ(i))/depth);
    }
    const light=new T.Mesh(geometry,caustics);
    light.renderOrder=-1;
    groups.water.add(light);
  }

  // A shallow bank follows the two sides of the viewing window. The central
  // channel stays deep and the cut edge returns to the glass floor.
  function elevation(x,z){
    const u=(x+3.44)/2.55,v=2*(z+3.81)/depth-1;
    const slope=.42*u*u+.38*v*v+.09*sin(2.8*x-1.3*z);
    const bank=T.MathUtils.smoothstep(slope,.04,.84);
    const cut=Math.min(z+3.81,x+6.06);
    return bed+.02+bank*(.15+.25*T.MathUtils.smoothstep(cut,0,.52));
  }
  const columns=36,rows=26;
  const basin=new T.PlaneGeometry(width,depth,columns,rows);
  const points=basin.attributes.position;
  for(let i=0;i<points.count;i++){
    const col=i%(columns+1),row=Math.floor(i/(columns+1));
    const u=T.MathUtils.clamp((col-1)/(columns-2),0,1);
    const v=T.MathUtils.clamp((row-1)/(rows-2),0,1);
    const x=-6.06+width*u,z=-3.81+depth*v;
    const rim=col===0||col===columns||row===0||row===rows;
    points.setXYZ(i,x,rim ? bed : elevation(x,z),z);
  }
  basin.computeVertexNormals();
  const deep=new T.Color(0x123c4f),sand=new T.Color(0x518da0);
  paint(basin,(p,n)=>{
    const rise=p.y-bed;
    const wash=.55+.29*sin(2.9*p.x-1.55*p.z)+.16*cos(p.z*4.);
    const glint=.12+.42*rise+wash*.29-.17*n.z;
    return deep.clone().lerp(sand,glint*T.MathUtils.smoothstep(n.y,0,.75));
  });
  terrain(basin,stone,-4);
  // Exclude the vertical cut face from the projected light.
  const lightBed=new T.BufferGeometry();
  lightBed.setAttribute('position',points);
  lightBed.setAttribute('uv',basin.attributes.uv);
  const triangles=[];
  for(let row=1;row<rows-1;row++){
    const first=(row*columns+1)*6;
    triangles.push(...basin.index.array.slice(first,first+(columns-2)*6));
  }
  lightBed.setIndex(triangles);
  illuminate(lightBed);

  const lip=new T.Shape();
  lip.moveTo(-6.04,.01);
  lip.lineTo(-6.04,1.17);
  lip.bezierCurveTo(-6.04,1.88,-5.35,2.03,-4.68,1.91);
  lip.bezierCurveTo(-3.47,1.68,-3.59,1.37,-3.59,.01);
  lip.closePath();
  const shelf=new T.ExtrudeGeometry(lip,{depth:.12,curveSegments:12,bevelEnabled:false});
  shelf.rotateX(-Math.PI/2).translate(0,SITE.shelf-.12,front);
  const shallow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.63});
  paint(shelf,(p,n)=>{
    const top=new T.Color(0x3d7990);
    if(n.y>.9)return top.lerp(sand,.4+.4*cos(p.x*2.6));
    const edge=T.MathUtils.smoothstep(p.y,SITE.shelf-.12,SITE.shelf);
    return new T.Color(0x173f54).lerp(sand,edge*.54);
  });
  terrain(shelf,shallow,-3.5);
  const shallowLight=new T.ShapeGeometry(lip,12);
  shallowLight.rotateX(-Math.PI/2).translate(0,SITE.shelf,front);
  illuminate(shallowLight);

  // A flat cap and two uneven supports leave a shaded opening facing the viewer.
  const shade=new T.Color(0x071623),crest=new T.Color(0x588e9b);
  function rock(x,z,y,rx,ry,rz,angle){
    const g=new T.DodecahedronGeometry(1);
    const vertices=g.attributes.position;
    g.rotateY(angle);
    for(let i=0;i<vertices.count;i++){
      const lift=vertices.getY(i);
      const taper=1-lift*.23;
      const dx=vertices.getX(i),dz=vertices.getZ(i);
      vertices.setXYZ(i,dx*taper,lift+.24*dx-.15*dz,dz*taper);
    }
    g.scale(rx,ry,rz).translate(x,y,z);
    g.computeVertexNormals();
    paint(g,(p,n)=>{
      const light=.08+.42*Math.max(n.y,0)+.22*(p.y-y)/ry-.045*n.x;
      return shade.clone().lerp(crest,Math.max(0,light));
    });
    terrain(g,stone,-2);
  }
  const caveX=-5.04,caveZ=-2.85,caveY=elevation(caveX,caveZ);
  const entrance=new T.CircleGeometry(.49,16,0,Math.PI);
  entrance.scale(1,1.28,1).rotateY(-2.5).translate(caveX-.085,caveY-.015,caveZ-.09);
  paint(entrance,()=>shade);
  terrain(entrance,stone,-2);
  rock(caveX+.34,caveZ-.37,caveY+.22,.29,.55,.3,1.2);
  rock(caveX-.47,caveZ+.21,caveY+.26,.32,.57,.36,-.8);
  rock(caveX+.027,caveZ+.06,caveY+.75,.82,.18,.48,1.1);
  rock(caveX-.23,caveZ+.15,caveY+.85,.46,.126,.36,.35);
  for(const [x,z,r] of [
    [-5.71,-2.1,.29],[-5.56,-3.02,.23],[-4.35,-3.12,.22],[-4.13,-3.31,.13],
    [-1.66,-3.18,.37],[-1.76,-2.78,.22],[-2.04,-3.3,.26],[-2.29,-3.42,.12],
    [-1.46,-1.62,.21],[-1.53,-1.89,.11],[-5.77,-1.74,.2],
  ])rock(x,z,elevation(x,z),r,.78*r,.81*r,x*3);

  function grass(x,z,height){
    const root=elevation(x,z);
    const base=new T.Color(0x09364c),tip=new T.Color(0x6ce1d5);
    for(let i=0;i<5;i++){
      const blade=new T.PlaneGeometry(1,1,1,6);
      const vertices=blade.attributes.position;
      const spread=(i-2)*.122;
      const reach=height*(.89+.18*sin(i*5+z*7)-.14*Math.abs(i-2));
      for(let j=0;j<vertices.count;j++){
        const t=vertices.getY(j)+.5;
        const width=.061*Math.pow(Math.max(0,sin(Math.PI*t)),.75);
        const bend=spread*t+.09*t*sin(t*6+i+x*2)+width*vertices.getX(j);
        vertices.setXYZ(j,x-.8*bend,root+reach*t,z+.6*bend-.045*cos(4*i));
      }
      paint(blade,p=>base.clone().lerp(tip,(p.y-root)/reach));
      terrain(blade,leaves,-1.5);
    }
  }
  grass(-1.82,-3.03,.92);
  grass(-2.26,-3.32,.36);
  grass(-4.24,-3.05,.8);
  grass(-5.68,-2.21,.77);

  const positions=[],phases=[];
  for(let i=0;i<18;i++){
    const x=i%2 ? -4.55 : -1.95;
    const y=elevation(x,-3)+.31+.072*i;
    positions.push(x+.14*cos(i*7),y,-3+.17*sin(i*4));
    phases.push((i*.618)%1);
  }
  const sparks=new T.BufferGeometry();
  sparks.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  sparks.setAttribute('phase',new T.Float32BufferAttribute(phases,1));
  const motes=new T.Points(sparks,createSparkMaterial(0xa1f5ea,{size:2.4}));
  groups.water.add(motes);
  return motes;
}
