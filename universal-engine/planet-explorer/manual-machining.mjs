import {encodeStock,decodeStock} from "./workshop-parts.mjs?v=20261202-transfer";
import {MicronStock} from "./micron-machining.mjs?v=20261201-micron";
import {packCadMesh,MAX_CAD_FACES} from "./cad-mesh-geometry.mjs";
// Uniform or locally refined rectilinear grid; solid interior represented by vertical half-open runs.
// No dense N^3 allocation. CAD coordinates in mm, X lathe axis, Z up.
export const MACHINES=Object.freeze({lathe:{x:3.05,z:-1.35,width:1.45,depth:1.35},mill:{x:3.05,z:.30,width:1.45,depth:1.35}});
export const TURN_TOOLS=Object.freeze(["turn","chamfer","fillet","sphere"]);
export const LIVE_TOOLS=Object.freeze(["live-mill","live-face","live-drill"]);
export const TOOL_NAMES=Object.freeze({turn:"外径バイト",chamfer:"面取りバイト",fillet:"Rフィレットバイト",sphere:"球面バイト",mill:"エンドミル",face:"正面フライス",drill:"ドリル",tap:"タップ（近似）","live-mill":"複合・エンドミル","live-face":"複合・正面フライス","live-drill":"複合・垂直ドリル"});
export const toolsFor=kind=>kind==="lathe"?[...TURN_TOOLS,"drill","tap",...LIVE_TOOLS]:["mill","face","drill","tap"];
export const isTurning=tool=>TURN_TOOLS.includes(tool);
export const isLive=tool=>LIVE_TOOLS.includes(tool);
export const normalizeC=deg=>((deg%360)+360)%360;
// Rotary table: R = Rx(A) Rz(C), about the stock centre, in CAD mm.
export function rotaryPoint(p,a,c,inverse=false){
 const A=a*Math.PI/180,C=c*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A),cc=Math.cos(C),sc=Math.sin(C);
 const [x,y,z]=p;
 if(inverse){const v=ca*y+sa*z,w=-sa*y+ca*z;return [cc*x+sc*v,-sc*x+cc*v,w];}
 const u=cc*x-sc*y,v=sc*x+cc*y;return [u,ca*v-sa*z,sa*v+ca*z];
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
export const STOCK_PITCHES=Object.freeze([.5,.1,.05]);
export const STOCK_MODES=Object.freeze({"0.5":{pitch:.5},"0.1":{pitch:.1},"0.05":{pitch:.05},"local-0.1":{pitch:.1,local:true},"local-0.05":{pitch:.05,local:true},"micron":{pitch:.001,analytic:true}});
export function stockGrid(mode=PITCH){
 const key=String(mode),spec=STOCK_MODES[key];if(!spec)throw Error("unsupported stock resolution");
 if(spec.analytic)return {...stockGrid(.5),mode:key,pitch:.001,analytic:true};
 const {pitch,local=false}=spec,size=local?120:Math.round(N*pitch*100)/100,zone=N*pitch;
 const edges=[],append=(start,step,count)=>{for(let i=0;i<count;i++)edges.push(Math.round((start+i*step)*1e9)/1e9);};
 if(local){const outer=Math.round((size-zone)/PITCH/2);append(-size/2,PITCH,outer);append(-zone/2,pitch,N);append(zone/2,PITCH,outer);}else append(-size/2,pitch,N);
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
function difference(a,b){let out=a;for(let i=0;i<b.length&&out.length;i+=2)out=subtract(out,b[i],b[i+1]);return out;}
function length(a){let n=0;for(let i=0;i<a.length;i+=2)n+=a[i+1]-a[i];return n;}
function interval(lo,hi,slope,offset,min,max){
 if(Math.abs(slope)<1e-10)return offset>=min&&offset<=max?[lo,hi]:null;
 let a=(min-offset)/slope,b=(max-offset)/slope;if(a>b)[a,b]=[b,a];lo=Math.max(lo,a);hi=Math.min(hi,b);return lo<=hi?[lo,hi]:null;
}
export class ManualMachine{
 constructor(kind,pitch=PITCH){if(!MACHINES[kind])throw Error("machine");this.kind=kind;this.columns=[];this.clamped=false;this.running=false;this.tool=kind==="lathe"?"turn":"mill";this.position=this.kind==="lathe"?[0,-65,0]:[0,0,65];this.angle=0;this.diameter=20;this.profileSize=5;this.rpm=180;this.cAngle=0;this.visualStockPhase=0;this.pitch=10;this.feed=5;this.revision=0;this.grid=stockGrid(pitch);this.load();}
 load(mode=this.grid.mode){if(this.running||this.inspectionGrip||!Object.hasOwn(STOCK_MODES,String(mode)))return false;this.empty=false;this.aAngle=0;this.cAngle=0;this.visualStockPhase=0;this.grid=stockGrid(mode);if(isLive(this.tool))this.position=[0,0,this.grid.size/2+5];this.precision=this.grid.analytic?new MicronStock(this.kind):null;this.vrFeed=10;this.feedRemainder=[0,0,0];if(this.precision){this.tool=this.kind==="lathe"?"turn":"mill";this.angle=0;this.rpm=180;}const {size:SIZE,n:N,center,low,high,idx,width}=this.grid,FULL=Object.freeze([0,N]);this.columns=this.precision?[]:new Array(N*N);this.volumeCells=0;this.volumeMM=0;if(!this.precision)for(let y=0;y<N;y++){const r=Math.sqrt(Math.max(0,(SIZE/2)**2-center(y)**2));const row=this.kind==="mill"?FULL:[low(-r),high(r)];for(let x=0;x<N;x++){this.columns[idx(x,y)]=row;this.volumeCells+=length(row);this.volumeMM+=width(x)*width(y)*this.runLength(row);}}
  this.initialVolumeCells=this.volumeCells;this.initialVolume=this.volume();this.clamped=false;this.cutEvent=null;this.inspectionGrip=null;this.position=this.kind==="lathe"&&!isLive(this.tool)?[0,-(SIZE/2+5),0]:[0,0,SIZE/2+5];this.revision++;return true;}
 clampStock(){if(this.running||this.inspectionGrip||this.empty)return false;this.clamped=!this.clamped;return true;}
 start(){if(!this.clamped||!this.count()||this.kind==="lathe"&&(isTurning(this.tool)?this.rpm<=0:isLive(this.tool)&&this.rpm!==0)||this.precision&&(this.angle!==0||this.tool!==(this.kind==="lathe"?"turn":"mill")))return false;this.running=true;return true;}
 stop(){if(this.kind==="lathe"&&isTurning(this.tool)&&this.running)this.cAngle=normalizeC((this.visualStockPhase??0)*180/Math.PI);this.running=false;}
 setRPM(value){if(this.kind!=="lathe"||!Number.isFinite(value)||value<0||value>3000||!isTurning(this.tool)&&value!==0)return false;if(value===0&&isTurning(this.tool))this.stop();this.rpm=value;return true;}
 setCAngle(value){if(this.kind!=="lathe"||this.running||this.rpm!==0||(!isLive(this.tool)&&!isTurning(this.tool))||!Number.isFinite(value))return false;this.cAngle=normalizeC(value);this.visualStockPhase=this.cAngle*Math.PI/180;return true;}
 setProfileSize(value){if(this.running||!Number.isFinite(value)||value<.05||value>40)return false;this.profileSize=value;return true;}
 count(){if(this.empty)return 0;return this.precision?this.precision.count:this.volumeCells;}
 runLength(runs){let v=0;for(let i=0;i<runs.length;i+=2)v+=this.grid.edge(runs[i+1])-this.grid.edge(runs[i]);return v;}
 volume(){if(this.empty)return 0;if(this.precision)return this.precision.volume();return this.grid.local?Math.max(0,this.volumeMM):this.volumeCells*this.grid.pitch**3;}
 get stockMode(){return this.grid.mode;}
 get resolutionLabel(){if(this.precision)return this.precision.label;return this.grid.local?String(this.grid.pitch)+" mm（中央 "+this.grid.zone+" mm／外側 0.5 mm）":String(this.grid.pitch)+" mm";}
 get resolution(){return this.grid.pitch;}
 get stockSize(){return this.grid.size;}
 measureAt(){if(this.empty)return null;if(this.precision)return this.precision.measureAt(this.position);const {n:N,idx,cell,edge}=this.grid;const [x,y]=this.position,ix=cell(x),iy=cell(y);if(ix<0||ix>=N)return null;
  if(this.kind==="mill"){if(iy<0||iy>=N)return null;const r=this.columns[idx(ix,iy)];return {thickness:this.runLength(r),top:r.length?edge(r[r.length-1]):null};}
  let lo=N,hi=0;for(let j=0;j<N;j++){const r=this.columns[idx(ix,j)];if(r.length){lo=Math.min(lo,j);hi=Math.max(hi,j+1);}}return {diameter:hi>lo?edge(hi)-edge(lo):0};
 }
 setTool(tool){if(this.kind==="mill"&&(this.aAngle||this.cAngle)&&tool==="tap")return false;if(this.running||this.precision&&tool!==(this.kind==="lathe"?"turn":"mill")||!toolsFor(this.kind).includes(tool))return false;const wasLive=isLive(this.tool),live=isLive(tool);if(this.kind==="lathe"&&this.tool!==tool){if(live){this.rpm=0;this.angle=0;}else if(isTurning(tool)&&!isTurning(this.tool)){this.rpm=180;this.angle=0;}else if(!isTurning(tool)){this.rpm=0;this.cAngle=0;this.visualStockPhase=0;}if(live!==wasLive){const s=this.stockSize/2+5;this.position=live?[0,0,s]:[0,-s,0];}}this.tool=tool;return true;}
 setAngle(deg){if(this.kind==="mill"&&(this.aAngle||this.cAngle)&&deg!==0)return false;if(this.running||(this.precision||isLive(this.tool))&&deg!==0||!Number.isFinite(deg))return false;this.angle=clamp(deg,-90,90);return true;}
 remove(x,y,a,b){const {center,idx,width}=this.grid;const i=idx(x,y),before=this.columns[i],after=subtract(before,a,b);if(before===after)return 0;const n=length(before)-length(after);this.columns[i]=after;this.volumeCells-=n;if(this.grid.local)this.volumeMM-=(this.runLength(before)-this.runLength(after))*width(x)*width(y);if(n){for(let j=0;j<before.length;j+=2){const l=Math.max(a,before[j]),h=Math.min(b,before[j+1]);if(l<h){this.lastCutPoint=[center(x),center(y),center(Math.floor((l+h-1)/2))];break;}}}return n;}
 move(axis,delta){if(this.kind==="mill"&&(this.aAngle||this.cAngle)&&Number.isInteger(axis)&&axis>=0&&axis<=2&&Number.isFinite(delta)&&Math.abs(delta)<=240){const p=[...this.position];p[axis]=clamp(p[axis]+delta,-100,100);return this.moveFive(p,this.aAngle,this.cAngle);}const {pitch:PITCH}=this.grid;if(this.inspectionGrip||!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(delta)||Math.abs(delta)>240)return false;const a=[...this.position],b=[...a];const raw=clamp(a[axis]+delta+(this.precision?this.feedRemainder[axis]:0),-100,100);b[axis]=this.precision?Math.round(raw*1000)/1000:raw;if(this.precision)this.feedRemainder[axis]=raw-b[axis];if(a[axis]===b[axis])return true;
  if(this.running&&this.clamped){const before=this.volume();let changed=0;if(this.precision){changed=this.precision.sweep(a,b,axis,this.diameter);if(changed)this.lastCutPoint=[...b];}else if(isLive(this.tool)){changed=this.cutLiveSweep(a,b);}else if(isTurning(this.tool)&&this.tool!=="turn"){changed=this.cutProfileSweep(a,b);}else if(PITCH<.5&&(this.tool==="turn"||this.kind==="mill"&&this.tool!=="tap"&&Math.abs(this.angle)<1e-10)){changed=this.cutSweep(a,b,axis);}else{const steps=Math.max(1,Math.ceil(Math.abs(b[axis]-a[axis])/(PITCH/2)));for(let s=1;s<=steps;s++){const q=a.map((v,i)=>v+(b[i]-v)*s/steps);changed+=this.cut(q);}}if(changed){this.revision++;this.cutEvent={id:this.revision,point:[...this.lastCutPoint],removed:Math.max(0,before-this.volume())};}}
  this.position=b;return true;
 }
 // Rotary axes and XYZ can be interpolated together. No 1um analytic or tap support.
 moveFive(position,a,c){
  if(this.kind!=="mill"||this.inspectionGrip||this.precision||this.tool==="tap"||this.angle!==0||!Array.isArray(position)||position.length!==3||!position.every(v=>Number.isFinite(v)&&Math.abs(v)<=100)||!Number.isFinite(a)||Math.abs(a)>90||!Number.isFinite(c)||Math.abs(c-this.cAngle)>360)return false;
  const p0=[...this.position],a0=this.aAngle,c0=this.cAngle,linear=Math.hypot(...position.map((v,i)=>v-p0[i])),angular=(Math.abs(a-a0)+Math.abs(c-c0))*Math.PI/180;
  if(!linear&&!angular)return true;
  // Bound sample spacing by translational plus rotational travel over the stock.
  const steps=Math.max(1,Math.ceil((linear+Math.sqrt(3)*this.stockSize/2*angular)/(this.grid.pitch*.5)));
  if(this.running&&this.clamped&&steps>4000)return false;
  const before=this.volume();let changed=0;
  if(this.running&&this.clamped)for(let i=1;i<=steps;i++){const t=i/steps;changed+=this.cutRotary(p0.map((v,j)=>v+(position[j]-v)*t),a0+(a-a0)*t,c0+(c-c0)*t);}
  this.position=[...position];this.aAngle=a;this.cAngle=normalizeC(c);
  if(changed){this.revision++;this.cutEvent={id:this.revision,point:[...this.lastCutPoint],removed:Math.max(0,before-this.volume())};}
  return true;
 }
 setAAngle(a){return this.moveFive(this.position,a,this.cAngle);}
 setMillCAngle(c){if(!Number.isFinite(c))return false;const d=c-this.cAngle;return this.moveFive(this.position,this.aAngle,this.cAngle+((d+540)%360+360)%360-180);}
 // Intersect each stock-local Z column with a finite cylindrical cutter.
 cutRotary(q,a,c){
  const {center,low,high,pitch}=this.grid,r=this.diameter/2,depth=this.tool==="face"?3:this.tool==="drill"?60:25,tip=pitch/2;
  const o=rotaryPoint(q,a,c,true),u=rotaryPoint([0,0,1],a,c,true),end=o.map((v,i)=>v+depth*u[i]),start=o.map((v,i)=>v-tip*u[i]);
  const bounds=i=>[Math.min(start[i],end[i])-r,Math.max(start[i],end[i])+r];
  const bx=bounds(0),by=bounds(1);let n=0;
  for(let x=low(bx[0]);x<high(bx[1]);x++)for(let y=low(by[0]);y<high(by[1]);y++){
   const X=center(x)-o[0],Y=center(y)-o[1],k=X*u[0]+Y*u[1],uz=u[2];
   let span=interval(-Infinity,Infinity,uz,k,-tip,depth);if(!span)continue;
   const aa=Math.max(0,1-uz*uz),bb=-2*k*uz,cc=X*X+Y*Y-k*k-r*r;
   if(aa<1e-12){if(cc>1e-9)continue;}else{const disc=bb*bb-4*aa*cc;if(disc<0)continue;const d=Math.sqrt(disc);span=[Math.max(span[0],(-bb-d)/(2*aa)),Math.min(span[1],(-bb+d)/(2*aa))];}
   if(span[0]<=span[1])n+=this.remove(x,y,low(o[2]+span[0]),high(o[2]+span[1]));
  }return n;
 }
 // Form tools use a radial envelope at each axial sample. Width is limited by cutter size.
 cutProfileSweep(a,b){
  const {n:N,center,low,high}=this.grid,r=Math.min(this.profileSize,this.diameter/2);
  const xmin=Math.min(a[0],b[0]),xmax=Math.max(a[0],b[0]);
  const radial=Math.hypot(clamp(0,Math.min(a[1],b[1]),Math.max(a[1],b[1])),clamp(0,Math.min(a[2],b[2]),Math.max(a[2],b[2])));
  let n=0;for(let x=low(xmin-r);x<high(xmax+r);x++){const X=center(x),near=Math.abs(X-clamp(X,xmin,xmax)),far=Math.min(r,Math.max(Math.abs(X-xmin),Math.abs(X-xmax))),d=this.tool==="sphere"?far:near;
   const target=profileRadius(this.tool,radial,d,this.profileSize),target2=target*target;
   for(let y=0;y<N;y++){const z2=target2-center(y)**2;if(z2<=0)n+=this.remove(x,y,0,N);else{const z=Math.sqrt(z2);n+=this.remove(x,y,0,low(-z));n+=this.remove(x,y,high(z),N);}}
  }return n;
 }
 // A vertical cutter sweeps in the table frame; stock remains in chuck-local coordinates.
 // C is locked during feed. Transform the cutter inequalities back into stock Y/Z.
 cutLiveSweep(a,b){
  const {n:N,center,low,high,pitch}=this.grid,r=this.diameter/2,depth=this.tool==="live-face"?3:this.tool==="live-drill"?60:25;
  const phi=this.cAngle*Math.PI/180,c=Math.cos(phi),s=Math.sin(phi),xmin=Math.min(a[0],b[0]),xmax=Math.max(a[0],b[0]),ymin=Math.min(a[1],b[1]),ymax=Math.max(a[1],b[1]),zmin=Math.min(a[2],b[2])-pitch/2,zmax=Math.max(a[2],b[2])+depth;
  let n=0;for(let x=low(xmin-r);x<high(xmax+r);x++){const X=center(x),dx=X-clamp(X,xmin,xmax),rr=Math.sqrt(Math.max(0,r*r-dx*dx));
   for(let y=0;y<N;y++){const Y=center(y);let span=interval(-Infinity,Infinity,-s,Y*c,ymin-rr,ymax+rr);if(!span)continue;span=interval(...span,c,Y*s,zmin,zmax);if(span)n+=this.remove(x,y,low(span[0]),high(span[1]));}
  }return n;
 }
 // Continuous swept volume for ordinary turning and vertical mill/drill feeds.
 cutSweep(a,b,axis){const {n:N,pitch,center,low,high}=this.grid,r=this.diameter/2;let n=0;
  if(this.tool==="turn"){const q=[...b];if(axis!==0)q[axis]=clamp(0,Math.min(a[axis],b[axis]),Math.max(a[axis],b[axis]));const target2=q[1]**2+q[2]**2;for(let y=0;y<N;y++){const z2=target2-center(y)**2,l=z2>0?low(-Math.sqrt(z2)):N,h=z2>0?high(Math.sqrt(z2)):N;for(let x=low(Math.min(a[0],b[0])-r);x<high(Math.max(a[0],b[0])+r);x++){n+=this.remove(x,y,0,l);n+=this.remove(x,y,h,N);}}return n;}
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
    let core=null;const inner=Math.max(0,r-1);if(Math.abs(Y)<=inner){const ri=Math.sqrt(inner*inner-Y*Y);core=interval(...span,dx,-X*dz,-ri,ri);}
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
    const r=j===N?EMPTY:k===0?difference(get(i,j),get(i+sign,j)):difference(get(j,i),get(j,i+sign));const next=new Map();
    for(let t=0;t<r.length;t+=2){const key=r[t]+":"+r[t+1];next.set(key,open.get(key)??{j,z0:r[t],z1:r[t+1]});}
    for(const [key,a] of open)if(!next.has(key)){const plane=i+(sign>0?1:0);if(k===0)emit(k,sign,plane,a.j,j,a.z0,a.z1);else emit(k,sign,plane,a.z0,a.z1,a.j,j);}
    open=next;
   }
  }
  // Z-facing surfaces: group run ends by plane; compress X runs and merge Y rows.
  const planes=new Map();
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=get(x,y);for(let i=0;i<a.length;i++){const sign=i%2?1:-1,key=2*a[i]+(sign>0?1:0);let rows=planes.get(key);if(!rows){rows=new Map();planes.set(key,rows);}let spans=rows.get(y);if(!spans){spans=[];rows.set(y,spans);}if(spans.length&&spans[spans.length-1]===x)spans[spans.length-1]=x+1;else spans.push(x,x+1);}}
  for(const [key,rows] of planes){const sign=key%2?1:-1,plane=Math.floor(key/2);let open=new Map();for(let y=0;y<=N;y++){const r=rows.get(y)??EMPTY,next=new Map();for(let i=0;i<r.length;i+=2){const id=r[i]+":"+r[i+1];next.set(id,open.get(id)??{x0:r[i],x1:r[i+1],y});}for(const [id,a] of open)if(!next.has(id))emit(2,sign,plane,a.x0,a.x1,a.y,y);open=next;}}
  return faces;
 }
 previewPart(){const faces=this.faces(),m=packCadMesh(faces),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const f of faces)for(const v of f.vertices)for(let i=0;i<3;i++){min[i]=Math.min(min[i],v[i]);max[i]=Math.max(max[i],v[i]);}return {cadMesh:m.mesh,width:m.width,height:m.height,depth:m.depth,min,max,color:[.66,.70,.75]};}
 exportStock(){if(this.running||this.clamped||this.empty)throw Error("停止・固定解除してください");return encodeStock(this);}
 clearStock(){if(this.running||this.clamped||this.inspectionGrip)return false;this.empty=true;this.precision=null;this.columns=[];this.volumeCells=0;this.volumeMM=0;this.preview=null;this.gauge=null;this.cutEvent=null;this.revision++;return true;}
 mountStock(data){if(this.running||this.clamped||this.inspectionGrip||!this.empty)return {ok:false,message:"移載先のワークを取り外してください"};try{const g=stockGrid(data.mode),state=decodeStock(data,g,this.kind);this.load(data.mode);if(this.precision){if(state.segments)this.precision.segments=state.segments;if(state.top)this.precision.top=state.top;}else{this.columns=state.columns;this.volumeCells=0;this.volumeMM=0;for(let y=0;y<g.n;y++)for(let x=0;x<g.n;x++){const row=this.columns[g.idx(x,y)];this.volumeCells+=length(row);this.volumeMM+=g.width(x)*g.width(y)*this.runLength(row);}}this.initialVolume=data.initialVolume;this.revision++;return {ok:true};}catch(e){return {ok:false,message:e.message};}}
 part(){const q=this.previewPart(),m={mesh:q.cadMesh,width:q.width,height:q.height,depth:q.depth};return {shape:"cube",cadMesh:m.mesh,width:m.width,height:m.height,depth:m.depth,x:0,z:0,offsetY:0,rotation:0,rx:0,ry:0,rz:0,color:[.66,.70,.75]};}
 store(world,name){if(this.running||this.clamped||this.inspectionGrip||!this.count()||!name?.trim())return {ok:false,message:"停止・固定解除し、部品名を入力してください"};try{return world.storeCAD({name:name.trim(),parts:[this.part()]});}catch(e){return {ok:false,message:e.message};}}
}
export function nearMachine(interior,kind){const m=MACHINES[kind];return !!m&&!!interior&&!interior.seated&&Math.hypot(interior.x-m.x,interior.z-m.z)<1.75&&interior.z>-4.6&&interior.z<4.3;}
export function handwheelPoints(kind){const m=MACHINES[kind];return [0,1,2].map((axis)=>({axis,x:m.x-.78,y:.95,z:m.z+(axis-1)*.32}));}
export function wheelAngle(point,center){return Math.atan2(point.y-center.y,point.z-center.z);}
export function wheelDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}

