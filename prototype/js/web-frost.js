// A deposit on the surface of the glass. Bake at loupe resolution once per affected body.
const size = 144, mid = size / 2, radius = mid - 2, tau = 2 * Math.PI;
const prints = new Map();
const smooth = (lo,hi,v) => {
  const x = Math.max(0,Math.min(1,(v-lo)/(hi-lo)));
  return x*x*(3-2*x);
};
function seeded(id) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.codePointAt(0),16777619);
  return () => ((h = (Math.imul(h,1664525) + 1013904223) >>> 0) / 4294967296);
}

function bake(id, heavy) {
  const random = seeded(id);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const image = g.createImageData(size,size);
  const start = -2.55 + .97 * random();
  const phase = random()*tau, spread = heavy ? 1.72 : 1.15;
  // The frost front advances from an irregular part of the cold rim. Its centre stays clear.
  function deposit(angle, r) {
    const d = Math.acos(Math.cos(angle-start));
    const lobe = Math.exp(-2.1*(d/spread)**2);
    const side = heavy ? .41*Math.exp(-9*(d-1.85)**2) : 0;
    const depth = (lobe+side) * (.42+.12*Math.sin(angle*11+phase)+.065*Math.sin(angle*22-phase));
    return smooth(1-depth-.11,1-depth+.09,r) * Math.max(lobe,side) * (1-smooth(.95,1.015,r));
  }
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const u=(x+.5-mid)/radius,v=(y+.5-mid)/radius,r=Math.hypot(u,v);
    if(r>1.015 || r<.38)continue;
    const a=Math.atan2(v,u), mass=deposit(a,r);
    if (mass<.003) continue;
    const i=(y*size+x)*4, grain=random(), glint=grain>.94 ? .23 : 0;
    image.data[i]=160+grain*51; image.data[i+1]=198+grain*41; image.data[i+2]=210+grain*36;
    image.data[i+3]=255*mass*(.33+.45*grain+glint);
  }
  g.putImageData(image,0,0);
  g.translate(mid,mid); g.scale(radius,radius);
  g.beginPath();g.arc(0,0,.994,0,tau);g.clip();
  // Narrow translucent blades interlock into fans; their short facets lean along the sphere.
  // Each blade tapers to zero, with a separate lit face and shaded side, even in a still frame.
  function blade(x,y,angle,length,width,coverage) {
    const dx=Math.cos(angle),dy=Math.sin(angle), shoulder=length*.27;
    const tx=x+dx*length,ty=y+dy*length, sx=x+dx*shoulder,sy=y+dy*shoulder;
    g.beginPath();g.moveTo(x,y);g.lineTo(sx-dy*width,sy+dx*width);g.lineTo(tx,ty);
    g.fillStyle=`rgba(218,238,238,${coverage})`;g.fill();
    g.beginPath();g.moveTo(x,y);g.lineTo(sx+dy*width*.63,sy-dx*width*.63);g.lineTo(tx,ty);
    g.fillStyle=`rgba(124,179,193,${coverage*.73})`;g.fill();
  }
  const facets=seeded(id+'/rime');
  const fans=heavy ? 16 : 9;
  for(let n=0;n<fans;n++) {
    const a=start+spread*(facets()*2-1)*.86, r=.85+.12*facets();
    const x=r*Math.cos(a), y=r*Math.sin(a);
    const dir=a+Math.PI+.65+(facets()-.5)*.58;
    const length=(.23+.26*facets())*(heavy ? 1 : .83);
    blade(x,y,dir,length,.019,.69);
    for(let j=0;j<8;j++) {
      const along=(j+.25)/9, bx=x+Math.cos(dir)*length*along, by=y+Math.sin(dir)*length*along;
      for (const side of [-1,1]) {
        const extent=length*(1-along)*(.26+.38*facets());
        blade(bx,by,dir+side*(.65+.28*facets()),extent,.012+.005*facets(),.38+.43*facets());
      }
    }
  }
  return canvas;
}

export function frostPrint(ctx,id,x,y,r,heavy,opacity=1) {
  if (!(r>0 && opacity>.01)) return;
  const key=(heavy?'heavy/':'light/')+id;
  let plate=prints.get(key);
  if (!plate) {
    if(prints.size>160) prints.clear();
    plate=bake(id,heavy);prints.set(key,plate);
  }
  ctx.save();ctx.globalAlpha=opacity;
  ctx.drawImage(plate,x-r,y-r,2*r,2*r);
  ctx.restore();
}
