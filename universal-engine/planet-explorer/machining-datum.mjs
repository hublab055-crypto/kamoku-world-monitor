import {compoundTablePoint,compoundStockPoint,physicalBAngle,COMPOUND_TRAVEL} from "./manual-machining.mjs?v=20261209-fourjaw-runout";
import {coordinateState} from "./machining-coordinates.mjs?v=20261207-probe-buttons";
export const GAUGE_LENGTH=80; // mm from common holder gauge plane to tool/probe tip
const add=(a,b,t=1)=>a.map((v,i)=>v+b[i]*t),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function inside(m,p){const q=compoundTablePoint(p,m.stockSize,physicalBAngle(m),m.cAngle*Math.PI/180),g=m.grid,ijk=q.map(v=>g.cell(v));if(ijk.some(v=>v<0||v>=g.n))return false;const row=m.columns[g.idx(ijk[0],ijk[1])];return !!row?.some((v,i)=>i%2===0&&ijk[2]>=v&&ijk[2]<row[i+1]);}
export function touchRay(m,start,end){
 if(m.runoutGauge)throw Error("ダイヤルゲージを退避してください");
 if(m.eccentricity>1e-8)throw Error("偏心固定中の自動触針は未対応：同心に戻してください");
 if(m.precision)throw Error("解析1μm素材の触針は未対応");
 const d=sub(end,start),len=Math.hypot(...d);if(!len||inside(m,start))throw Error("プローブ開始点は材料外にしてください");
 const count=Math.ceil(len/Math.min(.25,m.grid.pitch/2));let prev=0;
 for(let i=1;i<=count;i++){const t=i/count;if(inside(m,add(start,d,t))){let lo=prev,hi=t;for(let j=0;j<20;j++){const u=(lo+hi)/2;if(inside(m,add(start,d,u)))hi=u;else lo=u;}return {start,end: add(start,d,hi),point:add(start,d,(lo+hi)/2)};}prev=t;}
 throw Error("触針未検出：測定高さ・素材を確認");
}
export function fitCircle(points){
 if(points.length<3||points.length>32)throw Error("円は3～32点");
 const mean=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);let xx=0,xy=0,yy=0,xr=0,yr=0;
 for(const p of points){const x=p[0]-mean[0],y=p[1]-mean[1],r=x*x+y*y;xx+=x*x;xy+=x*y;yy+=y*y;xr+=x*r/2;yr+=y*r/2;}
 const det=xx*yy-xy*xy;if(Math.abs(det)<1e-9)throw Error("触針点が一直線です");
 const center=[mean[0]+(xr*yy-yr*xy)/det,mean[1]+(yr*xx-xr*xy)/det],rs=points.map(p=>Math.hypot(p[0]-center[0],p[1]-center[1])),radius=rs.reduce((a,b)=>a+b,0)/rs.length;
 return {center,radius,residual:Math.max(...rs.map(r=>Math.abs(r-radius)))};
}
export function fitBox(groups){
 const [xp,xm,yp,ym]=groups;if(xp.length<2||yp.length<2||!xm.length||!ym.length)throw Error("矩形は各面の触針が必要");
 const vx=sub(yp[1],yp[0]),vy=sub(xp[1],xp[0]),angle1=Math.atan2(vx[1],vx[0]),angle2=Math.atan2(-vy[0],vy[1]),angle=Math.atan2(Math.sin(angle1)+Math.sin(angle2),Math.cos(angle1)+Math.cos(angle2));
 const u=[Math.cos(angle),Math.sin(angle),0],v=[-u[1],u[0],0],avg=(ps,n)=>ps.reduce((a,p)=>a+dot(p,n),0)/ps.length;
 const xhi=avg(xp,u),xlo=avg(xm,u),yhi=avg(yp,v),ylo=avg(ym,v);
 if(xhi<=xlo||yhi<=ylo)throw Error("矩形面を識別できません");
 const at=(x,y)=>[u[0]*x+v[0]*y,u[1]*x+v[1]*y];
 return {center:at((xhi+xlo)/2,(yhi+ylo)/2),corner:at(xlo,ylo),opposite:at(xhi,yhi),width:xhi-xlo,depth:yhi-ylo,angle:angle*180/Math.PI,residual:Math.max(...groups.flatMap((ps,i)=>ps.map(p=>Math.abs(dot(p,i<2?u:v)-[xhi,xlo,yhi,ylo][i]))))};
}
export function measureDatum(m,{shape="circle",count=8,zOffset=0,origin="center"}={}){
 if(!m.fiveAxisMode||m.tool!=="probe"||m.running||m.cRunning||m.automation||!m.clamped||!m.count()||m.bAngle!==0||m.precision)throw Error("B=0・停止・固定・プローブ装着・格子素材を確認");
 if(!Number.isInteger(count)||count<3||count>8||!Number.isFinite(zOffset)||Math.abs(zOffset)>=m.stockSize/2)throw Error("触針点数・高さを確認");
 const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),m.cAngle*Math.PI/180),z=c[2]+zOffset,R=m.stockSize*.8+10,contacts=[],groups=[[],[],[],[]];
 const ray=(dx,dy,tx=0,ty=0)=>{const p=[c[0]+tx,c[1]+ty,z],s=add(p,[dx,dy,0],R),e=p;const q=touchRay(m,s,e);contacts.push(q);return q.point;};
 let fit;
 if(shape==="circle"){const n=count===3?3:count-1;for(let i=0;i<n;i++){const a=2*Math.PI*i/n;ray(Math.cos(a),Math.sin(a));}fit=fitCircle(contacts.map(q=>q.point));fit.angle=0;fit.corner=[fit.center[0]-fit.radius,fit.center[1]-fit.radius];fit.opposite=[fit.center[0]+fit.radius,fit.center[1]+fit.radius];}
 else if(shape==="box"){if(count<6)throw Error("矩形は6～8点");const d=m.stockSize*.18;groups[0].push(ray(1,0,0,-d),ray(1,0,0,d));groups[1].push(ray(-1,0));groups[2].push(ray(0,1,-d,0),ray(0,1,d,0));groups[3].push(ray(0,-1));if(count===8)groups[1].push(ray(-1,0,0,d));fit=fitBox(groups);}
 else throw Error("形状不正");
 let top=z;if(contacts.length<count){const xy=shape==="circle"?[fit.center[0]+fit.radius*.6,fit.center[1]]:fit.center,q=touchRay(m,[...xy,c[2]+R],[...xy,c[2]-R]);contacts.push(q);top=q.point[2];}
 const xy=origin==="corner"?fit.corner:fit.center;
 if(fit.residual>Math.max(2,m.grid.pitch*4))throw Error("測定形状と選択形状が一致しません");
 return {...fit,origin:[...xy,top],contacts,shape,b:m.bAngle,c:m.cAngle,individualId:m.individualId,topMeasured:contacts.length>(shape==="circle"?(count===3?3:count-1):count===8?7:6)};
}
export function applyDatum(m,result){if(!result||m.individualId!==result.individualId||m.bAngle!==result.b||m.cAngle!==result.c)throw Error("測定後に素材・姿勢が変更されました");m.workDatum=result;const s=coordinateState(m);delete s.probeZ;delete m.probeZResult;for(let i=0;i<3;i++)s.absOffsets[i+5]=result.origin[i];s.mode="ABS";s.datum=true;return result;}
export function datumTarget(m,xyz){const d=m.workDatum;if(!d||d.individualId!==m.individualId||m.bAngle!==d.b||(!m.running||!["turn","bore","chamfer","fillet","sphere"].includes(m.tool))&&Math.abs(m.cAngle-d.c)>1e-6)throw Error("加工原点を再測定してください");if(m.cRunning)throw Error("C軸連続回転停止後に座標指令してください");if(!xyz.every(Number.isFinite))throw Error("座標不正");const a=d.angle*Math.PI/180,p=[d.origin[0]+xyz[0]*Math.cos(a)-xyz[1]*Math.sin(a),d.origin[1]+xyz[0]*Math.sin(a)+xyz[1]*Math.cos(a),d.origin[2]+xyz[2]];if(p.some((v,i)=>Math.abs(v)>COMPOUND_TRAVEL[i]))throw Error("ストローク範囲外");return p;}
export function beginDatum(m,options){const result=measureDatum(m,options),points=[[...m.position],[m.position[0],m.position[1],300]];for(const q of result.contacts){points.push([q.start[0],q.start[1],300],q.start,q.point,q.start,[q.start[0],q.start[1],300]);}if(points.some(p=>p.some((v,i)=>Math.abs(v)>COMPOUND_TRAVEL[i])))throw Error("触針経路がストローク外");m.automation={kind:"probe",elapsed:0,duration:(points.length-1)*.32,points,result,finish:()=>applyDatum(m,result)};return result;}

