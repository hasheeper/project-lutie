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

// The map, chart and loupe share these unit-scale finishes. Keep the light
// through the core, the warm thread inside the rim and the ice on the outside.
function icePlate(diamond, small) {
  const key = 'ice/' + diamond + '/' + small;
  if (prints.has(key)) return prints.get(key);
  const plate = document.createElement('canvas');
  plate.width = plate.height = size;
  const g = plate.getContext('2d');
  g.translate(mid, mid);
  g.scale(radius, radius);
  const count = diamond ? 12 : small ? 12 : 18;
  function point(i, scale) {
    const a = i * tau / count;
    const x = Math.sin(a), y = -Math.cos(a);
    const k = diamond ? scale / (Math.abs(x) + Math.abs(y)) : scale;
    return [x * k * (diamond ? .66 : 1), y * k];
  }
  function polygon(points, color) {
    g.beginPath();
    for (const p of points) g.lineTo(...p);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  const rim = Array.from({length:count}, (_, i) => point(i, 1));
  const inset = Array.from({length:count}, (_, i) => point(i, small ? .64 : .63 + .10 * Math.sin(i * 4)));
  polygon(rim, '#10385682');
  g.lineJoin = 'round';
  g.lineWidth = small ? .07 : .035;
  g.strokeStyle = '#dbfaff';
  g.stroke();
  const colors = ['#eeffff', '#9ddbf4', '#68abcd', '#f3fdff', '#a5d4ed'];
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    polygon([rim[i], rim[next], inset[i]], colors[i % 5]);
    polygon([inset[i], rim[next], inset[next]], colors[(i + 2) % 5] + 'b5');
    if (!small && i % 3 === 0) polygon([rim[i], inset[i], point(i - .5, .36)], '#b7e8ff73');
  }
  polygon(inset, '#629fc71a');
  g.lineWidth = .03;
  g.strokeStyle = '#c1f0ffad';
  g.stroke();
  prints.set(key, plate);
  return plate;
}

function warmThread(ctx, diamond, small) {
  const x = diamond ? .12 : .43;
  const y = diamond ? .51 : .55;
  ctx.beginPath();
  if (diamond) {
    ctx.moveTo(-.47, -.06);
    ctx.quadraticCurveTo(-.32, .32, x, y);
    ctx.quadraticCurveTo(.32, .29, .48, -.08);
  } else {
    ctx.moveTo(-.76, -.05);
    ctx.bezierCurveTo(-.73, .59, -.14, .78, x, y);
    ctx.quadraticCurveTo(.81, .32, .74, -.28);
  }
  if (!small) {
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - .27, y + .06, x - .23, y - .27, x, y);
    ctx.bezierCurveTo(x + .22, y + .13, x + .26, y - .22, x, y);
  }
  ctx.lineWidth = small ? .15 : .095;
  ctx.strokeStyle = '#693a178c';
  ctx.stroke();
  ctx.lineWidth = small ? .083 : .047;
  ctx.strokeStyle = '#ffe09e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, small ? .18 : .115, 0, tau);
  ctx.fillStyle = '#efad53';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - .02, y - .025, small ? .115 : .077, 0, tau);
  ctx.fillStyle = '#fff9d3';
  ctx.fill();
}

export function starFinish(ctx, x, y, r, diamond, target, concern) {
  if (!target?.frozen && !target?.guarded && !concern) return;
  const small = r * ctx.getTransform().a < 21;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  if (target?.frozen) ctx.drawImage(icePlate(diamond, small), -1.06, -1.06, 2.12, 2.12);
  ctx.lineCap = 'round';
  if (target?.guarded) {
    ctx.beginPath();
    if (diamond) {
      ctx.moveTo(-.73, .02);
      ctx.lineTo(0, 1.14);
      ctx.lineTo(.73, .02);
    } else ctx.arc(0, 0, 1.1, .32, Math.PI - .32);
    ctx.lineWidth = .094;
    ctx.strokeStyle = '#9afde6';
    ctx.stroke();
  }
  if (concern) {
    if (target?.frozen) ctx.scale(.77, .77);
    warmThread(ctx, diamond, small);
  }
  ctx.restore();
}
