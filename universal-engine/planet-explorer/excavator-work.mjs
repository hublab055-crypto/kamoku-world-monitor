import {harvestYield,inventoryWeightKg} from "./resource-economy.mjs";
export const ARM_LIMITS=Object.freeze({slew:[-180,180,75],boom:[0,36,24],stick:[-95,-15,48],bucket:[-80,45,65],dump:[0,48,30]});
export const BUCKET_LIMIT_KG=100, BED_LIMIT_KG=500;
const rad=Math.PI/180, resources=["stone","ironOre","clay"];
export const cargoMass=inventoryWeightKg;
export function excavationCounts(raw){
 return Object.fromEntries(resources.filter(k=>Number.isSafeInteger(raw?.[k])&&raw[k]>0).map(k=>[k,raw[k]]));
}
const add=(a,b)=>{for(const k of resources)if(b[k])a[k]=(a[k]||0)+b[k];};
const copy=x=>JSON.parse(JSON.stringify(x));
const fail=message=>({ok:false,message});
export function stepExcavatorArm(arm,held,dt){
 const next={...arm};for(const [k,[lo,hi,rate]] of Object.entries(ARM_LIMITS)){
  const dir=Math.sign(held[k]||0);if(dir)next[k]=Math.max(lo,Math.min(hi,arm[k]+dir*rate*Math.min(.15,Math.max(0,dt))));
 }return next;
}
export function armLinkPoints(a){
 const pivot=[-.35,1.12,-.35],b=a.boom*rad,s=b+a.stick*rad;
 const end=(q,len,ang)=>[q[0],q[1]+Math.sin(ang)*len,q[2]-Math.cos(ang)*len];
 const elbow=end(pivot,.75,b),wrist=end(elbow,.60,s);
 return {pivot,elbow,wrist};
}
export function bucketDetailPoint(a,x,y,z){
 const b=a.bucket*rad;return [x,y*Math.cos(b)-z*Math.sin(b),y*Math.sin(b)+z*Math.cos(b)];
}
export function bucketLocalPoint(a){
 const {wrist:w}=armLinkPoints(a),[dx,dy,dz]=bucketDetailPoint(a,0,-.04,-.23);
 const x=w[0]+dx,z=w[2]+dz,t=a.slew*rad;
 return {x:Math.cos(t)*x+Math.sin(t)*z,y:Math.max(.16,w[1])+dy,z:-Math.sin(t)*x+Math.cos(t)*z-.80};
}
export function bucketWorldPoint(p,a){
 const q=bucketLocalPoint(a),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return {x:p.x+c*q.x-s*q.z,y:p.y+q.y,z:p.z+s*q.x+c*q.z};
}
export function bucketOverBed(p,a){
 const q=bucketLocalPoint(a),t=p.trailerAngle||0,c=Math.cos(t),s=Math.sin(t);
 const x=c*q.x-s*(q.z-.16),z=.16+s*q.x+c*(q.z-.16);
 return Math.abs(x)<=.65&&z>=.50&&z<=2.08&&q.y>=.82&&a.dump<=2&&a.bucket>=20;
}
export function reachableNode(p,a,nodes,harvest,ground){
 const q=bucketWorldPoint(p,a),floor=ground(q.x,q.z);
 if(!Number.isFinite(floor)||q.y-floor<-.25||q.y-floor>.78)return null;
 return (nodes||[]).filter(n=>n?.kind==="stone"&&Math.hypot(q.x-n.x,q.z-n.z)<=.95).map(n=>harvest.visual(n)).filter(Boolean)
  .map(n=>({n,d:Math.hypot(q.x-n.x,q.z-n.z)}))
  .sort((a,b)=>a.d-b.d)[0]?.n||null;
}
// World journal commits depleted nodes and their cargo together; deliveries
// use cumulative counts to make inventory reconciliation retry-safe.
export class ExcavationLedger{
 constructor(raw){
  this.vehicles=Object.create(null);this.delivered=excavationCounts(raw?.delivered);
  for(const [id,v] of Object.entries(raw?.vehicles||{}).slice(0,100)){
   const bucket=excavationCounts(v?.bucket),bed=excavationCounts(v?.bed);
   if(id.length<=100&&cargoMass(bucket)<=BUCKET_LIMIT_KG&&cargoMass(bed)<=BED_LIMIT_KG)this.vehicles[id]={bucket,bed};
  }
 }
 cargo(id){return this.vehicles[id]||{bucket:{},bed:{}};}
 snapshot(){return {version:1,vehicles:copy(this.vehicles),delivered:{...this.delivered}};}
 change(id,persist,fn){
  const had=Object.hasOwn(this.vehicles,id),before=copy(this.cargo(id)),delivered={...this.delivered};
  this.vehicles[id]=copy(before);
  try{const r=fn(this.vehicles[id]);if(!r.ok){this.vehicles[id]=before;if(!had)delete this.vehicles[id];return r;}persist();return r;}
  catch{if(had)this.vehicles[id]=before;else delete this.vehicles[id];this.delivered=delivered;return fail("保存失敗：作業を取り消しました");}
 }
 scoop({id,pose,arm,nodes,harvest,ground,persist,adjustDrops=d=>d}){
  const node=reachableNode(pose,arm,nodes,harvest,ground);
  if(!node)return fail("バケット先端を地面近くの岩・鉱床に合わせてください");
  if(cargoMass(this.cargo(id).bucket)+cargoMass(harvestYield(node).drops)>BUCKET_LIMIT_KG)return fail("バケット満載：荷台へ移してください");
  const before=harvest.states.get(node.id);
  const response=this.change(id,persist,c=>{
   let result;
   for(let i=0;i<3;i++){result=harvest.hit(node,"mine");if(!result.ok||result.stage==="collected"||result.stage==="broken")break;}
   if(!result?.ok)return result;
   if(result.stage==="collected"){
    const drops=excavationCounts(adjustDrops(result.drops,node));add(c.bucket,drops);
    return {ok:true,node,result:{...result,drops},message:"バケットに "+cargoMass(drops)+" kg 回収"};
   }return {ok:true,node,result,message:result.message};
  });
  if(!response.ok){if(before)harvest.states.set(node.id,before);else harvest.states.delete(node.id);}
  return response;
 }
 load(id,pose,arm,persist){
  if(!bucketOverBed(pose,arm))return fail("荷台を水平にし、バケットを荷台上で開いてください");
  const c=this.cargo(id),mass=cargoMass(c.bucket);
  if(!mass)return fail("バケットは空です");
  if(mass+cargoMass(c.bed)>BED_LIMIT_KG)return fail("荷台の積載上限です");
  return this.change(id,persist,c=>{add(c.bed,c.bucket);c.bucket={};return {ok:true,message:"荷台へ "+mass+" kg 積載"};});
 }
 unload(id,arm,persist){
  if(arm.dump<30)return fail("荷台を30°以上上げてください");
  const mass=cargoMass(this.cargo(id).bed);if(!mass)return fail("荷台は空です");
  return this.change(id,persist,c=>{add(this.delivered,c.bed);c.bed={};return {ok:true,message:"荷下ろし "+mass+" kg"};});
 }
 claim(bag,applied,persist){
  const diff={};for(const k of resources){const n=(this.delivered[k]||0)-(applied[k]||0);if(n>0)diff[k]=n;}
  if(!cargoMass(diff))return {ok:true,drops:{}};
  const before={...bag},marks={...applied};
  try{add(bag,diff);add(applied,diff);persist();return {ok:true,drops:diff};}
  catch{for(const k of resources){if(Object.hasOwn(before,k))bag[k]=before[k];else delete bag[k];if(Object.hasOwn(marks,k))applied[k]=marks[k];else delete applied[k];}return fail("荷下ろし済み：資源の保存待ち");}
 }
}