/** Lateral probing at current tip Z, followed by a separate top touch for G54 Z. */
export function beginCurrentHeightCenter(m,{shape="circle",count=8,parallel=false}={}){
 if(!m.fiveAxisMode||m.tool!=="probe"||m.pendingHolder||m.running||m.cRunning||m.automation||m.inspectionGrip||!m.clamped||!m.count()||m.bAngle!==0||m.precision)throw Error("B=0・停止・固定・T09装着・格子素材を確認");
 if(!Number.isInteger(count)||count<3||count>32||shape==="box"&&count<6)throw Error("円3～32点／角材6～32点");
 if(shape!=="circle"&&shape!=="box")throw Error("形状不正");
 const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),m.cAngle*Math.PI/180),z=m.position[2],R=m.stockSize*.8+10,contacts=[],groups=[[],[],[],[]];
 if(!Number.isFinite(z)||Math.abs(z-c[2])>=m.stockSize/2)throw Error("プローブ先端をワーク側面の高さに合わせてください");
 const ray=(dx,dy,tx=0,ty=0)=>{const p=[c[0]+tx,c[1]+ty,z],q=touchRay(m,add(p,[dx,dy,0],R),p);contacts.push(q);return q.point;};
 let fit;
 if(shape==="circle"){
  for(let i=0;i<count;i++){const a=2*Math.PI*i/count;ray(Math.cos(a),Math.sin(a));}
  fit=fitCircle(contacts.map(q=>q.point));fit.angle=0;fit.corner=fit.center.map(v=>v-fit.radius);fit.opposite=fit.center.map(v=>v+fit.radius);
 }else{
  const ns=parallel?[3,1,3,1]:[2,1,2,1],base=parallel?8:6;for(let i=base;i<count;i++)ns[(i-base)%4]++;
  const d=m.stockSize*.18;
  for(let k=0;k<4;k++)for(let i=0;i<ns[k];i++){const t=ns[k]===1?0:d*(2*i/(ns[k]-1)-1);groups[k].push(k===0?ray(1,0,0,t):k===1?ray(-1,0,0,t):k===2?ray(0,1,t,0):ray(0,-1,t,0));}
  fit=fitBox(groups);
 }
 if(!fit.center.every(Number.isFinite)||fit.residual>Math.max(2,m.grid.pitch*4))throw Error("測定形状・残差を確認");
 if(parallel){
  if(shape!=="box"||count<8)throw Error("平行出しは角材の側面8点以上を測定してください");
  if(fit.residual>Math.max(.05,m.grid.pitch*2))throw Error("平面を検出できません：角材と測定高さを確認");
  const revision=m.revision,id=m.individualId,b=m.bAngle,c0=m.cAngle,delta=-fit.angle,initial=[...m.position],safe=[initial[0],initial[1],300],points=[initial,safe];
  for(const q of contacts)points.push([q.start[0],q.start[1],300],q.start,q.point,q.start,[q.start[0],q.start[1],300]);
  points.push(safe);
  if(points.some(p=>p.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>COMPOUND_TRAVEL[i])))throw Error("平行出し経路がストローク外");
  const old=m.workDatum,state=coordinateState(m),valid=old&&old.individualId===id&&old.b===b&&old.c===c0,oldZ=state.probeZ;
  const result={...fit,contacts,measurementZ:z,correction:delta,individualId:id,b,c:c0};
  m.automation={kind:"probe",operation:"parallel",elapsed:0,duration:(points.length-1)*.32,points,result,finish:()=>{
   if(m.revision!==revision||m.individualId!==id||m.bAngle!==b||m.cAngle!==c0||m.running||m.cRunning||!m.clamped||m.tool!=="probe")throw Error("測定中にワーク状態が変更されました");
   if(!m.moveFiveAxes({c:delta}))throw Error("C軸平行補正不可");
   const rad=delta*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad),rotate=p=>{const x=p[0]-c[0],y=p[1]-c[1];return [c[0]+co*x-si*y,c[1]+si*x+co*y,...p.slice(2)];};
   if(valid){const next={...old,origin:rotate(old.origin),center:rotate(old.center),corner:rotate(old.corner),opposite:rotate(old.opposite),angle:0,c:m.cAngle,centerAligned:false};applyDatum(m,next);}
   else if(oldZ&&oldZ.individualId===id&&oldZ.b===b&&oldZ.c===c0){state.probeZ={...oldZ,c:m.cAngle};m.probeZResult=state.probeZ;}
   result.c=m.cAngle;m.probeParallelResult=result;return result;
  }};
  return result;
 }
 // Probe the upper face separately; off-center candidates also accommodate a bore.
 const [cx,cy]=fit.center,a=fit.angle*Math.PI/180,u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]],candidates=[];
 if(shape==="circle"){for(const f of [.6,.8,.9,.35])for(let i=0;i<8;i++){const t=i*Math.PI/4;candidates.push([cx+fit.radius*f*Math.cos(t),cy+fit.radius*f*Math.sin(t)]);}}
 else {for(const f of [.5,.8])for(const dir of [u,v])for(const sign of [-1,1]){const d=(dir===u?fit.width:fit.depth)*f/2*sign;candidates.push([cx+dir[0]*d,cy+dir[1]*d]);}}
 candidates.push([cx,cy]);
 let topContact=null;
 for(const xy of candidates){try{const q=touchRay(m,[...xy,300],[...xy,z]);topContact=q;break;}catch(e){if(!e.message.startsWith("触針未検出"))throw e;}}
 if(!topContact)throw Error("上面触針未検出：加工原点を設定できません");
 contacts.push(topContact);
 const result={...fit,origin:[...fit.center,topContact.point[2]],contacts,shape,b:m.bAngle,c:m.cAngle,individualId:m.individualId,topMeasured:true,sideCount:count,topContact,centerAligned:true,measurementZ:z};
 // The XYZ carriage is expressed as spindle-tip position relative to the table.
 // Setting its XY to the measured center physically translates the table under the fixed spindle.
 const target=[...fit.center,300],points=[[...m.position],[m.position[0],m.position[1],300]];
 for(const q of contacts)points.push([q.start[0],q.start[1],300],q.start,q.point,q.start,[q.start[0],q.start[1],300]);
 points.push(target);
 if(points.some(p=>p.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>COMPOUND_TRAVEL[i])))throw Error("触針・芯合わせ経路がストローク外");
 const revision=m.revision;
 m.automation={kind:"probe",elapsed:0,duration:(points.length-1)*.32,points,result,finish:()=>{if(m.revision!==revision||m.running||m.cRunning||!m.clamped||m.tool!=="probe")throw Error("測定中にワーク状態が変更されました");return applyDatum(m,result);}};
 return result;
}

