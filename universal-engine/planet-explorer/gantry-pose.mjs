// XYZ are operator coordinates: X=ship X, Y=ship Z, Z=ship Y.
// A/B/C are nested wrist axes at neutral: X/Z/Y. Quaternions are ship-local, Y-up.
import {axisQuat,quatMul,quatValid,rotateVec,partHalfExtents,partBounds,boundsOverlap,withOrientation} from "./assembly-pose.mjs";
import {stockGrid} from "./manual-machining.mjs?v=20261222-walk-clearance";
import {decodeStock,encodeStock} from "./workshop-parts.mjs";
export const GANTRY_NEUTRAL=Object.freeze([0,0,0,1]);
const EPS=1e-7;
const AXES=Object.freeze({a:[1,0,0],b:[0,0,1],c:[0,1,0]});
export function checkedOrientation(q){
 if(q==null)return [...GANTRY_NEUTRAL];
 if(!quatValid(q))throw Error("搬送姿勢データ不正");
 return [...q];
}
export function rotateGantry(q,axis,amount){
 if(!Object.hasOwn(AXES,axis)||!Number.isFinite(amount))throw Error("回転軸・送り量不正");
 return quatMul(axisQuat(AXES[axis],amount),checkedOrientation(q));
}
export function isNeutralGantry(q){return Math.abs(checkedOrientation(q)[3])>=1-EPS*EPS;}
export function gantryEuler(q){
 const x=rotateVec(q,[1,0,0]),y=rotateVec(q,[0,1,0]),z=rotateVec(q,[0,0,1]);
 const b=Math.asin(Math.max(-1,Math.min(1,x[1])));
 // R = Ry(C) Rz(B) Rx(A). At gimbal lock use a canonical A=0.
 const a=Math.abs(Math.cos(b))>EPS?Math.atan2(-z[1],y[1]):0;
 const c=Math.abs(Math.cos(b))>EPS?Math.atan2(-x[2],x[0]):Math.atan2(z[0],z[2]);
 return [a,b,c];
}
export function gantryAngles(q){return gantryEuler(q).map(v=>Math.round(v*180/Math.PI)||0);}
export function gantryJointPose(axes){
 if(!Array.isArray(axes)||axes.length!==3||!axes.every(Number.isFinite))throw Error("手首軸角度不正");
 return quatMul(axisQuat(AXES.c,axes[2]),quatMul(axisQuat(AXES.b,axes[1]),axisQuat(AXES.a,axes[0])));
}
export function validatedGantryAxes(q,axes){
 if(Array.isArray(axes)&&axes.length===3&&axes.every(Number.isFinite)){
  const p=gantryJointPose(axes);if(Math.abs(p.reduce((s,v,i)=>s+v*q[i],0))>1-1e-10)return axes.slice();
 }
 return gantryEuler(q);
}
export function uprightGantryYaw(q){
 const up=rotateVec(q,[0,1,0]);if(up[1]<1-EPS)return null;
 const front=rotateVec(q,[0,0,1]);return Math.atan2(front[0],front[2]);
}
export function gantryExtents(g,q){
 return partHalfExtents({width:g.w,height:g.h,depth:g.d,orientation:checkedOrientation(q)});
}
// Geometry is bottom-origin. p.y is the unrotated bottom relative to the
// centre pivot; a tilted shape must be raised by the oriented half-extent.
export function seatedGantryPart(part,q,top=0){
 const pose=withOrientation(part,checkedOrientation(q)),h=partHalfExtents(pose)[1];
 return {...pose,y:top+h-pose.height/2};
}
export function gantryPartAt(id,geometry,q,center,color){
 return {id,shape:"cube",...geometry,x:center[0],y:center[1]-geometry.h/2,z:center[2],orientation:checkedOrientation(q),yaw:0,color};
}
export function findGantryBenchSlot(parts,part,q,station){
 const candidate=seatedGantryPart(part,q),[w,,d]=partHalfExtents(candidate);
 for(const z of [-.45,0,.45])for(const x of [-.45,0,.45]){
  if(Math.abs(x)+w>station.width/2-.025||Math.abs(z)+d>station.depth/2-.025)continue;
  const p={...candidate,x,z};
  if(partBounds(p).lo[1]<-EPS||parts.some(a=>boundsOverlap(p,a)))continue;
  return p;
 }
 return null;
}
// The stock grid has CAD Z-up coordinates (game Y-up, game Z=-CAD Y).
// Exact, non-resampling remounts are allowed when the voxel run axis stays
// parallel to its original axis and the X/Y lattice is swapped/reflected.
export function stockForGantryPose(stock,q){
 q=checkedOrientation(q);
 if(isNeutralGantry(q))return stock;
 const cadToGame=[[1,0,0],[0,0,-1],[0,1,0]];
 const columns=cadToGame.map(v=>{const r=rotateVec(q,v);return [r[0],-r[2],r[1]];});
 const signed=columns.map(v=>v.map(Math.round));
 if(columns.some((v,i)=>v.some((x,j)=>Math.abs(x-signed[i][j])>EPS))||
    signed[2][0]||signed[2][1]||Math.abs(signed[2][2])!==1||
    signed[0][2]||signed[1][2])throw Error("加工機・棚へは水平90°刻みまたは180°反転で受け渡してください");
 const g=stockGrid(stock.mode);
 if(g.analytic)throw Error("1μm解析素材は回転せずに受け渡してください");
 if(stock.threadedHole&&signed[2][2]<0)throw Error("ねじ穴加工品の上下反転移載は未対応です");
 const {columns:old}=decodeStock(stock,g,stock.kind),n=g.n,out=new Array(old.length),memo=new Map();
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=signed[0][0]? (signed[0][0]>0?x:n-1-x):(signed[1][0]>0?y:n-1-y);
  const v=signed[0][1]? (signed[0][1]>0?x:n-1-x):(signed[1][1]>0?y:n-1-y);
  const row=old[g.idx(x,y)];let next=row;
  if(signed[2][2]<0){const key=row.join(",");next=memo.get(key);if(!next){next=[];for(let i=row.length-2;i>=0;i-=2)next.push(n-row[i+1],n-row[i]);memo.set(key,next);}}
  out[g.idx(u,v)]=next;
 }
 // Preserve identity, grid and original material volume; do not create a new
 // stock or invent a new machining datum. The receiver resets its origin.
 const {dict,runs}=encodeStock({count:()=>1,kind:stock.kind,stockMode:stock.mode,individualId:stock.individualId,initialVolume:stock.initialVolume,columns:out});
 return {...stock,dict,runs};
}
