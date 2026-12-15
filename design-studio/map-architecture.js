import { SITE } from './space.mjs';
import { createContour, createContourMaterial, measureFaces, setContourCenter } from './contours.js';

// The display has a fixed cut height. Draft each exposed joint once, independent
// of the thickness and number of transparent faces meeting at the joint.
export function buildMapShell({stock},groups,M,m,decks) {
  const segments=[];
  function stroke(x1,y1,z1,x2,y2,z2,gain){
    segments.push(x1,y1,z1,x2,y2,z2,gain);
  }
  function perimeter(x,z,y,w,d,gain){
    const left=x-w/2,right=x+w/2,near=z-d/2,far=z+d/2;
    stroke(left,y,near,right,y,near,gain);
    stroke(right,y,near,right,y,far,gain);
    stroke(right,y,far,left,y,far,gain);
    stroke(left,y,far,left,y,near,gain);
  }
  function sheet(x1,z1,x2,z2,bottom,top,outer=false){
    const material=outer?M.wall:M.glass;
    const w=Math.max(.027,x2-x1),d=Math.max(.027,z2-z1);
    const pane=stock((x1+x2)/2,(z1+z2)/2,bottom,w,d,top-bottom,material,'glass');
    pane.castShadow=pane.receiveShadow=false;
    pane.renderOrder=6;
    // Interior sills meet the floor outline and need no second line.
    const weight=bottom<0 ? .33 : .48;
    stroke(x1,top,z1,x2,top,z2,outer ? .89 : weight);
    for(const [x,z] of [[x1,z1],[x2,z2]]){
      stroke(x,bottom,z,x,top,z,outer ? .56 : .23);
    }
    return pane;
  }

  // The base and the elevated floors are separate glass layers.
  const base=stock(0,0,-2.5,12.9,8.4,.16,M.base,'structure');
  base.castShadow=base.receiveShadow=false;
  base.renderOrder=-6;
  for(const [y,weight] of [[-2.34,.92],[-2.5,.41]]){
    stroke(-6.45,y,4.2,-6.45,y,-4.2,weight);
    stroke(-6.45,y,4.2,6.45,y,4.2,weight*.42);
    stroke(6.45,y,-4.2,6.45,y,4.2,weight*.42);
    stroke(-6.45,y,-4.2,6.45,y,-4.2,weight);
  }
  for(const deck of decks){
    deck.castShadow=false;
    deck.renderOrder=-5;
    const {width,height,depth}=deck.geometry.parameters;
    const {x,y,z}=deck.position;
    measureFaces(deck.geometry,width,height,depth);
    perimeter(x,z,y+height/2,width,depth,.22);
  }

  sheet(-6.25,4,-2.1,4,0,1.1,true);
  sheet(-1,4,6.25,4,0,1.1,true);
  sheet(6.25,-4,6.25,4,0,1.1,true);
  sheet(2.65,2.1,2.65,3.94,0,.85);
  sheet(3.66,2.1,6.18,2.1,0,.77);
  sheet(4.45,1.58,4.45,2.1,0,.77);
  sheet(4.45,.8,6.18,.8,0,.77);
  for(const [left,right] of [[-6.25,-4.7],[-3.5,-1.05],[-1.05,-.55],[.45,3]]){
    sheet(left,.8,right,.8,0,.34);
  }
  sheet(-1,-.15,.8,-.15,0,.54);
  const door=stock(2.83,2.534,.021,.875,.051,.77,M.slab,'structure');
  door.rotation.y=-83*Math.PI/180;
  door.name='bedroom-door';

  const bottom=SITE.poolBottom;
  sheet(-6.25,m.front,SITE.west,m.front,bottom,0);
  sheet(SITE.west,.79,SITE.east,.79,m.office,0);
  sheet(SITE.west,-4,SITE.west,.8,bottom,.32);
  sheet(SITE.east,-3.8,SITE.east,-1.12,m.office,-.22).name='well-observation-window';
  sheet(3.865,-4,3.865,-1.05,m.office,.18).name='cultivation-backing';
  sheet(SITE.east,-1.05,3.865,-1.05,m.office,0).name='well-retaining-end';

  // A light line on each walking edge keeps the change of level legible.
  const run=2.7,rise=-m.office;
  const stringer=stock(1.35,-1.5,m.office/2-.22,.92,Math.hypot(run,rise),.15,M.slab,'structure');
  stringer.rotation.x=-Math.atan2(rise,run);
  for(let i=0;i<10;i++){
    const top=-(i+1)*m.riser,z=-.15-(i+.5)*.27;
    const tread=stock(1.35,z,top-.09,1,.27,.09,M.slab,'structure');
    Object.assign(tread.userData,{kind:'stair',index:i,top,riser:m.riser});
    stroke(.85,top,z-.135,1.85,top,z-.135,.54);
    if(i%3===0)stroke(.83,top,z,.83,top+.8,z,.23);
  }
  stroke(.83,.8-m.riser/2,-.15,.83,m.office+.8-m.riser/2,-2.85,.38);

  const ink=createContourMaterial('cyan',{width:1,gain:.86});
  const lines=createContour(segments,ink);
  setContourCenter(lines,[0,-15,0]);
  lines.renderOrder=8;
  groups.structure.add(lines);
}
