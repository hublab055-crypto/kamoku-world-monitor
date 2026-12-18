// Individual fastener identities are stable across save/load and reassembly.
export function restoredFasteners(saved,count){
 const n=Number.isInteger(saved?.bolts)?Math.max(0,Math.min(count,saved.bolts)):count;
 const slots=saved?.fasteners;
 if(Array.isArray(slots)&&slots.length===count&&slots.every(x=>typeof x==="boolean")&&slots.filter(Boolean).length===n)return slots.slice();
 return Array.from({length:count},(_,i)=>i<n);
}
export const detachedPoint=index=>({x:-5.85+(index%2)*.90,z:-3.65+Math.floor(index/2)*.82});
const mix=(a,b,t)=>a+(b-a)*t;
export function removalPose(m){
 const t=Math.min(1,m.elapsed/m.duration),a=m.from,b=m.to;
 if(!m.crane){const k=t*t*(3-2*t);return {x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)+Math.sin(Math.PI*k)*.16,z:mix(a.z,b.z,k),yaw:mix(a.yaw,0,k)};}
 // Lift vertically clear of the chassis, traverse, then lower onto the floor.
 const top=Math.max(a.y,b.y)+.85;
 if(t<.28)return {...a,y:mix(a.y,top,t/.28)};
 if(t<.72){const k=(t-.28)/.44;return {x:mix(a.x,b.x,k),y:top,z:mix(a.z,b.z,k),yaw:mix(a.yaw,0,k)};}
 return {...b,y:mix(top,b.y,(t-.72)/.28),yaw:0};
}
// Approximate exposed fastener head positions, on the exterior of each assembly.
// x-axial wheel heads sit on the outside face, other screws on the accessible top.
export function fastenerMeshes(p,slots,index){
 const out=[],wheel=p.id.startsWith("wheel"),side=p.id[5]==="0"?-1:1,axial=wheel;
 const yaw=p.yaw??0,c=Math.cos(yaw),s=Math.sin(yaw);
 for(let i=0;i<slots.length;i++){
  const angle=2*Math.PI*i/slots.length+Math.PI/4;
  const offX=axial?side*(p.h/2+.012):Math.cos(angle)*p.w*.33;
  const offZ=axial?Math.sin(angle)*p.w*.18:Math.sin(angle)*p.d*.33;
  const offY=axial?Math.cos(angle)*p.w*.18:p.h+.004;
  const loose=detachedPoint(index),installed=slots[i];
  const x=installed?p.x+c*offX+s*offZ:loose.x-.25+i*.06;
  const z=installed?p.z-s*offX+c*offZ:loose.z-.36;
  const y=installed?p.y+offY:.008;
  const id=p.id+":bolt:"+i,axis=installed&&axial?"x":"y";
  out.push({id,partId:p.id,boltIndex:i,installed,x,y,z,yaw,shape:"cylinder",axis,w:.032,h:.038,d:.032,color:installed?[.84,.87,.81]:[.58,.66,.71]});
 }
 return out;
}
export function pickMaintenanceTarget(targets,rect,x,y){
 if(!rect?.width||!rect?.height)return null;
 const hits=targets.filter(p=>p.onScreen).map(p=>({...p,distance:Math.hypot(rect.left+p.u*rect.width-x,rect.top+p.v*rect.height-y)}))
  .filter(p=>p.distance<=(p.kind==="bolt"?17:p.radius??25));
 // Prefer an explicitly hit bolt only if it is not behind a closer part.
 hits.sort((a,b)=>(a.kind==="bolt"?0:1)-(b.kind==="bolt"?0:1)||a.distance-b.distance||a.depth-b.depth);
 return hits[0]??null;
}
