import {packCadMesh} from "./cad-mesh-geometry.mjs";
// CAD coordinates in mm: X along lathe spindle, Z vertical on mill.
export const MACHINES=Object.freeze({lathe:{x:3.05,z:-1.35,width:1.45,depth:1.35},mill:{x:3.05,z:.30,width:1.45,depth:1.35}});
export const N=24, PITCH=5, SIZE=N*PITCH;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const idx=(x,y,z)=>x+N*(y+N*z);
const inside=(x,y,z)=>[x,y,z].every(v=>v>=0&&v<N);
const center=i=>(i+.5)*PITCH-SIZE/2;
export class ManualMachine{
 constructor(kind){if(!MACHINES[kind])throw Error("machine");this.kind=kind;this.cells=new Uint8Array(N**3);this.clamped=false;this.running=false;this.tool=kind==="lathe"?"turn":"mill";this.position=[0,0,65];this.angle=0;this.diameter=20;this.pitch=10;this.feed=5;this.revision=0;this.load();}
 load(){if(this.running)return false;this.cells.fill(0);for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(this.kind==="mill"||Math.hypot(center(y),center(z))<=SIZE/2)this.cells[idx(x,y,z)]=1;this.clamped=false;this.position=[0,0,65];this.revision++;return true;}
 clampStock(){if(this.running)return false;this.clamped=!this.clamped;return true;}
 start(){if(!this.clamped||!this.count())return false;this.running=true;return true;}
 stop(){this.running=false;}
 count(){return this.cells.reduce((a,b)=>a+b,0);}
 setTool(tool){if(this.running||!(this.kind==="lathe"?["turn","drill","tap"]:["mill","drill","tap"]).includes(tool))return false;this.tool=tool;return true;}
 setAngle(deg){if(this.running||!Number.isFinite(deg))return false;this.angle=clamp(deg,-90,90);return true;}
 move(axis,delta){if(!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(delta)||Math.abs(delta)>240)return false;const a=[...this.position],b=[...a];b[axis]=clamp(a[axis]+delta,-100,100);if(a[axis]===b[axis])return true;
  if(this.running&&this.clamped){const steps=Math.max(1,Math.ceil(Math.abs(b[axis]-a[axis])/(PITCH/2)));let changed=0;for(let s=1;s<=steps;s++){const q=a.map((v,i)=>v+(b[i]-v)*s/steps);changed+=this.cut(q);}if(changed)this.revision++;}
  this.position=b;return true;
 }
 cut(q){let n=0;const a=this.angle*Math.PI/180;const direction=this.kind==="lathe"?[Math.cos(a),0,Math.sin(a)]:[Math.sin(a),0,-Math.cos(a)];const r=this.diameter/2;
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=idx(x,y,z);if(!this.cells[i])continue;const X=center(x),Y=center(y),Z=center(z);let hit=false;
  if(this.tool==="turn")hit=Math.abs(X-q[0])<=Math.max(PITCH/2,r)&&Math.hypot(Y,Z)>=Math.hypot(q[1],q[2]);
  else{const d=[X-q[0],Y-q[1],Z-q[2]],along=d.reduce((s,v,j)=>s+v*direction[j],0),rad=Math.sqrt(Math.max(0,d.reduce((s,v)=>s+v*v,0)-along*along));
   // Tool tip at q, cutting body trails behind it. Indexed drill/tap does not spin stock.
   const depth=this.tool==="mill"?25:60;hit=along<=PITCH/2&&along>=-depth&&rad<=r;
   if(hit&&this.tool==="tap"&&rad>Math.max(0,r-PITCH)){const axial=X*direction[0]+Z*direction[2],theta=Math.atan2(Y,-X*direction[2]+Z*direction[0]);const phase=((axial/this.pitch-theta/(2*Math.PI))%1+1)%1;hit=phase<.45;}}
  if(hit){this.cells[i]=0;n++;}
 }return n;}
 faces(){const faces=[];for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){if(!this.cells[idx(x,y,z)])continue;const a=[x,y,z];for(let k=0;k<3;k++)for(const sign of [-1,1]){const b=[...a];b[k]+=sign;if(inside(...b)&&this.cells[idx(...b)])continue;const u=(k+1)%3,v=(k+2)%3;let corners=[[0,0],[1,0],[1,1],[0,1]];if(sign<0)corners=corners.reverse();faces.push({vertices:corners.map(([s,t])=>{const q=a.map(i=>i*PITCH-SIZE/2);q[k]+=sign>0?PITCH:0;q[u]+=s*PITCH;q[v]+=t*PITCH;return q;})});}}return faces;}
 part(){const m=packCadMesh(this.faces());return {shape:"cube",cadMesh:m.mesh,width:m.width,height:m.height,depth:m.depth,x:0,z:0,offsetY:0,rotation:0,rx:0,ry:0,rz:0,color:[.66,.70,.75]};}
 store(world,name){if(this.running||this.clamped||!this.count()||!name?.trim())return {ok:false,message:"停止・固定解除し、部品名を入力してください"};try{return world.storeCAD({name:name.trim(),parts:[this.part()]});}catch(e){return {ok:false,message:e.message};}}
}
export function nearMachine(interior,kind){const m=MACHINES[kind];return !!m&&!!interior&&!interior.seated&&Math.hypot(interior.x-m.x,interior.z-m.z)<1.75&&interior.z>-4.6&&interior.z<4.3;}
export function handwheelPoints(kind){const m=MACHINES[kind];return [0,1,2].map((axis)=>({axis,x:m.x-.78,y:.95,z:m.z+(axis-1)*.32}));}
export function wheelAngle(point,center){return Math.atan2(point.y-center.y,point.z-center.z);}
export function wheelDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