// Extra physical handwheels remain separate from existing XYZ HUD controls.
export function spindleHandwheelPoints(kind){const m=MACHINES[kind];return kind==="lathe"?[{axis:3,id:"C",x:m.x-.78,y:1.47,z:m.z-.32},{axis:4,id:"RPM",x:m.x-.78,y:1.47,z:m.z+.32}]:[{axis:5,id:"A",x:m.x-.78,y:1.47,z:m.z-.32},{axis:6,id:"C",x:m.x-.78,y:1.47,z:m.z+.32}];}
export function machineDialAngle(machine,axis){if(axis===5)return (machine?.aAngle??0)*Math.PI/180;if(axis===6)return (machine?.cAngle??0)*Math.PI/180;if(axis===3)return (machine?.cAngle??0)*Math.PI/180;if(axis===4)return (machine?.rpm??0)*2*Math.PI/3000;return (machine?.position[axis]??0)*Math.PI/5;}
export function moveMachineDial(machine,axis,radians){if(axis===5)return machine.setAAngle(clamp(machine.aAngle+radians*180/Math.PI,-90,90));if(axis===6)return machine.setMillCAngle(machine.cAngle+radians*180/Math.PI);if(axis===3)return machine.setCAngle(machine.cAngle+radians*180/Math.PI);if(axis===4)return machine.setRPM(clamp(machine.rpm+radians*3000/(2*Math.PI),0,3000));return machine.move(axis,radians*machine.vrFeed/(2*Math.PI));}
