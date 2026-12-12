// Millimetres in the existing XYZ carriage frame. X/Y move the table,
// Z moves the fixed-XY spindle. The two nests are fixed to the table.
const SAFE=300, LIMIT=[300,200,300], NEST_Y=-76;
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const bounded=p=>p.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=LIMIT[i]+1e-8);
function dimensions(q){
 if(!q||!Array.isArray(q.min)||!Array.isArray(q.max)||q.min.length!==3||q.max.length!==3)throw Error("ワーク形状なし");
 const span=q.max.map((v,i)=>v-q.min[i]),mid=q.min.map((v,i)=>(v+q.max[i])/2);
 if(!span.every(v=>Number.isFinite(v)&&v>0&&v<=120.001)||!mid.every(Number.isFinite))throw Error("交換アームの対応寸法外（最大120mm）");
 return {span,mid,grip:span[0]/2-Math.min(8,span[0]/4)};
}
function chuck(q,size,offset=[0,0]){
 const d=dimensions(q),k=-(97.5+size/2);
 return {...d,center:[d.mid[1]+offset[0],d.mid[0]-k,k-d.mid[2]-offset[1]]};
}
function nest(q,k,side){const d=dimensions(q);return {...d,center:[side*140,NEST_Y+d.span[0]/2,k]};}
const at=(q,z=q.center[1]+q.grip)=>[q.center[2],q.center[0],z];
const raised=q=>at(q,SAFE);
export function spindleExchangePlan({position,b=0,c=0,old=null,incoming,oldSize=120,newSize=120,offset=[0,0]}){
 if(!bounded(position)||!Number.isFinite(b)||!Number.isFinite(c))throw Error("交換開始座標不正");
 const k=-(97.5+oldSize/2),oc=old?chuck(old,oldSize,offset):null,nc=chuck(incoming,newSize),out=old?nest(old,k,1):null,inp=nest(incoming,k,-1);
 let pos=[...position],state={oldOwner:oc?"chuck":"none",newOwner:"in",gripper:false,closed:false,b,c,clamped:!!oc},elapsed=0;const stages=[];
 function stage(name,duration,to,change={}){
  if(!bounded(to))throw Error("交換経路がXYZストローク外");
  // XY traverse is allowed only after the vertical retract has finished.
  if((to[0]!==pos[0]||to[1]!==pos[1])&&(pos[2]!==SAFE||to[2]!==SAFE))throw Error("退避なしのXY移動");
  const next={...state,...change};stages.push({name,duration,start:elapsed,from:pos,to:[...to],state:next,fromB:state.b,fromC:state.c});
  elapsed+=duration;pos=[...to];state=next;
 }
 stage("主軸Z退避",.5,[pos[0],pos[1],SAFE]);
 stage("B/C 受渡し姿勢",.5,pos,{b:0,c:0});
 stage("チェーン・四つ爪装着",.55,pos,{gripper:true});
 if(oc){
  stage("旧ワーク上へXY送り",.45,raised(oc));
  stage("旧ワークへ下降",.4,at(oc));
  stage("四つ爪把持→チャック開",.25,pos,{oldOwner:"gripper",closed:true,clamped:false});
  stage("旧ワーク持上げ",.4,raised(oc));
  stage("排出ネストへXY送り",.5,raised(out));
  stage("排出ネストへ下降",.4,at(out));
  stage("排出ネストに解放",.25,pos,{oldOwner:"out",closed:false});
  stage("空アーム退避",.4,raised(out));
 }
 stage("供給ネストへXY送り",.5,raised(inp));
 stage("次ワークへ下降",.4,at(inp));
 stage("次ワーク把持",.25,pos,{newOwner:"gripper",closed:true});
 stage("次ワーク持上げ",.4,raised(inp));
 stage("チャック上へXY送り",.5,raised(nc));
 stage("次ワーク挿入",.4,at(nc));
 stage("チャック固定→四つ爪開",.25,pos,{newOwner:"chuck",closed:false,clamped:true});
 stage("主軸退避",.4,raised(nc));
 stage("四つ爪をチェーンに戻す",.55,pos,{gripper:false});
 return {stages,duration:elapsed,old:oc,incoming:nc,out,inp,nestK:k};
}
export function exchangeSample(plan,elapsed){
 const t=Math.max(0,Math.min(plan.duration,elapsed)),s=plan.stages.find(s=>t<s.start+s.duration)??plan.stages.at(-1),u=Math.max(0,Math.min(1,(t-s.start)/s.duration)),e=u*u*(3-2*u),position=lerp(s.from,s.to,e);
 const state={...s.state,b:s.fromB+(s.state.b-s.fromB)*e,c:s.fromC+(s.state.c-s.fromC)*e};
 const tablePoint=q=>q?[q.center[0]-position[1],q.center[1],q.center[2]-position[0]]:null;
 const held=q=>[0,position[2]-q.grip,0];
 return {...state,name:s.name,position,oldCenter:state.oldOwner==="gripper"?held(plan.old):state.oldOwner==="out"?tablePoint(plan.out):null,newCenter:state.newOwner==="gripper"?held(plan.incoming):tablePoint(state.newOwner==="chuck"?plan.incoming:plan.inp),outNest:plan.out?tablePoint(plan.out):[140-position[1],NEST_Y,plan.nestK-position[0]],inNest:tablePoint(plan.inp)};
}
