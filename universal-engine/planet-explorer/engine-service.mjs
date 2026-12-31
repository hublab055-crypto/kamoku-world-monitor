import {ENGINE_SERVICE_BENCH as B} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {packCadMesh} from "./cad-mesh-geometry.mjs";
import {boltRemovalPose,BOLT_TURNS} from "./buggy-maintenance-gestures.mjs?v=20261231-bridge-decisions";
const tau=2*Math.PI,copy=x=>JSON.parse(JSON.stringify(x)),steel=[.59,.66,.70],dark=[.22,.27,.30],brass=[.80,.65,.35];
const pos=(x,y,z)=>({x,y,z,yaw:0});
export const ENGINE_STAND=Object.freeze(pos(B.x,B.top+.025,B.z-.82));
// Standard sample only. Dependencies describe a simplified service order, not
// manufacturer instructions. Crankcase is fixed to the stand.
const def=(id,name,bolts,blockers,w,h,d,x,y,z,slot,type="hex-head",measure="")=>Object.freeze({id,name,bolts,blockers,w,h,d,x,y,z,slot,type,measure});
export const ENGINE_PARTS=Object.freeze([
 def("cover","クランクケースカバー",4,[],.035,.20,.24,.155,.025,0,0,"hex-socket","合わせ面・シール面"),
 def("plug","点火プラグ",0,[],.028,.072,.028,0,.347,0,1,"hex-head","電極・絶縁体"),
 def("head","シリンダーヘッド",4,["plug"],.19,.057,.19,0,.29,0,2,"hex-head","合わせ面・燃焼室"),
 def("gasket","ヘッドガスケット",0,["head"],.15,.004,.15,0,.286,0,3,"hex-head","シール面"),
 def("cylinder","シリンダー・冷却フィン",4,["gasket"],.18,.12,.18,0,.166,0,4,"hex-head","内径 φ60.00 mm（設計値）"),
 def("pin","ピストンピン",0,["cylinder"],.012,.068,.012,-.034,.230,0,5,"hex-head","ピン径 φ12 mm（設計値）"),
 def("piston","ピストン・リング",0,["pin"],.05994,.038,.05994,0,.211,0,6,"hex-head","外径 φ59.94 mm（設計値）"),
 def("rod","コンロッド",2,["piston"],.024,.12,.026,0,.105,0,7,"hex-socket","中心間距離 100 mm（設計値）"),
 def("crank","クランクシャフト",2,["rod","cover"],.23,.08,.08,0,.105,0,8,"hex-socket","ストローク 50 mm（設計値）"),
 def("case","クランクケース（固定）",0,["cover","plug","head","gasket","cylinder","pin","piston","rod","crank"],.32,.16,.30,0,0,0,-1,"hex-head","軸受座・クランク室")
]);
const lookup=id=>ENGINE_PARTS.find(p=>p.id===id),idFor=id=>"engine-service:"+id;
const fresh=()=>Object.fromEntries(ENGINE_PARTS.map(p=>[p.id,{detached:false,fasteners:Array(p.bolts).fill(true),inspected:false,cleaned:false,lubricated:false}]));
const movingParts=["pin","piston","rod","crank"];
const isTight=s=>!s.detached&&s.fasteners.every(Boolean);
const interpolate=(a,b,t)=>{const k=t*t*(3-2*t);return {...a,x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k+.09*Math.sin(Math.PI*t),z:a.z+(b.z-a.z)*k};};
export class EngineService{
 constructor(saved={}){
  this.loaded=saved?.loaded===true;this.parts=fresh();
  for(const p of ENGINE_PARTS){const s=saved?.parts?.[p.id];if(!s||!Array.isArray(s.fasteners)||s.fasteners.length!==p.bolts||!s.fasteners.every(v=>typeof v==="boolean"))continue;
   this.parts[p.id]={detached:p.id!=="case"&&s.detached===true&&s.fasteners.every(v=>!v),fasteners:s.fasteners.slice(),inspected:s.inspected===true,cleaned:s.cleaned===true,lubricated:s.lubricated===true&&s.cleaned===true};
  }
  this.tested=saved?.tested===true&&this.complete;this.motion=null;this.boltMotion=null;this.running=false;this.phase=0;
 }
 snapshot(){return {version:1,loaded:this.loaded,parts:copy(this.parts),tested:this.tested};}
 get complete(){return Object.values(this.parts).every(isTight);}
 get busy(){return this.running||!!this.motion||!!this.boltMotion;}
 accessible(id){const p=lookup(id);return !!p&&p.blockers.every(k=>this.parts[k].detached);}
 state(id){
  const p=lookup(id),s=this.parts[id],available=this.loaded&&!this.busy&&!!p&&!!s;
  if(!available)return {loosen:false,tighten:false,detach:false,fit:false,inspect:false,clean:false,lubricate:false};
  const access=this.accessible(id),mounted=!s.detached;
  if(id==="case")return {loosen:false,tighten:false,detach:false,fit:false,inspect:access,clean:access&&s.inspected&&!s.cleaned,lubricate:false};
  const supported=ENGINE_PARTS.filter(q=>q.blockers.includes(id)).every(q=>isTight(this.parts[q.id]));
  return {loosen:access&&mounted&&s.fasteners.some(Boolean),tighten:access&&mounted&&s.fasteners.some(v=>!v),
   detach:access&&mounted&&s.fasteners.every(v=>!v),fit:access&&s.detached&&supported,
   inspect:s.detached,clean:s.detached&&s.inspected&&!s.cleaned,lubricate:s.detached&&s.cleaned&&movingParts.includes(id)&&!s.lubricated};
 }
 bolt(id,direction,slot=null){
  if(![1,-1].includes(direction)||!this.state(id)[direction<0?"loosen":"tighten"])return false;
  const p=lookup(id),s=this.parts[id],i=slot??s.fasteners.findIndex(v=>v===(direction<0));
  if(!Number.isInteger(i)||i<0||i>=s.fasteners.length||s.fasteners[i]!== (direction<0))return false;
  const from=fasteners(p,this.pose(p),s)[i];s.fasteners[i]=direction>0;const to=fasteners(p,this.pose(p),s)[i];
  this.boltMotion={id:to.id,from,to,elapsed:0,duration:.8,tightening:direction>0};this.tested=false;return true;
 }
 movePart(id,detach){
  if(!this.state(id)[detach?"detach":"fit"])return false;
  const p=lookup(id),s=this.parts[id],from=this.pose(p);s.detached=detach;this.phase=0;this.tested=false;
  this.motion={id,from,to:this.pose(p),elapsed:0,duration:.8};return true;
 }
 maintain(id,action){
  if(!["inspect","clean","lubricate"].includes(action)||!this.state(id)[action])return false;
  this.parts[id][{inspect:"inspected",clean:"cleaned",lubricate:"lubricated"}[action]]=true;return true;
 }
 startTest(){if(!this.loaded||this.busy||!this.complete)return false;this.phase=0;this.running=true;this.tested=false;return true;}
 stopTest(){if(!this.running)return false;this.running=false;this.phase=0;return true;}
 tick(dt){
  if(!Number.isFinite(dt)||dt<=0)return false;
  for(const key of ["motion","boltMotion"]){const m=this[key];if(m){m.elapsed=Math.min(m.duration,m.elapsed+Math.min(dt,.1));if(m.elapsed>=m.duration)this[key]=null;}}
  if(!this.running)return false;
  this.phase+=Math.min(dt,.1)*tau*.75;
  if(this.phase<tau*2)return false;
  this.running=false;this.phase=0;this.tested=true;return true;
 }
 pose(p){
  if(this.motion?.id===p.id)return interpolate(this.motion.from,this.motion.to,this.motion.elapsed/this.motion.duration);
  if(this.parts[p.id].detached){
   const col=p.slot%3,row=Math.floor(p.slot/3);
   return pos(B.x+(col-1)*.49,B.top+.018,B.z-.22+row*.44);
  }
  const phase=this.phase,r=.025,l=.10,dy=r*Math.cos(phase)+Math.sqrt(l*l-(r*Math.sin(phase))**2)-l-r;
  return pos(ENGINE_STAND.x+p.x,ENGINE_STAND.y+p.y+(["piston","pin"].includes(p.id)?dy:0),ENGINE_STAND.z+p.z);
 }
 visuals(){
  if(!this.loaded)return [];
  const base=part("case",ENGINE_STAND,.32,.16,.30,dark);
  // Visible crank chamber, with an open side when the cover is removed.
  base.details=[box(0,0,0,.32,.035,.30,dark),box(-.145,.035,0,.028,.13,.30,steel),box(0,.035,-.135,.28,.13,.03,steel),box(0,.035,.135,.28,.13,.03,steel)];
  const items=[base];
  for(const p of ENGINE_PARTS){
   if(p.id==="case")continue;
   const s=this.parts[p.id],pose=this.pose(p);
   const v=visualPart(p,pose,s,this.running?this.phase:0);
   // During hand cranking, hide only the occluding cover/cylinder/head (view cutaway).
   if(!(this.running&&["cover","head","gasket","cylinder","plug"].includes(p.id)))items.push(v,...fasteners(p,pose,s).map(b=>this.boltMotion?.id===b.id?{...b,...boltRemovalPose(this.boltMotion)}:b));
  }
  return items;
 }
}
function box(x,y,z,w,h,d,color,extra={}){return {shape:"cube",x,y,z,w,h,d,color,...extra};}
function tube(x,y,z,w,h,d,color,extra={}){return {shape:"cylinder",x,y,z,w,h,d,color,...extra};}
function part(id,pose,w,h,d,color,extra={}){return {id:idFor(id),...pose,w,h,d,color,shape:"cube",...extra};}
function annulus(outer,inner,y,h,faces){
 const point=(r,a,k)=>[r*Math.cos(a),-r*Math.sin(a),k];
 for(let i=0;i<48;i++){const a=tau*i/48,b=tau*(i+1)/48,A=point(outer,a,y),B=point(outer,b,y),C=point(outer,b,y+h),D=point(outer,a,y+h),E=point(inner,a,y),F=point(inner,b,y),G=point(inner,b,y+h),H=point(inner,a,y+h);
  for(const v of [[A,D,C,B],[E,F,G,H],[E,A,B,F],[D,H,G,C]])faces.push({vertices:v});
 }
}
const rings=(()=>{const cyl=[],gasket=[];annulus(41,30,0,120,cyl);for(let i=0;i<5;i++)annulus(90,41,i*26,8,cyl);annulus(75,30,0,4,gasket);return {cylinder:packCadMesh(cyl),gasket:packCadMesh(gasket)};})();
function visualPart(p,pose,s,phase){
 const color=s.cleaned?steel:[.46,.49,.49],v=part(p.id,pose,p.w,p.h,p.d,color);
 const t=(...a)=>tube(...a),b=(...a)=>box(...a);
 if(rings[p.id]){const m=rings[p.id];return {...v,shape:"cube",cadMesh:m.mesh,w:m.width,h:m.height,d:m.depth,color:p.id==="gasket"?brass:color};}
 const rack=s.detached;
 if(p.id==="cover")v.details=[b(0,0,0,.035,.20,.24,color),t(-.006,.095,0,.13,.045,.13,dark,{axis:"x"})];
 if(p.id==="plug")v.details=[t(0,0,0,.015,.024,.015,steel),t(0,.024,0,.027,.018,.027,steel),t(0,.042,0,.018,.03,.018,[.91,.92,.86])];
 if(p.id==="head")v.details=[b(0,0,0,.19,.017,.19,color),b(0,.02,0,.14,.037,.14,dark),...Array.from({length:3},(_,i)=>b(0,.018+i*.012,0,.19,.004,.19,color))];
 if(p.id==="pin")v.details=[t(rack?-.034:0,rack?.009:0,0,.012,.068,.012,steel,{axis:"x"})];
 if(p.id==="piston")v.details=[t(0,0,0,.05994,.038,.05994,color),...Array.from({length:3},(_,i)=>t(0,.024+i*.005,0,.061,.002,.061,dark))];
 if(p.id==="rod"){const a=rack?0:-Math.asin(.025*Math.sin(phase)/.10);v.details=[b(0,0,0,.019,.10,.019,color,{rx:a}),t(-.012,0,0,.030,.024,.030,steel,{axis:"x"}),t(-.012,.10*Math.cos(a),.10*Math.sin(a),.022,.024,.022,steel,{axis:"x"})];if(!rack){v.y+=.025*Math.cos(phase);v.z+=.025*Math.sin(phase);}}
 if(p.id==="crank"){if(rack)v.y+=.045;v.wheelAngle=rack?0:phase;v.details=[t(-.115,0,0,.024,.23,.024,steel,{axis:"x"}),...[-.045,.025].map(x=>t(x,0,0,.078,.02,.078,color,{axis:"x"})),t(-.025,.025,0,.026,.07,.026,steel,{axis:"x"})];}
 return v;
}
function fasteners(p,pose,s){
 return s.fasteners.map((installed,i)=>{
  const axial=p.id==="cover"||p.id==="crank",a=tau*i/p.bolts+Math.PI/4,n=axial?[1,0,0]:[0,1,0],gap=installed?0:.06;
  const x=pose.x+(axial?p.w/2:Math.cos(a)*p.w*.41)+n[0]*gap,y=pose.y+(axial?p.h*.5+Math.cos(a)*p.h*.36:p.h)+n[1]*gap,z=pose.z+Math.sin(a)*p.d*.41;
  const d=.014;return {...part(p.id+":bolt:"+i,pos(x,y,z),d,d,d,installed?steel:brass),partId:p.id,boltIndex:i,normal:n,axis:axial?"x":"y",axisSign:1,fastenerType:p.type,spin:installed?0:BOLT_TURNS*tau,installed};
 });
}
export function engineServiceBenchVisuals(){
 const p=(id,x,y,z,w,h,d,color)=>part("bench-"+id,pos(x,y,z),w,h,d,color),out=[p("top",B.x,B.top-.085,B.z,B.width,.085,B.depth,[.32,.43,.48]),p("stand",ENGINE_STAND.x,B.top,ENGINE_STAND.z,.44,.025,.44,[.86,.58,.18])];
 for(const sx of [-1,1])for(const sz of [-1,1])out.push(p("leg"+sx+sz,B.x+sx*(B.width/2-.09),0,B.z+sz*(B.depth/2-.09),.09,B.top-.085,.09,dark));
 for(const k of ENGINE_PARTS.filter(p=>p.slot>=0)){const col=k.slot%3,row=Math.floor(k.slot/3);out.push(p("tray"+k.id,B.x+(col-1)*.49,B.top,B.z-.22+row*.44,.42,.018,.38,[.20,.29,.33]));}
 return out;
}
