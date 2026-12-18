import {HangarHandling,installHandling} from "./hangar-handling.mjs";
import {VehicleFleet,collides} from "./vehicle-fleet.mjs?v=20261218-hatch-drive";
import {installVehicleFleet} from "./vehicle-fleet-ui.mjs?v=20261218-hatch-drive";
import {FloorFabrication,engineVisual,frameVisual} from "./floor-fabrication.mjs";
import {installFloorFabrication} from "./floor-fabrication-ui.mjs";
import {platePreview,exchangeBuggyPlate,DRIVE_PART_SLOTS,drivePartPreview,exchangeBuggyDrivePart} from "./buggy-workpiece.mjs";
import {restoreBuggySpec,validateBuggySpec,changedSlots,driveSpec,SPEC_LIMITS} from "./buggy-spec.mjs";
import {drivePose,stepDrive,drivingSurface,footprint,vehiclePoint,DRIVE} from "./buggy-drive.mjs?v=20261218-hatch-drive";
import {SERVICE_BAY,PARKING,SHIP_STERN,BUGGY_TURNTABLE,HATCH_SWITCH} from "./ship-hangar-layout.mjs?v=20261218-hatch-drive";
const part=(id,name,shape,x,y,z,w,h,d,boltCount,color,axis="y")=>({id,name,shape,x,y,z,w,h,d,boltCount,color,axis});
const steel=[.46,.52,.56],black=[.09,.12,.14],orange=[.87,.46,.13];
export const BUGGY_PARTS=Object.freeze([
 part("frame","躯体・フレーム","cube",0,.36,0,1.14,.16,1.95,0,orange),
 part("mountPlate","エンジン取付プレート","cube",0,.51,.20,.10,.025,.10,4,steel),
 part("engine","単気筒エンジン","cube",0,.54,.20,.43,.36,.46,4,steel),
 part("driveSprocket","駆動スプロケット","cylinder",-.30,.41,.18,.060,.012,.060,2,steel,"x"),
 part("drivenSprocket","従動スプロケット","cylinder",-.30,.32,.76,.115,.014,.115,4,steel,"x"),
 part("shaftCoupling","軸継手","cylinder",-.27,.32,.76,.050,.055,.050,2,steel,"x"),
 part("chain","チェーン駆動","cube",-.30,.41,.46,.065,.16,.72,2,black),
 part("frontAxle","前車軸","cylinder",-.70,.32,-.76,.095,1.40,.095,4,steel,"x"),
 part("rearAxle","後車軸","cylinder",-.70,.32,.76,.095,1.40,.095,4,steel,"x"),
 ...[-1,1].flatMap((s,i)=>[-.76,.76].map((z,j)=>part("wheel"+i+j,["左","右"][i]+["前","後"][j]+"車輪","cylinder",s*.70,.32,z,.64,.30,.64,4,black,"x"))),
 part("steering","ハンドル／ステアリング","cube",0,1.07,-.53,.85,.085,.12,2,steel),
 part("column","ステアリングコラム","cube",0,.52,-.53,.09,.55,.09,2,steel),
 part("seat","シート","cube",0,.94,.35,.49,.14,.63,4,black),
 part("brake","ブレーキレバー","cube",-.30,1.14,-.53,.18,.045,.085,2,steel),
 part("throttle","アクセルグリップ","cylinder",.30,1.10,-.53,.10,.17,.10,2,black,"x")
]);
// Compound visual meshes belong to the original logical part, not separate inventory items.
// Local coordinates are metres relative to the part anchor; horizontal cylinders start at x.
export function buggyDetails(p){
 const list=[],dark=[.13,.16,.18],rubber=[.065,.078,.085],rim=[.65,.70,.73],silver=[.57,.63,.67];
 const box=(x,y,z,w,h,d,color,extra={})=>list.push({shape:"cube",x,y,z,w,h,d,color,...extra});
 const tube=(x,y,z,w,h,d,color,extra={})=>list.push({shape:"cylinder",x,y,z,w,h,d,color,...extra});
 if(p.cadMesh)return null;
 if(p.id.startsWith("wheel")){
  const r=p.w/2,t=p.h;
  tube(-t*.43,0,0,p.w*.96,t*.86,p.d*.96,rubber,{axis:"x"});
  tube(-t/2,0,0,p.w*.54,t,p.d*.54,rim,{axis:"x"});
  for(const side of [-1,1])tube(side<0?-t/2:t*.42,0,0,p.w*.25,t*.08,p.d*.25,dark,{axis:"x"});
  for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=r*.95;box(0,rr*Math.cos(a),rr*Math.sin(a),t*.88,r*.09,r*.23,dark,{rx:a,center:true});}
 }else if(p.id==="frame"){
  for(const side of [-1,1]){
   box(side*.28,0,0,.075,.12,1.90,orange);
   box(side*.35,.035,-.06,.20,.035,.58,dark);
   box(side*.24,.12,.38,.07,.46,.08,steel);
   box(side*.24,.12,.70,.07,.46,.08,steel);
  }
  for(const z of [-.86,0,.86])box(0,0,z,.63,.12,.075,steel);
  box(0,.12,-.22,.48,.055,.55,orange);
  box(0,.12,.53,.53,.045,.68,orange);
  box(0,.12,-.77,.60,.13,.22,orange);
 }else if(p.id==="engine"){
  box(0,0,0,.38,.14,.42,dark);
  tube(-.235,.085,.05,.17,.10,.17,silver,{axis:"x"});
  box(0,.13,-.045,.25,.17,.24,steel);
  for(let i=0;i<5;i++)box(0,.14+i*.032,-.045,.36,.014,.31,silver);
  box(0,.305,-.045,.31,.055,.28,dark);
 }else if(p.id==="steering"){
  tube(-.425,.052,0,.045,.85,.045,silver,{axis:"x"});
  box(0,0,0,.15,.09,.13,dark);
  for(const side of [-1,1])tube(side<0?-.425:.255,.052,0,.085,.17,.085,rubber,{axis:"x"});
 }else if(p.id==="column"){
  tube(0,0,0,.065,.55,.065,steel);
  tube(0,0,0,.12,.09,.12,dark);
 }else if(p.id==="seat"){
  box(0,0,0,.43,.055,.56,dark);
  box(0,.055,0,.49,.085,.63,rubber);
  box(0,.10,.245,.49,.09,.14,dark);
 }else if(p.id==="chain"){
  for(const y of [-.085,.035])box(0,y,0,.045,.035,.62,dark,{rx:.15,center:true});
 }else return null;
 return list;
}
const ids=BUGGY_PARTS.filter(p=>p.boltCount).map(p=>p.id);
const copy=v=>JSON.parse(JSON.stringify(v));
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const turnProgress=m=>Math.max(0,Math.min(1,m.elapsed/m.duration));
const turnEase=m=>{const t=turnProgress(m);return t*t*(3-2*t);};
const turnPose=(p,angle)=>{const t=BUGGY_TURNTABLE,dx=p.x-t.x,dz=p.z-t.z,c=Math.cos(angle),s=Math.sin(angle);return {x:t.x+c*dx-s*dz,z:t.z+s*dx+c*dz,y:0,yaw:wrapAngle(p.yaw+angle)};};
export function buggyOnTurntable(p){
 const t=BUGGY_TURNTABLE;
 return !!p&&Math.hypot(p.x-t.x,p.z-t.z)<=t.captureRadius&&footprint(p).every(([x,z])=>Math.hypot(x-t.x,z-t.z)<=t.radius-.05);
}
export class HangarBuggy{
 constructor(saved={}){
  try{this.floor=new FloorFabrication(saved.floor??{});}catch(e){this.floor=new FloorFabrication();this.floorError=e.message;this.rawFloor=copy(saved.floor);}
  try{this.fleet=new VehicleFleet(saved.fleet??[]);const owned=new Set([...this.floor.parts,...(this.floor.frame?.parts??[]),...(this.floor.engine?.parts??[])].map(p=>p.id));if(this.fleet.vehicles.some(v=>[...v.parts,...v.engine.parts].some(p=>owned.has(p.id))))throw Error("床上と車両の個体重複");}catch(e){this.fleet=new VehicleFleet();this.fleetError=e.message;this.rawFleet=copy(saved.fleet);}
  this.handling=new HangarHandling(saved.handling);
  this.position=saved.position==="service"?"service":"parking";this.drive=null;this.spec=restoreBuggySpec(saved.spec);this.parkedPose=null;this.turntableMotion=null;this.platformYaw=Number.isFinite(saved.platformYaw)?wrapAngle(saved.platformYaw):0;const parked=saved.parkedPose;if(this.position==="parking"&&parked&&[parked.x,parked.z,parked.yaw].every(Number.isFinite)&&drivingSurface({...parked,spec:driveSpec(this.spec)},{hatch:false})===0){this.parkedPose={x:parked.x,z:parked.z,yaw:parked.yaw,y:0};if(buggyOnTurntable({...this.parkedPose,spec:driveSpec(this.spec)}))this.parkedPose={...turnPose(this.parkedPose,wrapAngle(BUGGY_TURNTABLE.yaw-this.parkedPose.yaw)),yaw:BUGGY_TURNTABLE.yaw};}this.customPlate=saved.customPlate?.stock?.individualId?copy(saved.customPlate):null;this.plateMesh=null;if(this.customPlate){try{this.plateMesh=platePreview(this.customPlate.stock);}catch{}}
  this.customDriveParts={};this.drivePartMeshes={};for(const slot of Object.keys(DRIVE_PART_SLOTS)){const item=saved.customDriveParts?.[slot];if(item?.stock?.individualId){this.customDriveParts[slot]=copy(item);try{this.drivePartMeshes[slot]=drivePartPreview(slot,item.stock);}catch{}}}
  this.parts=Object.fromEntries(ids.map(id=>{
   const p=BUGGY_PARTS.find(p=>p.id===id),s=saved.parts?.[id],count=Number.isInteger(s?.bolts)?Math.max(0,Math.min(p.boltCount,s.bolts)):p.boltCount;
   return [id,{bolts:count,detached:count===0&&s?.detached===true}];
  }));
 }
 snapshot(){return {version:8,platformYaw:this.platformYaw,parkedPose:copy(this.parkedPose),handling:this.handling.snapshot(),fleet:this.fleetError?copy(this.rawFleet):this.fleet.snapshot(),floor:this.floorError?copy(this.rawFloor):this.floor.snapshot(),position:this.position,parts:copy(this.parts),spec:copy(this.spec),customPlate:copy(this.customPlate),customDriveParts:copy(this.customDriveParts)};}
 configure(values){if(this.drive||this.position!=="service")return {ok:false,message:"整備床で変更してください"};try{const next=validateBuggySpec({...this.spec,...values}),slots=changedSlots(this.spec,next);if(this.floor.engine?.location==="mounted"&&["displacement","torque","maxRPM"].some(k=>next[k]!==this.spec[k]))return {ok:false,message:"自作エンジンの仕様は床上で再製造してください"};if(slots.some(id=>!this.parts[id]?.detached))return {ok:false,message:"対象部品をボルト分解してから変更: "+slots.filter(id=>!this.parts[id]?.detached).map(id=>BUGGY_PARTS.find(p=>p.id===id)?.name).join("・")};this.spec=next;return {ok:true};}catch(e){return {ok:false,message:e.message};}}
 get complete(){return !this.fleetError&&!this.floorError&&(!this.customPlate||!!this.plateMesh)&&Object.keys(this.customDriveParts).every(slot=>!!this.drivePartMeshes[slot])&&ids.every(id=>{const p=BUGGY_PARTS.find(p=>p.id===id),s=this.parts[id];return s.bolts===p.boltCount&&!s.detached;});}
 moveTo(position){if(this.drive||this.turntableMotion||!["service","parking"].includes(position)||!this.complete)return false;this.position=position;this.parkedPose=null;return true;}
 bolt(id,direction){
  if(this.drive||this.position!=="service"||![1,-1].includes(direction)||!this.parts[id])return false;
  const p=BUGGY_PARTS.find(p=>p.id===id),s=this.parts[id];if(s.detached)return false;
  const n=s.bolts+direction;if(n<0||n>p.boltCount)return false;s.bolts=n;return true;
 }
 detach(id){const s=this.parts[id];if(this.drive||this.position!=="service"||!s||s.bolts!==0||s.detached)return false;s.detached=true;return true;}
 fit(id){const s=this.parts[id];if(this.drive||this.position!=="service"||!s?.detached)return false;s.detached=false;return true;}
 get parkedLocation(){
  if(this.position==="service")return SERVICE_BAY;
  const m=this.turntableMotion;
  return m?turnPose(m.from,m.delta*turnEase(m)):(this.parkedPose??{...PARKING,yaw:BUGGY_TURNTABLE.yaw,y:0});
 }
 get turntableAngle(){const m=this.turntableMotion;return m?m.floorFrom-m.delta*turnEase(m):this.platformYaw;}
 get onTurntable(){return buggyOnTurntable(this.drive??{...this.parkedLocation,spec:driveSpec(this.spec)});}
 get nearTurntable(){const p=this.drive??this.parkedLocation,t=BUGGY_TURNTABLE;return Math.hypot(p.x-t.x,p.z-t.z)<=t.radius;}
 mount(){if(this.fleet.drive||this.drive||this.turntableMotion||!this.complete||this.position!=="parking")return false;this.drive={...drivePose(this.position,this.spec),...this.parkedLocation};return true;}
 // Rotation is about the disk centre, without translating or copying the vehicle.
 // The committed parked pose is the final pose, so a reload during rotation is safe.
 parkOnTurntable(p){
  const delta=wrapAngle(BUGGY_TURNTABLE.yaw-p.yaw),from={x:p.x,z:p.z,y:0,yaw:p.yaw};
  this.parkedPose={...turnPose(from,delta),yaw:BUGGY_TURNTABLE.yaw};
  this.turntableMotion=Math.abs(delta)>.001?{from,delta,floorFrom:this.platformYaw,elapsed:0,duration:Math.max(.35,Math.abs(delta)/BUGGY_TURNTABLE.angularSpeed)}:null;
  this.platformYaw=wrapAngle(this.platformYaw-delta);
 }
 tickTurntable(dt,blocked=false){
  const m=this.turntableMotion;if(!m||blocked||!Number.isFinite(dt)||dt<=0)return;
  m.elapsed=Math.min(m.duration,m.elapsed+Math.min(dt,.1));
  if(m.elapsed>=m.duration)this.turntableMotion=null;
 }
 dismount(canOccupy){
  const p=this.drive;if(!p||Math.abs(p.speed)>.1||drivingSurface(p,{hatch:false})!==0)return null;
  const t=BUGGY_TURNTABLE,onPad=buggyOnTurntable(p);if(this.nearTurntable&&!onPad)return null;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),side=p.spec.halfWidth+.45;
  // Step outside the swept area before the disk starts rotating, regardless of arrival heading.
  const spot=onPad?[p.yaw,p.yaw+Math.PI,p.yaw+Math.PI/2,p.yaw-Math.PI/2].map(a=>({x:t.x+Math.cos(a)*(t.radius+.45),z:t.z-Math.sin(a)*(t.radius+.45)})).find(q=>canOccupy(q.x,q.z)):
   [1,-1].map(k=>({x:p.x+k*c*side,z:p.z+k*s*side})).find(q=>canOccupy(q.x,q.z));
  if(!spot)return null;
  if(onPad)this.parkOnTurntable(p);else this.parkedPose={x:p.x,z:p.z,yaw:p.yaw,y:0};
  this.drive=null;return spot;
 }
 park(){const p=this.drive;if(!p||Math.abs(p.speed)>.1||!buggyOnTurntable(p)||drivingSurface(p,{hatch:false})!==0)return false;this.parkOnTurntable(p);this.drive=null;return true;}
 tick(input,dt,world){let remaining=Math.min(.16,Math.max(0,Number(dt)||0));while(this.drive&&remaining>1e-6){const step=Math.min(.025,remaining),p=this.drive,q=stepDrive(p,input,step,world);this.drive=collides(q,this.fleet.obstacles(null))?{...p,speed:0,rpm:q.rpm,steer:q.steer}:q;remaining-=step;}}
 visualParts(){
  const pos=this.drive??this.parkedLocation;
  const visual=BUGGY_PARTS.map(original=>{const p={...original,...(original.id==="mountPlate"&&this.plateMesh?this.plateMesh:this.drivePartMeshes[original.id]??{})},r=this.spec.wheelDiameter/2,dy=r-.32;if(p.id.startsWith("wheel")){p.w=p.d=2*r;p.x=(p.id[5]==="0"?-1:1)*this.spec.track/2;}else if(p.id.endsWith("Axle")){p.x=-this.spec.track/2;p.h=this.spec.track;}if(p.id==="driveSprocket"&&!p.cadMesh)p.w=p.d=.060*this.spec.driveTeeth/15;if(p.id==="drivenSprocket"&&!p.cadMesh)p.w=p.d=Math.min(.12,.115*this.spec.drivenTeeth/45);p.y+=dy;const details=buggyDetails(p);if(details)p.details=details;
   const s=this.parts[p.id],i=ids.indexOf(p.id);
   // Detached parts are laid on the adjacent floor, never duplicated.
   if(s?.detached)return {...p,x:-5.85+(i%2)*.90,y:p.cadAxis==="x"?0:p.axis==="x"?p.w/2:0,z:-3.65+Math.floor(i/2)*.82,detached:true};
   const heading=pos.yaw??0,[x,z]=vehiclePoint({...pos,yaw:heading},p.x,p.z);return {...p,x,y:p.y+(pos.y??0),z,yaw:-heading,wheelAngle:p.id==="driveSprocket"?(this.drive?.wheelAngle??0)*this.spec.drivenTeeth/this.spec.driveTeeth:(p.id.startsWith("wheel")||p.id==="rearAxle"||p.id==="drivenSprocket"||p.id==="shaftCoupling")?(this.drive?.wheelAngle??0):0,steer:(p.id.endsWith("0")&&p.id.startsWith("wheel")||p.id==="steering")?-(this.drive?.steer??0):0,bolts:s?.bolts??0};
  });
  const engine=this.floor.engine,anchor=visual.find(p=>p.id==="engine");if(engine?.location==="mounted"&&anchor){const phase=anchor.detached?0:(this.drive?.wheelAngle??0)*driveSpec(this.spec).ratio;visual.splice(visual.indexOf(anchor),1,...engineVisual(engine,anchor,phase));}
  const frame=visual.find(p=>p.id==="frame");if(this.floor.frame&&frame)visual.splice(visual.indexOf(frame),1,...frameVisual(this.floor.frame,frame));
  return [...visual,...this.floor.visualParts(),...this.fleet.visualParts(),...this.handling.visuals(this.floor)];
 }
}
// Command availability is shared by the spatial HUD and tests; invalid or remote actions
// never mutate the vehicle, even if an old button remains in the DOM.
export function buggyMaintenanceState(model,partId,near){
 const p=BUGGY_PARTS.find(p=>p.id===partId&&p.boltCount),s=model.parts[partId],available=!!near&&!model.drive&&!model.fleet.drive&&!model.turntableMotion,atService=available&&model.position==="service",attached=!!s&&!s.detached;
 return {available,service:available&&model.position!=="service"&&model.complete,parking:atService&&model.complete,
  loosen:atService&&attached&&s.bolts>0,tighten:atService&&attached&&s.bolts<p?.boltCount,
  detach:atService&&attached&&s.bolts===0,fit:atService&&!!s?.detached,
  label:!p||!s?"部品を選択":s.detached?"取り外し済":s.bolts+"/"+p.boltCount+" 本締結"};
}
export function restoreHangarBuggy(storage){
 try{return new HangarBuggy(JSON.parse(storage.getItem("ue-hangar-buggy-v1")||"{}"));}catch{return new HangarBuggy();}
}
export function installHangarBuggy({getVoyage,container,log,storage=localStorage,getGround=()=>null,ledger=null,getSteer=()=>0,resetSteer=()=>{},onHatch=null}){
 const model=ledger?.saved?new HangarBuggy(ledger.saved):restoreHangarBuggy(storage),panel=document.createElement("details");
 panel.style.cssText="position:absolute;left:8px;bottom:95px;z-index:12;max-width:min(310px,85vw);max-height:45vh;overflow:auto;background:#10232fee;color:white;padding:8px;border:1px solid #6595a1;border-radius:8px";
 panel.innerHTML='<summary>格納庫・床上整備</summary><div><button data-move="service">整備床へ</button> <button data-move="parking">駐車位置へ</button></div><label>部品 <select></select></label><div><button data-bolt="-1">ボルト外し</button> <button data-bolt="1">締結</button></div><div><button data-detach>床に取り外す</button> <button data-fit>取り付け</button></div><output></output><details data-plate><summary>加工品を取付プレートへ</summary><select data-plate-stock></select><button data-plate-install>移載・交換</button><button data-plate-return>収納棚へ返却</button><small data-plate-info></small></details><details data-drive-parts><summary>加工スプロケット・軸継手</summary><select data-drive-slot></select><select data-drive-stock></select><button data-drive-install>移載・交換</button><button data-drive-return>収納棚へ返却</button><small data-drive-info></small></details><details data-spec><summary>車両仕様・改造</summary><div data-spec-fields></div><button data-configure>仕様変更を確定</button><small data-spec-info></small></details><hr><button data-mount>乗車・運転</button><div data-drive hidden><button data-engine>エンジン始動／停止</button> <button data-hatch>ハッチ開閉</button><label>アクセル <input data-throttle type="range" min="0" max="1" step=".05" value="0"></label><label>ブレーキ <input data-brake type="range" min="0" max="1" step=".05" value="1"></label><label>ステアリング <input data-steer type="range" min="-1" max="1" step=".05" value="0"></label><label><input data-reverse type="checkbox">後退</label><button data-stop>停止</button> <button data-park>駐車・降車</button><small data-drive-status></small></div>';
 const labels={name:"車両名",displacement:"排気量 cc",torque:"最大トルク Nm",maxRPM:"最大回転 rpm",primaryRatio:"一次減速比",driveTeeth:"駆動歯数",drivenTeeth:"従動歯数",wheelDiameter:"車輪外径 mm",track:"車輪中心間 mm",mass:"質量 kg",suspensionTravel:"地形段差許容 mm"};const fields=panel.querySelector("[data-spec-fields]"),inputs={};for(const [key,label] of Object.entries(labels)){const l=document.createElement("label"),i=document.createElement("input");l.style.cssText="display:flex;justify-content:space-between;gap:4px;margin:2px 0";i.style.width="88px";i.type=key==="name"?"text":"number";if(key==="name")i.maxLength=40;else {const factor=["wheelDiameter","track","suspensionTravel"].includes(key)?1000:1;i.min=SPEC_LIMITS[key][0]*factor;i.max=SPEC_LIMITS[key][1]*factor;i.step=key==="primaryRatio"||key==="torque"?".1":"1";i.dataset.factor=factor;}inputs[key]=i;l.append(label,i);fields.append(l);}const syncSpec=()=>{for(const [k,i] of Object.entries(inputs))i.value=k==="name"?model.spec[k]:model.spec[k]*Number(i.dataset.factor);const d=driveSpec(model.spec);panel.querySelector("[data-spec-info]").textContent="総減速比 "+d.ratio.toFixed(2)+"｜理論出力 "+d.powerKW.toFixed(1)+" kW｜最高 "+(d.maxSpeed*3.6).toFixed(1)+" km/h（ゲーム上限）";};syncSpec();
 const select=panel.querySelector("div + label select")??panel.querySelector("select"),output=panel.querySelector("output");
 select.replaceChildren(...BUGGY_PARTS.filter(p=>p.boltCount).map(p=>new Option(p.name+"（"+p.boltCount+"本）",p.id)));
 const plateList=panel.querySelector("[data-plate-stock]");let plateStamp="";const refreshPlate=()=>{const items=ledger?.inventory.items.filter(i=>["lathe","mill"].includes(i.stock?.kind))??[],stamp=items.map(i=>i.id).join("|");if(stamp!==plateStamp||!plateList.options.length){const prev=plateList.value;plateList.replaceChildren(new Option("加工品を選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-8),i.id)));plateList.value=prev;plateStamp=stamp;}panel.querySelector("[data-plate-info]").textContent=model.customPlate?model.customPlate.name+" #"+model.customPlate.stock.individualId.slice(-8):"標準プレート（寸法のみ適合確認）";};
 const slotSelect=panel.querySelector("[data-drive-slot]"),driveList=panel.querySelector("[data-drive-stock]");slotSelect.replaceChildren(...Object.entries(DRIVE_PART_SLOTS).map(([k,v])=>new Option(v.name,k)));let driveStamp="";const refreshDrive=()=>{const slot=slotSelect.value,rule=DRIVE_PART_SLOTS[slot],items=ledger?.inventory.items.filter(i=>i.stock?.kind===rule.kind)??[],stamp=slot+"|"+items.map(i=>i.id).join("|");if(stamp!==driveStamp){const prev=driveList.value;driveList.replaceChildren(new Option("加工品を選択",""),...items.map(i=>new Option(i.name+" #"+i.id.slice(-8),i.id)));driveList.value=prev;driveStamp=stamp;}const item=model.customDriveParts[slot];panel.querySelector("[data-drive-info]").textContent=(item?item.name+" #"+item.stock.individualId.slice(-8):"標準部品")+"｜径 "+rule.radial.map(x=>x*1000).join("～")+" mm・軸方向 "+rule.axial.map(x=>x*1000).join("～")+" mm。歯数・穴・キー溝は手動確認";};slotSelect.addEventListener("change",refreshDrive);
 const refresh=()=>{refreshPlate();refreshDrive();const s=model.parts[select.value],p=BUGGY_PARTS.find(p=>p.id===select.value);output.textContent=(model.position==="service"?"整備床":"駐車位置")+"｜"+(s.detached?"取外し済":s.bolts+"/"+p.boltCount+" 本締結")+"｜"+(model.complete?"組立完了":"整備中");};
 const controls=panel.querySelector("[data-drive]"),throttle=panel.querySelector("[data-throttle]"),brake=panel.querySelector("[data-brake]"),steer=panel.querySelector("[data-steer]"),reverse=panel.querySelector("[data-reverse]"),readout=panel.querySelector("[data-drive-status]");
 const hud=document.createElement("div");hud.id="buggy-quick-hud";hud.hidden=true;
 hud.innerHTML='<div data-b-approach><button type="button" data-b-mount>乗る</button><button type="button" data-b-service>整備</button><output data-b-turn-status hidden></output></div><div data-b-maintenance hidden role="group" aria-label="バギー整備コマンド"><div class="buggy-maint-head"><strong>車両整備</strong><button type="button" data-b-close-service aria-label="整備HUDを閉じる">×</button></div><div class="buggy-maint-row"><button type="button" data-b-to-service>整備床へ</button><button type="button" data-b-to-parking>駐車へ</button><button type="button" data-b-advanced>詳細</button></div><label class="buggy-maint-row" data-b-part-row>部品 <select data-b-part aria-label="整備する部品"></select></label><output data-b-service-status aria-live="polite"></output><div class="buggy-maint-commands" data-b-commands><button type="button" data-b-loosen>🔩 外す</button><button type="button" data-b-detach>↗ 分解</button><button type="button" data-b-fit>↘ 取付</button><button type="button" data-b-tighten>🔩 締結</button></div></div><div data-b-driving hidden><div class="buggy-switches"><button type="button" data-b-engine>エンジン</button><button type="button" data-b-hatch>ハッチ</button><button type="button" data-b-center>正面</button><button type="button" data-b-exit>降りる</button></div><output data-b-speed></output><div class="buggy-pedals"><button type="button" data-b-brake>ブレーキ</button><button type="button" data-b-back>後退</button><button type="button" data-b-accel>アクセル</button></div></div>';
 const css=document.createElement("style");css.textContent=`
 #buggy-quick-hud{position:absolute;z-index:3601;left:0;right:0;bottom:calc(198px + env(safe-area-inset-bottom,0px));pointer-events:none;text-align:center;color:#eaffff}
 #buggy-wall-hatch[hidden]{display:none!important}
 #buggy-wall-hatch{position:absolute;z-index:3603;transform:translate(-50%,-50%);min-height:40px;background:#123448ed;color:#eaffff;border:2px solid #71cde0;border-radius:8px;padding:6px 10px;touch-action:manipulation;font:600 12px system-ui}
 #buggy-quick-hud [hidden],#buggy-quick-hud[hidden]{display:none!important}
 #buggy-quick-hud button{pointer-events:auto;min-height:44px;padding:7px 12px;margin:2px;color:#eaffff;background:#123448ed;border:1px solid #71cde0;border-radius:9px;font:600 13px system-ui;touch-action:none;user-select:none}
 #buggy-quick-hud button:disabled{opacity:.5}
 #buggy-quick-hud [data-b-maintenance]{width:min(310px,calc(100% - 16px));margin:0 8px 0 auto;background:#10232fe0;border:1px solid #6595a1;border-radius:10px;padding:5px;box-sizing:border-box;pointer-events:none;text-align:left;font:12px system-ui}
 #buggy-quick-hud .buggy-maint-head,#buggy-quick-hud .buggy-maint-row{display:flex;align-items:center;justify-content:space-between;gap:4px}
 #buggy-quick-hud .buggy-maint-head{padding-left:6px}
 #buggy-quick-hud .buggy-maint-commands{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
 #buggy-quick-hud [data-b-maintenance] button{min-height:38px;padding:4px 6px;margin:1px;font-size:12px;touch-action:manipulation}
 #buggy-quick-hud [data-b-maintenance] select{pointer-events:auto;min-width:0;flex:1;background:#123448;color:#eaffff;border:1px solid #71cde0;border-radius:6px;min-height:35px;font:12px system-ui}
 #buggy-quick-hud [data-b-service-status]{font:12px system-ui;text-align:center;min-height:16px}
 @media(max-height:500px){#buggy-quick-hud [data-b-maintenance]{width:min(300px,45vw)}#buggy-quick-hud [data-b-maintenance] button{min-height:32px}}

 #buggy-quick-hud button[aria-pressed="true"]{background:#286c58}
 #buggy-quick-hud .buggy-pedals{display:flex;justify-content:center;gap:4px;padding-right:0}
 #buggy-quick-hud .buggy-pedals button{min-width:73px;min-height:56px}
 #buggy-quick-hud [data-b-brake]{background:#713f42ee}
 #buggy-quick-hud [data-b-back]{background:#654c27ee}
 #buggy-quick-hud [data-b-accel]{background:#245b48ee}
 #buggy-quick-hud output{display:block;font:600 13px monospace;text-shadow:0 1px 4px #000;margin:3px}
 @media(max-height:500px){#buggy-quick-hud{bottom:calc(160px + env(safe-area-inset-bottom,0px))}#buggy-quick-hud .buggy-pedals button{min-height:44px}}
 `;document.head.append(css);container.append(hud);
 const wallHatch=document.createElement("button");wallHatch.id="buggy-wall-hatch";wallHatch.type="button";wallHatch.hidden=true;container.append(wallHatch);
 const wallAvailable=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&v.isGrounded?.()&&Math.hypot(i.x-HATCH_SWITCH.x,i.z-HATCH_SWITCH.z)<=HATCH_SWITCH.reach;};
 wallHatch.onclick=()=>{if(!wallAvailable())return;const v=getVoyage(),r=onHatch?onHatch():v.toggleHatch?.();if(r?.message)log(r.message);};
 const quick=k=>hud.querySelector("[data-b-"+k+"]"),pedals={accel:false,brake:false,back:false};
 const partSelect=quick("part");
 partSelect.replaceChildren(...BUGGY_PARTS.filter(p=>p.boltCount).map(p=>new Option(p.name,p.id)));
 partSelect.value="engine";select.value=partSelect.value;
 let serviceOpen=model.position==="service",serviceAdvanced=false,serviceInView=true;
 const setPart=id=>{if(!model.parts[id])return;select.value=partSelect.value=id;refresh();updateService();};
 partSelect.addEventListener("change",()=>setPart(partSelect.value));
 hud.addEventListener("keydown",e=>e.stopPropagation());
 const serviceNear=()=>enabled()&&nearBuggy(getVoyage()?.interior);
 function updateService(){
  const state=buggyMaintenanceState(model,partSelect.value,serviceNear());
  for(const [key,allowed] of Object.entries({loosen:state.loosen,tighten:state.tighten,detach:state.detach,fit:state.fit,"to-service":state.service,"to-parking":state.parking}))quick(key).disabled=!allowed;
  const atService=model.position==="service";
  quick("commands").hidden=!atService;quick("part-row").hidden=!atService;
  const status=atService?state.label+" ｜ "+(model.complete?"組立完了":"整備中"):"整備床へ移動して分解・組立";
  if(quick("service-status").textContent!==status)quick("service-status").textContent=status;
 }
 function serviceCommand(key,action){
  if(!buggyMaintenanceState(model,partSelect.value,serviceNear())[key]||!serviceInView)return;
  const before=model.snapshot();
  if(!action()){log("整備床・ボルトの状態を確認してください");return;}
  try{save();}catch{Object.assign(model,new HangarBuggy(before));log("整備の保存に失敗しました");}
  refresh();updateService();
 }
 quick("to-service").onclick=()=>{serviceCommand("service",()=>model.moveTo("service"));if(model.position==="service")log("整備床へ移動しました。車両に近づいて整備を続けてください");};
 quick("to-parking").onclick=()=>{serviceCommand("parking",()=>model.moveTo("parking"));if(model.position==="parking"){serviceOpen=false;serviceAdvanced=false;panel.open=false;}};
 quick("loosen").onclick=()=>serviceCommand("loosen",()=>model.bolt(partSelect.value,-1));
 quick("tighten").onclick=()=>serviceCommand("tighten",()=>model.bolt(partSelect.value,1));
 quick("detach").onclick=()=>serviceCommand("detach",()=>model.detach(partSelect.value));
 quick("fit").onclick=()=>serviceCommand("fit",()=>model.fit(partSelect.value));
 quick("close-service").onclick=()=>{serviceOpen=false;serviceAdvanced=false;panel.open=false;};
 quick("advanced").onclick=()=>{if(!serviceNear())return;serviceAdvanced=!panel.open;panel.hidden=false;panel.open=serviceAdvanced;};

 const stop=()=>{throttle.value=0;brake.value=1;steer.value=0;pedals.accel=false;pedals.brake=false;pedals.back=false;for(const k of ["accel","brake","back"])quick(k).setAttribute("aria-pressed","false");resetSteer();};
 let safetyBrake=true;
 for(const k of ["accel","brake","back"]){const b=quick(k);let pointer=null;const set=on=>{pedals[k]=on;b.setAttribute("aria-pressed",String(on));if(on)safetyBrake=false;};
  b.addEventListener("pointerdown",e=>{if(!model.drive||pointer!==null||e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;b.setPointerCapture?.(pointer);set(true);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,e=>{if(pointer===e.pointerId){pointer=null;set(false);if(ev!=="pointerup")safetyBrake=true;}});
  b.addEventListener("keydown",e=>{if(model.drive&&[" ","Enter"].includes(e.key)){e.preventDefault();set(true);}});
  b.addEventListener("keyup",e=>{if([" ","Enter"].includes(e.key)){e.preventDefault();set(false);}});
  b.addEventListener("blur",()=>{pointer=null;set(false);});
 }
 const halt=()=>{stop();safetyBrake=true;};window.addEventListener("blur",halt);document.addEventListener("visibilitychange",()=>{if(document.hidden)halt();});
 const save=()=>{if(ledger)ledger.save(model.snapshot());else storage.setItem("ue-hangar-buggy-v1",JSON.stringify(model.snapshot()));};
 const closeDrive=i=>{halt();i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;controls.hidden=true;panel.open=false;refresh();};
 const detachedPoint=id=>{const n=ids.indexOf(id);return {x:-5.85+(n%2)*.90,z:-3.65+Math.floor(n/2)*.82};};
 const nearBuggy=i=>!!i&&(Math.hypot(i.x-model.parkedLocation.x,i.z-model.parkedLocation.z)<=2.8||
  model.position==="service"&&ids.some(id=>{if(!model.parts[id]?.detached)return false;const p=detachedPoint(id);return Math.hypot(i.x-p.x,i.z-p.z)<=2.0;}));
 function mountQuick(){const v=getVoyage(),i=v?.interior;if(!enabled()||!v.isGrounded?.()||!nearBuggy(i)||!model.mount()){log("着陸中に完成車両へ近づいてください");return;}serviceOpen=false;serviceAdvanced=false;halt();model.drive.engine=true;reverse.checked=false;i.buggyMounted=true;i.buggyQuickDrive=true;i.x=model.drive.x;i.z=model.drive.z;i.buggyHeading=model.drive.yaw;i.buggyLookYaw=0;i.yaw=model.drive.yaw;i.pitch=0;i.buggyEyeY=model.drive.y+1.35;panel.open=false;controls.hidden=true;}
 function exitQuick(){const v=getVoyage(),i=v?.interior,p=model.drive;if(!i||!p)return;if(Math.abs(p.speed)>.1){log("ブレーキで停止してから降りてください");return;}if(model.nearTurntable&&!model.onTurntable){log("回転床中央に車体を収めてください");return;}const onPad=model.onTurntable,previous=model.parkedPose,previousPlatform=model.platformYaw,spot=model.dismount((x,z)=>i.canOccupy(x,z,{deck:"lower"}));if(!spot){log("船内の平坦で降車できる場所に停車してください");return;}try{save();}catch{model.parkedPose=previous;model.platformYaw=previousPlatform;model.turntableMotion=null;model.drive=p;log("車両の保存に失敗しました");return;}i.x=spot.x;i.z=spot.z;closeDrive(i);if(onPad)log(model.turntableMotion?"回転床で出口方向へ回転します":"出口方向に駐車しました");}
 quick("mount").onclick=mountQuick;quick("service").onclick=()=>{if(!serviceNear()||model.drive||model.turntableMotion)return;serviceOpen=true;serviceAdvanced=false;panel.open=false;updateService();};
 quick("engine").onclick=()=>{if(model.drive){model.drive.engine=!model.drive.engine;halt();}};
 quick("hatch").onclick=()=>{if(!model.drive)return;const v=getVoyage();if(Math.abs(model.drive.speed)>.1||model.drive.z>SHIP_STERN-.5){log("船内で停止してからハッチを操作してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(r?.message)log(r.message);};
 quick("center").onclick=()=>{const i=getVoyage()?.interior;if(i&&model.drive){i.buggyLookYaw=0;i.yaw=model.drive.yaw;i.pitch=0;}};
 quick("exit").onclick=exitQuick;
 hud.addEventListener("click",e=>e.stopPropagation());
 const enabled=()=>{const v=getVoyage(),i=v?.interior;return !!v?.active&&!v.seated&&i?.deck==="lower"&&!model.fleet.drive&&(model.drive||nearBuggy(i)||i.x<-.7&&i.z>-5&&i.z<SHIP_STERN-.2);};
 const floorUI=installFloorFabrication(panel,model,ledger,enabled,log),fleetUI=installVehicleFleet(panel,model,ledger,getVoyage,getGround,log),handlingUI=installHandling(panel,model,ledger,enabled,log);
 panel.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!enabled())return;const v=getVoyage(),i=v.interior;
 if(b.hasAttribute("data-mount")){mountQuick();return;}
 if(model.drive){
  if(b.hasAttribute("data-engine")){model.drive.engine=!model.drive.engine;if(!model.drive.engine)stop();}
  else if(b.hasAttribute("data-hatch")){if(Math.abs(model.drive.speed)>.1||model.drive.z>SHIP_STERN-.5){log("船内で停止してからハッチを操作してください");return;}const r=onHatch?onHatch():v.toggleHatch?.({remote:false});if(r?.message)log(r.message);}
  else if(b.hasAttribute("data-stop"))stop();
  else if(b.hasAttribute("data-park")){if(!model.onTurntable){log("回転床の中心付近で停止してください");return;}exitQuick();}
  return;
 }
 if(b.hasAttribute("data-plate-install")||b.hasAttribute("data-plate-return")){if(!ledger){log("収納棚との接続がありません");return;}if(b.hasAttribute("data-plate-install")&&!plateList.value){log("加工品を選択");return;}const r=exchangeBuggyPlate(model,ledger,b.hasAttribute("data-plate-install")?plateList.value:null);log(r.message);refresh();return;}
 if(b.hasAttribute("data-drive-install")||b.hasAttribute("data-drive-return")){if(!ledger){log("収納棚との接続がありません");return;}if(b.hasAttribute("data-drive-install")&&!driveList.value){log("加工品を選択");return;}const r=exchangeBuggyDrivePart(model,ledger,slotSelect.value,b.hasAttribute("data-drive-install")?driveList.value:null);log(r.message);refresh();return;}
 if((b.dataset.move||b.hasAttribute("data-bolt")||b.hasAttribute("data-detach")||b.hasAttribute("data-fit")||b.hasAttribute("data-configure"))&&!serviceNear()){log("車両に近づいてください");return;}
 const before=model.snapshot();let ok;
 if(b.hasAttribute("data-configure")){const values=Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,k==="name"?i.value:i.value.trim()===""?NaN:Number(i.value)/Number(i.dataset.factor)]));const r=model.configure(values);if(!r.ok){log(r.message);return;}ok=true;}
 else ok=b.dataset.move?model.moveTo(b.dataset.move):b.hasAttribute("data-bolt")?model.bolt(select.value,Number(b.dataset.bolt)):b.hasAttribute("data-detach")?model.detach(select.value):model.fit(select.value);if(ok){try{if(ledger)ledger.save(model.snapshot());else storage.setItem("ue-hangar-buggy-v1",JSON.stringify(model.snapshot()));}catch{Object.assign(model,new HangarBuggy(before));ok=false;}}if(!ok)log("整備床・ボルトの状態を確認してください");if(b.hasAttribute("data-configure"))syncSpec();refresh();});
 panel.addEventListener("keydown",e=>e.stopPropagation());select.addEventListener("change",()=>setPart(select.value));container.append(panel);refresh();updateService();
 return {model,
 // Called by the ship renderer. No camera switch or pointer capture is needed for maintenance.
 updateSpatial(project){
  wallHatch.hidden=true;if(!project){serviceInView=true;return;}
  if(wallAvailable()){const q=project([HATCH_SWITCH.x,HATCH_SWITCH.y,HATCH_SWITCH.z]);if(q?.onScreen){wallHatch.style.left=(q.u*100)+"%";wallHatch.style.top=(q.v*100)+"%";wallHatch.textContent=getVoyage().hatchOpen?"🔒 ハッチ閉":"🚪 ハッチ開";wallHatch.hidden=false;}}
  const p=model.parkedLocation,targets=[[p.x,.75,p.z],[p.x,.25,p.z-.8],[p.x,.25,p.z+.8]];
  if(model.position==="service")for(const id of ids)if(model.parts[id]?.detached){const part=detachedPoint(id);targets.push([part.x,.2,part.z]);}
  serviceInView=targets.some(point=>{const q=project(point);return q&&q.u>=-.12&&q.u<=1.12&&q.v>=-.12&&q.v<=1.12;});
 },
 get maintenanceSelection(){return serviceOpen&&serviceNear()&&serviceInView&&model.position==="service"?partSelect.value:null;},
 update(dt=0){
 const v=getVoyage(),i=v?.interior;if(!wallAvailable())wallHatch.hidden=true;
 const rotationBlocked=!!v?.active&&!v.seated&&i?.deck==="lower"&&Math.hypot(i.x-BUGGY_TURNTABLE.x,i.z-BUGGY_TURNTABLE.z)<BUGGY_TURNTABLE.radius+.25;
 model.tickTurntable(dt,rotationBlocked);
 fleetUI.update(dt);floorUI.update();handlingUI.update();panel.hidden=!!model.drive||!enabled()&&!model.fleet.drive;if(panel.hidden)panel.open=false;else if(panel.open){refreshPlate();refreshDrive();}
 const driving=!!model.drive,near=enabled()&&nearBuggy(i),maintenance=!driving&&near&&!model.turntableMotion&&serviceOpen&&serviceInView;
 if(serviceAdvanced&&!maintenance){serviceAdvanced=false;panel.open=false;}
 if(serviceOpen&&near&&!serviceAdvanced){panel.open=false;panel.hidden=true;}
 hud.hidden=!driving&&!near;quick("approach").hidden=driving||maintenance||(serviceOpen&&!serviceInView);quick("driving").hidden=!driving;quick("maintenance").hidden=!maintenance;
 quick("mount").disabled=!model.complete||model.position!=="parking"||!v?.isGrounded?.()||!!model.turntableMotion;quick("service").disabled=!!model.turntableMotion;
 quick("turn-status").hidden=!model.turntableMotion;quick("turn-status").textContent=model.turntableMotion?(rotationBlocked?"回転床から離れてください":"回転床：出口方向へ旋回中"):"";
 if(maintenance)updateService();
 if(!model.drive)return;
 if(!v?.active||!i||!v.isGrounded?.()){model.drive=null;if(i){i.buggyMounted=false;delete i.buggyQuickDrive;delete i.buggyEyeY;delete i.buggyHeading;delete i.buggyLookYaw;}controls.hidden=true;hud.hidden=true;halt();return;}
 const braking=safetyBrake||pedals.brake||document.hidden||pedals.accel&&pedals.back;
 const backing=pedals.back&&!pedals.accel;
 const changingDirection=(backing&&model.drive.speed>.1)||(pedals.accel&&model.drive.speed<-.1);
 model.tick({throttle:(pedals.accel||pedals.back)&&!braking&&!changingDirection?1:0,brake:braking||changingDirection?1:0,steer:getSteer(),reverse:backing},dt,{hatch:v.hatchOpen,ground:getGround});
 quick("engine").textContent=model.drive.engine?"エンジン ON":"エンジン OFF";quick("hatch").textContent=v.hatchOpen?"ハッチ閉":"ハッチ開";
 quick("speed").textContent=(model.drive.speed<-.05?"R ":"D ")+(Math.abs(model.drive.speed)*3.6).toFixed(1)+" km/h ｜ "+Math.round(model.drive.rpm)+" rpm";
 quick("exit").disabled=Math.abs(model.drive.speed)>.1;quick("exit").textContent=model.onTurntable?"回転床で降車":model.nearTurntable?"回転床中央へ":"降りる";
 const p=model.drive;i.buggyMounted=true;i.buggyQuickDrive=true;i.deck="lower";i.x=p.x;i.z=p.z;i.buggyHeading=p.yaw;i.yaw=wrapAngle(p.yaw+(i.buggyLookYaw??0));i.buggyEyeY=p.y+1.35;
 readout.textContent=" "+(p.engine?"ON":"OFF")+" ｜"+(Math.abs(p.speed)*3.6).toFixed(1)+" km/h ｜"+Math.round(p.rpm)+" rpm ｜減速比 "+p.spec.ratio.toFixed(2)+":1";
 }};
}
