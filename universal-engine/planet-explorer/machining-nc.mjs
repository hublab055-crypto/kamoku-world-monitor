import {compoundStockPoint,physicalBAngle,COMPOUND_TRAVEL} from "./manual-machining.mjs?v=20261206-shared-atc";
import {datumTarget} from "./machining-datum.mjs?v=20261207-probe-buttons";
const rad=Math.PI/180,mod=(x,n)=>((x%n)+n)%n,finite=(x)=>typeof x==="number"&&Number.isFinite(x);
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const range=(x,min,max,msg)=>{check(finite(x)&&x>=min&&x<=max,msg);return x;};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const NC_KINDS=Object.freeze({arc:"円・円弧",rectCenter:"中心原点矩形",rectCorner:"端点原点矩形",line:"X/Y直線"});
export function planNC(o,diameter){
 check(o&&Object.hasOwn(NC_KINDS,o.kind),"加工形状を確認");
 const toolRadius=range(diameter,.5,40,"工具径0.5～40 mm")/2;
 const depth=range(o.depth,.001,25,"深さ0.001～25 mm"),step=range(o.step,.001,25,"切込み0.001～25 mm"),feed=range(o.feed,1,6000,"送り1～6000 mm/min");
 const comp=o.comp??"center",path=[],nominal=[];
 if(o.kind==="arc"){
  check(["center","inside","outside"].includes(comp),"円弧の工具径補正を確認");
  const R=range(o.radius,.001,300,"半径を確認"),start=range(o.start,-36000,36000,"始点角度を確認"),end=range(o.end,-36000,36000,"終点角度を確認"),dir=o.ccw?1:-1;
  const sweep=mod(dir*(end-start),360)||360,r=R+(comp==="inside"?-toolRadius:comp==="outside"?toolRadius:0);
  check(r>0,"内側補正：半径が工具半径以下");
  const n=Math.max(2,Math.ceil(sweep/3),Math.ceil(r*sweep*rad/1),Math.ceil(sweep*rad/Math.max(.001,2*Math.acos(Math.max(-1,1-.01/r)))));
  check(n<=5000,"円弧分割数上限");
  for(let i=0;i<=n;i++){const a=(start+dir*sweep*i/n)*rad;path.push([r*Math.cos(a),r*Math.sin(a)]);nominal.push([R*Math.cos(a),R*Math.sin(a)]);}
 }else if(o.kind==="rectCenter"||o.kind==="rectCorner"){
  check(["center","inside","outside"].includes(comp),"矩形の工具径補正を確認");
  const w=range(o.width,-600,600,"X寸法を確認"),h=range(o.height,-400,400,"Y寸法を確認");
  check(w!==0&&h!==0&&(o.kind!=="rectCenter"||w>0&&h>0),"矩形寸法を確認");
  const x0=o.kind==="rectCenter"?-w/2:Math.min(0,w),x1=o.kind==="rectCenter"?w/2:Math.max(0,w),y0=o.kind==="rectCenter"?-h/2:Math.min(0,h),y1=o.kind==="rectCenter"?h/2:Math.max(0,h);
  const k=comp==="inside"?toolRadius:comp==="outside"?-toolRadius:0;
  check(x0+k<x1-k&&y0+k<y1-k,"内側補正：矩形が工具径以下");
  const sx=o.kind==="rectCenter"||w>=0?0:1,sy=o.kind==="rectCenter"||h>=0?0:1;
  const corners=(a,b,c,d)=>[[a,c],[a,d],[b,d],[b,c]];
  const idx=sx?sy?2:3:sy?1:0;
  for(const [arr,poly] of [[nominal,corners(x0,x1,y0,y1)],[path,corners(x0+k,x1-k,y0+k,y1-k)]])for(let i=0;i<=4;i++)arr.push(poly[(idx+i)%4]);
 }else{
  check(["center","left","right"].includes(comp)&&["x","y"].includes(o.axis),"直線方向・工具径補正を確認");
  const length=range(o.length,-600,600,"線分長さを確認");check(length!==0,"長さを0以外に");
  const end=o.axis==="x"?[length,0]:[0,length],sign=Math.sign(length),side=comp==="left"?1:comp==="right"?-1:0;
  const off=o.axis==="x"?[0,side*toolRadius*sign]:[-side*toolRadius*sign,0];nominal.push([0,0],end);path.push(off,end.map((v,i)=>v+off[i]));
 }
 const passes=Math.ceil(depth/step);check(passes<=250,"切込み回数上限250");
 const depths=Array.from({length:passes},(_,i)=>Math.min(depth,step*(i+1)));
 const length=path.slice(1).reduce((s,p,i)=>s+dist(p,path[i]),0);
 check(path.length*passes<=30000,"加工点数上限");
 return {kind:o.kind,path,nominal,depths,feed,diameter,comp,length,depth,clockwise:!o.ccw};
}
export function prepareNC(m,o){
 check(m.fiveAxisMode&&m.tool==="live-mill"&&m.holder?.tool===m.tool&&!m.precision,"T06等のライブエンドミルを装着してください");
 check(!m.automation&&!m.pendingHolder&&!m.running&&!m.cRunning&&!m.inspectionGrip&&m.clamped&&m.count()&&m.bAngle===0,"主軸・C軸停止、B=0、固定、ATC完了を確認");
 check(m.workDatum?.topMeasured,"G54のXY原点と上面Z原点を測定してください");
 const plan=planNC(o,m.diameter),origin=datumTarget(m,[0,0,0]),stock=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),m.cAngle*rad);
 const approach=Math.max(stock[2]+m.stockSize/2+2,origin[2]+2);
 check(approach<=COMPOUND_TRAVEL[2]&&m.position[2]>=approach-1e-6,"加工開始前に主軸を素材上方へ退避してください");
 const segments=[];let last=[...m.position],time=0;
 const add=(p,feed,kind)=>{check(p.every((v,i)=>finite(v)&&Math.abs(v)<=COMPOUND_TRAVEL[i]),"NC経路がストローク外");const len=dist(last,p);if(len>1e-8){const duration=len/feed*60;segments.push({from:last,to:p,duration,kind});time+=duration;last=p;}};
 const at=(xy,z)=>datumTarget(m,[...xy,z]),first=plan.path[0],rapid=3000;
 add([last[0],last[1],300],rapid,"rapid");
 for(const depth of plan.depths){
  const start=at(first,-depth);
  add([start[0],start[1],300],rapid,"rapid");add([start[0],start[1],approach],rapid,"rapid");
  add(start,Math.min(plan.feed,300),"plunge");
  for(const xy of plan.path.slice(1))add(at(xy,-depth),plan.feed,"cut");
  add([last[0],last[1],300],rapid,"retract");
 }
 check(segments.length&&finite(time)&&time<=72000,"加工時間上限20時間");
 return {...plan,segments,duration:time,origin};
}
export function beginNC(m,o){
 const plan=prepareNC(m,o),id=m.individualId,b=m.bAngle,c=m.cAngle,tool=m.tool,diam=m.diameter,datum=m.workDatum;
 check(m.startSpindle("mill"),"主軸起動不可");
 const a={kind:"nc",elapsed:0,duration:plan.duration,index:0,segmentTime:0,plan,advance(dt){
  try{
   check(m.running&&m.clamped&&m.individualId===id&&m.bAngle===b&&m.cAngle===c&&m.tool===tool&&m.diameter===diam&&m.workDatum===datum,"加工条件変更または停止");
   let budget=Math.min(.1,dt),steps=0;
   while(budget>1e-10&&this.index<plan.segments.length&&steps++<12){
    const s=plan.segments[this.index],len=dist(s.from,s.to),t=Math.min(budget,s.duration-this.segmentTime,s.duration/Math.max(1,len));
    const next=Math.min(s.duration,this.segmentTime+t),p=s.from.map((v,i)=>v+(s.to[i]-v)*next/s.duration);
    m.ncAdvancing=true;let ok;try{ok=m.moveFiveAxes({x:p[0]-m.position[0],y:p[1]-m.position[1],z:p[2]-m.position[2]});}finally{m.ncAdvancing=false;}
    check(ok,"NC送り不可");this.segmentTime=next;this.elapsed+=t;budget-=t;
    if(next>=s.duration-1e-9){this.index++;this.segmentTime=0;}
   }
   if(this.index===plan.segments.length){m.automation=null;m.stop();m.ncResult={ok:true,message:"NC加工完了",plan};return {kind:"nc",...m.ncResult};}
   return null;
  }catch(e){m.automation=null;m.stop();m.ncResult={ok:false,message:e.message,plan};return {kind:"nc",...m.ncResult};}
 }};
 m.ncResult=null;m.automation=a;return plan;
}
export function stopNC(m){if(m.automation?.kind!=="nc")return false;const plan=m.automation.plan;m.automation=null;m.stop();m.ncResult={ok:false,message:"NC停止：現在位置で停止。手動退避してください",plan};return true;}
