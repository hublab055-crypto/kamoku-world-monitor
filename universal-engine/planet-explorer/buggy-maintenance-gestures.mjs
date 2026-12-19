// Individual fastener identities are stable across save/load and reassembly.
import {BUGGY_PARTS_RACK} from "./ship-hangar-layout.mjs?v=20261219-carousel-salvage";
export const FASTENER_TYPES=Object.freeze({phillips:"十字",slotted:"スリ割り","hex-head":"六角頭","hex-socket":"六角穴"});
const byPart={engine:"hex-head",mountPlate:"hex-socket",chain:"slotted",steering:"hex-socket",column:"hex-socket",seat:"phillips",brake:"slotted",throttle:"phillips",driveSprocket:"hex-socket",drivenSprocket:"hex-head",shaftCoupling:"hex-socket"};
export function restoredFastenerTypes(saved,id,count){
 const type=id.startsWith("wheel")||id.endsWith("Axle")?"hex-head":byPart[id]??"hex-socket";
 return Array.from({length:count},(_,i)=>Object.hasOwn(FASTENER_TYPES,saved?.[i])?saved[i]:type);
}
export function restoredFasteners(saved,count){
 const n=Number.isInteger(saved?.bolts)?Math.max(0,Math.min(count,saved.bolts)):count;
 const slots=saved?.fasteners;
 if(Array.isArray(slots)&&slots.length===count&&slots.every(x=>typeof x==="boolean")&&slots.filter(Boolean).length===n)return slots.slice();
 return Array.from({length:count},(_,i)=>i<n);
}
// Stable individual rack slots. Full-scale engine has an open overhead bay;
// long axles lie parallel with the rack instead of extending into the aisle.
const R=BUGGY_PARTS_RACK;
const rackSlots={
 engine:[-7.4,0],frontAxle:[-5.92,0,Math.PI/2],rearAxle:[-4.12,0,Math.PI/2],
 wheel00:[-6.55,1],wheel01:[-5.67,1],wheel10:[-4.79,1],wheel11:[-3.91,1],seat:[-3.01,1],
 chain:[-6.55,2],steering:[-5.67,2,Math.PI/2],column:[-4.87,2],mountPlate:[-4.44,2],
 driveSprocket:[-4.17,2],drivenSprocket:[-3.90,2],shaftCoupling:[-3.63,2],brake:[-3.33,2],throttle:[-3.03,2]
};
export function rackPose(part){
 const [z,level,yaw=0]=rackSlots[part.id]??[-3,0],deck=R.levels[level];
 const axial=part.axis==="x",centered=part.id.startsWith("wheel")||!!part.cadAxis;
 // Axis-X stock and the long axles start at the inner face, not at the centre.
 const offset=axial&&!centered?part.h/2:0;
 return {x:R.x-Math.cos(yaw)*offset,y:deck+(part.cadAxis==="x"?0:axial?part.w/2:0),z:z+Math.sin(yaw)*offset,yaw};
}
export function partsRackVisuals(){
 const metal=[.27,.38,.44],deck=[.46,.54,.59],mark=[.91,.65,.20],p=(id,x,y,z,w,h,d,color)=>({id:"buggy-rack-"+id,shape:"cube",x,y,z,w,h,d,color,yaw:0});
 const out=[p("base",R.x,R.levels[0]-.055,R.z,R.width,.055,R.depth,deck)];
 const front=R.z+R.depth/2,back=-6.92,upperZ=(front+back)/2,upperDepth=front-back;
 for(let i=1;i<R.levels.length;i++){
  out.push(p("level-"+i,R.x,R.levels[i]-.055,upperZ,R.width,.055,upperDepth,deck),
   p("edge-"+i,R.x+R.width/2-.025,R.levels[i]-.055,upperZ,.045,.055,upperDepth,mark));
 }
 for(const x of [R.x-R.width/2+.045,R.x+R.width/2-.045])for(const z of [R.z-R.depth/2+.045,back,front-.045]){
  out.push(p("post-"+x+"-"+z,x,0,z,.065,z<back?1.1:2.25,.065,metal));
 }
 return out;
}
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const lerpPose=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),yaw:mix(a.yaw??0,b.yaw??0,t)});
export function removalPose(m){
 const t=Math.min(1,m.elapsed/m.duration),a=m.from,b=m.to;
 if(!m.crane){
  // Approach the rack from the aisle at the shelf height, then slide onto it.
  const entry={...b,x:BUGGY_PARTS_RACK.x+BUGGY_PARTS_RACK.width/2+(m.clearance??.65)};
  if(t<.76){const k=ease(t/.76);return {...lerpPose(a,entry,k),y:mix(a.y,entry.y,k)+Math.sin(Math.PI*k)*.12};}
  return lerpPose(entry,b,ease((t-.76)/.24));
 }
 // Lift vertically clear of the chassis, traverse to open engine bay, lower.
 const top=Math.min(2.24-(m.height??.36),Math.max(a.y,b.y)+.85);
 if(t<.28)return {...a,y:mix(a.y,top,ease(t/.28))};
 if(t<.72)return lerpPose({...a,y:top},{...b,y:top},ease((t-.28)/.44));
 return {...b,y:mix(top,b.y,ease((t-.72)/.28))};
}
export const BOLT_DIAMETER=.040,BOLT_CLEARANCE=.15,BOLT_TURNS=5;
export function boltRemovalPose(m){
 const t=Math.min(1,Math.max(0,m.elapsed/m.duration)),a=m.from,b=m.to;
 const travel=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),threaded=Math.min(1,1.3*b.w/Math.max(.001,travel));
 const remove=t<=.72?threaded*(t/.72):threaded+(1-threaded)*ease((t-.72)/.28);
 const insert=t<=.28?(1-threaded)*ease(t/.28):1-threaded+threaded*(t-.28)/.72;
 const k=m.tightening?insert:remove,phase=m.tightening?Math.max(0,(t-.28)/.72):Math.min(1,t/.72);
 return {...b,x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),z:mix(a.z,b.z,k),
  spin:mix(a.spin??(m.tightening?BOLT_TURNS*2*Math.PI:0),m.tightening?0:BOLT_TURNS*2*Math.PI,phase)};
}
// Y=0 is the underside of the head. Screws leave the actual accessible face
// along the screw axis and hover rigidly relative to their parent part.
export function fastenerMeshes(p,slots,index,types=restoredFastenerTypes(null,p.id,slots.length)){
 const out=[],wheel=p.id.startsWith("wheel"),axle=p.id.endsWith("Axle"),axial=wheel||p.cadAxis!=="y"&&p.axis==="x"&&!axle;
 const side=wheel?(p.id[5]==="0"?-1:1):p.id==="throttle"?1:-1;
 const yaw=p.yaw??0,c=Math.cos(yaw),s=Math.sin(yaw);
 for(let i=0;i<slots.length;i++){
  const angle=2*Math.PI*i/slots.length+Math.PI/4;
  const axialLength=p.cadAxis==="x"?p.w:p.h,diam=p.cadAxis==="x"?p.h:p.w;
  const face=wheel||p.cadAxis==="x"?side*(axialLength/2+.006):side<0?-.006:axialLength+.006;
  const offX=axial?face:axle?(i<2?.28:.72)*p.h:Math.cos(angle)*p.w*.33;
  const offZ=axial?Math.sin(angle)*diam*.22:Math.sin(angle)*p.d*.33;
  const offY=axial?Math.cos(angle)*diam*.22:axle?p.w/2+.002:p.h+.002;
  const normal=axial?[side*c,0,-side*s]:[0,1,0],installed=slots[i],gap=installed?0:BOLT_CLEARANCE;
  const x=p.x+c*offX+s*offZ+normal[0]*gap,z=p.z-s*offX+c*offZ+normal[2]*gap,y=p.y+offY+normal[1]*gap;
  // Small component heads scale down but keep a recognisable drive geometry.
  const diameter=Math.min(BOLT_DIAMETER,Math.max(.012,Math.min(diam,p.d)*.25));
  out.push({id:p.id+":bolt:"+i,partId:p.id,boltIndex:i,installed,x,y,z,yaw,normal,axis:axial?"x":"y",axisSign:axial?side:1,
   fastenerType:types[i],spin:installed?0:BOLT_TURNS*2*Math.PI,shape:"fastener",w:diameter,h:diameter,d:diameter,
   color:installed?[.84,.87,.81]:[.72,.83,.87]});
 }
 return out;
}
export function pickMaintenanceTarget(targets,rect,x,y){
 if(!rect?.width||!rect?.height)return null;
 const hits=targets.filter(p=>p.onScreen).map(p=>({...p,distance:Math.hypot(rect.left+p.u*rect.width-x,rect.top+p.v*rect.height-y)}))
  .filter(p=>p.distance<=(p.kind==="bolt"?14:p.radius??25));
 const priority=p=>p.kind==="bolt"||p.kind==="crane"?0:1;
 hits.sort((a,b)=>priority(a)-priority(b)||a.distance-b.distance||a.depth-b.depth);
 return hits[0]??null;
}
// Invert the perspective projection on a horizontal plane. Use Newton steps
// with finite differences so a drag is in screen space, not fixed world axes.
export function craneDragPoint(project,origin,dx,dy,rect){
 if(!project||!rect?.width||!rect?.height)return null;
 const start=project([origin.x,origin.y,origin.z]);if(!start)return null;
 const goalU=start.u+dx/rect.width,goalV=start.v+dy/rect.height;
 let x=origin.x,z=origin.z;
 const eps=.12;
 for(let i=0;i<9;i++){
  const q=project([x,origin.y,z]),a=project([x+eps,origin.y,z]),b=project([x,origin.y,z+eps]);
  if(!q||!a||!b)return null;
  const du=goalU-q.u,dv=goalV-q.v;if(Math.hypot(du,dv)<.00015)break;
  const ux=(a.u-q.u)/eps,uz=(b.u-q.u)/eps,vx=(a.v-q.v)/eps,vz=(b.v-q.v)/eps,det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-6)return null;
  const sx=(du*vz-dv*uz)/det,sz=(dv*ux-du*vx)/det,k=Math.min(1,1.5/Math.max(.001,Math.hypot(sx,sz)));
  x+=sx*k;z+=sz*k;
 }
 return Number.isFinite(x)&&Number.isFinite(z)?{x,z}:null;
}
export function snapCraneTarget(project,targets,rect,x,y){
 if(!project||!rect?.width||!rect?.height)return null;
 return targets.flatMap(p=>[p.y,p.headY??2.45].map(y0=>{const pos=project([p.x,y0,p.z]);return pos?.onScreen?{x:p.x,z:p.z,id:p.id,distance:Math.hypot(rect.left+pos.u*rect.width-x,rect.top+pos.v*rect.height-y)}:null;})).filter(p=>p&&p.distance<=32).sort((a,b)=>a.distance-b.distance)[0]??null;
}
