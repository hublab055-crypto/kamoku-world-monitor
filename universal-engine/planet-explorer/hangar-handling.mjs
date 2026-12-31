import {transportTargets,resolveTarget,installTargetMarkers} from "./gantry-targets.mjs?v=20261231-bridge-decisions";
import {BUGGY_PARTS_RACK,UPPER_Y} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {GANTRY_STATIONS,GANTRY_BOUNDS,CRANE_HANDS,SAFE_HEAD_Y,cargoItem,cargoGeometry,cargoVisual,pickCargo,placeCargo} from "./gantry-cargo.mjs?v=20261231-bridge-decisions";
import {axisQuat,rotateVec} from "./assembly-pose.mjs";
import {checkedOrientation,gantryJointPose,validatedGantryAxes,gantryExtents,gantryPartAt,uprightGantryYaw} from "./gantry-pose.mjs?v=20261222-walk-clearance";
import {FLOOR,transactFloor} from "./floor-fabrication.mjs?v=20261222-walk-clearance";
export const LIFT=Object.freeze({x:-1,z:-6.75,w:1.55,d:1.5,max:.95});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),eps=1e-6;
const fail=m=>{throw Error(m);};
export const CRANE_TRAVEL=GANTRY_BOUNDS;
export function craneHeadPosition(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 const t=CRANE_TRAVEL;return {x:clamp(x,t.minX,t.maxX),z:clamp(z,t.minZ,t.maxZ)};
}
function envelope(parts){return parts.reduce((a,p)=>{const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),w=(c*p.w+s*p.d)/2,d=(s*p.w+c*p.d)/2;return [Math.min(a[0],p.x-w),Math.max(a[1],p.x+w),Math.min(a[2],p.y),Math.max(a[3],p.y+p.h),Math.min(a[4],p.z-d),Math.max(a[5],p.z+d)];},[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity]);}
const fitsLift=b=>b[0]>=LIFT.x-LIFT.w/2-eps&&b[1]<=LIFT.x+LIFT.w/2+eps&&b[4]>=LIFT.z-LIFT.d/2-eps&&b[5]<=LIFT.z+LIFT.d/2+eps;
const overlapsLift=b=>b[0]<LIFT.x+LIFT.w/2-eps&&b[1]>LIFT.x-LIFT.w/2+eps&&b[4]<LIFT.z+LIFT.d/2-eps&&b[5]>LIFT.z-LIFT.d/2+eps;
export class HangarHandling{
 constructor(saved={}){this.height=Number.isFinite(saved.height)?clamp(saved.height,0,LIFT.max):0;this.hook=null;const head=craneHeadPosition(saved.x,saved.z)??{x:FLOOR.x,z:FLOOR.z};this.x=head.x;this.z=head.z;this.y=SAFE_HEAD_Y;this.preview=null;this.hand=Object.hasOwn(CRANE_HANDS,saved.hand)?saved.hand:"hook";this.yaw=Number.isFinite(saved.yaw)?saved.yaw:0;this.stopped=false;this.transit=null;this.cargo=null;this.serviceStock=null;
  // Keep unreadable stock in the save instead of discarding it.
  this.cargoError=null;
  for(const [k,v] of [["cargo","cargoGeometry"],["serviceStock","serviceGeometry"]])if(saved[k]){this[k]=saved[k];try{this[k]=cargoItem(saved[k]);this[v]=cargoGeometry(this[k]);}catch(e){this.cargoError=e.message;}}
  try{this.setOrientation(saved.orientation??axisQuat([0,1,0],this.yaw),saved.axes);}catch(e){this.setOrientation();this.cargoError=e.message;}
  if(this.cargo&&Number.isFinite(saved.y))this.y=clamp(saved.y,.3,SAFE_HEAD_Y);
 }
 snapshot(){return {height:this.height,x:this.x,z:this.z,hand:this.hand,yaw:this.yaw,orientation:this.orientation,axes:this.axes,y:this.y,cargo:this.cargo,serviceStock:this.serviceStock};}
 cargoState(){return {x:this.x,y:this.y,z:this.z,yaw:this.yaw,orientation:this.orientation,axes:this.axes,hand:this.hand,cargo:this.cargo,cargoGeometry:this.cargoGeometry,serviceStock:this.serviceStock,serviceGeometry:this.serviceGeometry,transit:this.transit,preview:this.preview};}
 restoreCargoState(v){Object.assign(this,v);}
 setOrientation(q,axes){this.orientation=checkedOrientation(q);this.axes=validatedGantryAxes(this.orientation,axes);this.yaw=uprightGantryYaw(this.orientation)??0;}
 selectHand(hand){if(this.stopped||this.hook||this.cargo||!Object.hasOwn(CRANE_HANDS,hand))fail("荷物を置いてからハンドを交換してください");this.hand=hand;this.setOrientation();}
 gotoStation(station){const p=GANTRY_STATIONS[station];if(!p||this.hook||this.stopped||this.cargoError||this.transit)fail("移動先または把持状態を確認してください");
  const start={x:this.x,z:this.z};this.y=SAFE_HEAD_Y;if(!this.moveHead(p.x,p.z))fail("走行範囲外");
  const distance=Math.hypot(this.x-start.x,this.z-start.z);if(distance>.05){this.transit={start,end:{x:this.x,z:this.z},elapsed:0,duration:Math.max(.25,distance/2)};this.preview=start;}
 }
 tick(dt){if(!this.transit||this.stopped||!Number.isFinite(dt)||dt<=0)return;const t=this.transit;t.elapsed=Math.min(t.duration,t.elapsed+Math.min(dt,.2));const a=t.elapsed/t.duration,k=a*a*(3-2*a);this.preview={x:t.start.x+(t.end.x-t.start.x)*k,z:t.start.z+(t.end.z-t.start.z)*k};if(a>=1){this.transit=null;this.preview=null;}}

