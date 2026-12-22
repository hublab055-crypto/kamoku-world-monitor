import {initChain,chainSwap,reverseStockRows,GRIPPER} from "./workshop-cell.mjs?v=20261222-walk-clearance";
import {spindleExchangePlan,exchangeSample} from "./spindle-work-exchange.mjs";
import {radialContact,recordRunout,runoutSummary} from "./machining-runout.mjs";
import {normalizeCustomTool} from "./machining-custom-tool.mjs";
import {threadSpec,recordCenteredTap,threadFitsStock} from "./workshop-threads.mjs?v=20261205-fasteners";
import {encodeStock,newWorkpieceId,decodeStock} from "./workshop-parts.mjs?v=20261205-fasteners";
import {MicronStock} from "./micron-machining.mjs?v=20261201-micron";
import {packCadMesh,MAX_CAD_FACES} from "./cad-mesh-geometry.mjs";
// Uniform or locally refined rectilinear grid; solid interior represented by vertical half-open runs.
// No dense N^3 allocation. CAD coordinates in mm, X lathe axis, Z up.
export const MACHINES=Object.freeze({lathe:{x:3.05,z:-2.95,width:1.45,depth:1.35},mill:{x:3.05,z:-1.3,width:1.45,depth:1.35}});
export const TURN_TOOLS=Object.freeze(["turn","chamfer","fillet","sphere"]);
export const LIVE_TOOLS=Object.freeze(["live-mill","live-face","live-drill"]);
export const TOOL_NAMES=Object.freeze({turn:"外径バイト",chamfer:"面取りバイト",fillet:"Rフィレットバイト",sphere:"球面バイト",bore:"中ぐりバイト",probe:"デジタルタッチプローブ",mill:"エンドミル",face:"正面フライス",drill:"ドリル",tap:"タップ（近似）","live-mill":"複合・エンドミル","live-face":"複合・正面フライス","live-drill":"複合・垂直ドリル"});
export const toolsFor=kind=>kind==="lathe"?[...TURN_TOOLS,"drill","tap",...LIVE_TOOLS]:["mill","face","drill","tap"];
export const isTurning=tool=>TURN_TOOLS.includes(tool)||tool==="bore";
export const isLive=tool=>LIVE_TOOLS.includes(tool);
export const normalizeC=deg=>((deg%360)+360)%360;
export const COMPOUND_TRAVEL=Object.freeze([300,200,300]);
export const FIVE_AXIS_HOLDERS=Object.freeze([...TURN_TOOLS,...LIVE_TOOLS,"bore","probe"].map((tool,i)=>Object.freeze({id:"T"+String(i+1).padStart(2,"0"),tool,interface:"UE-K40",keyway:true,rotary:isLive(tool)})));
export const physicalBAngle=m=>(m?.bAngle??0)-(m?.fiveAxisMode?90:0);
export function machineAxisLimits(machine,axis){
 if(axis===3)return [0,360];if(axis===8)return [-90,90];if(axis===4)return [0,3000];
 const travel=machine?.kind==="lathe"&&axis>=5&&axis<=7?COMPOUND_TRAVEL[axis-5]:100;
 return [-travel,travel];
}
const positionAxisLimit=(machine,axis)=>machine.kind==="lathe"&&(isLive(machine.tool)||(!machine.toolPostAttached&&isTurning(machine.tool)))?COMPOUND_TRAVEL[axis]:100;
// Machine XYZ: B is right-handed about the table Y direction, through the rear of the C chuck.
// The existing stock-size-dependent chuck position is preserved at B=0.
export const compoundBPivotX=stockSize=>-(97.5+stockSize/2);
export function compoundStockPoint(p,stockSize,bDegrees=0,cRadians=0){
 const [x,y,z]=p,k=compoundBPivotX(stockSize),cb=Math.cos(bDegrees*Math.PI/180),sb=Math.sin(bDegrees*Math.PI/180),c=Math.cos(cRadians),s=Math.sin(cRadians),u=x-k,w=s*y+c*z;
 return [k+cb*u+sb*w,c*y-s*z,-sb*u+cb*w];
}
export function compoundTablePoint(p,stockSize,bDegrees=0,cRadians=0){
 const [x,y,z]=p,k=compoundBPivotX(stockSize),cb=Math.cos(bDegrees*Math.PI/180),sb=Math.sin(bDegrees*Math.PI/180),c=Math.cos(cRadians),s=Math.sin(cRadians),u=x-k,w=sb*u+cb*z;
 return [k+cb*u-sb*z,c*y+s*w,-s*y+c*w];
}
export function profileRadius(tool,radial,offset,radius){
 const d=Math.abs(offset),r=Math.max(.001,radius);
 if(tool==="chamfer")return radial+d;
 if(tool==="fillet")return radial+r-Math.sqrt(Math.max(0,r*r-d*d));
 if(tool==="sphere")return Math.max(0,radial-r+Math.sqrt(Math.max(0,r*r-d*d)));
 return radial;
}
export const PITCH=.5,N=240,SIZE=N*PITCH;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const STOCK_PITCHES=Object.freeze([.5,.1,.05,.025]);
export const STOCK_MODES=Object.freeze({"0.5":{pitch:.5},"0.1":{pitch:.1},"0.05":{pitch:.05},"0.025":{pitch:.025},"local-0.1":{pitch:.1,local:true},"local-0.05":{pitch:.05,local:true},"local-0.025":{pitch:.025,local:true,cells:480},"micron":{pitch:.001,analytic:true}});
export function stockGrid(mode=PITCH){
 const key=String(mode),spec=STOCK_MODES[key];if(!spec)throw Error("unsupported stock resolution");
 if(spec.analytic)return {...stockGrid(.5),mode:key,pitch:.001,analytic:true};
 const {pitch,local=false,cells=N}=spec,size=local?120:Math.round(N*pitch*100)/100,zone=cells*pitch;
 const edges=[],append=(start,step,count)=>{for(let i=0;i<count;i++)edges.push(Math.round((start+i*step)*1e9)/1e9);};
 if(local){const shell=key==="local-0.025"?2:0,outer=Math.round((size-zone-2*shell)/PITCH/2);if(shell)append(-size/2,pitch,Math.round(shell/pitch));append(-size/2+shell,PITCH,outer);append(-zone/2,pitch,cells);append(zone/2,PITCH,outer);if(shell)append(size/2-shell,pitch,Math.round(shell/pitch));}else append(-size/2,pitch,N);
 edges.push(size/2);const n=edges.length-1,centers=edges.slice(0,-1).map((v,i)=>(v+edges[i+1])/2);
 const lower=(arr,v)=>{let a=0,b=arr.length;while(a<b){const m=(a+b)>>1;if(arr[m]<v)a=m+1;else b=m;}return a;};
 return {mode:key,pitch,size,local,zone:local?zone:null,n,center:i=>centers[i],edge:i=>edges[i],width:i=>edges[i+1]-edges[i],cell:v=>v<edges[0]||v>=edges[n]?-1:lower(edges,v+1e-10)-1,low:v=>lower(centers,v-1e-8),high:v=>lower(centers,v+1e-8),idx:(x,y)=>x+n*y,rangePitch:(a,b)=>local&&(a< -zone/2-1e-8||b>zone/2+1e-8)?PITCH:pitch};
}
const EMPTY=Object.freeze([]);
function subtract(runs,a,b){
 if(a>=b)return runs;let result=null;
 for(let i=0;i<runs.length;i+=2){const l=runs[i],h=runs[i+1];if(l>=b||h<=a){if(result)result.push(l,h);continue;}
  if(!result)result=runs.slice(0,i);if(l<a)result.push(l,a);if(h>b)result.push(b,h);}
 return result??runs;
}
function difference(a,b){if(a===b||!a.length)return EMPTY;let out=a;for(let i=0;i<b.length&&out.length;i+=2)out=subtract(out,b[i],b[i+1]);return out;}
function length(a){let n=0;for(let i=0;i<a.length;i+=2)n+=a[i+1]-a[i];return n;}
function interval(lo,hi,slope,offset,min,max){
 if(Math.abs(slope)<1e-10)return offset>=min&&offset<=max?[lo,hi]:null;
 let a=(min-offset)/slope,b=(max-offset)/slope;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);return lo<=hi?[lo,hi]:null;
}
export class ManualMachine{
 constructor(kind,pitch=PITCH){if(!MACHINES[kind])throw Error("machine");this.kind=kind;this.columns=[];this.clamped=false;this.running=false;this.tool=kind==="lathe"?"turn":"mill";this.position=this.kind==="lathe"?[0,-65,0]:[0,0,65];this.angle=0;this.diameter=20;this.profileSize=5;this.rpm=180;this.cAngle=0;this.bAngle=0;this.toolPostAttached=true;this.visualStockPhase=0;this.pitch=10;this.feed=5;this.revision=0;this.cutSequence=0;this.grid=stockGrid(pitch);this.load();}
 load(mode=this.grid.mode){if(this.running||this.inspectionGrip||this.waxHotplate||this.waxBond||!Object.hasOwn(STOCK_MODES,String(mode)))return false;this.individualId=newWorkpieceId();this.empty=false;this.threadedHole=null;this.workpieceName="";this.bAngle=0;this.cAngle=0;this.visualStockPhase=0;this.grid=stockGrid(mode);if(isLive(this.tool))this.position=[0,0,this.grid.size/2+5];this.precision=this.grid.analytic?new MicronStock(this.kind):null;this.vrFeed=10;this.feedRemainder=[0,0,0];if(this.precision){this.tool=this.kind==="lathe"?"turn":"mill";this.angle=0;this.rpm=180;}const {size:SIZE,n:N,center,low,high,idx,width}=this.grid,FULL=Object.freeze([0,N]);this.columns=this.precision?[]:new Array(N*N);this.volumeCells=0;this.volumeMM=0;if(!this.precision)for(let y=0;y<N;y++){const r=Math.sqrt(Math.max(0,(SIZE/2)**2-center(y)**2));const row=this.kind==="mill"?FULL:[low(-r),high(r)];for(let x=0;x<N;x++){this.columns[idx(x,y)]=row;this.volumeCells+=length(row);this.volumeMM+=width(x)*width(y)*this.runLength(row);}}
  this.initialVolumeCells=this.volumeCells;this.initialVolume=this.volume();this.clamped=false;this.cutEvent=null;this.inspectionGrip=null;this.latheTool=this.kind==="lathe"&&!isLive(this.tool)?this.tool:"turn";this.millTool=isLive(this.tool)?this.tool:"live-mill";this.lathePosition=[0,-(SIZE/2+5),0];this.millPosition=[0,0,SIZE/2+5];this.position=this.kind==="lathe"&&!isLive(this.tool)?this.lathePosition:this.millPosition;this.revision++;return true;}
 clampStock(){if(this.running||this.inspectionGrip||this.empty||this.waxBond||this.waxHotplate)return false;this.clamped=!this.clamped;return true;}
 // Ideal flat fixture: the grid bottom is the fixture datum; wax is not part of the cut/exported stock.
 waxContactArea(){if(this.kind!=="mill"||this.precision||this.empty)return 0;const {n,idx,width}=this.grid;let area=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=this.columns[idx(x,y)];if(r?.length&&r[0]===0)area+=width(x)*width(y);}return area;}
 canBondWax(){return this.kind==="mill"&&!this.waxHotplate&&!this.precision&&!this.running&&!this.clamped&&!this.waxBond&&!this.inspectionGrip&&!this.empty&&this.count()>0;}
 bondWax(){if(!this.canBondWax())return false;const area=this.waxContactArea();if(!(area>0))return false;this.waxBond={individualId:this.individualId,area};this.clamped=true;return true;}
 releaseWax(){if(!this.waxBond||this.waxHotplate||this.running||this.inspectionGrip)return false;this.waxBond=null;this.clamped=false;return true;}
 canStartSpindle(which){if(this.waxHotplate||this.running||!this.clamped||!this.count()||this.inspectionGrip)return false;if(this.kind!=="lathe")return which==="mill";if(which==="mill")return !this.precision;if(which!=="lathe")return false;return isLive(this.tool)||!isTurning(this.tool)||this.rpm>0;}
 startSpindle(which){if(!this.canStartSpindle(which))return false;if(this.kind==="lathe"){const target=which==="mill"?this.millTool:this.latheTool;if(this.tool!==target&&!this.setTool(target))return false;}return this.start();}
 canStopSpindle(which){return this.running&&(which===(this.kind==="mill"||isLive(this.tool)?"mill":"lathe"));}
 stopSpindle(which){if(!this.canStopSpindle(which))return false;this.stop();return true;}
 start(){if(this.kind==="lathe"&&((this.bAngle!==0&&!isLive(this.tool))||(!this.toolPostAttached&&!isTurning(this.tool)&&!isLive(this.tool))))return false;if(this.waxHotplate||this.running||!this.clamped||!this.count()||this.kind==="lathe"&&(isTurning(this.tool)?this.rpm<=0:isLive(this.tool)&&this.rpm!==0)||this.precision&&(this.angle!==0||this.tool!==(this.kind==="lathe"?"turn":"mill")))return false;this.running=true;return true;}
 stop(){if(this.kind==="lathe"&&isTurning(this.tool)&&this.running)this.cAngle=normalizeC((this.visualStockPhase??0)*180/Math.PI);this.running=false;}
 setRPM(value){if(this.kind!=="lathe"||!Number.isFinite(value)||value<0||value>3000||!isTurning(this.tool)&&value!==0)return false;if(value===0&&isTurning(this.tool))this.stop();this.rpm=value;return true;}
 setCAngle(value){if(this.kind!=="lathe"||this.running||this.rpm!==0||(!isLive(this.tool)&&!isTurning(this.tool))||!Number.isFinite(value))return false;this.cAngle=normalizeC(value);this.visualStockPhase=this.cAngle*Math.PI/180;return true;}
 setBAngle(value){if(this.kind!=="lathe"||this.running||this.rpm!==0||this.precision||this.inspectionGrip||!Number.isFinite(value))return false;this.bAngle=clamp(value,-90,90);return true;}
 setToolPostAttached(attached){if(this.kind!=="lathe"||this.running||this.inspectionGrip)return false;this.toolPostAttached=!!attached;return true;}
 setProfileSize(value){if(this.running||!Number.isFinite(value)||value<.05||value>40)return false;this.profileSize=value;return true;}
 count(){if(this.empty)return 0;return this.precision?this.precision.count:this.volumeCells;}
 runLength(runs){let v=0;for(let i=0;i<runs.length;i+=2)v+=this.grid.edge(runs[i+1])-this.grid.edge(runs[i]);return v;}
 volume(){if(this.empty)return 0;if(this.precision)return this.precision.volume();return this.grid.local?Math.max(0,this.volumeMM):this.volumeCells*this.grid.pitch**3;}
 // Exact nested-grid conversion: old material is neither added nor removed.
 // Only subsequent cuts can improve the pre-existing stair-step boundary.
 refineFinishGrid(){
  if(this.waxHotplate||this.empty||this.running||this.cRunning||this.automation||this.pendingHolder||this.inspectionGrip||this.precision)throw Error("停止・格子素材を確認");
  if(this.grid.mode==="local-0.025")return true;
  const old=this.grid,g=stockGrid("local-0.025");
  if(old.size!==g.size)throw Error("120mm素材のみ細分化できます");
  const boundaries=new Map(Array.from({length:g.n+1},(_,i)=>[Math.round(g.edge(i)*1e9),i]));
  const map=Array.from({length:old.n+1},(_,i)=>boundaries.get(Math.round(old.edge(i)*1e9)));
  if(map.some(v=>v===undefined))throw Error("既存の精度を失うため細分化できません");
  const index=Array.from({length:g.n},(_,i)=>old.cell(g.center(i))),cols=new Array(g.n*g.n),memo=new Map();
  let count=0,vol=0;
  for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++){
   const row=this.columns[old.idx(index[x],index[y])];let r=memo.get(row);
   if(!r){r=row.map(v=>map[v]);memo.set(row,r);}
   cols[g.idx(x,y)]=r;count+=length(r);let h=0;for(let i=0;i<r.length;i+=2)h+=g.edge(r[i+1])-g.edge(r[i]);vol+=g.width(x)*g.width(y)*h;
  }
  this.grid=g;this.columns=cols;this.volumeCells=count;this.volumeMM=vol;this.initialVolumeCells=count;this.revision++;this.preview=null;this.gauge=null;return true;
 }
 get stockMode(){return this.grid.mode;}
 get resolutionLabel(){if(this.precision)return this.precision.label;if(this.grid.mode==="local-0.025")return "0.025 mm（中央12 mm・外周2 mm帯／他0.5 mm）";return this.grid.local?String(this.grid.pitch)+" mm（中央 "+this.grid.zone+" mm／外側 0.5 mm）":String(this.grid.pitch)+" mm";}
 get resolution(){return this.grid.pitch;}
 get stockSize(){return this.grid.size;}
 measureAt(){if(this.empty)return null;if(this.precision)return this.precision.measureAt(this.position);const {n:N,idx,cell,edge}=this.grid;const [x,y]=this.position,ix=cell(x),iy=cell(y);if(ix<0||ix>=N)return null;
  if(this.kind==="mill"){if(iy<0||iy>=N)return null;const r=this.columns[idx(ix,iy)];return {thickness:this.runLength(r),top:r.length?edge(r[r.length-1]):null};}
  let lo=N,hi=0;for(let j=0;j<N;j++){const r=this.columns[idx(ix,j)];if(r.length){lo=Math.min(lo,j);hi=Math.max(hi,j+1);}}return {diameter:hi>lo?edge(hi)-edge(lo):0};
 }
 setTool(tool){if(this.running||this.precision&&tool!==(this.kind==="lathe"?"turn":"mill")||!toolsFor(this.kind).includes(tool))return false;const wasLive=isLive(this.tool),live=isLive(tool);if(this.kind==="lathe"&&this.tool!==tool){if(live){this.rpm=0;this.angle=0;}else if(isTurning(tool)&&!isTurning(this.tool)){this.rpm=180;this.angle=0;}else if(!isTurning(tool)){this.rpm=0;this.cAngle=0;this.visualStockPhase=0;}if(live!==wasLive){if(wasLive)this.millPosition=[...this.position];else this.lathePosition=[...this.position];this.position=[...(live?this.millPosition:this.lathePosition)];this.feedRemainder=[0,0,0];}}this.tool=tool;if(this.kind==="lathe"){if(live)this.millTool=tool;else this.latheTool=tool;}return true;}
 setAngle(deg){if(this.running||(this.precision||isLive(this.tool))&&deg!==0||!Number.isFinite(deg))return false;this.angle=clamp(deg,-90,90);return true;}
 remove(x,y,a,b){const {center,idx,width}=this.grid;const i=idx(x,y),before=this.columns[i],after=subtract(before,a,b);if(before===after)return 0;const n=length(before)-length(after);this.columns[i]=after;this.volumeCells-=n;if(this.grid.local)this.volumeMM-=(this.runLength(before)-this.runLength(after))*width(x)*width(y);if(n){for(let j=0;j<before.length;j+=2){const l=Math.max(a,before[j]),h=Math.min(b,before[j+1]);if(l<h){this.lastCutPoint=[center(x),center(y),center(Math.floor((l+h-1)/2))];break;}}}return n;}
 // A zero cut is a near-tangent touch of the remaining stock, not free-space travel.
 contactAt(q){
  if(this.kind==="lathe"&&this.bAngle!==0)return null;
  const tol=this.grid.pitch*.76+1e-8,[x,y,z]=q;
  if(this.kind==="lathe"&&!isLive(this.tool)){
   if(!isTurning(this.tool))return null;
   const ix=this.grid.cell(x);if(ix<0)return null;
   let radius=0;if(this.precision){const m=this.precision.measureAt(q);radius=(m?.diameter??0)/2;}
   else{const {n,idx,edge}=this.grid;for(let j=0;j<n;j++){const r=this.columns[idx(ix,j)];if(r?.length)radius=Math.max(radius,Math.abs(edge(j)),Math.abs(edge(j+1)));}}
   const gap=Math.hypot(y,z)-radius;return radius>0&&Math.abs(gap)<=tol?{point:[x,y,z],gap}:null;
  }
  if(Math.abs(this.angle)>1e-8)return null;
  if(this.precision){const top=this.precision.measureAt(q)?.top,gap=z-top;return top!=null&&Math.abs(gap)<=tol?{point:[x,y,top],gap}:null;}
  const {n,idx,cell,edge,center,low,high}=this.grid;
  if(isLive(this.tool)){
   const a=this.cAngle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=[x,y*c+z*s,-y*s+z*c],ix=cell(p[0]),iy=cell(p[1]);
   if(ix<0||iy<0)return null;const r=this.columns[idx(ix,iy)]??[];
   for(let i=0;i<r.length;i++)if(Math.abs(p[2]-edge(r[i]))<=tol)return {point:[p[0],p[1],edge(r[i])],gap:null};
   // At a 90-degree index the tangent may be on a Y-facing wall.
   for(const j of [iy-1,iy+1])if(j>=0&&j<n&&Math.abs(p[1]-edge(Math.max(j,iy)))<=tol){const k=cell(p[2]);if(k>=0&&r.some((v,i)=>i%2===0&&v<=k&&r[i+1]>k)&&!(this.columns[idx(ix,j)]??[]).some((v,i,a)=>i%2===0&&v<=k&&a[i+1]>k))return {point:p,gap:null};}
   return null;
  }
  const rad=this.diameter/2;let best=null;for(let iy=low(y-rad);iy<high(y+rad);iy++)for(let ix=low(x-rad);ix<high(x+rad);ix++){if((center(ix)-x)**2+(center(iy)-y)**2>rad**2)continue;const r=this.columns[idx(ix,iy)];if(!r?.length)continue;const top=edge(r[r.length-1]),gap=z-top;if(Math.abs(gap)<=tol&&(!best||Math.abs(gap)<Math.abs(best.gap)))best={point:[center(ix),center(iy),top],gap};}return best;
 }
 move(axis,delta){const {pitch:PITCH}=this.grid;if(this.waxHotplate||this.inspectionGrip||!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(delta)||Math.abs(delta)>Math.max(240,2*positionAxisLimit(this,axis)))return false;const a=[...this.position],b=[...a],limit=positionAxisLimit(this,axis);const raw=clamp(a[axis]+delta+(this.precision?this.feedRemainder[axis]:0),-limit,limit);b[axis]=this.precision?Math.round(raw*1000)/1000:raw;if(this.precision)this.feedRemainder[axis]=raw-b[axis];if(a[axis]===b[axis])return true;
  if(this.running&&this.clamped){const before=this.volume();let changed=0;const metricTap=this.kind==="mill"&&this.tool==="tap"&&Math.abs(this.angle)<1e-8?threadSpec(this.diameter):null;if(metricTap)this.pitch=metricTap.pitch;const touch=this.contactAt(b),tangent=touch&&touch.gap!==null&&touch.gap>=-1e-8&&(this.tool==="turn"&&axis!==0&&Math.hypot(...a.slice(1))>=Math.hypot(...b.slice(1))||this.kind==="mill"&&axis===2&&a[2]>=b[2]&&Math.abs(touch.gap)<1e-8&&(Math.abs(b[2]-this.stockSize/2)<1e-8||a[2]-b[2]>this.grid.pitch+1e-8));if(tangent){}else if(this.precision){changed=this.precision.sweep(a,b,axis,this.diameter);if(changed)this.lastCutPoint=[...b];}else if(isLive(this.tool)){changed=this.cutLiveSweep(a,b);}else if(isTurning(this.tool)&&this.tool!=="turn"){changed=this.cutProfileSweep(a,b);}else if(PITCH<.5&&(this.tool==="turn"||this.kind==="mill"&&this.tool!=="tap"&&Math.abs(this.angle)<1e-10)){changed=this.cutSweep(a,b,axis);}else{const steps=Math.max(1,Math.ceil(Math.abs(b[axis]-a[axis])/(PITCH/2)));for(let s=1;s<=steps;s++){const q=a.map((v,i)=>v+(b[i]-v)*s/steps);changed+=this.cut(q);}}if(changed){if(!metricTap||!recordCenteredTap(this,a,b,axis))this.threadedHole=null;this.revision++;this.cutEvent={id:++this.cutSequence,point:[...this.lastCutPoint],removed:Math.max(0,before-this.volume()),zeroCut:false};}else if(touch){this.cutEvent={id:++this.cutSequence,point:touch.point,removed:0,zeroCut:true};}else this.cutEvent=null;}
  this.position=b;if(this.kind==="lathe"&&!isLive(this.tool))this.lathePosition=[...b];else this.millPosition=[...b];return true;
 }
 // Form tools use a radial envelope at each axial sample. Width is limited by cutter size.
 cutProfileSweep(a,b){
  const {n:N,center,low,high}=this.grid,r=Math.min(this.profileSize,this.diameter/2);
  const xmin=Math.min(a[0],b[0]),xmax=Math.max(a[0],b[0]);
  const radial=Math.hypot(clamp(0,Math.min(a[1],b[1]),Math.max(a[1],b[1])),clamp(0,Math.min(a[2],b[2]),Math.max(a[2],b[2])));
  let n=0;for(let x=low(xmin-r);x<high(xmax+r);x++){const X=center(x),near=Math.abs(X-clamp(X,xmin,xmax)),far=Math.min(r,Math.max(Math.abs(X-xmin),Math.abs(X-xmax))),d=this.tool==="sphere"?far:near;
   const target=profileRadius(this.tool,radial,d,this.profileSize),target2=target*target,[oy,oz]=this.stockOffset??[0,0];
   for(let y=0;y<N;y++){const z2=target2-(center(y)+oy)**2;if(z2<=0)n+=this.remove(x,y,0,N);else{const z=Math.sqrt(z2);n+=this.remove(x,y,0,low(-z-oz));n+=this.remove(x,y,high(z-oz),N);}}
  }return n;
 }
 // A vertical cutter sweeps in the table frame; stock remains in chuck-local coordinates.
 // C is locked during feed. Transform the cutter inequalities back into stock Y/Z.
 cutLiveSweep(a,b){
  if(this.fiveAxisMode||this.bAngle!==0)return this.cutTiltedLiveSweep(a,b);
  const {n:N,center,low,high,pitch}=this.grid,r=this.diameter/2,depth=this.tool==="live-face"?3:this.tool==="live-drill"?60:25;
  const phi=this.cAngle*Math.PI/180,c=Math.cos(phi),s=Math.sin(phi),xmin=Math.min(a[0],b[0]),xmax=Math.max(a[0],b[0]),ymin=Math.min(a[1],b[1]),ymax=Math.max(a[1],b[1]),zmin=Math.min(a[2],b[2])-pitch/2,zmax=Math.max(a[2],b[2])+depth;
  let n=0;for(let x=low(xmin-r);x<high(xmax+r);x++){const X=center(x),dx=X-clamp(X,xmin,xmax),rr=Math.sqrt(Math.max(0,r*r-dx*dx));
   for(let y=0;y<N;y++){const Y=center(y);let span=interval(-Infinity,Infinity,-s,Y*c,ymin-rr,ymax+rr);if(!span)continue;span=interval(...span,c,Y*s,zmin,zmax);if(span)n+=this.remove(x,y,low(span[0]),high(span[1]));}
  }return n;
 }
 // Tilted indexed work: B around CAD Y after C around CAD X.
 cutTiltedLiveSweep(a,b,band=null){
  if(!band&&this.customTool&&this.tool==="live-mill"){
   let removed=0;
   for(const part of this.customTool.bands)removed+=this.cutTiltedLiveSweep(a,b,part);
   return removed;
  }
  const {n:N,center,low,high,pitch}=this.grid,r=(band?.diameter??this.diameter)/2,depth=band?.end??(this.tool==="live-face"?3:this.tool==="live-drill"?60:25);
  const C=this.cAngle*Math.PI/180,B=physicalBAngle(this)*Math.PI/180,c=Math.cos(C),s=Math.sin(C),cb=Math.cos(B),sb=Math.sin(B);
  const pivot=compoundBPivotX(this.stockSize),vx=sb*c,vy=-s,vz=cb*c,zlo=Math.min(a[2],b[2])+(band?band.start: -pitch/2),zhi=Math.max(a[2],b[2])+depth;
  let n=0;const corners=[];for(const X of [Math.min(a[0],b[0])-r,Math.max(a[0],b[0])+r])for(const Y of [Math.min(a[1],b[1])-r,Math.max(a[1],b[1])+r])for(const Z of [zlo,zhi])corners.push(compoundTablePoint([X,Y,Z],this.stockSize,physicalBAngle(this),C));const x0=low(Math.min(...corners.map(q=>q[0]))),x1=high(Math.max(...corners.map(q=>q[0]))),y0=low(Math.min(...corners.map(q=>q[1]))),y1=high(Math.max(...corners.map(q=>q[1])));
  for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++){
   const X=center(x),Y=center(y),ox=pivot+cb*(X-pivot)+sb*s*Y,oy=c*Y,oz=-sb*(X-pivot)+cb*s*Y;
   const zspan=interval(-Infinity,Infinity,vz,oz,zlo,zhi);if(!zspan)continue;
   const spans=[];
   for(const q of [a,b]){
    const dx=ox-q[0],dy=oy-q[1],A=vx*vx+vy*vy,D=2*(dx*vx+dy*vy),E=dx*dx+dy*dy-r*r;
    if(A<1e-14){if(E<=0)spans.push(zspan);continue;}
    const disc=D*D-4*A*E;if(disc<0)continue;
    const root=Math.sqrt(disc),lo=Math.max(zspan[0],(-D-root)/(2*A)),hi=Math.min(zspan[1],(-D+root)/(2*A));if(lo<=hi)spans.push([lo,hi]);
   }
   if(a[0]!==b[0]){let t=interval(...zspan,vx,ox,Math.min(a[0],b[0]),Math.max(a[0],b[0]));if(t)t=interval(...t,vy,oy,a[1]-r,a[1]+r);if(t)spans.push(t);}
   else if(a[1]!==b[1]){let t=interval(...zspan,vy,oy,Math.min(a[1],b[1]),Math.max(a[1],b[1]));if(t)t=interval(...t,vx,ox,a[0]-r,a[0]+r);if(t)spans.push(t);}
   for(const t of spans)n+=this.remove(x,y,low(t[0]),high(t[1]));
  }return n;
 }
 // Continuous swept volume for ordinary turning and vertical mill/drill feeds.
 cutSweep(a,b,axis){const {n:N,pitch,center,low,high}=this.grid,r=this.diameter/2;let n=0;
  if(this.tool==="turn"){const q=[...b];if(axis!==0)q[axis]=clamp(0,Math.min(a[axis],b[axis]),Math.max(a[axis],b[axis]));const target2=q[1]**2+q[2]**2,[oy,oz]=this.stockOffset??[0,0];for(let y=0;y<N;y++){const z2=target2-(center(y)+oy)**2,l=z2>0?low(-Math.sqrt(z2)-oz):N,h=z2>0?high(Math.sqrt(z2)-oz):N;for(let x=low(Math.min(a[0],b[0])-r);x<high(Math.max(a[0],b[0])+r);x++){n+=this.remove(x,y,0,l);n+=this.remove(x,y,h,N);}}return n;}
  const depth=this.tool==="face"?3:this.tool==="mill"?25:60,tip=pitch/2,l=low(Math.min(a[2],b[2])-tip),h=high(Math.max(a[2],b[2])+depth);if(l>=h)return 0;
  for(let y=low(Math.min(a[1],b[1])-r);y<high(Math.max(a[1],b[1])+r);y++){const Y=center(y),dy=Y-clamp(Y,Math.min(a[1],b[1]),Math.max(a[1],b[1]));for(let x=low(Math.min(a[0],b[0])-r);x<high(Math.max(a[0],b[0])+r);x++){const X=center(x),dx=X-clamp(X,Math.min(a[0],b[0]),Math.max(a[0],b[0]));if(dx*dx+dy*dy<=r*r+1e-10)n+=this.remove(x,y,l,h);}}return n;
 }
 cut(q){if(isLive(this.tool))return this.cutLiveSweep(q,q);if(isTurning(this.tool)&&this.tool!=="turn")return this.cutProfileSweep(q,q);const {n:N,idx,pitch:PITCH,center,low,high}=this.grid;let n=0;const a=this.angle*Math.PI/180,dx=this.kind==="lathe"?-Math.cos(a):Math.sin(a),dz=this.kind==="lathe"?Math.sin(a):-Math.cos(a),r=this.diameter/2;
  if(this.tool==="turn"){
   const target=Math.hypot(q[1],q[2]),target2=target*target;
   for(let x=low(q[0]-r);x<high(q[0]+r);x++)for(let y=0;y<N;y++){const z2=target2-center(y)**2;
    if(z2<=0)n+=this.remove(x,y,0,N);else{const z=Math.sqrt(z2);n+=this.remove(x,y,0,low(-z));n+=this.remove(x,y,high(z),N);}}
   return n;
  }
  const depth=this.tool==="face"?3:this.tool==="mill"?25:60,tip=PITCH/2;
  const x0=q[0]-depth*dx,x1=q[0]+tip*dx,rx=r*Math.abs(dz);
  for(let y=low(q[1]-r);y<high(q[1]+r);y++){
   const Y=center(y)-q[1],rr=Math.sqrt(Math.max(0,r*r-Y*Y));
   for(let x=low(Math.min(x0,x1)-rx);x<high(Math.max(x0,x1)+rx);x++){
    const X=center(x)-q[0];
    let span=interval(-Infinity,Infinity,dz,X*dx,-depth,tip);if(!span)continue;
    span=interval(...span,dx,-X*dz,-rr,rr);if(!span)continue;
    const l=low(q[2]+span[0]),h=high(q[2]+span[1]);if(l>=h)continue;
    const stock=this.columns[idx(x,y)];if(!stock.length||!stock.some((v,i)=>i%2===0&&v<h&&stock[i+1]>l))continue;
    if(this.tool!=="tap"){n+=this.remove(x,y,l,h);continue;}
    // Approximate a helical relief in the outer 1 mm; not a standard thread profile.
    let core=null;const metric=this.kind==="mill"&&Math.abs(this.angle)<1e-8?threadSpec(this.diameter):null,inner=metric?metric.minor/2:Math.max(0,r-1);if(Math.abs(Y)<=inner){const ri=Math.sqrt(inner*inner-Y*Y);core=interval(...span,dx,-X*dz,-ri,ri);}
    if(core)n+=this.remove(x,y,low(q[2]+core[0]),high(q[2]+core[1]));
    const remaining=this.columns[idx(x,y)];for(let i=0;i<remaining.length;i+=2){const first=Math.max(l,remaining[i]),last=Math.min(h,remaining[i+1]);let start=-1;for(let z=first;z<last;z++){const Z=center(z)-q[2],rad=Math.hypot(Y,Z*dx-X*dz),axial=X*dx+Z*dz,theta=Math.atan2(Y,Z*dx-X*dz);
     const phase=((((center(x)*dx+center(z)*dz)/this.pitch)-theta/(2*Math.PI))%1+1)%1;
     const hit=rad<=Math.max(0,r-1)||phase<.45;
     if(hit&&start<0)start=z;if(!hit&&start>=0){n+=this.remove(x,y,start,z);start=-1;}
    }if(start>=0)n+=this.remove(x,y,start,last);}
   }
  }return n;
 }
 // Merge equal adjacent surface runs into rectangles, preserving the selected grid outline.
 faces(){if(this.empty)return [];if(this.precision)return this.precision.faces();const {n:N,idx,edge:grid}=this.grid;const faces=[];
  const emit=(k,sign,plane,u0,u1,v0,v1)=>{if(faces.length>=MAX_CAD_FACES)throw Error("加工面が複雑すぎます（10000面上限）。形状は保持されています。");const u=(k+1)%3,v=(k+2)%3;let corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];if(sign<0)corners.reverse();faces.push({vertices:corners.map(([s,t])=>{const p=[];p[k]=grid(plane);p[u]=grid(s);p[v]=grid(t);return p;})});};
  const get=(x,y)=>x>=0&&y>=0&&x<N&&y<N?this.columns[idx(x,y)]:EMPTY;
  // X/Y side walls: column differences give exposed Z runs. Merge identical
  // intervals on neighboring rows, so a planar wall need not contain tiny quads.
  for(let k=0;k<2;k++)for(const sign of [-1,1])for(let i=0;i<N;i++){
   let open=new Map();for(let j=0;j<=N;j++){
    const r=j===N?EMPTY:k===0?difference(get(i,j),get(i+sign,j)):difference(get(j,i),get(j,i+sign));if(!r.length&&!open.size)continue;const next=new Map();
    for(let t=0;t<r.length;t+=2){const key=r[t]+":"+r[t+1];next.set(key,open.get(key)??{j,z0:r[t],z1:r[t+1]});}
    for(const [key,a] of open)if(!next.has(key)){const plane=i+(sign>0?1:0);if(k===0)emit(k,sign,plane,a.j,j,a.z0,a.z1);else emit(k,sign,plane,a.z0,a.z1,a.j,j);}
    open=next;
   }
  }
  // Z-facing surfaces: group run ends by plane; compress X runs and merge Y rows.
  const planes=new Map();
  for(let y=0;y<N;y++)for(let x=0;x<N;){const a=get(x,y);let end=x+1;while(end<N&&get(end,y)===a)end++;for(let i=0;i<a.length;i++){const sign=i%2?1:-1,key=2*a[i]+(sign>0?1:0);let rows=planes.get(key);if(!rows){rows=new Map();planes.set(key,rows);}let spans=rows.get(y);if(!spans){spans=[];rows.set(y,spans);}if(spans.length&&spans[spans.length-1]===x)spans[spans.length-1]=end;else spans.push(x,end);}x=end;}
  for(const [key,rows] of planes){const sign=key%2?1:-1,plane=Math.floor(key/2);let open=new Map();for(let y=0;y<=N;y++){const r=rows.get(y)??EMPTY,next=new Map();for(let i=0;i<r.length;i+=2){const id=r[i]+":"+r[i+1];next.set(id,open.get(id)??{x0:r[i],x1:r[i+1],y});}for(const [id,a] of open)if(!next.has(id))emit(2,sign,plane,a.x0,a.x1,a.y,y);open=next;}}
  return faces;
 }
 previewPart(){const faces=this.faces(),m=packCadMesh(faces),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const f of faces)for(const v of f.vertices)for(let i=0;i<3;i++){min[i]=Math.min(min[i],v[i]);max[i]=Math.max(max[i],v[i]);}return {cadMesh:m.mesh,width:m.width,height:m.height,depth:m.depth,min,max,color:[.66,.70,.75]};}
 exportStock(){if(this.waxHotplate||this.running||this.clamped||this.empty)throw Error("停止・固定解除してください");return encodeStock(this);}
 clearStock(){if(this.waxHotplate||this.running||this.clamped||this.inspectionGrip)return false;this.individualId=null;this.empty=true;this.threadedHole=null;this.workpieceName="";this.precision=null;this.columns=[];this.volumeCells=0;this.volumeMM=0;this.preview=null;this.gauge=null;this.cutEvent=null;this.revision++;return true;}
 mountStock(data){if(this.running||this.clamped||this.inspectionGrip||!this.empty)return {ok:false,message:"移載先のワークを取り外してください"};try{const g=stockGrid(data.mode),state=decodeStock(data,g,this.kind);this.load(data.mode);if(this.precision){if(state.segments)this.precision.segments=state.segments;if(state.top)this.precision.top=state.top;}else{this.columns=state.columns;this.volumeCells=0;this.volumeMM=0;for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++){const row=this.columns[g.idx(x,y)];this.volumeCells+=length(row);this.volumeMM+=g.width(x)*g.width(y)*this.runLength(row);}}this.individualId=data.individualId||this.individualId;this.initialVolume=data.initialVolume;this.threadedHole=this.kind==="mill"&&data.kind==="mill"&&threadFitsStock(data.threadedHole,g,this.columns)?{...data.threadedHole}:null;this.revision++;return {ok:true};}catch(e){return {ok:false,message:e.message};}}
 part(){const q=this.previewPart(),m={mesh:q.cadMesh,width:q.width,height:q.height,depth:q.depth};return {shape:"cube",cadMesh:m.mesh,width:m.width,height:m.height,depth:m.depth,x:0,z:0,offsetY:0,rotation:0,rx:0,ry:0,rz:0,color:[.66,.70,.75]};}
 store(world,name){if(this.waxHotplate||this.running||this.clamped||this.inspectionGrip||!this.count()||!name?.trim())return {ok:false,message:"停止・固定解除し、部品名を入力してください"};try{return world.storeCAD({name:name.trim(),parts:[this.part()]});}catch(e){return {ok:false,message:e.message};}}
}
export function nearMachine(interior,kind){const m=MACHINES[kind];return !!m&&!!interior&&!interior.seated&&(interior.deck===undefined||interior.deck==="lower")&&Math.hypot(interior.x-m.x,interior.z-m.z)<1.75&&interior.z>-4.6&&interior.z<4.3;}
// Production machine: one physical XYZ carriage, B=0 upward. Legacy ManualMachine remains available for archived/test fixtures.
export class FiveAxisMachine extends ManualMachine{
 constructor(mode=PITCH){super("lathe",mode);this.fiveAxisMode=true;this.chainRack=true;this.chain=initChain(FIVE_AXIS_HOLDERS.map(h=>h.tool),this.tool);this.manualGripper=false;this.toolPostAttached=false;this.pendingHolder=null;this.holder=FIVE_AXIS_HOLDERS[0];this.atcPhase="locked";this.automation=null;this.cRunning=false;this.cRPM=30;this.chuckMode="scroll3";this.chuckJaws=null;this.stockOffset=[0,0];this.runoutGauge=null;this.position=[compoundBPivotX(this.stockSize),-this.stockSize/2-5,280];this.millPosition=this.position;}
 load(mode=this.grid.mode){if(this.manualGripper||this.automation||this.cRunning||this.pendingHolder||this.runoutGauge||!super.load(mode))return false;if(this.fiveAxisMode){this.stockOffset=[0,0];this.chuckJaws=null;this.runoutGauge=null;if(this.precision)this.chuckMode="scroll3";else if(this.chuckMode==="independent4")this.centerChuckJaws();if(this.precision&&this.customTool){this.diameter=this.standardToolDiameter??20;this.customTool=null;}this.workDatum=null;this.position=[compoundBPivotX(this.stockSize),-this.stockSize/2-5,280];this.millPosition=this.position;this.pendingHolder=null;this.holder=FIVE_AXIS_HOLDERS.find(h=>h.tool===this.tool)??FIVE_AXIS_HOLDERS[0];if(this.chain&&!this.chain.pockets.includes(this.tool)&&this.chain.pockets.includes(GRIPPER)){}else this.chain=initChain(FIVE_AXIS_HOLDERS.map(h=>h.tool),this.tool);this.atcPhase="locked";}return true;}
 setCustomTool(definition){
  if(this.running||this.cRunning||this.automation||this.pendingHolder||this.inspectionGrip||this.precision||this.tool!=="live-mill"||this.position[2]<299.999)return false;
  if(definition===null){if(this.customTool)this.diameter=this.standardToolDiameter??20;this.customTool=null;return true;}
  const p=normalizeCustomTool(definition);
  if(!this.customTool)this.standardToolDiameter=this.diameter;
  this.customTool=p;this.diameter=p.diameter;return true;
 }
 setTool(tool){const holder=FIVE_AXIS_HOLDERS.find(h=>h.tool===tool);if(!holder||this.runoutGauge||this.automation||this.cRunning||this.running||this.inspectionGrip||this.precision&&tool!=="turn")return false;if(this.customTool&&tool!==this.tool){this.diameter=this.standardToolDiameter??20;this.customTool=null;}if(this.manualGripper)return false;if(this.chain&&this.tool!==tool){try{this.chain=chainSwap(this.chain,this.tool,tool);}catch{return false;}}this.tool=tool;this.holder=holder;this.atcPhase="locked";this.pendingHolder=null;this.rpm=holder.rotary||tool==="probe"?0:(this.rpm||180);this.angle=0;if(holder.rotary)this.millTool=tool;else this.latheTool=tool;return true;}
 selectHolder(tool){if(this.manualGripper)return false;const holder=FIVE_AXIS_HOLDERS.find(h=>h.tool===tool);if(!holder||this.runoutGauge||this.automation||this.cRunning||this.running||this.inspectionGrip||this.precision&&tool!=="turn")return false;this.pendingHolder=holder;return true;}
 executeATC(){if(this.automation||this.cRunning||!this.pendingHolder||this.running||this.inspectionGrip)return false;const target=this.pendingHolder.tool;this.position=[this.position[0],this.position[1],300];this.millPosition=this.position;return this.setTool(target);}
 // Tool selection in the UI starts this frame-driven cycle; legacy executeATC is retained for direct tests.
 beginATC(tool){if(!this.selectHolder(tool))return false;if(this.holder.tool===tool){this.pendingHolder=null;return true;}this.automation={kind:"atc",elapsed:0,duration:this.chainRack?2.4:5.4,style:this.chainRack?"chain":"legacy",chainFrom:this.chain?.index??0,chainTo:this.chain?.pockets.indexOf(tool)??FIVE_AXIS_HOLDERS.indexOf(this.pendingHolder),from:this.holder,to:this.pendingHolder,z:this.position[2]};this.atcPhase="retract";return true;}
 beginWorkExchange(item,finish,incoming){if(this.runoutGauge||this.automation||this.pendingHolder||this.running||this.cRunning||this.inspectionGrip||!item||typeof finish!=="function")return false;this.automation={kind:"work",elapsed:0,duration:7.2,z:this.position[2],b:this.bAngle,c:this.cAngle,hasOld:!!this.count(),incoming,finish};return true;}
 toggleManualGripper(){
  if(this.running||this.cRunning||this.automation||this.pendingHolder||this.inspectionGrip||this.runoutGauge||this.precision)return false;
  try{this.position=[this.position[0],this.position[1],300];this.millPosition=this.position;this.chainRack=true;this.chain=chainSwap(this.chain,this.manualGripper?GRIPPER:this.tool,this.manualGripper?this.tool:GRIPPER);this.manualGripper=!this.manualGripper;this.gripperClosed=false;return true;}catch{return false;}
 }
 toggleGripperJaws(){if(!this.manualGripper||this.automation)return false;this.gripperClosed=!this.gripperClosed;return true;}
 flipWorkpiece(){
  if(this.running||this.cRunning||this.automation||this.pendingHolder||this.inspectionGrip||this.runoutGauge||this.manualGripper||this.precision||this.waxBond||this.waxHotplate||!this.count())return false;
  if(this.bAngle!==0)return false;
  const was=this.clamped;
  const next=reverseStockRows(this.columns,this.grid.n,this.kind);
  // Reversal preserves individual ID, removed volume and resolution; reference coordinates cannot survive.
  this.clamped=false;this.columns=next;this.workDatum=null;this.probeZResult=null;this.probeParallelResult=null;this.threadedHole=null;this.gauge=null;this.cutEvent=null;this.stockOffset=[0,0];this.chuckJaws=null;this.chuckMode="scroll3";this.cAngle=0;this.visualStockPhase=0;this.position=[compoundBPivotX(this.stockSize),0,300];this.millPosition=this.position;this.preview=null;this.previewError=null;this.revision++;this.clamped=was;return true;
 }
 beginSpindleExchange(item,finish,incoming,newSize){
  if(this.manualGripper||this.precision||item?.stock?.mode==="micron"||this.runoutGauge||this.automation||this.pendingHolder||this.running||this.cRunning||this.inspectionGrip||!item||typeof finish!=="function")return false;
  const old=this.count()?this.previewPart():null;
  const plan=spindleExchangePlan({position:this.position,b:this.bAngle,c:this.cAngle,old,incoming,oldSize:this.stockSize,newSize,offset:this.stockOffset});
  this.preview=old;this.cachedRevision=this.revision;
  this.chainRack=true;
  this.automation={kind:"work",style:"spindle",elapsed:0,duration:plan.duration,plan,old,incoming,hasOld:!!old,finish,original:{position:[...this.position],b:this.bAngle,c:this.cAngle}};
  this.automation.pose=exchangeSample(plan,0);return true;
 }
 advanceAutomation(dt){const a=this.automation;if(!a||!Number.isFinite(dt)||dt<=0)return null;if(a.kind==="nc")return a.advance(dt);
 if(a.kind==="work"&&a.style==="spindle"){
  a.elapsed=Math.min(a.duration,a.elapsed+Math.min(dt,.1));const before=a.pose;const q=a.pose=exchangeSample(a.plan,a.elapsed);if(this.chain&&before?.gripper!==q.gripper){this.chain=chainSwap(this.chain,q.gripper?this.tool:GRIPPER,q.gripper?GRIPPER:this.tool);}
  this.position=q.position;this.millPosition=this.position;this.bAngle=q.b;this.cAngle=q.c;this.visualStockPhase=q.c*Math.PI/180;
  if(a.elapsed<a.duration)return null;
  this.automation=null;let ok=false,message;try{ok=!!a.finish();}catch(e){message=e.message;}
  if(!ok){this.position=a.original.position;this.millPosition=this.position;this.bAngle=a.original.b;this.cAngle=a.original.c;}
  return {kind:"work",style:"spindle",ok,message};
 }
 a.elapsed=Math.min(a.duration,a.elapsed+Math.min(dt,.1));if(a.kind==="probe"){const i=Math.min(a.points.length-2,Math.floor(a.elapsed/.32)),t=Math.min(1,a.elapsed/.32-i);this.position=a.points[i].map((v,j)=>v+(a.points[i+1][j]-v)*t);this.millPosition=this.position;if(a.elapsed>=a.duration){this.automation=null;try{a.finish();return {kind:"probe",ok:true};}catch(e){return {kind:"probe",ok:false,message:e.message};}}return null;}const u=a.elapsed/a.duration,ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};this.position[2]=a.z+(300-a.z)*ease(u/.20);this.millPosition=this.position;
  if(a.kind==="atc"){this.atcPhase=u<.2?"retract":u<.4?"grip":u<.68?"swap":u<.86?"insert":"return";if(u>=1){this.automation=null;const ok=this.executeATC();if(ok&&a.style==="chain")this.chainIndex=a.chainTo;return {kind:"atc",ok};}}
  else {this.bAngle=a.b*(1-ease((u-.2)/.15));this.cAngle=normalizeC(a.c*(1-ease((u-.2)/.15)));this.visualStockPhase=this.cAngle*Math.PI/180;if(u>=1){this.automation=null;return {kind:"work",ok:!!a.finish()};}}
  return null;
 }
 setCRPM(value){if(this.automation||this.cRunning||!Number.isFinite(value)||value<1||value>60)return false;this.cRPM=value;return true;}
 canStartC(){return !this.manualGripper&&!this.runoutGauge&&!(this.eccentricity>1e-8&&!TURN_TOOLS.includes(this.tool))&&!this.automation&&!this.pendingHolder&&!this.cRunning&&!this.inspectionGrip&&this.clamped&&this.count()>0&&(isLive(this.tool)||this.canStartSpindle("lathe"));}
 startC(){if(!this.canStartC())return false;if(isTurning(this.tool))return this.startSpindle("lathe");this.cRunning=true;return true;}
 canStopC(){return this.cRunning||this.canStopSpindle("lathe");}
 stopC(){if(this.cRunning){this.cRunning=false;return true;}return this.stopSpindle("lathe");}
 stop(){if(this.automation?.kind==="nc"){const plan=this.automation.plan;this.automation=null;this.ncResult={ok:false,message:"NC停止：現在位置で停止。手動退避してください",plan};}super.stop();this.cRunning=false;}
 stopSpindle(which){if(!this.canStopSpindle(which))return false;if(which==="mill"&&this.cRunning){this.running=false;return true;}return super.stopSpindle(which);}
 advanceC(dt){if(!this.cRunning||!Number.isFinite(dt)||dt<=0)return false;const delta=Math.min(.05,dt)*this.cRPM*6;this.cAdvancing=true;try{return this.moveFiveAxes({c:delta});}finally{this.cAdvancing=false;}}
 // Four jaws: inner faces at +Y,-Y,+Z,-Z in the C-local frame (X axial).
 canEditChuck(){return !this.manualGripper&&!this.running&&!this.cRunning&&!this.automation&&!this.pendingHolder&&!this.inspectionGrip&&!this.clamped;}
 get eccentricity(){return Math.hypot(...(this.stockOffset??[0,0]));}
 gripBounds(){if(this.empty||this.precision||!this.count())return null;const g=this.grid;let ymin=Infinity,ymax=-Infinity,zmin=Infinity,zmax=-Infinity;for(let y=0;y<g.n;y++){const row=this.columns[g.idx(0,y)];if(!row?.length)continue;ymin=Math.min(ymin,g.edge(y));ymax=Math.max(ymax,g.edge(y+1));zmin=Math.min(zmin,g.edge(row[0]));zmax=Math.max(zmax,g.edge(row.at(-1)));}return Number.isFinite(ymin)?[ymin,ymax,zmin,zmax]:null;}
 setChuckMode(mode){if(this.runoutGauge||!this.canEditChuck()||!["scroll3","independent4"].includes(mode)||mode==="independent4"&&this.precision)return false;if(mode==="independent4"&&!this.gripBounds())return false;const prev=[this.chuckMode,this.stockOffset,this.chuckJaws];this.chuckMode=mode;this.stockOffset=[0,0];this.chuckJaws=null;if(mode==="independent4"&&!this.centerChuckJaws()){[this.chuckMode,this.stockOffset,this.chuckJaws]=prev;return false;}this.workDatum=null;this.gauge=null;return true;}
 centerChuckJaws(){if(!this.canEditChuck()||this.chuckMode!=="independent4")return false;const b=this.gripBounds();if(!b)return false;const y=(b[1]-b[0])/2,z=(b[3]-b[2])/2;return this.setChuckJaws([y,y,z,z]);}
 setChuckJaws(values){if(!this.canEditChuck()||this.chuckMode!=="independent4"||!Array.isArray(values)||values.length!==4||!values.every(v=>Number.isFinite(v)&&v>=.01&&v<=85))return false;const b=this.gripBounds();if(!b)return false;this.chuckJaws=[...values];this.stockOffset=[(values[0]-values[1]-b[0]-b[1])/2,(values[2]-values[3]-b[2]-b[3])/2];this.workDatum=null;this.gauge=null;if(this.runoutGauge){this.runoutGauge.samples={};this.sampleRunout();}return true;}
 chuckContact(){const b=this.gripBounds(),j=this.chuckJaws;if(!b||!j)return false;return Math.abs(j[0]+j[1]-(b[1]-b[0]))<=1e-5&&Math.abs(j[2]+j[3]-(b[3]-b[2]))<=1e-5;}
 shiftChuckPair(axis,delta){if(!this.canEditChuck()||!this.chuckContact()||!["x","y"].includes(axis)||!Number.isFinite(delta)||Math.abs(delta)>5)return false;const j=[...this.chuckJaws],i=axis==="y"?0:2,d=axis==="y"?delta:-delta;j[i]+=d;j[i+1]-=d;return this.setChuckJaws(j);}
 canAttachRunout(){return this.chuckMode==="independent4"&&!this.precision&&!this.running&&!this.cRunning&&!this.automation&&!this.pendingHolder&&!this.inspectionGrip&&this.bAngle===0&&this.chuckContact();}
 attachRunout(axial=0){if(!this.canAttachRunout()||!Number.isFinite(axial))return false;const r=radialContact(this,axial,this.cAngle);if(r===null)return false;this.runoutGauge={axial,zero:r,samples:{},reading:r};this.sampleRunout();return true;}
 detachRunout(){this.runoutGauge=null;return true;}
 sampleRunout(angle=this.cAngle){const g=this.runoutGauge;if(!g)return null;g.reading=this.chuckContact()?radialContact(this,g.axial,angle):null;if(g.reading!==null)recordRunout(g,angle,g.reading);return g.reading;}
 zeroRunout(){const g=this.runoutGauge;if(!g||g.reading===null)return false;g.zero=g.reading;g.samples={};this.sampleRunout();return true;}
 runoutReadout(){return this.runoutGauge?runoutSummary(this.runoutGauge):null;}
 clampStock(){if(this.manualGripper||this.automation||this.cRunning||this.pendingHolder)return false;if(!this.clamped&&this.chuckMode==="independent4"&&!this.chuckContact())return false;return super.clampStock();}
 mountStock(data){if(this.runoutGauge)return {ok:false,message:"ダイヤルゲージを退避してください"};const r=super.mountStock(data);if(r.ok&&this.chuckMode==="independent4"){this.stockOffset=[0,0];this.chuckJaws=null;if(!this.centerChuckJaws())this.chuckMode="scroll3";}return r;}
 clearStock(){if(this.manualGripper||this.runoutGauge||this.automation||this.cRunning||this.pendingHolder||!super.clearStock())return false;this.workDatum=null;this.stockOffset=[0,0];this.chuckJaws=null;return true;}
 setToolPostAttached(attached){return !this.automation&&!this.cRunning&&super.setToolPostAttached(attached);}
 canStartSpindle(which){return !this.manualGripper&&!this.runoutGauge&&!(this.eccentricity>1e-8&&!TURN_TOOLS.includes(this.tool))&&!this.automation&&!this.running&&!this.inspectionGrip&&this.clamped&&this.count()>0&&!this.pendingHolder&&this.holder?.tool===this.tool&&(which==="mill"?isLive(this.tool)&&!this.precision:which==="lathe"&&isTurning(this.tool)&&this.rpm>0&&this.bAngle===0);}
 startSpindle(which){if(!this.canStartSpindle(which))return false;this.running=true;return true;}
 start(){return this.startSpindle(isLive(this.tool)?"mill":"lathe");}
 setBAngle(value){if(!Number.isFinite(value)||this.inspectionGrip||this.precision||this.running&&!isLive(this.tool))return false;return this.moveFiveAxes({b:clamp(value,-90,90)-this.bAngle});}
 setCAngle(value){if(!Number.isFinite(value)||this.inspectionGrip||this.running&&!isLive(this.tool))return false;return this.moveFiveAxes({c:((normalizeC(value)-this.cAngle+540)%360)-180});}
 move(axis,delta){if(!Number.isInteger(axis)||axis<0||axis>2)return false;return this.moveFiveAxes({[["x","y","z"][axis]]:delta});}
 moveFiveAxes(delta={}){
  const [dx,dy,dz,db,dc]=["x","y","z","b","c"].map(k=>delta[k]??0);
  if(this.manualGripper||this.runoutGauge&&(dx||dy||dz||db||!this.chuckContact())||this.running&&this.eccentricity>1e-8&&!TURN_TOOLS.includes(this.tool)||this.inspectionGrip||this.automation&&!(this.automation.kind==="nc"&&this.ncAdvancing)||this.pendingHolder||this.cRunning&&dc&&!this.cAdvancing||![dx,dy,dz,db,dc].every(Number.isFinite)||[dx,dy,dz].some((v,i)=>Math.abs(v)>2*COMPOUND_TRAVEL[i])||Math.abs(db)>180||Math.abs(dc)>360||db&&this.precision||this.running&&!isLive(this.tool)&&(db||dc))return false;
  const a=[...this.position],end=a.map((v,i)=>clamp(v+[dx,dy,dz][i],-COMPOUND_TRAVEL[i],COMPOUND_TRAVEL[i])),b0=this.bAngle,c0=this.cAngle,b1=clamp(b0+db,-90,90),linear=Math.hypot(...end.map((v,i)=>v-a[i]));
  if(!linear&&b1===b0&&!dc)return true;
  let n=0;const before=this.volume();
  if(this.running&&this.clamped){
   if(isLive(this.tool)){
    const arc=(Math.abs(b1-b0)*(Math.abs(compoundBPivotX(this.stockSize))+this.stockSize)+Math.abs(dc)*this.stockSize/2)*Math.PI/180;
    // A continuous linear sweep for a single axis; multi-axis moves use bounded pose samples.
    const rotary=!!(b1-b0||dc),multi=[dx,dy,dz].filter(Boolean).length>1;
    if(!rotary&&!multi)n=this.cutTiltedLiveSweep(a,end);
    else{const step=this.ncAdvancing?Math.max(.025,this.grid.pitch/2):Math.max(.25,this.grid.pitch/2),steps=Math.max(1,Math.ceil((linear+arc)/step));if(steps>160)return false;
     for(let j=0;j<=steps;j++){const q=a.map((v,k)=>v+(end[k]-v)*j/steps);this.bAngle=b0+(b1-b0)*j/steps;this.cAngle=normalizeC(c0+dc*j/steps);n+=this.cutTiltedLiveSweep(q,q);}
    }
   }else if(isTurning(this.tool)){
    const q=compoundTablePoint(a,this.stockSize,physicalBAngle(this)),w=compoundTablePoint(end,this.stockSize,physicalBAngle(this));
    if(this.precision){const k=w.map((v,i)=>Math.abs(v-q[i])).indexOf(Math.max(...w.map((v,i)=>Math.abs(v-q[i]))));n=this.precision.sweep(q,w,k,this.diameter);if(n)this.lastCutPoint=w;}
    else if(this.tool==="turn"){const steps=Math.max(1,Math.ceil(linear/Math.max(.25,this.grid.pitch)));if(steps>1200)return false;for(let j=0;j<=steps;j++){const point=q.map((v,k)=>v+(w[k]-v)*j/steps);n+=this.cutSweep(point,point,0);}}
    else if(this.tool==="bore")n=this.cutBoreSweep(q,w);else n=this.cutProfileSweep(q,w);
   }
   if(n){this.threadedHole=null;this.revision++;this.cutEvent={id:++this.cutSequence,point:[...this.lastCutPoint],removed:Math.max(0,before-this.volume()),zeroCut:false};}else this.cutEvent=null;
  }
  if(this.runoutGauge&&dc){const n=Math.ceil(Math.abs(dc)/5);for(let j=1;j<=n;j++)this.sampleRunout(normalizeC(c0+dc*j/n));}this.position=end;this.millPosition=this.position;this.bAngle=b1;this.cAngle=normalizeC(c0+dc);if(!this.running||isLive(this.tool))this.visualStockPhase=this.cAngle*Math.PI/180;return true;
 }
 // Boring removes internal material only; a pre-existing pilot opening is required at each axial slice.
 cutBoreSweep(a,b){const g=this.grid,{n:N,center,low,high}=g,steps=Math.max(1,Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/Math.max(.25,g.pitch)));if(steps>1200)return 0;let n=0;const cy=g.cell(0),cz=g.cell(0);
  for(let j=0;j<=steps;j++){const p=a.map((v,i)=>v+(b[i]-v)*j/steps),radius=Math.hypot(p[1],p[2]),x=g.cell(p[0]);if(x<0||x>=N||radius<=g.pitch||radius>=this.stockSize/2)continue;const mid=this.columns[g.idx(x,cy)];if(!mid||mid.some((v,i)=>i%2===0&&cz>=v&&cz<mid[i+1]))continue;
   // Keep an outer wall: reject any radius that reaches the local outer envelope.
   let outer=0;for(let y=0;y<N;y++){const r=this.columns[g.idx(x,y)];if(r?.length)outer=Math.max(outer,Math.abs(center(y)),Math.abs(g.edge(r[0])),Math.abs(g.edge(r.at(-1))));}if(radius>=outer-g.pitch)continue;
   for(let y=low(-radius);y<high(radius);y++){const h=radius*radius-center(y)**2;if(h<=0)continue;const z=Math.sqrt(h);n+=this.remove(x,y,high(-z),low(z));}if(n)this.lastCutPoint=p;
  }return n;
 }
 measureAt(){const current=this.position;try{this.position=compoundTablePoint(current,this.stockSize,physicalBAngle(this),(isLive(this.tool)||this.eccentricity>1e-8)?this.cAngle*Math.PI/180:0);this.position[1]-=this.stockOffset?.[0]??0;this.position[2]-=this.stockOffset?.[1]??0;return super.measureAt();}finally{this.position=current;}}
}
// Compound machine: lathe Z is axial (internal 0), X radial (internal 1).
// Mill X/Y/Z have their own positions and stable handwheel IDs 5/6/7.
export const COMPOUND_AXES=Object.freeze([{axis:1,id:"LX"},{axis:0,id:"LZ"},{axis:5,id:"MX"},{axis:6,id:"MY"},{axis:7,id:"MZ"},{axis:3,id:"C"},{axis:4,id:"RPM"},{axis:8,id:"B"}]);
export function handwheelPoints(kind){const m=MACHINES[kind];return kind==="lathe"?COMPOUND_AXES.slice(0,5).map((v,i)=>({...v,x:m.x-.78,y:.92,z:m.z+(i-2)*.12})): [0,1,2].map(axis=>({axis,id:"XYZ"[axis],x:m.x-.78,y:.92,z:m.z+(axis-1)*.12}));}
export function wheelAngle(point,center){return Math.atan2(point.y-center.y,point.z-center.z);}
export function wheelDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}

