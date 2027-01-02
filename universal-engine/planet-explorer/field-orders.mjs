import {chooseWorkPoint} from "./terrain-collision.mjs";

export function wouldLoop(orders,id,target){
 const seen=new Set([id]);
 while(target!=null){
  if(seen.has(target))return true;
  seen.add(target);
  target=orders.get(target)?.target;
 }
 return false;
}

// Pause close to the leader. A wider restart radius prevents foot shuffling.
export function trackPerson(order,actor,leader,dt,canStand){
 if(!leader||leader.hp<=0||!leader.control.nearGround)return "lost";
 const c=actor.control,p=leader.control;
 if(c.blocked)return "blocked";
 const distance=Math.hypot(c.x-p.x,c.z-p.z);
 if(distance<=2.2||(order.waiting&&distance<3.4)){
  if(!order.waiting)c.clearMoveTarget();
  order.waiting=true;
  return order.follow?"waiting":"arrived";
 }
 order.waiting=false;
 order.delay=(order.delay||0)-dt;
 if(c.moveTarget&&order.delay>0)return "moving";
 order.delay=.25;
 const point=chooseWorkPoint(c,p,canStand,{reach:2});
 return point&&c.setMoveTarget(point.x,point.z)?"moving":"blocked";
}

export function nearbyOre(nodes,center,actor,available){
 const distance=(p,n)=>Math.hypot(p.x-n.x,p.z-n.z);
 return nodes.filter(n=>n.kind==="stone"&&n.id!==center.id&&
  !n.id.startsWith("monitor-")&&distance(n,center)<=30&&available(n))
  .sort((a,b)=>distance(a,actor)-distance(b,actor));
}
