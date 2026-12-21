import { tideStatus } from './waning.js';
import { frostPrint, starFinish } from './web-frost.js';

// Additions to the existing chart. All positions are in the original painter's world space.
const ice = [163, 214, 228], pearl = [213, 204, 243], warm = [244, 209, 153];
const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => { const k = clamp(n); return k*k*(3-2*k); };
const pair = (a,b) => JSON.stringify([a,b].sort());
const copy = p => ({x:p.x, y:p.y});
const centre = points => ({x:points.reduce((n,p) => n+p.x,0)/points.length, y:points.reduce((n,p) => n+p.y,0)/points.length});
function inside(p, outline) {
  let yes=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const a=outline[i],b=outline[j];
    if ((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) yes=!yes;
  }
  return yes;
}
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function simple(points) {
  for (let i=0;i<points.length;i++) for(let j=i+2;j<points.length;j++) {
    if (i===0 && j===points.length-1) continue;
    const a=points[i],b=points[(i+1)%points.length],c=points[j],d=points[(j+1)%points.length];
    if(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0) return false;
  }
  return true;
}
const motion = () => window.Lutie.reducedMotion;

export function createTopology({ctx, printEl, byId, links, satellites, toScreen, radiusOf, budGlass, drop, halo, rim, actions, dock, fitZoom}) {
  let loops = [], forecast = null, positions = new Map(), threads = new Map(), edgesById = new Map();
  let hitStars = new Set(), atRisk = new Set(), hitBeads = new Set(), lostBeads = new Set();
  let film, outlineDue=0, flow = [], fieldBounds;
  let performanceCue, age = 0, now = 0, curtain = false;
  const buttons = new Map();
  const root = printEl.closest('.web');

  function indexBodies() {
    positions = new Map(satellites().map(s => [s.id,s]));
    threads = new Map(links.map(l => [pair(l.a.id,l.b.id),l]));
    for (const link of links) for (const b of link.bridges) positions.set(b.id,b);
  }
  function beadAt(id) {
    const body = positions.get(id);
    if (body?.of || body?.shown) return copy(body);
    const link = links.find(l => l.bridges.some(b => b.id === id));
    if (link) return copy(link.membranePath?.[20] ?? centre([link.a,link.b]));
  }
  function capture(events) {
    const decay = events.find(e => e.type === 'decay_applied')?.outcome;
    const promotions = events.find(e => e.type === 'graph_changed')?.promotions ?? [];
    if (motion() || (!promotions.length && !decay)) return;
    const births = promotions.flatMap(p => {
      const origin = beadAt(p.satelliteId);
      return origin ? [{...p, origin}] : [];
    });
    const ghosts = (decay?.extinguishedNodeIds ?? []).filter(id => byId[id]).map(id => ({...copy(byId[id]),id,r:radiusOf(byId[id])}));
    const broken = (decay?.brokenEdgeIds ?? []).flatMap(id => {
      const link = edgesById.get(id);
      return link ? [{ends:[link.a.id,link.b.id], path:(link.membranePath ?? [link.a,link.b]).map(copy)}] : [];
    });
    const flakes = (decay?.extinguishedSatelliteIds ?? []).flatMap(id => {
      const p = beadAt(id); return p ? [{...p, bridge:!positions.get(id)?.of}] : [];
    });
    performanceCue = {births, ghosts, broken, flakes, decay, start:null};
  }

  let cradle=[], dreams=new Set(), rising=[], runIndex;
  const sockets = new Map();
  const reunionButtons = new Map();
  const reunions=document.createElement('nav');
  reunions.className='reunion-keys'; reunions.setAttribute('aria-label','晶核重逢');
  root.append(reunions);
  let hoveredCore = null, focusedCore = null;
  reunions.addEventListener('click',e=>{
    const btn=e.target.closest('[data-reunion]'); if(btn) actions.reunite(btn.dataset.reunion);
  });

  function syncReunions() {
    const ready = cradle.filter(slot => slot.reunionAvailable);
    for (const [id, btn] of reunionButtons) {
      if (ready.some(slot => slot.coreId === id)) continue;
      if (hoveredCore === id) hoveredCore = null;
      if (focusedCore === id) focusedCore = null;
      btn.remove();
      reunionButtons.delete(id);
    }
    ready.forEach(({coreId, name}, index) => {
      let btn = reunionButtons.get(coreId);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.reunion = coreId;
        btn.onpointerenter = e => { if (e.pointerType !== 'touch') hoveredCore = coreId; };
        btn.onpointerleave = () => { if (hoveredCore === coreId) hoveredCore = null; };
        btn.onfocus = () => { focusedCore = btn.matches(':focus-visible') ? coreId : null; };
        btn.onblur = () => { if (focusedCore === coreId) focusedCore = null; };
        reunionButtons.set(coreId, btn);
      }
      const label = '重逢 · ' + name;
      if (btn.textContent !== label) btn.textContent = label;
      if (reunions.children[index] !== btn) reunions.insertBefore(btn, reunions.children[index] ?? null);
    });
    reunions.hidden = !ready.length;
  }

  function sync(view, events=[]) {
    if (view.runIndex!==runIndex || events.some(e=>e.type==='replace')) { sockets.clear(); rising=[]; performanceCue=null; runIndex=view.runIndex; }
    cradle=view.cradle ?? [];
    syncReunions();
    dreams=new Set(view.satellites.filter(s=>s.source==='old_dream' && s.status==='attached').map(s=>s.id));
    for (const e of events.filter(e=>e.type==='core_resonance' && e.kind==='awakened')) {
      const slot=cradle.find(c=>c.coreId===e.coreId);
      const origin=sockets.get(e.coreId), target=byId[slot?.awakenedNodeId];
      if(origin && target && !motion()) rising.push({origin,target,start:null});
    }
    indexBodies();
    edgesById = new Map(view.edges.filter(e=>e.status==='live').map(e=>[e.id,threads.get(pair(...e.ends))]));
    forecast = view.decay;
    const pool = (view.brewingPool ?? []).flatMap(entry => {
      const members = entry.nodeIds.map(id=>byId[id]);
      if (members.some(n=>!n?.lit)) return [];
      const middle = centre(members);
      members.sort((a,b)=>Math.atan2(a.y-middle.y,a.x-middle.x)-Math.atan2(b.y-middle.y,b.x-middle.x));
      const key = [...entry.nodeIds].sort().join('|');
      const bud = view.buds.find(b=>!b.fruitId && b.status==='pending' && [...b.parentIds].sort().join('|')===key);
      return [{members,sides:[],bud,pool:true,key}];
    });
    loops = [...pool,...view.loops.flatMap(loop => {
      if (pool.some(p=>p.key === [...loop.nodeIds].sort().join('|') && (!loop.budId || p.bud?.id === loop.budId))) return [];
      const bud = view.buds.find(b => b.id === loop.budId && b.status === 'pending');
      if (loop.membrane === 'none' && !bud || loop.sleeping && !bud || loop.budId && !bud) return [];
      const members = loop.nodeIds.map(id => byId[id]);
      if (members.some(n => !n?.lit)) return [];
      return [{members, bud, sides:members.map((n,i) => threads.get(pair(n.id,members[(i+1)%members.length].id)))}];
    })];
    // A bud outlives a broken circuit. Keep its archive/inspection address without inventing missing threads.
    for (const bud of view.buds.filter(b=>b.status==='pending' && !loops.some(l=>l.bud?.id===b.id))) {
      const survivors=bud.parentIds.map(id=>byId[id]).filter(n=>n?.lit);
      if (survivors.length) loops.push({members:survivors,bud,sides:[],broken:true});
    }
    film=null;
    const available = loops.flatMap(l => l.bud?.available ? [l.bud] : []);
    for (const [id,el] of buttons) if (!available.some(b => b.id === id)) { el.remove(); buttons.delete(id); }
    for (const bud of available) if (!buttons.has(bud.id)) {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'web__bud'; el.dataset.bud = bud.id;
      el.title = (bud.fruitId ? '倾听心智果实 · ' : '倾听晶蕾 · ')+bud.title;
      el.setAttribute('aria-label',el.title);
      el.addEventListener('click', () => actions.listen(bud.id,el));
      printEl.append(el); buttons.set(bud.id,el);
    }
    hitStars = new Set(forecast?.hitNodeIds);
    atRisk = new Set([...(forecast?.extinguishedNodeIds ?? []),...(forecast?.frozenNodeIds ?? [])]);
    hitBeads = new Set([...(forecast?.hitSatelliteIds ?? []), ...(forecast?.extinguishedSatelliteIds ?? [])]);
    lostBeads = new Set(forecast?.extinguishedSatelliteIds);
    for (const n of Object.values(byId)) {
      n.el.toggleAttribute('data-frost',hitStars.has(n.id));
      n.tide=view.waning?.targets.find(target=>target.id===n.id);
      n.concern=view.unresolvedLoads?.some(load=>load.anchorNodeId===n.id);
      const status=tideStatus(view.waning,n.tide) || (forecast?.resetInstinctIds.includes(n.id)?'潮至回幼':hitStars.has(n.id)?'结霜预告':'');
      const description=[status,n.concern?'心事未解':'',n.tide?.knot?'可直面':''].filter(Boolean).join('，');
      if (description) n.el.setAttribute('aria-description',description);
      else n.el.removeAttribute('aria-description');
    }
  }

  function beginFrame(t, open) {
    now = motion() ? 0 : t;
    if (performanceCue && (motion() || performanceCue.start !== null && curtain && !open)) performanceCue = null;
    curtain = open;
    if (performanceCue && open) {
      performanceCue.start ??= t;
      age = t - performanceCue.start;
      if (age > 2.55) performanceCue = null;
    }
    const cue = !performanceCue || !open ? '' : performanceCue.births.length ?
      age < .85 ? 'detach' : age < 1.55 ? 'thread' : 'companions' :
      performanceCue.decay ? age < .78 ? 'peel' : age < 1.55 ? 'extinguish' : 'ripple' : 'review';
    if (root.dataset.tideCue !== cue) root.dataset.tideCue = cue;
  }
  function path(points,close = false) {
    ctx.beginPath();
    points.forEach((p,i) => i ? ctx.lineTo(p.x,p.y) : ctx.moveTo(p.x,p.y));
    if (close) ctx.closePath();
  }
  // Reserve a place in the overview, independent of camera pan and hover.
  // A surviving bud without a circuit still belongs to its whole parent group.
  function locateBud(members,placed,outline) {
    const fit=fitZoom();
    const stars=Object.values(byId).filter(n=>n.lit);
    const middle=centre(members.map(n=>({x:n.ax,y:n.ay})));
    let best, bestScore=Infinity;
    function consider(p) {
      if (Math.abs(p.x*fit)>716 || Math.abs(p.y*fit)>274) return;
      let score=Math.hypot(p.x-middle.x,p.y-middle.y)*fit;
      if (outline && !inside(p,outline)) score+=160;
      for (const n of stars) {
        const dx=(p.x-n.ax)*fit, dy=(p.y-n.ay)*fit;
        const ring=(n.tier==='mind' ? 62 : 38)*fit;
        const gap=Math.min(Math.hypot(dx,dy)-ring,Math.hypot(dx,dy-ring-18)-24);
        score+=8*Math.max(0,56-gap)**2;
      }
      for (const q of placed) score+=10*Math.max(0,92-Math.hypot(p.x-q.x,p.y-q.y)*fit)**2;
      if (score<bestScore) {best=p;bestScore=score;}
    }
    consider(middle);
    for (let y=-270; y<=270; y+=30) {
      for (let x=-710; x<=710; x+=30) consider({x:x/fit,y:y/fit});
    }
    return best;
  }

  function traceFilms() {
    film = new Path2D();
    const placed = [], exposed = new Map(), membersOnFilm = [];
    for (const loop of loops) {
      const {members,sides,bud}=loop, middle=centre(members);
      const points=[];
      members.forEach((n,i)=>{
        points.push(n);
        const side=sides[i], line=side?.membranePath;
        if (!line) return;
        // Match the original bent thread, reversing its samples when the circuit traverses it backwards.
        for(let k=0;k<line.length;k+=5) points.push(line[side.a===n ? k : line.length-1-k]);
      });
      if (loop.pool && members.length===2) {
        const [a,b]=members, dx=(b.x-a.x)*.12, dy=(b.y-a.y)*.12;
        points.splice(1,0,{x:middle.x-dy,y:middle.y+dx}); points.push({x:middle.x+dy,y:middle.y-dx});
      }
      const local = members.every(n=>Math.hypot(n.x-middle.x,n.y-middle.y)*fitZoom()<300);
      const valid=!loop.broken && local && sides.every(side=>side?.membranePath) && simple(points);
      if (valid) {
        const winding=points.reduce((a,p,i)=>a+cross({x:0,y:0},p,points[(i+1)%points.length]),0);
        if (winding<0) points.reverse();
        points.forEach((p,i)=>i?film.lineTo(p.x,p.y):film.moveTo(p.x,p.y));film.closePath();
        sides.forEach((side,i)=>{if (!exposed.has(side)) exposed.set(side,(side.a===members[i])===(winding>0));});
        membersOnFilm.push(...members);
      }
      if (!bud) continue;
      if (!loop.centre || loop.fit !== fitZoom()) {
        loop.fit=fitZoom();
        loop.centre=locateBud(members,placed,valid ? points : null);
      }
      loop.weave=valid;
      placed.push(loop.centre);
    }
    flow=[...exposed];
    if (!membersOnFilm.length) {fieldBounds=null;return;}
    const c=centre(membersOnFilm);
    fieldBounds={...c,r:Math.max(1,...membersOnFilm.map(n=>Math.hypot(n.x-c.x,n.y-c.y)))};
  }
  function underCurrent() {
    if (!cradle.length) return;
    const live = Object.values(byId).filter(n=>n.lit);
    if (!live.length) return;
    const middle = centre(live), bottom = Math.max(...live.map(n=>n.y));
    for (const [i,slot] of cradle.entries()) {
      if(slot.status==='awakened') continue;
      const x=middle.x+(i-(cradle.length-1)/2)*91, y=bottom+74+(i%2)*12;
      const ready=slot.status==='ready_to_awaken';
      const target = ready && (hoveredCore ?? focusedCore) === slot.coreId ? 1 : 0;
      const last = sockets.get(slot.coreId);
      const blend = motion() || !last ? 1 : 1 - Math.exp(-Math.max(0, now - last.at) / .075);
      const reveal = (last?.reveal ?? 0) * (1 - blend) + target * blend;
      sockets.set(slot.coreId, {x, y, reveal, at: now});
      if (ready && reveal > .01) for(const id of slot.litAnchorNodeIds) {
        const n=byId[id]; if(!n?.lit) continue;
        const dx = n.x - x, dy = n.y - y;
        const bow = (dx < 0 ? -1 : 1) * Math.min(.24, 100 / Math.max(1, Math.hypot(dx, dy)));
        const ink=ctx.createLinearGradient(x,y,n.x,n.y);
        ink.addColorStop(0,'rgba(182,214,226,.40)'); ink.addColorStop(.55,'rgba(166,207,221,.17)'); ink.addColorStop(1,'rgba(200,223,228,.31)');
        ctx.save(); ctx.globalAlpha *= reveal; ctx.strokeStyle=ink; ctx.lineWidth=1.4; ctx.beginPath(); ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x + dx/2 - dy*bow, y + dy/2 + dx*bow, n.x, n.y);
        ctx.stroke();ctx.restore();
      }
      const a=ready ? .58 : .30+.045*Math.sin(now*.7+i);
      halo(x,y,ice,ready ? 29 : 23,a*.5);drop(x,y,10,ice,a,i*.31);
    }
    if (!curtain) return;
    rising=rising.filter(c=>{
      if(motion()) return false;
      c.start ??= now;
      const k=ease((now-c.start)/1.45), p=c.target;
      if(k>=1) return false;
      drop(c.origin.x+(p.x-c.origin.x)*k,c.origin.y+(p.y-c.origin.y)*k,9+(radiusOf(p)-9)*k,pearl,.72,c.target.seed);
      return true;
    });
  }
  function membranes() {
    underCurrent();
    if (!loops.length) return;
    // One union fill, oriented consistently. Shared water never accumulates alpha.
    const time=performance.now();
    if(!film || time>=outlineDue) {traceFilms();outlineDue=time+70;}
    if (!fieldBounds) return;
    const {x,y,r}=fieldBounds;
    ctx.save();ctx.clip(film);
    const glint=ctx.createRadialGradient(x,y,0,x,y,r);
    glint.addColorStop(0,`rgba(166,224,221,${.078+.012*Math.sin(now*.85)})`);
    glint.addColorStop(.68,'rgba(105,194,205,.055)');glint.addColorStop(1,'rgba(158,214,232,.034)');
    ctx.fillStyle=glint;ctx.fillRect(x-r-40,y-r-40,r*2+80,r*2+80);ctx.restore();
    for(const [edge,forward] of flow) {
      const line=edge.membranePath;
      const i=Math.floor((now*.115+edge.seed)%1*line.length),p=line[forward ? i : line.length-1-i];
      halo(p.x,p.y,ice,6,.42);
    }
  }
  function surface(id,x,y,r,on=ctx) {
    const n=byId[id], diamond=n?.tier==='mind';
    if (hitStars.has(id) && !n?.tide?.frozen) {
      on.save();
      if (diamond) {
        on.translate(x,y);
        on.transform(.32,.5,-.32,.5,0,0);
        on.beginPath();on.rect(-r,-r,2*r,2*r);on.clip();
        frostPrint(on,id,0,0,r*1.34,atRisk.has(id));
      } else frostPrint(on,id,x,y,r,atRisk.has(id),.92+.06*Math.sin(now*.85));
      on.restore();
    }
    starFinish(on,x,y,r,diamond,n?.tide,n?.concern);
  }
  function foreground() {
    for (const id of dreams) {
      const p=beadAt(id), bead=positions.get(id);
      if(p) rim(p.x,p.y,(bead?.r || 4)+1.8,pearl,.56,1);
    }
    for (const {members,bud,centre:c,weave} of loops) {
      if (!bud || !c) continue;
      const rad=Math.max(15,14/fitZoom());
      ctx.save();
      if (weave) for (const n of members) {
        const grad=ctx.createLinearGradient(c.x,c.y,n.x,n.y);
        grad.addColorStop(0,'rgba(184,202,211,.22)'); grad.addColorStop(.8,'rgba(157,208,227,.024)');
        ctx.strokeStyle=grad; ctx.lineWidth=1;
        ctx.beginPath(); ctx.moveTo(c.x,c.y); ctx.quadraticCurveTo((c.x+n.x)/2,(c.y+n.y)/2+10,n.x,n.y);ctx.stroke();
      }
      halo(c.x,c.y,pearl,rad*2.3,.32);
      budGlass(c.x,c.y,rad,.78+.1*Math.sin(now*.62));
      ctx.fillStyle=bud.available ? '#fae4b1' : '#c4b9d8';
      ctx.textAlign='center';
      ctx.font=`400 ${15/fitZoom()}px "PingFang SC", sans-serif`;
      ctx.fillText(bud.title,c.x,c.y+rad+16/fitZoom());
      ctx.restore();
      const el=buttons.get(bud.id);
      if (el) {
        const p=toScreen(c.x,c.y);
        el.style.transform=`translate(${p.x}px,${p.y}px) translate(-50%,-50%)`;
        el.hidden=p.y+16>dock.limitAt(p.x);
      }
    }
    for (const n of Object.values(byId)) {
      if (n.lit) surface(n.id,n.x,n.y,radiusOf(n));
    }
    if (forecast) {
      for(const id of hitBeads) {
        const p=beadAt(id), bead=positions.get(id);
        if(p) frostPrint(ctx,id,p.x,p.y,Math.max(3,bead?.r ?? 5),lostBeads.has(id));
      }
      // Ice gathers in two short deposits at the failing connection's cut.
      for(const id of forecast.brokenEdgeIds) {
        const points=edgesById.get(id)?.membranePath;
        if (!points) continue;
        ctx.save();ctx.lineCap='round';
        for (const [start,end] of [[14,19],[22,27]]) {
          const a=points[start],b=points[end];
          const film=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
          film.addColorStop(0,'rgba(163,207,217,0)');
          film.addColorStop(.55,'rgba(174,204,208,.42)');
          film.addColorStop(1,'rgba(163,207,217,0)');
          ctx.strokeStyle=film;ctx.lineWidth=2.6;path(points.slice(start,end+1));ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (!performanceCue || !curtain) return;
    const {births,ghosts,flakes,broken,decay,repair}=performanceCue;
    for (const {nodeId,origin} of births) {
      const n=byId[nodeId]; if (!n) continue;
      const k=ease(age/.95), x=origin.x+(n.x-origin.x)*k, y=origin.y+(n.y-origin.y)*k-22*Math.sin(k*Math.PI);
      if (age<1.12) drop(x,y,5+(radiusOf(n)-5)*k,pearl,1-ease((age-.82)/.3),n.seed);
    }
    if (repair && byId[repair]) {const n=byId[repair];rim(n.x,n.y,radiusOf(n)*(1.05+.5*ease(age)),warm,1-ease(age/1.6),1.8);}
    if(!decay) return;
    for(const [i,p] of flakes.entries()) {
      const k=clamp((age-(p.bridge ? 1.25 : .08))/.82);
      if(k<1) drop(p.x+Math.sin(i+1)*k*16,p.y-k*26,5-k*2,ice,1-k,i);
    }
    for(const n of ghosts) {
      const k=ease((age-.64)/.83);
      if(k<1){drop(n.x,n.y,n.r*(1-k*.4),ice,1-k,.4);frostPrint(ctx,n.id,n.x,n.y,n.r*(1-k*.4),true,1-k);}
    }
    const k=ease((age-1.25)/1.05), neighbours = new Set();
    for(const edge of broken) {
      ctx.strokeStyle=`rgba(181,214,229,${(1-k)*.46})`; ctx.lineWidth=1.4;
      path(edge.path);ctx.stroke();
      for(const id of edge.ends) if(byId[id]?.lit) neighbours.add(id);
    }
    for(const id of [...new Set([...neighbours,...decay.resetInstinctIds])]) {
      const n=byId[id];rim(n.x,n.y,radiusOf(n)*(1+k),ice,.8*Math.sin(k*Math.PI),1.4);
    }
  }
  const promotes = id => performanceCue?.births.some(p => p.nodeId === id);
  return {capture,sync,beginFrame,membranes,foreground,surface,
    budCentres:() => loops.filter(l=>l.bud && l.centre).map(l=>l.centre),
    satelliteSurface(id,x,y,r,on) { if (hitBeads.has(id)) frostPrint(on,id,x,y,r,lostBeads.has(id)); },
    nodeAlpha:id => promotes(id) ? ease((age-.76)/.35) : 1,
    companionsAlpha:id => promotes(id) ? ease((age-1.5)/.7) : 1,
    edgeProgress:l => promotes(l.a.id)||promotes(l.b.id) ? ease((age-.83)/.7) : 1,
    repair(id) {if (!motion()) performanceCue={births:[],repair:id,start:null};},
  };
}