/** Standalone Z touch at current machine XY. Keep valid XY datum, otherwise only set Z. */
export function beginZDatum(m){
 if(!m.fiveAxisMode||m.tool!=="probe"||m.pendingHolder||m.running||m.cRunning||m.automation||m.inspectionGrip||!m.clamped||!m.count()||m.bAngle!==0||m.precision)throw Error("B=0・停止・固定・T09装着・格子素材を確認");
 const [x,y,z]=m.position, safe=[x,y,300], c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),m.cAngle*Math.PI/180);
 const end=[x,y,c[2]-m.stockSize/2+Math.min(m.grid.pitch/2,.1)];
 if([m.position,safe,end].some(p=>p.some((v,i)=>!Number.isFinite(v)||Math.abs(v)>COMPOUND_TRAVEL[i])))throw Error("Z測定範囲外");
 if(inside(m,m.position))throw Error("プローブを材料外へ退避してください");
 const contact=touchRay(m,safe,end),revision=m.revision,id=m.individualId,b=m.bAngle,angle=m.cAngle,old=m.workDatum;
 const valid=old&&old.individualId===id&&old.b===b&&old.c===angle;
 const result={point:contact.point,individualId:id,b,c:angle,topContact:contact,contacts:[contact]};
 const points=[[x,y,z],safe,contact.point,safe];
 m.automation={kind:"probe",operation:"z",elapsed:0,duration:(points.length-1)*.32,points,result,finish:()=>{
  if(m.revision!==revision||m.individualId!==id||m.bAngle!==b||m.cAngle!==angle||m.running||m.cRunning||!m.clamped||m.tool!=="probe")throw Error("測定中にワーク状態が変更されました");
  if(valid){const updated={...old,origin:[old.origin[0],old.origin[1],contact.point[2]],topMeasured:true,topContact:contact};applyDatum(m,updated);}
  else {const state=coordinateState(m);if(state.datum){state.absOffsets={};m.workDatum=null;}state.datum=false;state.probeZ=result;state.absOffsets[7]=contact.point[2];state.mode="ABS";}
  m.probeZResult=result;return result;
 }};
 return result;
}

/** Align rectangular side faces with machine X/Y by measured C rotation; leave XY at its starting position. */
export function beginParallelDatum(m,{count=8}={}){if(!Number.isInteger(count)||count<8||count>32)throw Error("平行出しは8～32点");return beginCurrentHeightCenter(m,{shape:"box",count,parallel:true});}
