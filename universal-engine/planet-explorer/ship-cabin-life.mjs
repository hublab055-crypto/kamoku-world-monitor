// Shipboard life: finite save-backed supplies, optional furnishings and temporary poses.
// No real-world equipment instructions. All service values are abstract game state.
export const CABIN_GADGETS=Object.freeze({watch:"腕時計 UE / ORBIT",scanner:"携帯スキャナー",tablet:"携帯端末",lamp:"携帯ライト",glasses:"眼鏡",pen:"ペン"});
export const CABIN_OUTFITS=Object.freeze({work:"作業服",casual:"普段着",space:"宇宙服",swim:"水着"});
export const CABIN_GEAR=Object.freeze({smg:"小型機関銃",aa:"対空装備",at:"対地装備",sniper:"長距離装備",drone:"ドローン"});
const own=(o,k)=>Object.hasOwn(o,k),bound=(n,lo,hi,f)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):f;
export function normalizeCabinLife(raw){
 const orbit=raw?.gadgets?.watch?.model==="orbit";
 return {food:Math.floor(bound(raw?.food,0,24,12)),drink:Math.floor(bound(raw?.drink,0,24,12)),
  energy:bound(raw?.energy,0,100,65),hunger:bound(raw?.hunger,0,100,40),thirst:bound(raw?.thirst,0,100,40),
  gadgets:Object.fromEntries(Object.keys(CABIN_GADGETS).map(k=>[k,{...(k==="watch"?{model:"orbit"}:{}),equipped:(k==="watch"&&!orbit)||raw?.gadgets?.[k]?.equipped===true,condition:bound(raw?.gadgets?.[k]?.condition,0,100,100)}])),
  gear:Object.fromEntries(Object.keys(CABIN_GEAR).map(k=>[k,bound(raw?.gear?.[k],0,100,100)]))};
}
export const CABIN_USES=Object.freeze({
 bed:["sleep"],doubleBed:["sleep"],sofa:["sit"],loveseat:["sit"],chair:["sit"],armchair:["sit"],bench:["sit"],
 table:["eat","drink"],dining:["eat","drink"],kitchen:["eat","drink"],desk:["drink"],wardrobe:["outfit"],shoes:["outfit"],
 accessories:["gadget"],display:["gadget"],gearRack:["weapon"],service:["service"]
});
const labels={sit:"座る",sleep:"横になる",eat:"食べる",drink:"飲む",outfit:"着替える",gadget:"小物コレクション",weapon:"装備",service:"整備"};
export const cabinUseLabel=k=>labels[k]||k;
export function cabinUseAvailable(i,f,action,footprint){
 if(!i||!f||i.deck!=="upper"||i.seated||i.buggyMounted||i.greetings?.pair||!CABIN_USES[f.kind]?.includes(action))return false;
 const b=footprint(f),x=Math.max(b.x1,Math.min(b.x2,i.x)),z=Math.max(b.z1,Math.min(b.z2,i.z));
 if(Math.hypot(x-i.x,z-i.z)>1.05)return false;
 // The approach must not cross an unrelated obstacle.
 for(let t=.15;t<.85;t+=.15){
  const px=i.x+(x-i.x)*t,pz=i.z+(z-i.z)*t;
  if(Math.hypot(px-x,pz-z)>.32&&!i.canOccupy(px,pz,{ignoreCrew:true,deck:"upper"}))return false;
 }
 return true;
}
export function applyCabinLife(life,action,key){
 const next=normalizeCabinLife(life),fail=message=>({ok:false,message});
 if(action==="eat"||action==="drink"){
  const food=action==="eat",field=food?"food":"drink",meter=food?"hunger":"thirst";
  if(next[field]<=0)return fail("備蓄がありません");
  next[field]--;next[meter]=Math.max(0,next[meter]-30);next.energy=Math.min(100,next.energy+5);
 }else if(action==="gadget"){
  if(!own(CABIN_GADGETS,key))return fail("アイテムを選択してください");
  next.gadgets[key].equipped=!next.gadgets[key].equipped;
 }else if(action==="service"){
  if(own(CABIN_GADGETS,key))next.gadgets[key].condition=100;
  else if(own(CABIN_GEAR,key))next.gear[key]=100;
  else return fail("整備対象を選択してください");
 }else if(action==="wear"){
  if(!own(CABIN_GEAR,key))return fail("装備がありません");
  next.gear[key]=Math.max(0,next.gear[key]-1);
 }else if(action==="sleep")next.energy=Math.min(100,next.energy+25);
 else if(action!=="sit")return fail("不明な操作です");
 return {ok:true,life:next,message:action==="gadget"?CABIN_GADGETS[key]+(next.gadgets[key].equipped?"を装備":"を収納"):cabinUseLabel(action)};
}
// Sit/sleep use a render-only anchor; the collision-valid standing location stays
// unchanged, so ending the pose or loading a save can never trap the player.
export function cabinPose(f,action,i){
 const yaw=f.turn*Math.PI/2,seatTop=f.kind==="sofa"||f.kind==="loveseat"?.51:f.kind==="bench"?.46:.53;
 if(action==="sit")return {x:f.x,z:f.z,yaw:f.kind==="sofa"||f.kind==="loveseat"?yaw+Math.PI/2:yaw,seatTop,motion:"Seated"};
 if(action==="sleep")return {x:f.x,z:f.z,yaw,baseY:.54,motion:"sleep"};
 if(action==="eat"||action==="drink")return {x:i.x,z:i.z,yaw:Math.atan2(f.x-i.x,f.z-i.z),motion:"eat"};
 if(action==="service")return {x:i.x,z:i.z,yaw:Math.atan2(f.x-i.x,f.z-i.z),motion:"pickup"};
 return null;
}
export const CREW_CABIN_IDS=Object.freeze(["navigator","engineer","companion","security","security-2","security-3","security-4"]);
export const CREW_CABIN_NAMES=Object.freeze(["副官","機関士","同行者","保安員1","保安員2","保安員3","保安員4"]);
const rect=(x1,x2,z1,z2)=>({x1,x2,z1,z2});
export const CREW_CABINS=Object.freeze(CREW_CABIN_IDS.map((id,n)=>{
 const z1=-4.43+n*1.68,z2=z1+1.68,z=(z1+z2)/2,x1=5.05,x2=9.88;
 return Object.freeze({id,name:CREW_CABIN_NAMES[n]+"の個室",x1,x2,z1,z2,z,doorX:x1,doorZ:z,
  bed:{x:8.6,z,width:2.05,depth:1.05},storage:{x:6.5,z:z1+.25,width:.65,depth:.42},
  stand:{x:7.15,z},entry:{x:4.50,z}});
}));
export const crewCabinAt=(x,z)=>CREW_CABINS.find(r=>x>r.x1&&x<r.x2&&z>r.z1&&z<r.z2);
export const crewCabinWalls=CREW_CABINS.flatMap(b=>[
 rect(b.x1-.06,b.x2+.06,b.z1-.055,b.z1+.055),rect(b.x1-.06,b.x2+.06,b.z2-.055,b.z2+.055),
 rect(b.x2-.055,b.x2+.055,b.z1,b.z2),
 rect(b.x1-.055,b.x1+.055,b.z1,b.z-.55),rect(b.x1-.055,b.x1+.055,b.z+.55,b.z2)
]);
const crewFurniture=CREW_CABINS.flatMap(b=>[b.bed,b.storage].map(f=>rect(f.x-f.width/2,f.x+f.width/2,f.z-f.depth/2,f.z+f.depth/2)));
export const crewCabinsBlocked=(x,z,r=.27)=>[...crewCabinWalls,...crewFurniture].some(b=>x+r>b.x1&&x-r<b.x2&&z+r>b.z1&&z-r<b.z2);
// Grid path used only on explicit social/room orders. A bounded breadth-first
// search includes the same walking collision callback as the rest of the ship.
export function cabinRoute(start,goal,canWalk){
 const step=.25,ix=x=>Math.round(x/step),iz=z=>Math.round(z/step),key=(x,z)=>x+","+z;
 const sx=ix(start.x),sz=iz(start.z),gx=ix(goal.x),gz=iz(goal.z);
 const queue=[[sx,sz]],seen=new Map([[key(sx,sz),null]]);
 let found=null;
 for(let i=0;i<queue.length&&i<12500;i++){
  const [x,z]=queue[i];
  if(Math.hypot((x-gx)*step,(z-gz)*step)<=.26&&canWalk(goal.x,goal.z)){found=[x,z];break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const a=x+dx,b=z+dz,k=key(a,b);
   if(seen.has(k)||Math.abs(a*step)>10||b*step<-12.5||b*step>16.5||!canWalk(a*step,b*step))continue;
   seen.set(k,[x,z]);queue.push([a,b]);
  }
 }
 if(!found)return null;
 const path=[{x:goal.x,z:goal.z}];
 for(let p=found;p;p=seen.get(key(...p)))path.push({x:p[0]*step,z:p[1]*step});
 path.reverse();path.shift();return path;
}