 jog(floor,axis,amount){if(this.stopped||this.cargoError||!Number.isFinite(amount))fail("停止状態を確認してください");
  if(["a","b","c"].includes(axis)){
   if(this.hand==="hook")fail("ロボットハンドを選択");
   if(this.transit)fail("移動が完了してから回転してください");
   if(this.hook){
    if(axis!=="c")fail("床上締結品はC軸水平回転のみ対応");
    floor.move(this.hook,0,0,0,amount);this.follow(floor);this.yaw+=amount;this.setOrientation(axisQuat([0,1,0],this.yaw));
   }else{
    if(this.y<SAFE_HEAD_Y-eps)fail("回転前に安全高さまで上昇してください");
    const axes=this.axes.slice(),i="abc".indexOf(axis);axes[i]=(axes[i]+amount)%(2*Math.PI);this.setOrientation(gantryJointPose(axes),axes);
   }
   return;
  }
  const dx=axis==="x"?amount:0,dy=axis==="y"?amount:0,dz=axis==="z"?amount:0;
  if(this.hook){this.move(floor,dx,dy,dz);return;}
  if(this.cargo&&(dx||dz)&&this.y<SAFE_HEAD_Y-eps)fail("安全搬送高さまで上昇してください");
  if(dy){if(this.cargo)fail("設備間搬送品は受渡しコマンドで着脱してください");this.y=clamp(this.y+dy,.15,SAFE_HEAD_Y);return;}
  if(!this.moveHead(this.x+dx,this.z+dz))fail("走行範囲を確認");
 }
 aligned(x,z,tolerance=.22){return !this.stopped&&!this.transit&&!this.cargo&&!this.hook&&Math.hypot(x-this.x,z-this.z)<=tolerance;}
 moveHead(x,z){if(this.stopped||this.transit||this.hook||this.cargoError||this.cargo&&this.y<SAFE_HEAD_Y-eps)return false;const p=craneHeadPosition(x,z);if(!p)return false;Object.assign(this,p);this.preview=null;this.y=2.25;return true;}
 grab(floor,id){if(this.stopped||this.cargo||this.cargoError)fail("先に搬送品を設置してください");if(this.hook)fail("先に吊り具を解除");const group=floor.group(id),b=envelope(group);if(b[3]>2.25)fail("吊り代不足");const x=(b[0]+b[1])/2,z=(b[4]+b[5])/2,t=CRANE_TRAVEL;if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)fail("クレーン走行範囲外");if(this.hand!=="hook"&&Math.max(b[1]-b[0],b[5]-b[4])>.65)fail("ロボットハンドの把持範囲650mmを超過");this.hook=id;this.setOrientation(axisQuat([0,1,0],this.yaw));this.follow(floor);}
 follow(floor){if(!this.hook)return;if(!floor.get(this.hook)){this.hook=null;return;}const b=envelope(floor.group(this.hook));this.x=(b[0]+b[1])/2;this.z=(b[4]+b[5])/2;this.y=b[3]+.06;}
 move(floor,dx,dy,dz){if(this.stopped)fail("非常停止中");if(!this.hook)fail("吊り対象を選択");const b=envelope(floor.group(this.hook));if(b[3]+dy>2.25+eps)fail("巻上げ上限");const x=(b[0]+b[1])/2+dx,z=(b[4]+b[5])/2+dz,t=CRANE_TRAVEL;if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ)fail("クレーン走行範囲外");// Check the swept path of the load in small increments before committing it.
  const g=floor.group(this.hook),ids=g.map(p=>p.id),n=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.04));for(let i=1;i<=n;i++)floor.check(g.map(p=>({...p,x:p.x+dx*i/n,y:p.y+dy*i/n,z:p.z+dz*i/n})),ids);
  floor.move(this.hook,dx,dy,dz,0);this.follow(floor);}
 release(floor){if(this.stopped)fail("非常停止中");if(!this.hook)fail("吊り対象がありません");const b=envelope(floor.group(this.hook));if(Math.abs(b[2])>eps&&!(fitsLift(b)&&Math.abs(b[2]-this.height)<eps))fail("床または昇降台まで下ろしてください");this.hook=null;this.y=2.25;this.setOrientation();}
 lower(floor){if(!this.hook)fail("吊り対象がありません");const b=envelope(floor.group(this.hook)),target=fitsLift(b)?this.height:0;if(b[2]<target-eps)fail("昇降台との干渉");this.move(floor,0,target-b[2],0);}
 lift(floor,delta){if(this.stopped||this.cargo)fail("搬送品を設置してください");if(this.hook)fail("吊り具を解除してから昇降");const next=clamp(this.height+delta,0,LIFT.max),dy=next-this.height;if(!dy)return;const seen=new Set(),loads=[];for(const p of floor.parts){if(seen.has(p.id))continue;const g=floor.group(p.id);g.forEach(q=>seen.add(q.id));const b=envelope(g);if(!overlapsLift(b))continue;if(!fitsLift(b)||Math.abs(b[2]-this.height)>eps)fail("昇降台の周囲または荷物底面を確認");loads.push(g[0].id);}
 if(loads.length>1)fail("複数荷物は締結して一体化してください");if(loads.length)floor.move(loads[0],0,dy,0,0);this.height=next;}
 wristVisuals(x,y,z,yellow,steel,dark){
  const q=this.orientation,pivot=[x,y-.20,z],g=this.cargoGeometry;
  const r=g?Math.max(g.w,g.d)/2+.025:.18,jawH=g?Math.max(.10,g.h+.025):.12,palmY=g?g.h/2+.045:.12;
  const node=(id,w,h,d,offset,color)=>{
   const r=rotateVec(q,offset);return gantryPartAt(id,{w,h,d},q,pivot.map((v,i)=>v+r[i]),color);
  };
  const mount={id:"crane-wrist",shape:"cube",x,y:y-.105,z,w:.10,h:.10,d:.10,yaw:0,color:dark};
  return [mount,node("crane-palm",.19,.055,.19,[0,palmY,0],yellow),
   ...Array.from({length:this.hand==="jaw3"?3:2},(_,i)=>{
    const a=i*Math.PI*2/(this.hand==="jaw3"?3:2);
    return node("crane-jaw"+i,.035,jawH,.035,[Math.cos(a)*r,0,Math.sin(a)*r],steel);
   })];
 }
 visuals(floor,load=null){this.follow(floor);const x=load?.x??this.preview?.x??this.x,z=load?.z??this.preview?.z??this.z,y=load?load.y+load.h+.06:this.y;const yellow=[.92,.66,.16],steel=[.40,.50,.56],dark=[.20,.26,.30],part=(id,x,y,z,w,h,d,color)=>({id,shape:"cube",x,y,z,w,h,d,color,yaw:0});const t=CRANE_TRAVEL,railZ=(t.minZ+t.maxZ)/2,railX=(t.minX+t.maxX)/2;
 return [
 ...[t.minX,t.maxX].map((rx,i)=>part("crane-rail"+i,rx,UPPER_Y-.44,railZ,.12,.13,t.maxZ-t.minZ+.22,steel)),
 part("crane-bridge",railX,UPPER_Y-.61,z,t.maxX-t.minX+.22,.16,.20,yellow),
 part("crane-trolley",x,UPPER_Y-.75,z,.30,.18,.34,dark),
 part("crane-wire",x,y,z,this.hand==="hook"?.025:.075,Math.max(.02,UPPER_Y-.75-y),this.hand==="hook"?.025:.075,dark),
 ...(this.hand==="hook"?[part("crane-hook",x,y-.05,z,.13,.10,.13,yellow)]:this.hook||load?[
  part("crane-palm",x,y-.045,z,.19,.075,.19,yellow),
  ...Array.from({length:this.hand==="jaw3"?3:2},(_,i)=>{const a=this.yaw+i*Math.PI*2/(this.hand==="jaw3"?3:2);return part("crane-jaw"+i,x+Math.cos(a)*.11,y-.16,z+Math.sin(a)*.11,.04,.12,.04,steel);})
 ]:this.wristVisuals(x,y,z,yellow,steel,dark)),
 ...(this.cargo&&this.cargoGeometry?[cargoVisual(this.cargo,this.cargoGeometry,x,y-.20,z,this.orientation)]:[]),
 ...(this.serviceStock&&this.serviceGeometry?[cargoVisual(this.serviceStock,this.serviceGeometry,GANTRY_STATIONS.service.x,GANTRY_STATIONS.service.y+gantryExtents(this.serviceGeometry,checkedOrientation(this.serviceStock.orientation))[1],GANTRY_STATIONS.service.z,checkedOrientation(this.serviceStock.orientation),"service-cargo")]:[]),
 part("lift-top",LIFT.x,this.height-.06,LIFT.z,LIFT.w,.06,LIFT.d,yellow),
 ...[-1,1].map(s=>part("lift-post"+s,LIFT.x+s*.55,0,LIFT.z,.12,Math.max(.02,this.height-.06),.18,steel))
 ];}
}
export function handlingAction(model,ledger,action){if(model.handling.transit||model.removalMotion||model.drive||model.fleet?.drive)return {ok:false,message:"走行中は操作不可"};const h=model.handling,before={...h.cargoState(),height:h.height,hook:h.hook};const r=transactFloor(model,ledger,f=>action(h,f));if(!r.ok)Object.assign(h,before);return r;}
export function installHandling(panel,model,ledger,enabled,log,container=panel.parentElement){
 const section=document.createElement("details");section.innerHTML=`<summary>天井ロボットクレーン</summary>
 <div><label>ハンド <select data-h-hand></select></label> <button type="button" data-h="hand">交換</button></div>
 <div><label>運搬対象 <select data-h-target style="max-width:100%"></select></label>
 <button type="button" data-h="mark" aria-pressed="false">画面で選択</button>
 <output data-h-selected aria-live="polite" style="display:block;color:#ffda78;overflow-wrap:anywhere"></output>
 <button type="button" data-h="pick">把持</button> <button type="button" data-h="grab">吊り具取付</button></div>
 <div><label>搬送先 <select data-h-dest></select></label><button type="button" data-h="goto">移動</button><button type="button" data-h="place">設置</button></div>
 <details><summary>床上・重量物</summary><div><button data-h="lower">着床</button><button data-h="release">解除</button></div><div><button data-h="lift+">昇降台↑</button><button data-h="lift-">昇降台↓</button></div></details>
 <label>送り mm <select data-h-step><option>1</option><option>10</option><option selected>100</option><option>500</option></select></label>
 <label>回転送り ° <select data-h-angle><option>1</option><option selected>15</option><option>45</option><option>90</option><option>180</option></select></label>
 <div style="display:flex;gap:4px;flex-wrap:wrap" data-h-dials></div><button type="button" data-h="upright">姿勢原点</button>
 <div><button type="button" data-h="stop">非常停止</button> <button type="button" data-h="reset">停止解除</button></div><output data-h-info style="white-space:pre-line"></output>`;
 const q=k=>section.querySelector("[data-h-"+k+"]");
 q("hand").replaceChildren(...Object.entries(CRANE_HANDS).map(([k,v])=>new Option(v.label,k)));q("hand").value=model.handling.hand;
 q("dest").replaceChildren(...Object.entries(GANTRY_STATIONS).map(([k,v])=>new Option(v.label,k)));
 q("dest").value="service";
 // Rotary touch controls reuse angular displacement, with +/- buttons for accessibility.
 for(const [axis,label] of [["x","X"],["z","Y"],["y","Z"],["a","A"],["b","B"],["c","C"]]){
  const wrap=document.createElement("div");wrap.style.cssText="text-align:center;width:58px";
  const dial=document.createElement("button");dial.type="button";dial.setAttribute("aria-label",label+"軸操作ダイヤル");
  dial.textContent=label+" ◉";dial.style.cssText="width:54px;height:54px;border-radius:50%;touch-action:none";
  let pointer=null,total=0,angle=0;
  const ang=e=>{const r=dial.getBoundingClientRect();return Math.atan2(e.clientY-r.y-r.height/2,e.clientX-r.x-r.width/2);};
  dial.onpointerdown=e=>{if(!enabled()||model.handling.stopped)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;total=0;angle=ang(e);dial.setPointerCapture?.(pointer);};
  dial.onpointermove=e=>{if(pointer!==e.pointerId)return;const a=ang(e),delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));angle=a;total+=delta;};
  dial.onpointerup=e=>{if(pointer!==e.pointerId)return;pointer=null;const ticks=Math.trunc(total/(Math.PI/6));if(ticks)runJog(axis,ticks);};
  dial.onpointercancel=()=>{pointer=null;};dial.onlostpointercapture=()=>{pointer=null;};
  wrap.append(dial);
  for(const [sign,t] of [[-1,"−"],[1,"＋"]]){const b=document.createElement("button");b.type="button";b.textContent=t;b.setAttribute("aria-label",label+t);b.onclick=e=>{e.stopPropagation();runJog(axis,sign);};wrap.append(b);}q("dials").append(wrap);
 }
 let stamp="",targets=[],marking=false,lastRefresh=0;
 const list=q("target"),mark=section.querySelector('[data-h="mark"]');
 const canSelect=()=>panel.open&&!panel.hidden&&section.open&&!section.hidden&&enabled()&&!model.handling.hook&&!model.handling.cargo&&!model.handling.transit&&!model.handling.stopped&&!model.handling.cargoError;
 function setMarking(value){
  marking=value;mark.textContent=value?"番号を隠す":"画面で選択";mark.setAttribute("aria-pressed",String(value));
  if(!value)draw(null,[],null);
 }
 const draw=installTargetMarkers(container,key=>{
  if(!canSelect()||!marking)return;
  syncTargets();list.value=key;refresh();
 });
 function syncTargets(){
  lastRefresh=performance.now();targets=transportTargets(model,ledger);
  const next=JSON.stringify(targets.map(t=>[t.key,t.label]));
  if(next===stamp)return;
  stamp=next;const old=list.value;
  list.replaceChildren(new Option(targets.length?"対象を選択":"運搬できる対象なし",""),...targets.map((t,i)=>new Option((i+1)+" · "+t.label,t.key)));
  list.value=targets.some(t=>t.key===old)?old:"";
 }
 function refresh(){
  const h=model.handling,ready=canSelect();
  if(ready&&performance.now()-lastRefresh>=250)syncTargets();
  if(!ready){if(marking)setMarking(false);list.value="";}
  const target=targets.find(t=>t.key===list.value);
  list.disabled=mark.disabled=!ready;
  q("selected").textContent=target?target.label+(target.hookOnly?" ｜ 吊り具取付":h.hand==="hook"?" ｜ 把持には爪ハンドに交換":""):marking?"画面上の番号をタップ":"";
  section.querySelector('[data-h="pick"]').disabled=!target||target.hookOnly||h.hand==="hook";
  section.querySelector('[data-h="grab"]').disabled=target?.station!=="floor";
  const [a,b,c]=h.axes.map(v=>Math.round(v*180/Math.PI)||0);q("info").textContent=(h.stopped?"非常停止｜":h.transit?"搬送中｜":"")+CRANE_HANDS[h.hand].label+"｜"+(h.cargo?h.cargo.name:h.hook?"床上部品保持中":"空")+"\nX "+Math.round(h.x*1000)+" Y "+Math.round(h.z*1000)+" Z "+Math.round(h.y*1000)+" mm / A "+a+"° B "+b+"° C "+c+"°"+(h.cargoError?"｜保存品要確認: "+h.cargoError:"");
 }
 function report(r){log(r.message);refresh();}
 function runJog(axis,ticks){if(!enabled())return;const n=Number(q("step").value)/1000;report(handlingAction(model,ledger,(h,f)=>h.jog(f,axis,["a","b","c"].includes(axis)?ticks*Number(q("angle").value)*Math.PI/180:ticks*n)));}
 list.onchange=refresh;
 section.addEventListener("toggle",()=>{if(canSelect())syncTargets();refresh();});
 section.addEventListener("click",e=>{e.stopPropagation();const b=e.target.closest("button[data-h]");if(!b||!enabled())return;const a=b.dataset.h,h=model.handling;
  if(a==="stop"||a==="reset"){h.stopped=a==="stop";if(!h.transit)h.preview=null;refresh();return;}
  if(h.stopped||h.cargoError){log("非常停止または保存品を確認");return;}
  if(a==="mark"){if(canSelect()){syncTargets();setMarking(!marking);refresh();}return;}
  if(a==="pick"||a==="grab"){
   if(!canSelect())return;
   const t=resolveTarget(model,ledger,list.value);
   if(!t){syncTargets();refresh();log("運搬対象を再選択してください");return;}
   if(a==="grab"&&t.station==="floor")report(handlingAction(model,ledger,(head,f)=>head.grab(f,t.id)));
   else if(a==="pick"&&!t.hookOnly)report(pickCargo(model,ledger,t.station,t.id));
   return;
  }
  if(a==="place"){report(placeCargo(model,ledger,q("dest").value));return;}
  report(handlingAction(model,ledger,(h,f)=>{if(a==="upright"){if(h.hook||h.y<SAFE_HEAD_Y-eps)fail("吊り具を解除し安全高さにしてください");h.setOrientation();}else if(a==="hand")h.selectHand(q("hand").value);else if(a==="goto")h.gotoStation(q("dest").value);else if(a==="release")h.release(f);else if(a==="lower")h.lower(f);else if(a.startsWith("lift"))h.lift(f,(a.endsWith("-")?-1:1)*Number(q("step").value)/1000);}));
 });
 panel.append(section);return {
  updateSpatial(project){if(marking)draw(canSelect()?project:null,targets,list.value);},
  update(){if(marking&&!canSelect())setMarking(false);section.hidden=!!model.drive||!!model.fleet?.drive;if(section.hidden)section.open=false;if(section.open)refresh();}};
}

