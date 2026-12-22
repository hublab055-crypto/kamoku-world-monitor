import {partQuat,quatValid,partHalfExtents,partBounds,boundsOverlap,rotatePartSwipe,quatMul,axisQuat,withOrientation,alignFace3d,faceFrame3d,isUpright,rotateVec} from "./assembly-pose.mjs";
import {closedLoopPoses} from "./assembly-closed-loop.mjs?v=20261222-walk-clearance";
import {ASSEMBLY_LOCATION} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {fastenerPlan} from "./workshop-fasteners.mjs?v=20261222-walk-clearance";
import {boreFeature,shaftFeature,fitResult,uprightShaft,jointPose,gearPair,screwDepth,clampScrewAngle,motorStep} from "./workshop-joints.mjs?v=20261222-walk-clearance";
import {ManualMachine} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {packCadMesh,validCadMesh} from "./cad-mesh-geometry.mjs";
// Ship-local modeling bench: metres, +Y up, independent of planet coordinates.
export const MODELING_BENCH=Object.freeze({x:8,z:1.3,width:1.4,depth:1.5,top:.94,reach:1.9,datumHeight:.2});
// Separate physical desks share local dimensions, never part IDs or selections.
export const ASSEMBLY_BENCH=Object.freeze({...MODELING_BENCH,...ASSEMBLY_LOCATION});
export function nearBench(interior,station){
 return !!interior&&!interior.seated&&(interior.deck===undefined||interior.deck==="lower")&&Math.hypot(interior.x-station.x,interior.z-station.z)<=station.reach;
}
export function nearestWorkshopBench(interior){
 const stations=[MODELING_BENCH,ASSEMBLY_BENCH].filter(s=>nearBench(interior,s));
 return stations.sort((a,b)=>Math.hypot(interior.x-a.x,interior.z-a.z)-Math.hypot(interior.x-b.x,interior.z-b.z))[0]??null;
}
export function assemblyDropPoint(point){
 return !!point&&[point.x,point.y,point.z].every(Number.isFinite)&&Math.abs(point.x-ASSEMBLY_BENCH.x)<=ASSEMBLY_BENCH.width/2&&Math.abs(point.z-ASSEMBLY_BENCH.z)<=ASSEMBLY_BENCH.depth/2&&point.y>=ASSEMBLY_BENCH.top-.14&&point.y<=ASSEMBLY_BENCH.top+.56;
}
export function freeBenchPosition(parts,part){
 const extent=p=>{const h=partHalfExtents(p);return [h[0],h[2]];};
 const [w,d]=extent(part);
 for(const z of [-.45,0,.45])for(const x of [-.45,0,.45]){
  if(!validBenchPart({...part,x,y:0,z}))continue;
  if(parts.every(p=>{const [a,b]=extent(p);return Math.abs(x-p.x)>=w+a+.01||Math.abs(z-p.z)>=d+b+.01;}))return {x,y:0,z};
 }
 return null;
}
export const MODELING_SHAPES=Object.freeze(["cube","cylinder","sphere","cone"]);
const finite=Number.isFinite,copy=x=>JSON.parse(JSON.stringify(x));
const colors={cube:[.53,.72,.84],cylinder:[.78,.74,.56],sphere:[.44,.8,.72],cone:[.75,.55,.75]};
const fail=message=>({ok:false,message});
const MAX_BENCH_CAD_BYTES=800000;
const meshBytes=parts=>parts.reduce((n,p)=>n+(p.cadMesh?.length||0),0);
// Only an open, linear external-gear train is supported. The middle gear
// must represent the same physical gear on both sides (same teeth/module).
// Fixed face joints use outer envelopes, not exact contact topology.
// Local face centres and outward normals; poses currently support yaw only.
export function localFaceFrame(p,axis){
 if(p.orientation)return faceFrame3d(p,axis);
 const k="xyz".indexOf(axis.at(-1)),sign=axis.startsWith("-")?-1:1;
 if(!["x","-x","y","-y","z","-z"].includes(axis))throw Error("面方向不正");
 const n=[0,0,0];n[k]=sign;
 const d=[0,0,0];d[k]=sign*[p.width,p.height,p.depth][k]/2;
 const c=Math.cos(p.rotation),s=Math.sin(p.rotation),rot=([x,y,z])=>[c*x+s*z,y,-s*x+c*z];
 const v=rot(d);return {normal:rot(n),point:[p.x+v[0],p.y+p.height/2+v[1],p.z+v[2]]};
}
export function localFacePose(a,b,axis,movingAxis,gapMM=0){
 if(!a||!b||a===b||!finite(gapMM)||gapMM<0)throw Error("部品・面・隙間を確認");
 const A=localFaceFrame(a,axis),B=localFaceFrame({...b,rotation:0},movingAxis);
 const vertical=axis.endsWith("y"),otherVertical=movingAxis.endsWith("y");
 if(vertical!==otherVertical||vertical&&A.normal[1]===B.normal[1])throw Error("現在は水平面の反対面、または側面同士に対応（上下反転・傾斜は未対応）");
 const rotation=vertical?a.rotation:Math.atan2(-A.normal[0],-A.normal[2])-Math.atan2(B.normal[0],B.normal[2]);
 const next={...b,rotation};
 const M=localFaceFrame(next,movingAxis),gap=gapMM/1000;
 [next.x,next.y,next.z]=[b.x,b.y,b.z].map((v,i)=>v+A.point[i]+A.normal[i]*gap-M.point[i]);
 return next;
}
export function fixedFacePose(a,b,axis="y",gapMM=0,movingAxis=null){
 if(movingAxis!==null)return localFacePose(a,b,axis,movingAxis,gapMM);
 if(!a||!b||a===b||!["x","-x","y","-y","z","-z"].includes(axis)||!finite(gapMM)||gapMM<0)throw Error("部品・方向・隙間を確認");
 const ext=p=>{const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation));return {x:(c*p.width+s*p.depth)/2,z:(s*p.width+c*p.depth)/2};};
 const A=ext(a),B=ext(b),gap=gapMM/1000,k=axis.at(-1),sign=axis.startsWith("-")?-1:1;
 const next={...b,x:a.x,y:a.y,z:a.z};
 if(k==="y")next.y=sign>0?a.y+a.height+gap:a.y-b.height-gap;
 else next[k]=a[k]+sign*(A[k]+B[k]+gap);
 return next;
}
// User travel stops are independent of the geometric insertion envelope.
function axisLimits(j,limits={}){
 if(!limits||typeof limits!=="object"||!["revolute","slider","cylindrical"].includes(j.type))throw Error("可動拘束を選択");
 const axial=j.type!=="revolute",angular=j.type!=="slider";
 const minDepth=axial?(limits.minDepth??0):j.depth,maxDepth=axial?(limits.maxDepth??j.maxDepth):j.depth;
 const minAngle=angular?(limits.minAngle??null):null,maxAngle=angular?(limits.maxAngle??null):null;
 if(![minDepth,maxDepth].every(Number.isFinite)||minDepth<0||maxDepth>j.maxDepth||minDepth>maxDepth)throw Error("挿入範囲は 0〜"+j.maxDepth.toFixed(3)+" mm");
 if((minAngle!==null&&!Number.isFinite(minAngle))||(maxAngle!==null&&!Number.isFinite(maxAngle))||(minAngle!==null&&maxAngle!==null&&minAngle>maxAngle))throw Error("回転範囲が不正");
 return {minDepth,maxDepth,minAngle,maxAngle};
}
function limitAngle(l,v){return Math.max(l.minAngle??-Infinity,Math.min(l.maxAngle??Infinity,v));}
function limitDepth(l,v){return Math.max(l.minDepth,Math.min(l.maxDepth,v));}
function jointSlotAvailable(joints,a,b,type,teethA,module,chain=false){
 if(a===b||joints.length>=24||joints.some(j=>j.a===b||j.b===b||j.fastenerId===b||j.fastenerId===a))return false;
 const existing=joints.filter(j=>j.a===a||j.b===a);
 if(existing.some(j=>j.type==="loop"||j.type==="loop-member"))return false;
 if(chain)return ["fixed","bolt","revolute","slider","screw","cylindrical"].includes(type)&&existing.every(j=>j.type!=="gear"&&!j.fastenerId);
 // A serial attachment may not be extended using the legacy, non-local solver.
 if(existing.some(j=>j.chain))return false;
 if(!existing.length)return true;
 if(type==="fixed")return existing.every(j=>j.type==="fixed");
 if(["bolt","revolute","slider","screw","cylindrical"].includes(type)&&existing.every(j=>j.type==="fixed"))return true;
 return type==="gear"&&existing.length===1&&existing[0].type==="gear"&&existing[0].b===a&&existing[0].teethB===teethA&&existing[0].module===module;
}
// Propagate local joint values down a directed tree. Plan all poses first so
// a failed descendant bounds check leaves both the input and followers intact.
function linkagePlan(joints,parts,root,next){
 const poses=new Map([[root,next]]),queue=[root];
 for(let i=0;i<queue.length;i++){
  const id=queue[i],a=poses.get(id);
  for(const j of joints){
   if(j.a!==id)continue;
   if(!j.chain||j.fastenerId||j.type==="gear"||!j.pose3d||poses.has(j.b))throw Error("連鎖拘束が不正、または未対応の拘束を含みます");
   const b=parts.find(p=>p.id===j.b);if(!b)throw Error("連鎖部品がありません");
   const q=j.type==="fixed"?alignFace3d(a,b,j.axis,j.movingAxis,j.gapMM):jointPose(j,a,b,j.value)[1];
   poses.set(j.b,q);queue.push(j.b);
  }
 }
 if(![...poses.values()].every(validBenchPart))throw Error("連動部品が作業台範囲外");
 return poses;
}
function applyLinkage(poses,parts){
 for(const [id,q] of poses){const p=parts.find(p=>p.id===id);if(!q.orientation)delete p.orientation;Object.assign(p,q);}
}
function validGear(j){
 return [j.teethA,j.teethB].every(v=>Number.isInteger(v)&&v>=6&&v<=500)&&finite(j.module)&&j.module>0&&j.module<=100;
}
// Compute the complete component before changing any part. Each edge keeps
// its original angular reference so repeated drives do not accumulate drift.
function gearTrainPlan(joints,parts,j,value){
 const angle=j.a0+value;
 if(!finite(angle))throw Error("回転角度不正");
 const angles=new Map([[j.a,angle]]),queue=[j.a],edges=new Set();
 for(let i=0;i<queue.length;i++){
  const id=queue[i],theta=angles.get(id);
  for(const e of joints){
   if(e.type!=="gear"||edges.has(e)||(e.a!==id&&e.b!==id))continue;
   if(!validGear(e))throw Error("歯車拘束不正");
   edges.add(e);
   const forward=e.a===id,other=forward?e.b:e.a;
   const next=forward?e.b0-(theta-e.a0)*e.teethA/e.teethB:e.a0-(theta-e.b0)*e.teethB/e.teethA;
   if(!finite(next)||angles.has(other))throw Error("歯車連鎖不正");
   angles.set(other,next);queue.push(other);
  }
 }
 const poses=queue.map(id=>{const p=parts.find(q=>q.id===id);if(!p)throw Error("歯車部品なし");return [p,{...p,rotation:angles.get(id)}];});
 const values=[...edges].map(e=>[e,e===j?value:angles.get(e.a)-e.a0]);
 if(!values.every(([,v])=>finite(v))||!poses.every(([,p])=>validBenchPart(p)))throw Error("歯車連鎖が作業台範囲外");
 return {poses,values};
}
export function nearModelingBench(interior){
 return nearBench(interior,MODELING_BENCH);
}
export function validBenchPart(p){
 if(!p||!MODELING_SHAPES.includes(p.shape)||(p.cadMesh!==undefined&&(p.shape!=="cube"||!validCadMesh(p.cadMesh)))||![p.x,p.y,p.z,p.width,p.height,p.depth,p.rotation].every(finite)||![p.width,p.height,p.depth].every(v=>v>=.001&&v<=1.2)||(p.orientation!==undefined&&!quatValid(p.orientation)))return false;
 if(p.orientation){const q=partBounds(p);return q.lo[1]>=-1e-9&&q.hi[1]<=1.5+1e-9&&Math.max(Math.abs(q.lo[0]),Math.abs(q.hi[0]))<=MODELING_BENCH.width/2-.025+1e-9&&Math.max(Math.abs(q.lo[2]),Math.abs(q.hi[2]))<=MODELING_BENCH.depth/2-.025+1e-9;}
 if(p.y<0||p.y+p.height>1.5+1e-9)return false;
 const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation));
 return Math.abs(p.x)+(c*p.width+s*p.depth)/2<=MODELING_BENCH.width/2-.025+1e-9&&Math.abs(p.z)+(s*p.width+c*p.depth)/2<=MODELING_BENCH.depth/2-.025+1e-9;
}
export class ShipModelingBench{
 constructor(saved,station=MODELING_BENCH){
  this.station=station;this.assemblyIndividualId=typeof saved?.individualId==="string"?saved.individualId:null;
  this.parts=[];this.joints=[];this.next=1;this.selected=null;this.grip=null;
  if(saved?.version===1&&Array.isArray(saved.parts)&&saved.parts.length<=48){
   if(meshBytes(saved.parts)>MAX_BENCH_CAD_BYTES)throw Error("CAD保存容量超過");
   const ids=new Set();for(const p of saved.parts){if(!validBenchPart(p)||!Number.isSafeInteger(p.id)||p.id<1||ids.has(p.id))throw Error("モデリング台保存データ不正");ids.add(p.id);this.parts.push({...copy(p),color:[...colors[p.shape]]});}this.next=Math.max(0,...ids)+1;
   if(Array.isArray(saved.joints)){for(const j of saved.joints.slice(0,24)){
    if(j?.type==="loop-member")continue;
    if(j?.type==="loop"){
     try{const ids=[j.a,j.b,j.rodId,j.outputId],members=saved.joints.slice(0,24).filter(k=>k?.type==="loop-member"&&k.loopId===j.b);
      if(this.joints.length>21||members.length!==2||!members.some(k=>k.b===j.rodId&&k.a===j.a)||!members.some(k=>k.b===j.outputId&&k.a===j.a)||ids.some(id=>this.jointFor(id)))continue;
      const plan=closedLoopPoses(this.parts,j,j.value);if(!plan.poses.every(validBenchPart))continue;
      if(!plan.poses.every(q=>{const p=this.parts.find(p=>p.id===q.id);return ["x","y","z"].every(k=>Math.abs(p[k]-q[k])<1e-8)&&Math.abs(Math.sin((p.rotation-q.rotation)/2))<1e-8;}))continue;
      this.joints.push(copy(j),...[j.rodId,j.outputId].map(id=>({id,a:j.a,b:id,type:"loop-member",loopId:j.b,value:0,a0:0,b0:0})));
     }catch{}continue;
    }
    if(!j||!["bolt","revolute","slider","gear","screw","fixed","cylindrical"].includes(j.type)||!ids.has(j.a)||!ids.has(j.b)||!jointSlotAvailable(this.joints,j.a,j.b,j.type,j.teethA,j.module,j.chain===true)||j.chain===true&&(!j.pose3d||j.fastenerId||j.type==="gear")||!Number.isFinite(j.value)||!Number.isFinite(j.a0)||!Number.isFinite(j.b0))continue;const a=this.parts.find(p=>p.id===j.a),b=this.parts.find(p=>p.id===j.b);if(j.type==="fixed"){try{if(j.feature==="bore"){if(a.workpiece?.kind!=="mill"||b.workpiece?.kind!=="mill"||!["y","-y"].includes(j.axis)||a.shaftUpright||b.shaftUpright)continue;boreFeature(a.workpiece);boreFeature(b.workpiece);}const q=j.pose3d?alignFace3d(a,b,j.axis,j.movingAxis,j.gapMM):fixedFacePose(a,b,j.axis,j.gapMM,j.movingAxis??null);if(validBenchPart(q)&&["x","y","z"].every(k=>Math.abs(q[k]-b[k])<1e-8)&&(j.pose3d?Math.abs(Math.abs(partQuat(q).reduce((s,v,i)=>s+v*partQuat(b)[i],0))-1)<1e-8:!j.movingAxis||Math.abs(Math.sin((q.rotation-b.rotation)/2))<1e-8))this.joints.push(copy(j));}catch{}continue;}if(j.fastenerId){try{const bolt=this.parts.find(p=>p.id===j.fastenerId);if(!bolt?.fastener||!Number.isSafeInteger(j.fastenerId)||j.fastenerId===j.a||j.fastenerId===j.b||this.jointFor(j.fastenerId))continue;const q=fastenerPlan(a,b,bolt.fastener.diameter,bolt.fastener.length,bolt.fastener.style);if(!validBenchPart(q.plate)||!validBenchPart(q.bolt)||bolt.cadMesh!==q.bolt.cadMesh)continue;Object.assign(b,q.plate);Object.assign(bolt,q.bolt,{rotation:bolt.rotation});this.joints.push({...copy(j),depth:q.engagement,maxDepth:q.thread.depth,hole:q.hole,shaft:q.shaft,fit:q.fit});}catch{}continue;}if(j.type==="gear"?!validGear(j):(!Number.isFinite(j.depth)||!Number.isFinite(j.maxDepth)||j.depth<0||j.maxDepth<j.depth))continue;try{if(j.type==="screw"&&(Math.abs(clampScrewAngle(j,j.value)-j.value)>1e-8))continue;if(j.limits){const l=axisLimits(j,j.limits),d=j.type==="slider"?j.value:j.depth;if(d<l.minDepth||d>l.maxDepth||j.type!=="slider"&&limitAngle(l,j.value)!==j.value)continue;j.limits=l;}if(jointPose(j,a,b,j.value).every(validBenchPart)){this.joints.push(copy(j));}}catch{}}}
  }
 }
 snapshot(){return {version:1,...(this.parts.length&&this.assemblyIndividualId?{individualId:this.assemblyIndividualId}:{}),parts:copy(this.parts),joints:copy(this.joints)};}
 jointFor(id){return this.joints.find(j=>j.b===id||j.fastenerId===id)||this.joints.find(j=>j.a===id);}
 linkageSize(id=this.selected){
  if(!this.parts.some(p=>p.id===id))return 0;
  const ids=new Set([id]),queue=[id];
  for(let i=0;i<queue.length;i++)for(const j of this.joints)if(j.chain&&(j.a===queue[i]||j.b===queue[i])){const other=j.a===queue[i]?j.b:j.a;if(!ids.has(other)){ids.add(other);queue.push(other);}}
  return ids.size;
 }
 gearTrainSize(id){
  if(this.jointFor(id)?.type!=="gear")return 0;
  const visited=new Set([id]),queue=[id];
  for(let i=0;i<queue.length;i++)for(const j of this.joints){if(j.type!=="gear")continue;const other=j.a===queue[i]?j.b:j.b===queue[i]?j.a:null;if(other!==null&&!visited.has(other)){visited.add(other);queue.push(other);}}
  return visited.size;
 }
 disassembleBolt(id){if(this.grip)return fail("グリップを離してください");const j=this.joints.find(q=>q.fastenerId===id);if(!j||!this.parts.some(p=>p.id===id&&p.fastener))return fail("締結済みボルトを選択してください");this.joints=this.joints.filter(q=>q!==j);this.parts=this.parts.filter(p=>p.id!==id);this.selected=j.b;return {ok:true};}
 releaseJoint(id=this.selected){if(this.grip)return fail("グリップを離してください");const j=this.jointFor(id);if(!j)return fail("拘束部品を選択");if(j.type==="loop"||j.type==="loop-member"){const key=j.type==="loop"?j.b:j.loopId;this.joints=this.joints.filter(q=>!(q.type==="loop"&&q.b===key)&&!(q.type==="loop-member"&&q.loopId===key));return {ok:true};}this.joints=this.joints.filter(q=>q!==j);if(j.fastenerId){this.parts=this.parts.filter(p=>p.id!==j.fastenerId);if(this.selected===j.fastenerId)this.selected=j.b;}return {ok:true};}
 // Physical handling is separate from kinematic test constraints. Only an actual
 // generated fastener connects parts into a rigid transport group.
 boltedGroup(id=this.selected){
  if(!this.parts.some(p=>p.id===id))return [];
  const ids=new Set([id]);let changed=true;
  while(changed){changed=false;for(const j of this.joints){if(!j.fastenerId||!this.parts.some(p=>p.id===j.fastenerId&&p.fastener))continue;
   const group=[j.a,j.b,j.fastenerId];if(group.some(k=>ids.has(k)))for(const k of group)if(!ids.has(k)){ids.add(k);changed=true;}
  }}
  return this.parts.filter(p=>ids.has(p.id));
 }
 rotateSpatial(id,dx,dy,right,up){
  if(this.joints.some(j=>(j.chain||j.type==="loop"||j.type==="loop-member")&&(j.a===id||j.b===id)))return fail("連鎖拘束を解除してから移動してください");
  if(this.grip)return fail("グリップを離してください");if(!dx&&!dy)return {ok:true};const p=this.parts.find(q=>q.id===id);if(!p||this.boltedGroup(id).length!==1)return fail("未締結の部品を選択（締結品は水平回転のみ）");
  try{const next=rotatePartSwipe(p,dx,dy,right,up),bounds=partBounds(next);if(bounds.lo[1]<0)next.y-=bounds.lo[1];if(!validBenchPart(next)||this.parts.some(q=>q!==p&&boundsOverlap(next,q)))return fail("作業台範囲外または他部品と干渉");
   this.joints=this.joints.filter(j=>j.fastenerId||![j.a,j.b].includes(id));if(!next.orientation)delete p.orientation;Object.assign(p,next);return {ok:true};
  }catch(e){return fail(e.message);}
 }
 movePhysical(id,delta={}){
  if(this.joints.some(j=>(j.chain||j.type==="loop"||j.type==="loop-member")&&(j.a===id||j.b===id)))return fail("連鎖拘束を解除してから移動してください");
  if(this.grip)return fail("グリップを離してください");
  const pivot=this.parts.find(p=>p.id===id),group=this.boltedGroup(id);if(!pivot||!group.length)return fail("部品を選択");
  const dx=delta.x??0,dy=delta.y??0,dz=delta.z??0,angle=delta.rotation??0;if(![dx,dy,dz,angle].every(finite))return fail("移動値不正");
  if(!dx&&!dy&&!dz&&!angle)return {ok:true};
  const ids=new Set(group.map(p=>p.id)),c=Math.cos(angle),s=Math.sin(angle);
  const poses=group.map(p=>{const x=p.x-pivot.x,z=p.z-pivot.z;const q={...p,x:pivot.x+dx+c*x+s*z,y:p.y+dy,z:pivot.z+dz-s*x+c*z,rotation:p.rotation+angle};return p.orientation?withOrientation(q,quatMul(axisQuat([0,1,0],angle),partQuat(p))):q;});
  if(!poses.every(validBenchPart))return fail("組立台範囲外");
  const extent=p=>{const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation));return [(c*p.width+s*p.depth)/2,(s*p.width+c*p.depth)/2];};
  if(poses.some(q=>this.parts.some(p=>{if(ids.has(p.id))return false;return boundsOverlap(q,p);})))return fail("別部品と干渉");
  // A temporary face/bore or simulation joint does not survive handling.
  this.joints=this.joints.filter(j=>j.fastenerId||![j.a,j.b].some(k=>ids.has(k)));
  poses.forEach((p,i)=>{if(!p.orientation)delete group[i].orientation;Object.assign(group[i],p);});
  for(const j of this.joints)if(j.fastenerId&&ids.has(j.a)){j.a0+=angle;j.b0+=angle;}
  return {ok:true};
 }
 fastenParts(baseId,plateId,diameter,length,style="bolt"){
  if(this.station!==ASSEMBLY_BENCH||this.grip)return fail("組み立て机でグリップを離してください");
  const a=this.parts.find(p=>p.id===baseId),b=this.parts.find(p=>p.id===plateId);
  const temporary=this.joints.filter(j=>j.type==="fixed"&&!j.fastenerId&&((j.a===baseId&&j.b===plateId)||(j.b===baseId&&j.a===plateId))),remaining=this.joints.filter(j=>!temporary.includes(j));
  if(!a||!b||this.parts.length>=48||!jointSlotAvailable(remaining,baseId,plateId,"bolt"))return fail("未拘束の別々の2部品を選択してください");
  try{if(a.orientation||b.orientation)throw Error("締結前に姿勢を水平へ戻してください");const q=fastenerPlan(a,b,diameter,length,style),bolt={...q.bolt,id:this.next,color:[.65,.69,.74]};
   if(!validBenchPart(q.plate)||!validBenchPart(bolt)||meshBytes(this.parts)+meshBytes([bolt])>MAX_BENCH_CAD_BYTES)throw Error("組立台範囲またはCAD容量上限");
   const j={id:b.id,a:a.id,b:b.id,type:"bolt",fastenerId:bolt.id,value:0,a0:a.rotation,b0:b.rotation,depth:q.engagement,maxDepth:q.thread.depth,hole:q.hole,shaft:q.shaft,fit:q.fit};
   this.next++;Object.assign(b,q.plate);this.parts.push(bolt);this.joints=remaining;this.joints.push(j);this.selected=b.id;return {ok:true,joint:j,fastener:bolt};
  }catch(e){return fail(e.message);}
 }
 alignHoles(baseId,movingId,axis="y",gapMM=0,alignRotation=false,movingAxis=null,chain=false){
  const a=this.parts.find(p=>p.id===baseId),b=this.parts.find(p=>p.id===movingId);
  try{
   if(!["y","-y"].includes(axis)||a?.workpiece?.kind!=="mill"||b?.workpiece?.kind!=="mill"||a.shaftUpright||b.shaftUpright)throw Error("上下面向きの中心貫通穴を持つフライス品を選択");
   boreFeature(a.workpiece);boreFeature(b.workpiece);
   const r=this.fixFaces(baseId,movingId,axis,gapMM,alignRotation?(movingAxis??(axis==="y"?"-y":"y")):null,alignRotation&&(!!movingAxis||!!a.orientation||!!b.orientation),chain);if(r.ok)r.joint.feature="bore";return r;
  }catch(e){return fail(e.message);}
 }
 fixFaces(baseId,movingId,axis="y",gapMM=0,movingAxis=null,pose3d=false,chain=false){
  if(this.station!==ASSEMBLY_BENCH||this.grip)return fail("組み立て机でグリップを離してください");
  chain=chain&&this.joints.some(j=>j.chain&&(j.a===baseId||j.b===baseId)||j.b===baseId&&["revolute","slider","screw","cylindrical"].includes(j.type));
  const a=this.parts.find(p=>p.id===baseId),b=this.parts.find(p=>p.id===movingId);
  if(!a||!b||!jointSlotAvailable(this.joints,baseId,movingId,"fixed",undefined,undefined,chain&&pose3d))return fail("基準部品と未拘束の別部品を選択してください");
  try{const q=pose3d?alignFace3d(a,b,axis,movingAxis,gapMM):fixedFacePose(a,b,axis,gapMM,movingAxis);if(!validBenchPart(q))return fail("組立台範囲外：方向・高さ・隙間を確認");
   const ext=p=>{const c=Math.abs(Math.cos(p.rotation)),s=Math.abs(Math.sin(p.rotation));return [(c*p.width+s*p.depth)/2,(s*p.width+c*p.depth)/2];};
   const [wx,wz]=ext(q);
   if(this.parts.some(p=>{if(p===a||p===b)return false;return boundsOverlap(q,p);}))return fail("他の部品と干渉：配置・方向を変更してください");
   const j={id:b.id,a:a.id,b:b.id,type:"fixed",axis,gapMM,...(movingAxis!==null?{movingAxis}:{}),...(pose3d?{pose3d:true}:{}),...(chain&&pose3d?{chain:true}:{}),value:0,a0:a.rotation,b0:q.rotation};
   if(!q.orientation)delete b.orientation;Object.assign(b,copy(q));this.joints.push(j);this.selected=b.id;return {ok:true,joint:j};
  }catch(e){return fail(e.message);}
 }
 createClosedLoop(baseId,crankId,rodId,outputId,spec,theta=0){
  if(this.station!==ASSEMBLY_BENCH||this.grip||this.joints.length>21)return fail("組立台・拘束数・グリップを確認");
  const ids=[baseId,crankId,rodId,outputId];if(ids.some(id=>this.jointFor(id)))return fail("未拘束の4部品を選択");
  try{const j={id:crankId,a:baseId,b:crankId,rodId,outputId,type:"loop",value:theta,a0:0,b0:0,spec:copy(spec)};
   const plan=closedLoopPoses(this.parts,j,theta);if(!plan.poses.every(validBenchPart))return fail("機構が作業台範囲外");
   for(const q of plan.poses)Object.assign(this.parts.find(p=>p.id===q.id),q);
   this.joints.push(j,...[rodId,outputId].map(id=>({id,a:baseId,b:id,type:"loop-member",loopId:crankId,value:0,a0:0,b0:0})));
   this.selected=crankId;return {ok:true,joint:j,solution:plan.solution};
  }catch(e){return fail(e.message);}
 }
 driveClosedLoop(id,theta,fromGrip=false){
  if(this.grip&&!fromGrip)return fail("グリップを離してください");
  const j=this.jointFor(id);if(j?.type!=="loop"||j.b!==id)return fail("クランク部品を選択");
  try{const plan=closedLoopPoses(this.parts,j,theta);if(!plan.poses.every(validBenchPart))return fail("機構が作業台範囲外");
   for(const q of plan.poses)Object.assign(this.parts.find(p=>p.id===q.id),q);j.value=theta;return {ok:true,joint:j,solution:plan.solution};
  }catch(e){return fail(e.message);}
 }
 createJoint(baseId,movingId,type,options={}){if(this.grip)return fail("グリップを離してください");const a=this.parts.find(p=>p.id===baseId),b=this.parts.find(p=>p.id===movingId);if(!a||!b||!jointSlotAvailable(this.joints,baseId,movingId,type,options.teethA,options.module,options.chain===true&&type!=="gear"))return fail("未拘束の移動部品を選択（開いた連鎖または適合する歯車列、閉ループ不可）");try{if(options.chain===true&&type!=="gear")options={...options,pose3d:true};if((a.orientation||b.orientation)&&!options.pose3d)throw Error("軸拘束前に姿勢を水平へ戻してください");if(options.pose3d&&type==="gear")throw Error("歯車は水平配置に対応");let next={...b},j={id:b.id,a:a.id,b:b.id,type,value:0,a0:a.rotation,b0:b.rotation};if(type==="gear"){const g=gearPair(a,b,options.teethA,options.teethB,options.module);if(Math.abs(a.height-b.height)>1.2)throw Error("歯車の高さを確認");next=g.b;Object.assign(j,{teethA:options.teethA,teethB:options.teethB,module:options.module,ratio:g.ratio,distance:g.distance});}else if(["bolt","revolute","slider","screw","cylindrical"].includes(type)){const hole=boreFeature(a.workpiece),shaft=shaftFeature(b),fit=fitResult(hole,shaft);if(fit.clearance<=0)throw Error("挿入不可：安全側の直径差 "+fit.clearance.toFixed(3)+" mm");if(b.workpiece&&!b.shaftUpright){const m=new ManualMachine(b.workpiece.kind);m.clearStock();const r=m.mountStock(b.workpiece);if(!r.ok)throw Error(r.message);next={...next,...uprightShaft(m)};}const maxDepth=Math.min(hole.length,shaft.length),depth=Number(options.depth);if(!Number.isFinite(depth)||depth<0||depth>maxDepth)throw Error("挿入深さ 0～"+maxDepth.toFixed(3)+" mm を指定");if(options.alignRotation)j.b0=a.rotation;if(options.pose3d||type==="cylindrical")j.pose3d=true;if(options.chain===true)j.chain=true;Object.assign(j,{depth,maxDepth,hole,shaft,fit,value:type==="slider"?depth:0});if(type==="screw"){j.lead=Number(options.lead);screwDepth(j,0);}next=jointPose(j,a,next,j.value)[1];}else throw Error("拘束種別不正");if(!validBenchPart(next)||meshBytes(this.parts.filter(p=>p!==b))+meshBytes([next])>MAX_BENCH_CAD_BYTES)throw Error("組立台範囲またはCAD容量上限");if(!next.orientation)delete b.orientation;Object.assign(b,copy(next));this.joints.push(j);this.selected=b.id;return {ok:true,joint:j};}catch(e){return fail(e.message);}}
 // Set stops without teleporting the part; move into the interval before narrowing it.
 setJointLimits(id,limits={}){
  if(this.grip)return fail("グリップを離してください");
  const j=this.jointFor(id);if(!j||j.b!==id)return fail("可動側の部品を選択");
  try{const l=axisLimits(j,limits),d=j.type==="slider"?j.value:j.depth;
   if(d<l.minDepth||d>l.maxDepth||j.type!=="slider"&&limitAngle(l,j.value)!==j.value)return fail("先に部品を指定範囲内へ移動してください");
   j.limits=l;return {ok:true,joint:j};
  }catch(e){return fail(e.message);}
 }
 // Cylindrical joint: insertion and spin are independent, with a fixed reference.
 driveAxis(id,depth,angle,fromGrip=false){
  if(this.grip&&!fromGrip)return fail("グリップを離してください");
  const j=this.jointFor(id);if(j?.type!=="cylindrical"||j.b!==id||![depth,angle].every(Number.isFinite))return fail("可動軸を選択");
  const a=this.parts.find(p=>p.id===j.a),b=this.parts.find(p=>p.id===j.b),next={...j};
  try{const l=axisLimits(j,j.limits);next.depth=limitDepth(l,depth);next.value=limitAngle(l,angle);const q=jointPose(next,a,b,next.value)[1];const poses=linkagePlan(this.joints,this.parts,b.id,q);applyLinkage(poses,this.parts);Object.assign(j,next);return {ok:true,joint:j};}catch(e){return fail(e.message);}
 }
 driveJoint(id,value,fromGrip=false){if(this.grip&&!fromGrip)return fail("グリップを離してください");const j=this.jointFor(id);if(!j||["bolt","fixed","loop-member"].includes(j.type)||!Number.isFinite(value))return fail("可動拘束を選択");if(j.type==="loop")return this.driveClosedLoop(id,value,fromGrip);const a=this.parts.find(p=>p.id===j.a),b=this.parts.find(p=>p.id===j.b);if((j.chain||["cylindrical","revolute","slider"].includes(j.type))&&id!==j.b)return fail("基準側は固定");if(j.type==="cylindrical")return this.driveAxis(id,j.depth,value,fromGrip);try{if(j.type==="slider")value=limitDepth(axisLimits(j,j.limits),value);if(j.type==="revolute")value=limitAngle(axisLimits(j,j.limits),value);if(j.type==="screw")value=clampScrewAngle(j,value);if(j.type==="gear"){const plan=gearTrainPlan(this.joints,this.parts,j,value);for(const [p,next] of plan.poses)Object.assign(p,next);for(const [edge,v] of plan.values)edge.value=v;return {ok:true,joint:j};}const poses=jointPose(j,a,b,value);if(!poses.every(validBenchPart))return fail("作業台範囲外");const followers=linkagePlan(this.joints,this.parts,b.id,poses[1]);applyLinkage(followers,this.parts);j.value=value;return {ok:true,joint:j};}catch(e){return fail(e.message);}}
 // Motor input is the selected physical gear (or moving shaft), not the edge reference.
 stepMotor(id,rpm,dt){
  const j=this.jointFor(id);
  if(!j||this.grip||j.type!=="gear"&&id!==j.b)return fail("駆動する歯車または可動軸を選択");
  try{if(j.type==="loop"){if(!finite(rpm)||Math.abs(rpm)>600||!finite(dt)||dt<=0||dt>.25)return fail("回転数・時間刻みを確認");const delta=rpm*2*Math.PI/60*dt,n=Math.max(1,Math.ceil(Math.abs(delta)/(Math.PI/36)));for(let i=1;i<=n;i++){const plan=closedLoopPoses(this.parts,j,j.value+delta*i/n);if(!plan.poses.every(validBenchPart))return fail("機構が作業台範囲外");}return this.driveClosedLoop(id,j.value+delta);}const wanted=motorStep(j,id,rpm,dt),limited=j.type==="screw"?clampScrewAngle(j,wanted):wanted;
   const r=this.driveJoint(id,limited);return r.ok?{...r,limit:["screw","revolute","cylindrical"].includes(j.type)&&Math.abs(wanted-r.joint.value)>1e-10}:r;
  }catch(e){return fail(e.message);}
 }
 transferPartTo(target,id=this.selected){
  if(!(target instanceof ShipModelingBench)||target===this||this.grip||target.grip)return fail("グリップを解除して別の机を選択");
  const part=this.parts.find(p=>p.id===id);if(!part||this.jointFor(id))return fail("未拘束の部品を選択");
  const slot=freeBenchPosition(target.parts,part);if(!slot)return fail("移動先に空きがありません");
  const result=target.add({...part,...slot});if(!result.ok)return result;
  this.parts=this.parts.filter(p=>p.id!==id);if(this.selected===id)this.selected=null;
  return {ok:true,id:target.selected};
 }
 select(id){this.selected=this.parts.some(p=>p.id===id)?id:null;}
 add(values){if(this.parts.length>=48)return fail("制作部品の上限48個");if(values.workpiece?.individualId&&this.parts.some(p=>p.workpiece?.individualId===values.workpiece.individualId))return fail("同一工作品は既に配置されています");const p={...values,id:this.next,color:colors[values.shape]};if(!validBenchPart(p))return fail("寸法または作業台範囲を確認");if(meshBytes(this.parts)+meshBytes([p])>MAX_BENCH_CAD_BYTES)return fail("CAD容量上限");this.next++;this.parts.push(copy(p));this.selected=p.id;return {ok:true};}
 update(values){const p=this.parts.find(p=>p.id===this.selected);if(!p)return fail("部品を選択");if(this.jointFor(p.id))return fail("拘束を解除してから編集してください");const next={...p,...values,id:p.id,color:colors[values.shape??p.shape]};if(values.orientation===null)delete next.orientation;else if(values.rotation!==undefined&&p.orientation&&values.rotation!==p.rotation)delete next.orientation;if(!validBenchPart(next))return fail("寸法または作業台範囲を確認");if(meshBytes(this.parts.filter(q=>q!==p))+meshBytes([next])>MAX_BENCH_CAD_BYTES)return fail("CAD容量上限");if(!next.orientation)delete p.orientation;Object.assign(p,copy(next));return {ok:true};}
 // Import the actual normalized CAD mesh, not its bounding box. Re-output only replaces a selected CAD part.
 importCAD(faces,{datum=false}={}){
  if(this.grip)return fail("グリップを離してください");
  let m;try{m=packCadMesh(faces);}catch(e){return fail(e.message);}
  const p=this.parts.find(p=>p.id===this.selected&&p.cadMesh&&!p.workpiece);
  const values={shape:"cube",cadMesh:m.mesh,width:m.width,height:m.height,depth:m.depth,x:p?.x??0,y:p?.y??0,z:p?.z??0,rotation:p?.rotation??0};
  if(datum){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(const f of faces)for(const v of f.vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i]);}
   // CAD X,Y,Z maps to ship X,-Z,Y. The renderer adds 5 mm clearance.
   Object.assign(values,{x:(lo[0]+hi[0])*.0005,y:MODELING_BENCH.datumHeight-.005+lo[2]*.001,z:-(lo[1]+hi[1])*.0005,rotation:0});
  }
  return p?this.update(values):this.add(values);
 }
 remove(){if(this.selected===null)return fail("部品を選択");if(this.jointFor(this.selected))return fail("拘束を解除してください");this.parts=this.parts.filter(p=>p.id!==this.selected);this.selected=null;return {ok:true};}
 // A grip gesture is anchored to the current dimensions, not accumulated frame deltas.
 _hit(point){
  const b=this.station,local={x:point.x-b.x,y:point.y-b.top-.005,z:point.z-b.z};
  let best=null,distance=Infinity;
  for(const p of this.parts){const dx=local.x-p.x,dz=local.z-p.z,c=Math.cos(p.rotation),s=Math.sin(p.rotation);
   const q=partQuat(p),v=rotateVec([-q[0],-q[1],-q[2],q[3]],[dx,local.y-p.y-p.height/2,dz]);const x=v[0],z=v[2],y=v[1]+p.height/2;
   const d=Math.hypot(Math.max(0,Math.abs(x)-p.width/2),Math.max(0,-y,y-p.height),Math.max(0,Math.abs(z)-p.depth/2));
   if(d<=.10&&d<distance){best=p;distance=d;}
  }
  return best;
 }
 _validPoint(p){return !!p&&[p.x,p.y,p.z].every(finite);}
 _rebase(){
  const g=this.grip,p=this.parts.find(p=>p.id===g.id);
  g.origin=copy(p);g.start=copy(g.points);g.hand=Object.keys(g.points)[0];
 }
 grab(hand,point,mode="transform"){
  if(!["left","right"].includes(hand)||!this._validPoint(point))return false;
  const p=this._hit(point);if(!p||p.orientation)return false;const joint=this.jointFor(p.id);if(joint){if(this.grip||mode!=="transform"||["bolt","fixed","loop-member"].includes(joint.type)||joint.type!=="gear"&&p.id!==joint.b)return false;this.selected=p.id;this.grip={hand,id:p.id,mode:"joint",points:{[hand]:{...point}},start:{[hand]:{...point}},value:joint.value};return true;}
  if(this.grip){
   const g=this.grip;if(g.mode!=="transform"||mode!=="transform"||g.points[hand]||g.id!==p.id)return false;
   const a=g.points[g.hand];if(Math.hypot(point.x-a.x,point.y-a.y,point.z-a.z)<.035)return false;
   g.points[hand]={...point};this._rebase();return true;
  }
  if(mode==="face"){
   const localY=point.y-this.station.top-.005;
   if(this.station===ASSEMBLY_BENCH||p.workpiece||p.cadMesh||!["cube","cylinder"].includes(p.shape)||Math.abs(localY-p.y-p.height)>.055)return false;
  }
  this.selected=p.id;this.grip={hand,id:p.id,mode,points:{[hand]:{...point}}};this._rebase();return true;
 }
 moveGrip(hand,point){return this.moveGrips({[hand]:point});}
 moveGrips(points){
  const g=this.grip;if(!g)return false;
  for(const h of Object.keys(points)){if(!g.points[h]||!this._validPoint(points[h]))return false;}
  Object.assign(g.points,copy(points));
  if(g.mode==="joint"){const j=this.jointFor(g.id),a=g.points[g.hand],s=g.start[g.hand];if(!j)return false;const d=finite(a.yaw)&&finite(s.yaw)?Math.atan2(Math.sin(a.yaw-s.yaw),Math.cos(a.yaw-s.yaw)):0;const value=j.type==="slider"?g.value-(a.y-s.y)*1000:g.value+d*(j.type==="gear"&&g.id===j.b?-j.teethB/j.teethA:1);return this.driveJoint(g.id,value,true).ok;}
  const p=this.parts.find(p=>p.id===g.id);if(!p)return false;
  const o=g.origin,hands=Object.keys(g.points),a=g.points[hands[0]],s=g.start[hands[0]];
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  let next={...o};
  if(g.mode==="face"){
   next.height=clamp(o.height+a.y-s.y,.001,Math.min(1.2,1.5-o.y));
  }else if(hands.length===2){
   const b=g.points[hands[1]],t=g.start[hands[1]];
   const d0=Math.hypot(t.x-s.x,t.y-s.y,t.z-s.z),d1=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
   const k=clamp(d1/d0,.001/Math.min(o.width,o.height,o.depth),1.2/Math.max(o.width,o.height,o.depth));
   if(!o.workpiece&&this.station!==ASSEMBLY_BENCH){next.width=o.width*k;next.height=o.height*k;next.depth=o.depth*k;}
   if(Math.hypot(t.x-s.x,t.z-s.z)>.025&&Math.hypot(b.x-a.x,b.z-a.z)>.025)
    next.rotation=o.rotation+Math.atan2(b.x-a.x,b.z-a.z)-Math.atan2(t.x-s.x,t.z-s.z);
   next.x=o.x+(a.x+b.x-s.x-t.x)/2;next.y=o.y+(a.y+b.y-s.y-t.y)/2;next.z=o.z+(a.z+b.z-s.z-t.z)/2;
  }else{
   next.x=o.x+a.x-s.x;next.y=o.y+a.y-s.y;next.z=o.z+a.z-s.z;
   if(finite(a.yaw)&&finite(s.yaw))next.rotation=o.rotation+Math.atan2(Math.sin(a.yaw-s.yaw),Math.cos(a.yaw-s.yaw));
  }
  const b=this.station,c=Math.abs(Math.cos(next.rotation)),sn=Math.abs(Math.sin(next.rotation));
  const mx=b.width/2-.025-(c*next.width+sn*next.depth)/2,mz=b.depth/2-.025-(sn*next.width+c*next.depth)/2;
  if(mx<0||mz<0||next.height>1.5)return true; // retain last valid geometry while still holding
  next.x=clamp(next.x,-mx,mx);next.z=clamp(next.z,-mz,mz);next.y=clamp(next.y,0,1.5-next.height);
  if(validBenchPart(next))Object.assign(p,next);
  return true;
 }
 releaseGrip(hand){
  const g=this.grip;if(!g?.points[hand])return false;
  delete g.points[hand];if(!Object.keys(g.points).length)this.grip=null;else this._rebase();return true;
 }
 releaseAll(){if(!this.grip)return false;this.grip=null;return true;}
 storeOutput(world,name){
  if(!this.parts.length)return fail("部品を作成してください");if(this.parts.some(p=>p.orientation))return fail("傾斜部品の設計出力は未対応です");
  return world.storeCAD({name,parts:this.prefabParts()});
 }
 prefabParts(){return this.parts.map(({shape,x,y,z,width,height,depth,rotation,color,cadMesh})=>({shape,x,z,width,height,depth,offsetY:y,rotation,rx:0,ry:0,rz:rotation,color:[...color],...(cadMesh?{cadMesh}:{})}));}
}
