import {compoundTablePoint,compoundStockPoint,physicalBAngle,COMPOUND_TRAVEL} from "./manual-machining.mjs?v=20261209-custom-tool";
import {datumTarget} from "./machining-datum.mjs?v=20261207-probe-buttons";
import {parseGCode,expandGCode,pocketPath} from "./machining-nc-program.mjs";
import {sketchPaths} from "./machining-nc-sketch.mjs";
import {compensatedProfiles} from "./machining-nc-profile.mjs";
import {sketchStrokes} from "./machining-nc-sketch.mjs";
import {qrPaths,verifyMachinedQR} from "./machining-nc-qr.mjs";
const rad=Math.PI/180,mod=(x,n)=>((x%n)+n)%n,finite=(x)=>typeof x==="number"&&Number.isFinite(x);
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const range=(x,min,max,msg)=>{check(finite(x)&&x>=min&&x<=max,msg);return x;};
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export const NC_KINDS=Object.freeze({arc:"円・円弧",rectCenter:"中心原点矩形",rectCorner:"端点原点矩形",line:"X/Y直線",pocketRect:"矩形ポケット",pocketCircle:"円形ポケット",sketchProfile:"CAD閉輪郭・工具径補正",sketchGroove:"CAD・手描き溝",sketchRelief:"CAD・手描き浮彫り",qr:"QRコード加工"});
export function planNC(o,diameter){
 check(o&&Object.hasOwn(NC_KINDS,o.kind),"加工形状を確認");
 const toolRadius=range(diameter,.1,40,"工具径0.1～40 mm")/2;
 const depth=range(o.depth,.001,25,"深さ0.001～25 mm"),step=range(o.step,.001,25,"切込み0.001～25 mm"),feed=range(o.feed,1,6000,"送り1～6000 mm/min");
 const comp=o.comp??"center",path=[],nominal=[];let paths=null,nominalPaths=null;
 if(o.kind==="sketchProfile"){({paths,nominalPaths}=compensatedProfiles(sketchStrokes(o.strokes),toolRadius,o.comp??"auto"));path.push(...paths.flat());nominal.push(...nominalPaths.flat());}
 else if(o.kind==="qr"){({paths,nominalPaths}=qrPaths(o,toolRadius));path.push(...paths.flat());nominal.push(...nominalPaths.flat());}
 else if(o.kind==="sketchGroove"||o.kind==="sketchRelief"){({paths,nominalPaths}=sketchPaths(o,toolRadius));path.push(...paths.flat());nominal.push(...nominalPaths.flat());}
 else if(o.kind==="pocketRect"||o.kind==="pocketCircle"){const p=pocketPath(o,toolRadius);path.push(...p.path);nominal.push(...p.nominal);}
 else if(o.kind==="arc"){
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
 paths??=[path];nominalPaths??=[nominal];const length=paths.reduce((sum,line)=>sum+line.slice(1).reduce((s,p,i)=>s+dist(p,line[i]),0),0);
 check((path.length+paths.length*4)*passes<=30000,"加工点数上限");
 return {kind:o.kind,path,nominal,paths,nominalPaths,depths,feed,diameter,comp,length,depth,clockwise:!o.ccw};
}
function prepareContour(m,o){
 check(m.fiveAxisMode&&m.tool==="live-mill"&&m.holder?.tool===m.tool&&!m.precision&&!m.customTool,"ライブエンドミルを装着してください");
 check(!m.automation&&!m.pendingHolder&&!m.running&&!m.cRunning&&!m.inspectionGrip&&m.clamped&&m.count()&&m.bAngle===0,"主軸・C軸停止、B=0、固定、ATC完了を確認");
 check(m.workDatum?.topMeasured,"G54のXY原点と上面Z原点を測定してください");
 const plan=planNC(o,m.diameter),origin=datumTarget(m,[0,0,0]),stock=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),m.cAngle*rad);
 const approach=Math.max(stock[2]+m.stockSize/2+2,origin[2]+2);
 check(approach<=COMPOUND_TRAVEL[2]&&m.position[2]>=approach-1e-6,"加工開始前に主軸を素材上方へ退避してください");
 const segments=[];let last=[...m.position],time=0;
 const add=(p,feed,kind)=>{check(p.every((v,i)=>finite(v)&&Math.abs(v)<=COMPOUND_TRAVEL[i]),"NC経路がストローク外");const len=dist(last,p);if(len>1e-8){const duration=len/feed*60;segments.push({from:last,to:p,duration,kind});time+=duration;last=p;}};
 const at=(xy,z)=>datumTarget(m,[...xy,z]),rapid=3000;
 add([last[0],last[1],300],rapid,"rapid");
 for(const depth of plan.depths)for(const line of plan.paths){
  const start=at(line[0],-depth);
  add([last[0],last[1],approach],rapid,"rapid");add([start[0],start[1],approach],rapid,"rapid");
  add(start,Math.min(plan.feed,300),"plunge");
  for(const xy of line.slice(1))add(at(xy,-depth),plan.feed,"cut");
  add([last[0],last[1],approach],rapid,"retract");
 }
 add([last[0],last[1],300],rapid,"retract");
 check(segments.length&&segments.length<=30000&&finite(time)&&time<=72000,"加工時間上限20時間");
 return {...plan,segments,duration:time,origin,qrChecks:o.kind==="qr"?[{...o}]:[]};
}
// All operations are preflighted before the first spindle motion.
function prepareCode(m,source){
 check(m.fiveAxisMode&&m.tool==="live-mill"&&m.holder?.tool===m.tool&&!m.precision&&!m.customTool,"ライブエンドミルを装着してください");
 check(!m.automation&&!m.pendingHolder&&!m.running&&!m.cRunning&&!m.inspectionGrip&&m.clamped&&m.count(),"停止・固定・ATC完了を確認");
 check(m.workDatum?.topMeasured,"G54のXY原点と上面Z原点を測定してください");
 const d=m.workDatum,origin=datumTarget(m,[0,0,0]),a=d.angle*rad,co=Math.cos(a),si=Math.sin(a),safe=300;
 const toLocal=p=>{const x=p[0]-origin[0],y=p[1]-origin[1];return [x*co+y*si,-x*si+y*co,p[2]-origin[2],p[3],p[4]];};
 const toMachine=p=>[origin[0]+p[0]*co-p[1]*si,origin[1]+p[0]*si+p[1]*co,origin[2]+p[2],p[3],p[4]];
 const segments=[],path=[],nominal=[];let last=[...m.position,m.bAngle,m.cAngle],time=0,length=0;
 const stock=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),m.cAngle*rad);
 check(last[2]>=Math.max(stock[2]+m.stockSize/2+2,origin[2]+2)-1e-6,"加工開始前に主軸を素材上方へ退避してください");
 const add=(to,feed,kind)=>{
  check(to.every(finite)&&to.slice(0,3).every((v,i)=>Math.abs(v)<=COMPOUND_TRAVEL[i]+1e-8)&&Math.abs(to[3])<=90&&Math.abs(to[4])<=36000,"NC経路がストローク外");
  const linear=dist(last.slice(0,3),to.slice(0,3)),rot=(Math.abs(to[3]-last[3])*(Math.abs(stock[0])+m.stockSize)+Math.abs(to[4]-last[4])*m.stockSize/2)*rad;
  const metric=linear+rot;if(metric<1e-8)return;
  const duration=metric/feed*60;check(segments.length<30000,"NC点数上限");segments.push({from:last,to,duration,kind,metric});last=to;time+=duration;if(kind!=="rapid"&&kind!=="retract")length+=linear;
 };
 add([...last.slice(0,2),safe,...last.slice(3)],3000,"rapid");
 const moves=expandGCode(parseGCode(source),toLocal(last));
 for(const move of moves){
  const to=toMachine(move.to),horizontal=dist(last.slice(0,2),to.slice(0,2))>1e-8||Math.abs(to[3]-last[3])+Math.abs(to[4]-last[4])>1e-8;
  if(move.rapid)check(horizontal?Math.abs(last[2]-safe)<1e-6&&Math.abs(to[2]-safe)<1e-6:to[2]>=last[2]-1e-8,move.line+"行: G0は安全Z300でのXYBC移動または上昇のみ");
  if(!move.rapid&&Math.abs(to[3]-d.b)<1e-8&&Math.abs(((to[4]-d.c+540)%360)-180)<1e-8)check(to[2]>=origin[2]-25-1e-8,"最大加工深さ25mm");
  add(to,move.rapid?3000:move.feed,move.rapid?"rapid":"cut");path.push(move.to.slice(0,2));
 }
 add([...last.slice(0,2),safe,...last.slice(3)],3000,"retract");
 // Restore the measured rotary orientation at safe height for the next operation.
 const c=last[4]+((d.c-last[4]+180)%360+360)%360-180;
 add([...last.slice(0,3),d.b,c],1000,"rapid");
 check(segments.length&&time<=72000,"加工時間上限20時間");
 return {kind:"gcode",segments,duration:time,origin,path:path.length?path:[[0,0]],nominal,diameter:m.diameter,depths:[0],length};
}
export function prepareNC(m,o){
 // Small cutters must not silently disappear into a coarse simulation grid.
 if(m.diameter<.5){check(m.tool==="live-mill"&&m.diameter>=.1&&!m.precision&&!m.grid.local&&m.grid.pitch<=m.diameter/4+1e-9,"微細工具：工具径の1/4以下の均一素材格子が必要（解析・局所格子は未対応）");}
 if(o?.kind==="gcode")return prepareCode(m,o.source);
 if(o?.kind!=="program")return prepareContour(m,o);
 check(Array.isArray(o.operations)&&o.operations.length>=1&&o.operations.length<=32,"NC連結は1～32工程");
 const segments=[],path=[],nominal=[],paths=[],nominalPaths=[],depths=[];let duration=0,length=0,position=[...m.position];const qrChecks=[];
 for(const op of o.operations){
  check(op&&op.kind!=="program","NC連結の入れ子は不可");
  const virtual=Object.create(m);virtual.position=position;
  const p=prepareNC(virtual,op);qrChecks.push(...(p.qrChecks??[]));segments.push(...p.segments);path.push(...p.path);nominal.push(...p.nominal);paths.push(...(p.paths??[p.path]));nominalPaths.push(...(p.nominalPaths??[p.nominal]));depths.push(...p.depths);duration+=p.duration;length+=p.length;
  position=p.segments.at(-1).to.slice(0,3);
  check(segments.length<=30000&&duration<=72000,"NC連結点数・時間上限");
 }
 return {kind:"program",segments,path,nominal,paths,nominalPaths,depths,duration,length,qrChecks,diameter:m.diameter,origin:datumTarget(m,[0,0,0])};
}
export function verifyQRStock(m,o){
 check(!m.precision&&!m.empty&&m.workDatum?.topMeasured,"QR検証には格子素材とG54が必要");
 return verifyMachinedQR(o,xyz=>{const p=datumTarget(m,xyz),q=compoundTablePoint(p,m.stockSize,physicalBAngle(m),m.cAngle*rad),g=m.grid,ijk=q.map(v=>g.cell(v));if(ijk.some(v=>v<0||v>=g.n))return false;const row=m.columns[g.idx(ijk[0],ijk[1])];return !!row?.some((v,i)=>i%2===0&&ijk[2]>=v&&ijk[2]<row[i+1]);});
}
export function beginNC(m,o){
 const plan=prepareNC(m,o),id=m.individualId,tool=m.tool,diam=m.diameter,datum=m.workDatum;let expectedB=m.bAngle,expectedC=m.cAngle;
 check(m.startSpindle("mill"),"主軸起動不可");
 const a={kind:"nc",elapsed:0,duration:plan.duration,index:0,segmentTime:0,plan,advance(dt){
  try{
   check(m.running&&m.clamped&&m.individualId===id&&Math.abs(m.bAngle-expectedB)<1e-6&&Math.abs(m.cAngle-expectedC)<1e-6&&m.tool===tool&&m.diameter===diam&&m.workDatum===datum,"加工条件変更または停止");
   let budget=Math.min(.1,dt),steps=0;
   while(budget>1e-10&&this.index<plan.segments.length&&steps++<12){
    const s=plan.segments[this.index],len=s.metric??dist(s.from,s.to),t=Math.min(budget,s.duration-this.segmentTime,s.duration/Math.max(1,len));
    const next=Math.min(s.duration,this.segmentTime+t),p=s.from.map((v,i)=>v+(s.to[i]-v)*next/s.duration);
    const delta={x:p[0]-m.position[0],y:p[1]-m.position[1],z:p[2]-m.position[2]};if(p.length===5){delta.b=p[3]-m.bAngle;delta.c=((p[4]-m.cAngle+180)%360+360)%360-180;}m.ncAdvancing=true;let ok;const running=m.running;try{if(s.kind==="rapid"||s.kind==="retract")m.running=false;ok=m.moveFiveAxes(delta);}finally{m.running=running;m.ncAdvancing=false;}expectedB=m.bAngle;expectedC=m.cAngle;
    check(ok,"NC送り不可");this.segmentTime=next;this.elapsed+=t;budget-=t;
    if(next>=s.duration-1e-9){this.index++;this.segmentTime=0;}
   }
   if(this.index===plan.segments.length){m.automation=null;m.stop();const qrResults=(plan.qrChecks??[]).map(o=>{try{return verifyQRStock(m,o);}catch(e){return {ok:false,error:e.message};}});const msg=qrResults.length?" / QR格子検証 "+qrResults.filter(q=>q.ok).length+"/"+qrResults.length+"件一致":"";m.ncResult={ok:true,message:"NC加工完了"+msg,plan,qrResults};return {kind:"nc",...m.ncResult};}
   return null;
  }catch(e){m.automation=null;m.stop();m.ncResult={ok:false,message:e.message,plan};return {kind:"nc",...m.ncResult};}
 }};
 m.ncResult=null;m.automation=a;return plan;
}
export function stopNC(m){if(m.automation?.kind!=="nc")return false;const plan=m.automation.plan;m.automation=null;m.stop();m.ncResult={ok:false,message:"NC停止：現在位置で停止。手動退避してください",plan};return true;}