// Extra physical handwheels remain separate from existing XYZ HUD controls.
export function spindleHandwheelPoints(kind){const m=MACHINES[kind];return kind==="lathe"?COMPOUND_AXES.slice(5).map((v,i)=>({...v,x:m.x-.78,y:1.07,z:m.z+(i-.5)*.12})):[];}
export function machineAxisValue(machine,axis){if(!machine)return 0;if(axis===8)return machine.bAngle??0;if(axis===3)return machine.cAngle;if(axis===4)return machine.rpm;if(machine.kind==="lathe"){if(machine.fiveAxisMode)return axis>=5&&axis<=7?machine.position[axis-5]:machine.lathePosition[axis];const live=isLive(machine.tool);if(!machine.toolPostAttached&&isTurning(machine.tool)&&axis>=5&&axis<=7)return machine.position[axis-5];if(axis>=5)return (live?machine.position:machine.millPosition)[axis-5];return (live?machine.lathePosition:machine.position)[axis];}return machine.position[axis];}
export function canMachineAxis(machine,axis){if(!machine||machine.waxHotplate||machine.inspectionGrip)return false;if(machine.fiveAxisMode){if(machine.runoutGauge)return axis===3&&machine.chuckContact();if(machine.pendingHolder||machine.automation)return false;if(axis>=5&&axis<=7)return true;if(axis===3)return !machine.cRunning&&(!machine.running||isLive(machine.tool));if(axis===8)return !machine.precision&&(!machine.running||isLive(machine.tool));if(axis===4)return isTurning(machine.tool);return machine.toolPostAttached&&!machine.running&&axis>=0&&axis<=2;}if(axis===8)return machine.kind==="lathe"&&!machine.running&&machine.rpm===0&&!machine.precision;if(machine.kind==="lathe"&&!machine.toolPostAttached&&axis<3)return false;if(axis===3)return machine.kind==="lathe"&&!machine.running&&machine.rpm===0&&(isTurning(machine.tool)||isLive(machine.tool));if(axis===4)return machine.kind==="lathe"&&isTurning(machine.tool);if(machine.kind!=="lathe")return axis>=0&&axis<3;if(axis>=5&&axis<=7)return isLive(machine.tool)||!machine.running;if(axis===0||axis===1||axis===2)return !isLive(machine.tool)||!machine.running;return false;}
export function moveMachineAxis(machine,axis,delta){if(!canMachineAxis(machine,axis)||!Number.isFinite(delta)||Math.abs(delta)>(axis===4?3000:(axis===3||axis===8)?360:Math.max(240,2*machineAxisLimits(machine,axis)[1])))return false;if(machine.fiveAxisMode){if(axis===3)return machine.moveFiveAxes({c:delta});if(axis===8)return machine.moveFiveAxes({b:delta});if(axis>=5&&axis<=7)return machine.move(axis-5,delta);if(axis<3){const p=[...machine.lathePosition];p[axis]=clamp(p[axis]+delta,-100,100);machine.lathePosition=p;return true;}}if(axis===8)return machine.setBAngle(machine.bAngle+delta);if(axis===3)return machine.setCAngle(machine.cAngle+delta);if(!machine.toolPostAttached&&machine.kind==="lathe"&&isTurning(machine.tool)&&axis>=5&&axis<=7)return machine.move(axis-5,delta);if(axis===4)return machine.setRPM(clamp(machine.rpm+delta,0,3000));if(machine.kind!=="lathe")return machine.move(axis,delta);const mill=axis>=5,idx=mill?axis-5:axis,live=isLive(machine.tool);if(mill===live)return machine.move(idx,delta);const bank=mill?"millPosition":"lathePosition";const pos=[...machine[bank]];const [lo,hi]=machineAxisLimits(machine,axis);pos[idx]=clamp(pos[idx]+delta,lo,hi);machine[bank]=pos;return true;}
export function machineDialAngle(machine,axis){const v=machineAxisValue(machine,axis);return (axis===3||axis===8)?v*Math.PI/180:axis===4?v*2*Math.PI/3000:v*Math.PI/5;}
export function moveMachineDial(machine,axis,radians){if(machine.fiveAxisMode&&(axis===3||axis===8))return moveMachineAxis(machine,axis,radians*180/Math.PI);if(axis===8)return machine.setBAngle(machine.bAngle+radians*180/Math.PI);if(axis===3)return machine.setCAngle(machine.cAngle+radians*180/Math.PI);if(axis===4)return machine.setRPM(clamp(machine.rpm+radians*3000/(2*Math.PI),0,3000));return moveMachineAxis(machine,axis,radians*machine.vrFeed/(2*Math.PI));}
