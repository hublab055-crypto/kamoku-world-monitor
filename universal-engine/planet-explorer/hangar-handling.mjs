import {BUGGY_PARTS_RACK} from "./ship-hangar-layout.mjs?v=20261219-carousel-salvage";
import {FLOOR,transactFloor} from "./floor-fabrication.mjs";
export const LIFT=Object.freeze({x:-4.8,z:4.35,w:1.55,d:1.5,max:.95});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),eps=1e-6;
const fail=m=>{throw Error(m);};
export const CRANE_TRAVEL=Object.freeze({minX:BUGGY_PARTS_RACK.x-BUGGY_PARTS_RACK.width/2+.12,maxX:FLOOR.x+FLOOR.width/2-.08,minZ:BUGGY_PARTS_RACK.z-BUGGY_PARTS_RACK.depth/2+.12,maxZ:5.6});
export function craneHeadPosition(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const t=CRANE_TRAVEL;return {x:clamp(x,t.minX,t.maxX),z:clamp(z,t.minZ,t.maxZ)};
}
function envelope(parts){return parts.reduce((a,p)=>{const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),w=(c*p.w+s*p.d)/2,d=(s*p.w+c*p.d)/2;return [Math.min(a[0],p.x-w),Math.max(a[1],p.x+w),Math.min(a[2],p.y),Math.max(a[3],p.y+p.h),Math.min(a[4],p.z-d),Math.max(a[5],p.z+d)];},[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity]);}
const fitsLift=b=>b[0]>=LIFT.x-LIFT.w/2-eps&&b[1]<=LIFT.x+LIFT.w/2+eps&&b[4]>=LIFT.z-LIFT.d/2-eps&&b[5]<=LIFT.z+LIFT.d/2+eps;
const overlapsLift=b=>b[0]<LIFT.x+LIFT.w/2-eps&&b[1]>LIFT.x-LIFT.w/2+eps&&b[4]<LIFT.z+LIFT.d/2-eps&&b[5]>LIFT.z-LIFT.d/2+eps;
export class HangarHandling{
 constructor(saved={}){this.height=Number.isFinite(saved.height)?clamp(saved.height,0,LIFT.max):0;this.hook=null;const head=craneHeadPosition(saved.x,saved.z)??{x:FLOOR.x,z:FLOOR.z};this.x=head.x;this.z=head.z;this.y=2.25;this.preview=null;}
 snapshot(){return {height:this.height,x:this.x,z:this.z};}
 aligned(x,z,tolerance=.22){return !this.hook&&Math.hypot(x-this.x,z-this.z)<=tolerance;}
 moveHead(x,z){if(this.hook)return false;const p=craneHeadPosition(x,z);if(!p)return false;Object.assign(this,p);this.preview=null;this.y=2.25;return true;}
 grab(floor,id){if(this.hook)fail("先に吊り具を解除");const group=floor.group(id),b=envelope(group);if(b[3]>2.25)fail("吊り代不足");this.hook=id;this.follow(floor);}
 follow(floor){if(!this.hook)return;if(!floor.get(this.hook)){this.hook=null;return;}const b=envelope(floor.group(this.hook));this.x=(b[0]+b[1])/2;this.z=(b[4]+b[5])/2;this.y=b[3]+.06;}
 move(floor,dx,dy,dz){if(!this.hook)fail("吊り対象を選択");const b=envelope(floor.group(this.hook));if(b[3]+dy>2.25+eps)fail("巻上げ上限");floor.move(this.hook,dx,dy,dz,0);this.follow(floor);}
 release(floor){if(!this.hook)fail("吊り対象がありません");const b=envelope(floor.group(this.hook));if(Math.abs(b[2])>eps&&!(fitsLift(b)&&Math.abs(b[2]-this.height)<eps))fail("床または昇降台まで下ろしてください");this.hook=null;this.y=2.25;}
 lower(floor){if(!this.hook)fail("吊り対象がありません");const b=envelope(floor.group(this.hook)),target=fitsLift(b)?this.height:0;if(b[2]<target-eps)fail("昇降台との干渉");this.move(floor,0,target-b[2],0);}
 lift(floor,delta){if(this.hook)fail("吊り具を解除してから昇降");const next=clamp(this.height+delta,0,LIFT.max),dy=next-this.height;if(!dy)return;const seen=new Set(),loads=[];for(const p of floor.parts){if(seen.has(p.id))continue;const g=floor.group(p.id);g.forEach(q=>seen.add(q.id));const b=envelope(g);if(!overlapsLift(b))continue;if(!fitsLift(b)||Math.abs(b[2]-this.height)>eps)fail("昇降台の周囲または荷物底面を確認");loads.push(g[0].id);}
 if(loads.length>1)fail("複数荷物は締結して一体化してください");if(loads.length)floor.move(loads[0],0,dy,0,0);this.height=next;}
 visuals(floor,load=null){this.follow(floor);const x=load?.x??this.preview?.x??this.x,z=load?.z??this.preview?.z??this.z,y=load?load.y+load.h+.06:this.y;const yellow=[.92,.66,.16],steel=[.40,.50,.56],dark=[.20,.26,.30],part=(id,x,y,z,w,h,d,color)=>({id,shape:"cube",x,y,z,w,h,d,color,yaw:0});const t=CRANE_TRAVEL,railZ=(t.minZ+t.maxZ)/2,railX=(t.minX+t.maxX)/2;
 return [
 ...[t.minX,t.maxX].map((rx,i)=>part("crane-rail"+i,rx,2.76,railZ,.12,.13,t.maxZ-t.minZ+.22,steel)),
 part("crane-bridge",railX,2.59,z,t.maxX-t.minX+.22,.16,.20,yellow),
 part("crane-trolley",x,2.45,z,.30,.18,.34,dark),
 part("crane-wire",x,y,z,.025,Math.max(.02,2.45-y),.025,dark),
 part("crane-hook",x,y-.05,z,.13,.10,.13,yellow),
 part("lift-top",LIFT.x,this.height-.06,LIFT.z,LIFT.w,.06,LIFT.d,yellow),
 ...[-1,1].map(s=>part("lift-post"+s,LIFT.x+s*.55,0,LIFT.z,.12,Math.max(.02,this.height-.06),.18,steel))
 ];}
}
export function handlingAction(model,ledger,action){if(model.removalMotion||model.drive||model.fleet?.drive)return {ok:false,message:"走行中は操作不可"};const h=model.handling,before={height:h.height,hook:h.hook,x:h.x,y:h.y,z:h.z};const r=transactFloor(model,ledger,f=>action(h,f));if(!r.ok)Object.assign(h,before);return r;}
export function installHandling(panel,model,ledger,enabled,log){const section=document.createElement("details");section.innerHTML='<summary>天井クレーン・昇降台</summary><small>床上部品・締結グループ用（仮想吊り具）</small><select data-h-part></select><div><button data-h="grab">吊り具取付</button><button data-h="lower">着床</button><button data-h="release">解除</button></div><label>移動量 mm <input data-h-step type="number" min="10" max="500" value="100" style="width:70px"></label><div><button data-h="x-">X−</button><button data-h="x+">X＋</button><button data-h="z-">Z−</button><button data-h="z+">Z＋</button><button data-h="y-">巻下</button><button data-h="y+">巻上</button></div><div><button data-h="lift+">昇降台↑</button><button data-h="lift-">昇降台↓</button></div><small data-h-info></small>';
 const q=k=>section.querySelector("[data-h-"+k+"]");let stamp="";
 function refresh(){const f=model.floor,h=model.handling,ids=f.parts.map(p=>p.id).join("|");if(ids!==stamp){const old=q("part").value;q("part").replaceChildren(new Option("選択",""),...f.parts.map(p=>new Option(p.name+" #"+p.id.slice(-6),p.id)));q("part").value=old;stamp=ids;}q("info").textContent="吊り具 "+(h.hook?"取付中":"未取付")+"｜昇降台 "+Math.round(h.height*1000)+" mm";}
 section.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button[data-h]");if(!b||!enabled())return;const a=b.dataset.h;const r=handlingAction(model,ledger,(h,f)=>{if(a==="grab")h.grab(f,q("part").value);else if(a==="release")h.release(f);else if(a==="lower")h.lower(f);else{const n=Number(q("step").value)/1000;if(!Number.isFinite(n)||n<.01||n>.5)fail("移動量10〜500mm");const d=a.endsWith("-")?-n:n;if(a.startsWith("lift"))h.lift(f,d);else if(!h.hook&&["x","z"].includes(a[0])){if(!h.moveHead(h.x+(a[0]==="x"?d:0),h.z+(a[0]==="z"?d:0)))fail("クレーン位置を確認");}else h.move(f,a[0]==="x"?d:0,a[0]==="y"?d:0,a[0]==="z"?d:0);}});log(r.message);refresh();});
 panel.append(section);return {update(){section.hidden=!!model.drive||!!model.fleet?.drive;if(section.hidden)section.open=false;if(section.open)refresh();}};}
