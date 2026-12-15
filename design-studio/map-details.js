import * as T from './vendor/three.module.js';

export function createMapDetails(M,groups) {
  function part(geometry,material,x,y,z,group){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;groups[group].add(mesh);
    return mesh;
  }

  // A soft contact patch follows the footprint, including on the two
  // recessed decks. All patches share one draw after the floors.
  const shade=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 place;
      void main(){
        place=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 place;
      void main(){
        float shadow=1.-smoothstep(.18,1.,length(place));
        gl_FragColor=vec4(.004,.017,.026,.55*shadow);
      }`,
  });
  function contact(x,z,y,width,depth){
    const foot=part(new T.PlaneGeometry(width,depth),shade,x,y+.008,z,'structure');
    foot.rotation.x=-Math.PI/2;
    foot.castShadow=foot.receiveShadow=false;
    foot.renderOrder=-4;
  }

  // A turned instrument fitting. Each (radius, height) pair is a change in the machined profile.
  function turned(x,z,y,profile,material,group='equipment'){
    const geometry=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),40);
    return part(geometry,material,x,y,z,group);
  }

  // A frosted strip under a brushed hood. Only the downward light reaches the furnishings.
  function lamp(x,z,y,r){
    turned(x,z,y,[[0,0],[r*.84,0],[r*.9,.016],[r*.89,r*.45],[0,r*.45]],M.warm,'furniture');
    turned(x,z,y+r*.4,[[r,0],[r,.016],[r*.62,r*.51],[r*.48,r*.54],[0,r*.54]],M.metal,'furniture');
    const light=new T.SpotLight(0xffc886,2.6,2.,1.36,.92,1);
    light.position.set(x,y-.035,z);
    light.target.position.set(x,y-1,z);
    groups.furniture.add(light,light.target);
  }

  // Sheet stock, boards and frame members retain their measured square ends.
  function stock(x,z,y,w,d,h,material,group='furniture'){
    return part(new T.BoxGeometry(w,h,d),material,x,y+h/2,z,group);
  }

  function pad(x,z,y,w,d,h,material){
    // Four flat boxing panels and two narrow tucked seams, in metres.
    const seam=.009,a=w/2,b=d/2;
    const rings=[[a-seam,b-seam,0],[a,b,seam],[a,b,h-seam],[a-seam,b-seam,h]];
    const points=[],indices=[];
    for(const [rx,rz,lift] of rings)points.push(-rx,lift,-rz,-rx,lift,rz,rx,lift,rz,rx,lift,-rz);
    for(let row=0;row<3;row++)for(let side=0;side<4;side++){
      const a=row*4+side,b=row*4+(side+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4);
    }
    indices.push(12,13,14,12,14,15,0,2,1,0,3,2);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
    const faces=g.toNonIndexed();g.dispose();faces.computeVertexNormals();
    return part(faces,material,x,y,z,'furniture');
  }

  function chairFrame(){
    for(const z of [-.18,.18]){
      stock(-.165,z,0,.037,.037,.43,M.wood);
      const upright=stock(.183,z,0,.038,.038,.84,M.wood);upright.rotation.z=-.07;
    }
    stock(0,0,.378,.405,.40,.058,M.wood);
    pad(-.015,0,.432,.43,.445,.045,M.soft).name='seat';
    const rail=stock(.206,0,.72,.040,.432,.11,M.wood);
    rail.rotation.z=-.075;rail.name='back';
    for(const z of [-.09,.09])stock(.192,z,.475,.024,.032,.255,M.wood).rotation.z=-.07;
  }

  function pillowcase(x,y,z,w,d,loft,material){
    const g=new T.PlaneGeometry(w,d,14,14);g.rotateX(-Math.PI/2);
    const pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)*2/w,v=pos.getZ(i)*2/d;
      const crown=(1-u*u)*(1-v*v);
      const crease=.10*Math.exp(-Math.pow((u+.53*v-.32)*6,2));
      pos.setY(i,loft*crown*(1-crease));
    }
    g.computeVertexNormals();
    return part(g,material,x,y,z,'furniture');
  }

  function sofa(){
    stock(0,.005,.14,2.44,.79,.14,M.dark).name='sofa-base';
    for(const x of [-1.08,1.08])for(const z of [-.28,.28])stock(x,z,.002,.075,.075,.145,M.wood);
    stock(0,.346,.275,2.42,.115,.53,M.panel).name='sofa-back';
    for(const side of [-1,1]){
      const arm=pad(side*1.145,-.01,.277,.17,.80,.34,M.soft);
      arm.name=side<0?'arm-left':'arm-right';
      pad(side*.532,-.075,.283,1.046,.61,.179,M.linen).name='seat-cushion';
      const back=pad(side*.532,.213,.455,1.048,.145,.35,M.linen);
      back.rotation.x=.12;back.name='back-cushion';
    }
    const throwPillow=pillowcase(-.85,.598,.075,.34,.32,.082,M.soft);
    throwPillow.rotation.set(-1.18,-.18,.13);
  }

  function bed(){
    stock(0,0,.065,1.77,1.08,.18,M.dark);
    stock(0,0,.245,2.075,1.33,.09,M.wood);
    pad(0,0,.336,1.99,1.275,.16,M.linen);
    stock(1.013,0,.23,.064,1.38,.60,M.wood);
    for(const z of [-.65,.65])stock(1.018,z,.05,.081,.067,.81,M.wood);
    // The top turns over at the foot and hangs from the two sides. A separate turned-back hem faces the pillows.
    const widths=[[-.673,-.128],[-.668,-.056],[-.634,0],[-.32,.010],[.04,.017],[.31,.008],[.622,0],[.665,-.074],[.67,-.105]];
    function cover(stations,material){
      const xyz=[],indices=[];
      for(const [x,lift] of stations)for(const [z,drop] of widths){
        const fold=.011*Math.cos(11*x+3*z)+.007*Math.sin(5*x-8*z);
        xyz.push(x,.522+lift+drop+fold,z);
      }
      for(let i=0;i<stations.length-1;i++)for(let j=0;j<widths.length-1;j++){
        const a=i*widths.length+j,b=a+widths.length;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals();
      return part(g,material,0,0,0,'furniture');
    }
    cover([[-1.028,-.16],[-1.02,-.061],[-.984,-.01],[-.74,.010],[-.49,-.003],[-.25,.012],[.09,.004],[.285,.008]],M.soft);
    cover([[.278,.012],[.29,.026],[.41,.017],[.448,.002]],M.linen);
    for(const side of [-1,1]){
      // A flat, sewn pillowcase: the corners stay pinched where its two panels meet.
      const pillow=pillowcase(.704,.509,side*.31,.43,.555,.105,M.linen);
      pillow.rotation.y=side*.045;
    }
  }

  function cultureColumn(x,z,y){
    contact(x,z,y,1.19,1.19);
    for(const h of [.065,3.035]){
      part(new T.CylinderGeometry(.433,.433,.13,40),M.collar,x,y+h,z,'equipment');
    }
    const vessel=part(new T.CylinderGeometry(.405,.405,2.85,40,1,true),M.cultureGlass,x,y+1.555,z,'glass');
    vessel.castShadow=vessel.receiveShadow=false;
    vessel.renderOrder=2;
  }

  function serviceBay(wellFloor,returnColumn){
    function pipe(points,radius,finish){
      const path=new T.CurvePath(),corners=points.map(p=>new T.Vector3(...p));
      let previous=corners[0];
      for(let i=1;i<corners.length-1;i++){
        const corner=corners[i],incoming=corners[i-1].clone().sub(corner),outgoing=corners[i+1].clone().sub(corner);
        const bend=Math.min(.12,incoming.length()/2,outgoing.length()/2);
        const before=corner.clone().addScaledVector(incoming.normalize(),bend);
        const after=corner.clone().addScaledVector(outgoing.normalize(),bend);
        path.add(new T.LineCurve3(previous,before));
        path.add(new T.QuadraticBezierCurve3(before,corner,after));
        previous=after;
      }
      path.add(new T.LineCurve3(previous,corners.at(-1)));
      return part(new T.TubeGeometry(path,points.length*7,radius,12,false),finish,0,0,0,'equipment');
    }

    // The jacketed circulation tank stands at the head of the well. Its dished ends and
    // open skirt leave daylight below the shell, as in the support room illustration.
    const x=4.64,z=-.33;
    contact(x,z,0,1.29,1.13);
    const tank=turned(x,z,0,[
      [0,.17],[.12,.17],[.23,.21],[.335,.30],[.372,.39],[.372,1.10],
    ],M.metal);
    turned(x,z,0,[
      [.372,1.085],[.382,1.095],[.382,1.135],[.359,1.145],[.346,1.20],[.294,1.28],
      [.216,1.345],[.108,1.39],[.079,1.40],[.079,1.47],[0,1.47],
    ],M.metal);
    tank.name='circulation-tank';
    for(const offset of [-.215,.215]){
      stock(x+offset,z,0,.065,.32,.285,M.metal,'equipment');
    }
    // An external sight glass reads as a single vertical opening in the jacket.
    const gaugeX=x-.23,gaugeZ=z-.30;
    pipe([[x-.16,.47,z-.23],[gaugeX,.47,gaugeZ-.055],[gaugeX,.49,gaugeZ-.055]],.031,M.metal);
    turned(gaugeX,gaugeZ-.055,.49,[[.035,0],[.035,.49]],M.vessel);
    pipe([[gaugeX,.98,gaugeZ-.055],[gaugeX,1.00,gaugeZ-.055],[x-.16,1.00,z-.23]],.031,M.metal);

    // Two hanging cartridges share a short manifold fixed to the east wall. The space
    // underneath stays open so the cartridges can be withdrawn for servicing.
    const filterX=5.86,canisters=[-2.02,-1.48];
    stock(6.08,-1.75,.65,.22,.92,.10,M.panel,'equipment');
    for(const at of canisters){
      stock(5.98,at,.65,.30,.09,.10,M.metal,'equipment');
      turned(filterX,at,.18,[
        [0,0],[.062,0],[.068,.09],[.135,.135],[.174,.225],[.174,.62],
        [.188,.63],[.188,.675],[.164,.689],[.135,.739],[.060,.78],[.060,.825],[0,.825],
      ],M.metal).name='filter-cartridge';
    }
    pipe([[filterX,.99,canisters[0]],[filterX,1.135,canisters[0]],
      [filterX,1.135,canisters[1]],[filterX,.99,canisters[1]]],.036,M.brass);
    // Keep the exposed feed on the far side of the service aisle. The return reaches
    // the submerged column at its base, below the samples and the cut edge of the well.
    pipe([[filterX,.65,canisters[1]],[6.025,.65,canisters[1]],[6.025,.65,z+.17],[x+.25,.65,z+.17]],.045,M.metal);
    const [columnX,columnZ]=returnColumn,returnY=wellFloor+.20;
    pipe([[x,.29,z-.24],[x,.29,-.82],[x,-.28,-.82],[3.61,-.28,-.82],
      [3.61,returnY,-.82],[3.61,returnY,columnZ],[columnX+.34,returnY,columnZ]],.052,M.metal);

    // A short sampling surface returns across the front. Folded metal around the recessed
    // tray and a single open leg frame keep it visually distinct from domestic cabinetry.
    const bx=5.32,bz=-3.26,w=1.72,d=.61,top=.70;
    const sheet=new T.Shape([[-w/2,-d/2],[-w/2,d/2],[w/2,d/2],[w/2,-d/2]].map(([a,b])=>new T.Vector2(a,b)));
    const slotX=.46,slotW=.51,slotD=.405;
    const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
    sheet.holes.push(new T.Path(corners.map(([a,b])=>new T.Vector2(slotX+a*slotW/2,-b*slotD/2))));
    const surface=part(new T.ExtrudeGeometry(sheet,{depth:.034,bevelEnabled:false}),M.metal,bx,top,bz,'equipment');
    surface.rotation.x=-Math.PI/2;surface.name='sampling-bench';
    const basin=new T.BufferGeometry(),vertices=[],indices=[4,5,6,4,6,7];
    for(const [scale,level] of [[1,top],[.76,top-.09]])for(const [a,b] of corners){
      vertices.push(bx+slotX+a*slotW*scale/2,level,bz+b*slotD*scale/2);
    }
    for(let i=0;i<4;i++){const n=(i+1)%4;indices.push(i,n,n+4,i,n+4,i+4);}
    basin.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    basin.setIndex(indices);basin.computeVertexNormals();part(basin,M.panel,0,0,0,'equipment');
    for(const side of [-1,1]){
      stock(bx,bz+side*(d-.055)/2,top-.09,w-.10,.045,.09,M.panel,'equipment');
      stock(bx-w/2+.13,bz+side*(d/2-.077),0,.053,.053,top,M.metal,'equipment');
    }
    stock(bx+w/2-.035,bz,top-.17,.105,d-.055,.17,M.panel,'equipment');
  }

  return {stock,contact,chairFrame,sofa,bed,lamp,cultureColumn,serviceBay};
}
