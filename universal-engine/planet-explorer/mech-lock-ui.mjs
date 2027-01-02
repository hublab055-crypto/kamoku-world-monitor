// In-game M-01 targeting: the same live contacts and range as the weapon system.
import {mechRadarTargets,mechTargetDistance} from "./mech-mission.mjs?v=20261231-m01-utility-ops1";
export function mechLockCandidates(p,contacts,gears){
 const ranged=Object.entries(gears).filter(([,g])=>g&&!g.tool&&g.range>5);
 const range=Math.max(0,...ranged.map(([,g])=>g.range));
 return mechRadarTargets(p,contacts,range).map(t=>{
  const distance=mechTargetDistance(p,t);
  return {...t,distance,slots:ranged.filter(([,g])=>distance<=g.range).map(([slot])=>slot)};
 });
}
export function projectMechCandidates(candidates,project,lockId,{width=360,height=640,limit=10,occupied=[]}={}){
 if(typeof project!=="function")return [];
 const ordered=[...candidates].sort((a,b)=>Number(b.id===lockId)-Number(a.id===lockId)||a.distance-b.distance);
 const result=[];
 for(const t of ordered){
  const pos=project(t);if(!pos?.onScreen||!Number.isFinite(pos.u)||!Number.isFinite(pos.v))continue;
  const u=Math.max(24/width,Math.min(1-24/width,pos.u)),v=Math.max(24/height,Math.min(1-24/height,pos.v));
  if([...occupied,...result].some(q=>Math.hypot((q.u-u)*width,(q.v-v)*height)<48))continue;
  result.push({...t,u,v});
  if(result.length>=limit)break;
 }
 return result;
}
// Reuse button nodes, so a moving marker stays tappable between rendered frames.
export function installMechTargetButtons(layer,list,onSelect,{destination=false}={}){
 const build=(target,marker)=>{
  const b=document.createElement("button");b.type="button";if(destination)b.dataset.destination=target.id;else b.dataset.target=target.id;
  if(marker)b.dataset.marker="true";
  b.addEventListener("pointerdown",e=>e.stopPropagation());
  b.addEventListener("click",e=>{e.stopPropagation();onSelect(target.id);});
  return b;
 };
 const groups=[{root:layer,nodes:new Map(),keys:[]},{root:list,nodes:new Map(),keys:[]}];
 function refresh(group,targets,lockId,marker){
  const keys=targets.map(t=>t.id),next=new Map();
  for(const t of targets){
   const b=group.nodes.get(t.id)??build(t,marker);next.set(t.id,b);
   const selected=t.id===lockId,symbol=destination?(selected?"●":"◎"):(selected?"◆":"◇"),label=symbol+" "+(t.name??t.id)+" "+Math.round(t.distance)+"m";
   b.setAttribute?.("aria-pressed",String(selected));b.setAttribute?.("aria-label",label+(destination?" 目的地に設定":" ロックオン"));b.title=label;
   const text=marker?symbol:label;if(b.textContent!==text)b.textContent=text;
   if(marker){b.dataset.distance=Math.round(t.distance)+"m";b.style.left=(t.u*100).toFixed(2)+"%";b.style.top=(t.v*100).toFixed(2)+"%";}
  }
  // Only reattach if membership changes, not when a moving target changes sort order.
  if(keys.length!==group.keys.length||keys.some(k=>!group.nodes.has(k))){
   group.root.replaceChildren(...next.values());group.keys=keys;
  }
  group.nodes=next;
 }
 return {markers(candidates,project,lockId,options={}){const points=projectMechCandidates(candidates,project,lockId,{width:layer.clientWidth||360,height:layer.clientHeight||640,...options});refresh(groups[0],points,lockId,true);return points;},
  list(candidates,lockId){refresh(groups[1],candidates,lockId,false);}};
}
export function mechActionLabel(slot,gear,system,capacity,status,{mining=false,carrying=false,grapple=false}={}){
 const side=slot==="left"?"左":slot==="hand"?"右":"肩";
 const name=carrying?"荷下ろし":grapple?"把持":mining||gear.tool?"採掘":gear.name;
 const detail=capacity?system.loaded+"/"+capacity:"";
 const fault=status==="射撃可能"?"":status;
 return {text:side+" "+name+(detail?"\n"+detail:"")+(fault?"\n"+fault:""),title:side+"手 "+gear.name+(capacity?" "+detail+" 予備 "+system.reserve+" / 熱 "+Math.round(system.heat)+"%":"")+(fault?" / "+fault:"")};
}
