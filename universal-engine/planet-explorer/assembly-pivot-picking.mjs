import {machinedPivots} from "./assembly-machined-pivots.mjs?v=20261215-machined-pivots";
import {worldPartPoint} from "./assembly-pose.mjs";
const roles={baseA:["base","固定・入力軸"],baseD:["base","固定・従動軸"],crankA:["crank","クランク・入力側"],crankB:["crank","クランク・連接側"],rodB:["rod","連接棒・入力側"],rodC:["rod","連接棒・出力側"],outputD:["output","従動・固定側"],outputC:["output","従動・連接側"]};
export function pivotSteps(kind){return (kind==="fourbar"?["baseA","baseD","crankA","crankB","rodB","rodC","outputD","outputC"]:["baseA","crankA","crankB","rodB","rodC","outputC"]).map(key=>({key,role:roles[key][0],label:roles[key][1]}));}
export function pivotCandidates(parts,joints,kind,picks){
 const steps=pivotSteps(kind),step=steps[picks.length];if(!step)return [];
 const used=picks.map((p,i)=>({...p,role:steps[i].role})),same=used.find(p=>p.role===step.role);
 return parts.flatMap(p=>{
  if(p.orientation||p.shaftUpright||p.fastener||joints.some(j=>[j.a,j.b,j.fastenerId].includes(p.id))||same&&p.id!==same.id||used.some(q=>q.id===p.id&&q.role!==step.role))return [];
  let holes=[];try{holes=machinedPivots(p.workpiece);}catch{}
  // A role requiring two different holes must have enough candidates.
  if(holes.length<steps.filter(s=>s.role===step.role).length)return [];
  return holes.filter(h=>!used.some(q=>q.id===p.id&&q.holeId===h.id)).map(h=>({id:p.id,holeId:h.id,part:p,hole:h}));
 });
}
export function pivotGhostAxis(station,part,hole){
 const extension=Math.max(.012,Math.min(.04,part.height*.35));
 const point=y=>{const p=worldPartPoint(part,[hole.x/1000,y,hole.z/1000]);return [p[0]+station.x,p[1]+station.top+.005,p[2]+station.z];};
 return {id:part.id,holeId:hole.id,line:[point(-part.height/2-extension),point(part.height/2+extension)],point:point(part.height/2),label:"#"+part.id+" 穴"+hole.id};
}
export function pickPivotGhost(station,candidates,project,u,v,pixels=[1,1]){
 let best=null;
 for(const c of candidates){const g=pivotGhostAxis(station,c.part,c.hole),a=project(g.line[0]),b=project(g.line[1]),center=project(g.point);
  if(!a||!b||!center?.onScreen||![a.u,a.v,b.u,b.v,center.u,center.v].every(Number.isFinite))continue;
  const dx=(b.u-a.u)*pixels[0],dy=(b.v-a.v)*pixels[1],px=(u-a.u)*pixels[0],py=(v-a.v)*pixels[1],t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
  const distance=Math.hypot(px-t*dx,py-t*dy),centerDistance=Math.hypot((u-center.u)*pixels[0],(v-center.v)*pixels[1]),depth=(a.depth??1)*(1-t)+(b.depth??1)*t;
  if(distance<=20&&(!best||distance<best.distance-1e-6||Math.abs(distance-best.distance)<1e-6&&(centerDistance<best.centerDistance-1e-6||Math.abs(centerDistance-best.centerDistance)<1e-6&&depth<best.depth)))best={id:c.id,holeId:c.holeId,distance,centerDistance,depth};
 }
 return best;
}
export function pivotSelection(parts,joints,kind,picks){
 const steps=pivotSteps(kind);if(!["fourbar","slidercrank"].includes(kind)||picks.length!==steps.length)throw Error("全支点を指示してください");
 const ids={},pivotIds={},previous=[];
 for(let i=0;i<steps.length;i++){const p=picks[i],step=steps[i];if(!pivotCandidates(parts,joints,kind,previous).some(c=>c.id===p.id&&c.holeId===p.holeId))throw Error("支点の指示を確認してください");ids[step.role]=p.id;pivotIds[step.key]=p.holeId;previous.push(p);}
 return {...ids,pivotIds};
}
