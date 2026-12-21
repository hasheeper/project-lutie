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

// Unit-scale plates are shared by the chart and its magnifying lens.
function icePlate(diamond) {
  const key=diamond?'ice/diamond':'ice/round';
  if (prints.has(key)) return prints.get(key);
  const plate=document.createElement('canvas');
  plate.width=plate.height=size;
  const g=plate.getContext('2d');
  g.translate(mid,mid);
  g.scale(radius,radius);
  const count=diamond?12:16;
  const outline=(i,scale)=>{
    const a=i*tau/count;
    const x=Math.sin(a), y=-Math.cos(a);
    const k=diamond?scale/(Math.abs(x)+Math.abs(y)):scale;
    return [x*k*(diamond ? .66:1),y*k];
  };
  const polygon=(points,color)=>{
    g.beginPath();
    for (const p of points) g.lineTo(...p);
    g.closePath();
    g.fillStyle=color;
    g.fill();
  };
  const corners=Array.from({length:count},(_,i)=>outline(i,1));
  polygon(corners,'#0b3452aa');
  g.lineWidth=.045;
  g.strokeStyle='#dfffff';
  g.stroke();
  const colors=['#e9ffff','#abdbed','#80b4cf','#f3fdff','#9aceea'];
  for (let i=0;i<count;i++) {
    const a=corners[i], b=corners[(i+1)%count];
    const inset=j=>outline(j,.56+.22*Math.abs(Math.sin(j*4)));
    polygon([a,b,inset(i)],colors[i%5]);
    polygon([inset(i),b,inset(i+1)],colors[(i+2)%5]+'94');
    if(i%3===0) polygon([a,inset(i),outline(i-.6,.23)],'#b7e8ff66');
  }
  prints.set(key,plate);
  return plate;
}

export function starFinish(ctx,x,y,r,diamond,target,concern) {
  if (!target?.frozen && !target?.guarded && !concern) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(r,r);
  if (target?.frozen) ctx.drawImage(icePlate(diamond),-1.06,-1.06,2.12,2.12);
  ctx.lineCap='round';
  if (target?.guarded) {
    ctx.beginPath();
    if (diamond) {ctx.moveTo(-.73,.02);ctx.lineTo(0,1.14);ctx.lineTo(.73,.02);}
    else ctx.arc(0,0,1.1,.32,Math.PI-.32);
    ctx.lineWidth=.094;
    ctx.strokeStyle='#9afde6';
    ctx.stroke();
  }
  if (concern) {
    ctx.scale(diamond ? .72:1,diamond ? .91:1);
    ctx.beginPath();
    ctx.moveTo(-.63,-.38);
    ctx.bezierCurveTo(-.58,.24,.49,.48,.47,.04);
    ctx.bezierCurveTo(.42,-.4,-.45,.56,-.5,.1);
    ctx.bezierCurveTo(-.53,-.31,.42,.08,.53,.43);
    ctx.lineWidth=.19;
    ctx.strokeStyle='#b45420';
    ctx.stroke();
    ctx.lineWidth=.09;
    ctx.strokeStyle='#ffcf76';
    ctx.stroke();
    ctx.beginPath(); ctx.arc(.02,.13,.17,0,tau);
    ctx.fillStyle='#fff4c1'; ctx.fill();
  }
  ctx.restore();
}
