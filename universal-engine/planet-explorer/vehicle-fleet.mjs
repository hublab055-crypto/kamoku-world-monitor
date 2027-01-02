import {mechFlightSnapshot,restoreMechFlight,flightAir} from "./mech-aerospace.mjs?v=m02-1";
import {restoreMechCargo} from "./mech-cargo.mjs?v=20261229-mech-return";
import {restoreMechSystems,mountMechPose,mechParkYaw} from "./mech-mission.mjs?v=m02-1-ops1";
import {restoreMechGear,stepMech,frameSpec} from "./crew-mech.mjs?v=mech-shield1-ops1";
import {restoreSortieStage,restoreHangarPose} from "./crew-sortie.mjs?v=20270101-bridge-five";
import {restoreArmPrograms} from "./excavator-teach.mjs";
import {restoreService} from "./fleet-service.mjs?v=m01-20270102";
import {CAROUSEL_SLOTS,HangarCarousel} from "./hangar-carousel.mjs?v=20261222-turret-direct";
import {restoreSurfacePose,surfacePoseSnapshot,surfaceHeight} from "./buggy-surface-drive.mjs?v=20270101-bridge-five";
import {geoLocal} from "./geo.mjs";
import {PURCHASED_TYPES,purchasedSpec,purchasedVehicleVisual,restoreArm} from "./purchased-vehicle.mjs?v=mech-shield1-ops1";
import {FloorFabrication,engineVisual} from "./floor-fabrication.mjs?v=20261222-turret-direct";
import {newWorkpieceId} from "./workshop-parts.mjs?v=20261206-identity";
import {stepDrive,footprint,drivingSurface,vehiclePoint} from "./buggy-drive.mjs?v=20270101-bridge-five";
import {driveSpec,vehiclePerformanceLimits} from "./buggy-spec.mjs?v=20261230-follow";
import {PARKING,SERVICE_BAY} from "./ship-hangar-layout.mjs?v=20270101-forward";
export const VEHICLE_BAYS=Object.freeze(CAROUSEL_SLOTS.slice(1));
export const compatibleBay=(kind,index)=>kind==="excavator"?index===2:!!VEHICLE_BAYS[index]&&index!==2;
const copy=v=>JSON.parse(JSON.stringify(v)),fail=m=>{throw Error(m);},finite=Number.isFinite;
const bounds=parts=>parts.reduce((b,p)=>{const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),w=(c*p.w+s*p.d)/2,d=(s*p.w+c*p.d)/2;return [Math.min(b[0],p.x-w),Math.max(b[1],p.x+w),Math.min(b[2],p.y),Math.max(b[3],p.y+p.h),Math.min(b[4],p.z-d),Math.max(b[5],p.z+d)];},[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity]);
function cylinder(p){if(!p||p.shape!=="cylinder"||p.stock||Math.abs(p.w-p.d)>1e-7)fail("車輪・車軸には床で生成した円柱を指定");return p;}
function roleIds(r){return [...r.frame,...r.wheels,...r.axles,r.drive,r.seat,r.steering,r.brake,r.throttle];}
export function vehicleDefinition(parts,roles,engine,values){
 const {frame,wheels,axles}=roles,n=wheels.length;if(![2,4,6].includes(n)||!frame.length||axles.length!==(n===2?2:n/2))fail("2/4/6輪に対応する車軸数を選択");
 const ids=roleIds(roles);if(new Set(ids).size!==ids.length||ids.length!==parts.length)fail("役割ごとに異なる部品を選択");const get=id=>parts.find(p=>p.id===id);if(ids.some(id=>!get(id)))fail("部品不足");
 const [a,b,c,d,e,f]=bounds(frame.map(get)),width=b-a,height=d-c,length=f-e;if(width<.18||width>1.20||height>.35||length<.8||length>2.35)fail("フレーム外形: 幅180〜1200、長さ800〜2350、高さ350mm以下");
 const tires=wheels.map(id=>cylinder(get(id))),shafts=axles.map(id=>cylinder(get(id))),diam=tires[0].w,thick=tires[0].h;
 if(diam<.35||diam>.75||thick<.06||thick>.25||tires.some(p=>Math.abs(p.w-diam)>1e-6||Math.abs(p.h-thick)>1e-6))fail("車輪は同径・同幅（径350〜750、幅60〜250mm）");
 const track=shafts[0].h-thick;if(shafts.some(p=>Math.abs(p.h-shafts[0].h)>1e-6||p.w<.025||p.w>.16)||n===2&&(shafts[0].h<thick||shafts[0].h>.50)||n!==2&&(track<.65||track>1.5||width>track-thick+.001))fail("車軸長・径またはフレーム幅が不適合");
 const {name,axleZ,engineZ,driveMode,driveAxle,ratio,mass}=values;
 if(typeof name!=="string"||!name.trim()||name.length>40||!Array.isArray(axleZ)||axleZ.length!==axles.length||!axleZ.every(finite)||axleZ.some((z,i)=>Math.abs(z)>length/2+.20||i&&z-axleZ[i-1]<diam+.02)||axleZ[0]>=0||axleZ.at(-1)<=0||!finite(engineZ)||Math.abs(engineZ)>.5*length||!["chain","gear","direct"].includes(driveMode)||!Number.isInteger(driveAxle)||driveAxle<0||driveAxle>=axles.length||!finite(ratio)||ratio<1||ratio>12||driveMode==="direct"&&ratio!==1||!finite(mass)||mass<60||mass>600)fail("車両仕様・車軸間隔・減速比を確認");
 if(!engine?.spec||engine.location!=="floor")fail("床上で完成した自作エンジンが必要");
 for(const k of ["drive","seat","steering","brake","throttle"]){const p=get(roles[k]);if(Math.max(p.w,p.h,p.d)>(k==="seat"?.65:.50))fail("操作部品・伝達部品の外形が大きすぎます");}
 const radius=diam/2,halfWidth=Math.max(width/2,n===2?thick/2:track/2+thick/2,.44),halfLength=Math.max(length/2,...axleZ.map(z=>Math.abs(z)+radius));
 if(halfWidth>.96||halfLength>1.48)fail("格納庫の車両外形上限を超過");
 const spec={...engine.spec,name:name.trim(),ratio,mass,wheelRadius:radius,wheelbase:axleZ.at(-1)-axleZ[0],halfWidth,halfLength,primaryRatio:ratio,...vehiclePerformanceLimits({...engine.spec,ratio,mass,wheelRadius:radius}),idleRPM:900,maxSteer:.55,suspensionTravel:.12};
 return {spec,track,n,frameBounds:[a,b,c,d,e,f]};
}
function frameData(v){
 const frame=v.spec?v.spec.frame:v.frame;
 return {...(frame==="M02"?{frame}:{}),...(v.alternateGear?{alternateGear:restoreMechGear(v.alternateGear)}:{})};
}
function encode(v){const surfacePose=v.surfacePose?{...v.surfacePose}:null;if(v.kind)return {id:v.id,bay:v.bay,kind:v.kind,surfacePose,service:restoreService(v.kind,v.service),...(v.kind==="mech"?{...frameData(v),gear:restoreMechGear(v.gear),mechSystems:restoreMechSystems(v.mechSystems,v.spec?v.spec.frame??"M01":v.frame??"M01"),mechCargo:restoreMechCargo(v.mechCargo)}:{}),arm:v.kind==="excavator"?restoreArm(v.arm):undefined,armPrograms:v.kind==="excavator"?restoreArmPrograms(v.armPrograms):undefined,...(v.kind==="excavator"?{crewStage:restoreSortieStage(v.crewStage),crewRecall:!!v.crewStage&&v.crewRecall===true,hangarPose:restoreHangarPose(v.hangarPose)}:{})};return {id:v.id,bay:v.bay,surfacePose,roles:copy(v.roles),values:copy(v.values),parts:v.parts.map(({cadMesh,...p})=>copy(p)),bolts:copy(v.bolts),engine:{...copy({...v.engine,parts:[]}),parts:v.engine.parts.map(({cadMesh,...p})=>copy(p))}};}
function decode(v){const surfacePose=restoreSurfacePose(v.surfacePose);if(v.surfacePose&&!surfacePose)fail("地表車両位置不正");if(surfacePose&&v.kind==="mech"){const f=restoreMechFlight(v.surfacePose?.mechFlight);if(f)surfacePose.mechFlight=f;}if(surfacePose&&Number.isFinite(v.surfacePose.trailerAngle))surfacePose.trailerAngle=v.surfacePose.trailerAngle;if(typeof v.id!=="string"||!Number.isInteger(v.bay)||!VEHICLE_BAYS[v.bay])fail("車両台帳不正");if(v.kind){if(!PURCHASED_TYPES.includes(v.kind))fail("購入車種不正");return {id:v.id,bay:v.bay,kind:v.kind,surfacePose,service:restoreService(v.kind,v.service),spec:v.kind==="mech"?frameSpec(v.frame):purchasedSpec(v.kind),n:v.kind==="mech"?0:v.kind==="motorcycle"?2:4,...(v.kind==="mech"?{...frameData(v),gear:restoreMechGear(v.gear),mechSystems:restoreMechSystems(v.mechSystems,v.spec?v.spec.frame??"M01":v.frame??"M01"),mechCargo:restoreMechCargo(v.mechCargo)}:{}),parts:[],engine:{parts:[]},arm:restoreArm(v.arm),...(v.kind==="excavator"?{armPrograms:restoreArmPrograms(v.armPrograms),crewStage:restoreSortieStage(v.crewStage),crewRecall:!!v.crewStage&&v.crewRecall===true,hangarPose:surfacePose?null:restoreHangarPose(v.hangarPose)}:{})};}const f=new FloorFabrication({parts:v.parts,bolts:v.bolts}),e=new FloorFabrication({engine:v.engine}).engine;const roles=copy(v.roles);if(!roles.frame.length||f.group(roles.frame[0]).length!==roles.frame.length||f.group(roles.frame[0]).some(p=>!roles.frame.includes(p.id))||roleIds(roles).filter(id=>!roles.frame.includes(id)).some(id=>f.group(id).length!==1))fail("フレーム締結状態不正");const def=vehicleDefinition(f.parts,roles,e,v.values);return {...v,surfacePose,roles,parts:f.parts,bolts:f.bolts,engine:e,...def};}
const componentIds=v=>v.kind?[v.id,...(v.mechCargo?[v.mechCargo.part.id]:[])]:[v.id,v.engine.id,...v.parts.map(p=>p.id),...v.engine.parts.map(p=>p.id)];
export class VehicleFleet{
 constructor(saved=[],carousel=new HangarCarousel()){this.carousel=carousel;if(!Array.isArray(saved)||saved.length>VEHICLE_BAYS.length)fail("車両台帳不正");const migrated=saved.map(v=>v.kind==="excavator"&&v.bay!==2?{...v,bay:2}:v);this.vehicles=migrated.map(decode);const ids=this.vehicles.flatMap(componentIds);if(new Set(ids).size!==ids.length||new Set(this.vehicles.map(v=>v.bay)).size!==this.vehicles.length)fail("車両の個体または駐車枠が重複");this.drive=null;this.activeId=null;this.surfaceActive=false;this.npcId=this.vehicles.find(v=>v.crewStage)?.id??null;}
 bayPose(index){return this.carousel.slot(index+1);}
 freeBays(kind){return VEHICLE_BAYS.map((_,i)=>i).filter(i=>compatibleBay(kind,i)&&!this.vehicles.some(v=>v.bay===i));}
 freeBay(kind){return this.freeBays(kind)[0]??-1;}
 snapshot(){return this.vehicles.map(encode);}
 get(id){return this.vehicles.find(v=>v.id===id);}
 purchase(kind,bay=this.freeBay(kind)){if(this.npcId||this.drive||this.carousel.moving||!PURCHASED_TYPES.includes(kind))fail("購入車種・停車状態を確認");if(!this.freeBays(kind).includes(bay))fail("駐車枠が満車または不適合です");const v=decode({id:newWorkpieceId(),bay,kind});this.vehicles.push(v);return v.id;}
 setArm(id,key,value){const v=this.get(id);if(v?.kind!=="excavator"||this.activeId!==id||!this.drive||Math.abs(this.drive.speed)>.05||!this.drive.engine||!Number.isFinite(value)||!Object.hasOwn(v.arm,key))return false;
  v.arm=restoreArm({...v.arm,[key]:value});return true;}

 build(floor,roles,values){if(this.npcId||this.drive||this.carousel.moving)fail("走行中は製造不可");const bay=this.freeBay("custom");if(bay<0)fail("駐車枠が満車です");const g=floor.group(roles.frame[0]);roles={...roles,frame:g.map(p=>p.id)};const ids=roleIds(roles),parts=ids.map(id=>floor.get(id));if(parts.some(p=>!p)||ids.some(id=>!roles.frame.includes(id)&&floor.group(id).length!==1))fail("付属部品は未締結の単品を指定");const e=floor.engine,def=vehicleDefinition(parts,roles,e,values),v={id:newWorkpieceId(),bay,roles:copy(roles),values:copy(values),parts,bolts:floor.bolts.filter(b=>ids.includes(b.a)&&ids.includes(b.b)),engine:e,...def};this.vehicles.push(v);floor.parts=floor.parts.filter(p=>!ids.includes(p.id));floor.bolts=floor.bolts.filter(b=>!ids.includes(b.a)&&!ids.includes(b.b));floor.engine=null;return v.id;}
 dismantle(floor,id){const v=this.get(id);if(v?.surfacePose)fail("地表から回収してから分解してください");if(v?.kind)fail("購入車両の分解は未対応です");if(this.npcId||this.drive||!v||floor.engine)fail("停止中かつ床上エンジンが空の状態で分解");const snap=floor.snapshot(),data=encode(v);const restored=new FloorFabrication({...snap,parts:[...snap.parts,...data.parts],bolts:[...snap.bolts,...data.bolts],engine:data.engine});floor.parts=restored.parts;floor.bolts=restored.bolts;floor.engine=restored.engine;this.vehicles=this.vehicles.filter(q=>q!==v);}
 mount(id,interior){const v=this.get(id),p=v&&(v.hangarPose||this.bayPose(v.bay));if(this.npcId||this.drive||this.carousel.moving||!v||v.surfacePose||Math.hypot(interior.x-p.x,interior.z-p.z)>2.5)return false;return this.mountAt(v,p,false);}
 mountAt(v,p,surface){if(!v||v.service?.removed||this.npcId||this.drive||this.carousel.moving)return false;this.activeId=v.id;this.surfaceActive=surface;v.hangarPose=null;v.crewStage=null;v.crewRecall=false;this.drive={...p,speed:0,rpm:0,wheelAngle:p.wheelAngle??0,steer:0,engine:false,spec:v.spec,...(v.kind==="mech"?mountMechPose({...p,yaw:surface?p.yaw:mechParkYaw(p),spec:v.spec,fuel:v.mechSystems.fuel,hull:v.mechSystems.hull},surface,p.yaw):{}),...(v.spec.twoWheeler?{bank:0}:{}),...(v.kind==="excavator"?{trailerAngle:p.trailerAngle??0}: {})};return true;}
 surfacePosition(v,ctx){if(!v?.surfacePose||v.surfacePose.bodyId!==ctx?.bodyId||!ctx.controller)return null;if(this.surfaceActive&&v.id===this.activeId)return this.drive;const s=v.surfacePose,at=geoLocal(ctx.controller.origin.lat,ctx.controller.origin.lon,s.lat,s.lon,ctx.controller.terrain.planet.radiusM),y=v.kind==="mech"?(ctx.flightGround?.(at.eastM,at.northM)??surfaceHeight(ctx.controller,at.eastM,at.northM)):surfaceHeight(ctx.controller,at.eastM,at.northM);return Number.isFinite(y)?{x:at.eastM,z:at.northM,y,yaw:s.yaw,...(v.kind==="mech"?{mechStance:0}:{}),wheelAngle:s.wheelAngle,spec:v.spec,...(v.kind==="excavator"?{trailerAngle:s.trailerAngle??0}:{})}:null;}
 updateSurface(ctx){const v=this.get(this.activeId);if(!v||!this.drive||!ctx?.controller)return false;v.surfacePose={...surfacePoseSnapshot(this.drive,ctx.controller,ctx.bodyId),...(v.kind==="excavator"?{trailerAngle:this.drive.trailerAngle??0}:{}),...(v.kind==="mech"&&mechFlightSnapshot(this.drive)?{mechFlight:mechFlightSnapshot(this.drive)}:{})};return true;}
 resumeMechFlight(ctx){
  if(this.drive||this.npcId||this.carousel.moving||!ctx?.canDrive||!ctx.controller)return false;
  const v=this.vehicles.find(v=>v.kind==="mech"&&v.surfacePose?.bodyId===ctx.bodyId&&v.surfacePose.mechFlight);
  if(!v)return false;
  const a=v.surfacePose,f=restoreMechFlight(a.mechFlight),at=geoLocal(ctx.controller.origin.lat,ctx.controller.origin.lon,a.lat,a.lon,ctx.controller.terrain.planet.radiusM),x=at.eastM,z=at.northM;
  const h=ctx.flightGround?.(x,z)??surfaceHeight(ctx.controller,x,z);if(!f||!Number.isFinite(h))return false;
  if(f.inWater){
   const depth=ctx.mechSurface?.(x,z)?.depth;
   if(!depth)return false;
   f.waterDepth=depth;f.depth=Math.min(depth,f.depth);
  }
  const p={...f,x,z,y:h+f.lift-(f.depth||0),yaw:a.yaw,space:false,freeSpace:flightAir(h+f.lift,ctx.flightEnvironment).space,speed:Math.hypot(f.vx,f.vz),engine:true,standRequested:true,mechStance:1,fuel:v.mechSystems.fuel,charge:v.mechSystems.fuel,hull:v.mechSystems.hull,spec:{...v.spec,eyeHeight:4.42},bootRemaining:0};
  this.activeId=v.id;this.surfaceActive=true;this.drive=p;return true;
 }
 park(){const v=this.get(this.activeId),p=this.drive,b=v&&this.bayPose(v.bay);if(!v||!p||this.surfaceActive||Math.abs(p.speed)>.1||Math.hypot(p.x-b.x,p.z-b.z)>.65)return false;this.abort();return true;}
 abort(){this.drive=null;this.activeId=null;this.surfaceActive=false;}
 obstacles(exclude=this.activeId){return this.vehicles.filter(v=>v.id!==exclude&&!v.surfacePose).map(v=>({... (v.hangarPose||this.bayPose(v.bay)),spec:v.spec}));}
 tick(input,dt,world,obstacles=[]){if(!this.drive)return;const p=this.drive;
 if(p.spec.mech){if(world.space){this.drive=stepMech(p,input,dt,{space:true,environment:world.flightEnvironment,blocked:world.blocked});const systems=this.get(this.activeId)?.mechSystems;if(systems){systems.fuel=this.drive.fuel??systems.fuel;systems.hull=this.drive.hull??systems.hull;}return;}const ground=(x,z)=>world.surface&&world.flightGround?world.flightGround(x,z):drivingSurface({...p,x,z},{...world});this.drive=stepMech(p,input,dt,{surface:world.surface,ground,water:world.mechSurface,environment:world.flightEnvironment,blocked:(a,b)=>(!world.surface||(b.lift??0)<.05&&(a.lift??0)<.05)&&drivingSurface(b,world.mechSurface?{...world,ground}:world)===null||((b.lift??0)<3&&collides(b,[...(world.surface?[]:this.obstacles()),...obstacles]))||world.blocked?.(a,b)});const systems=this.get(this.activeId)?.mechSystems;if(systems){systems.fuel=this.drive.fuel??systems.fuel;systems.hull=this.drive.hull??systems.hull;}const service=this.get(this.activeId)?.service;if(service)for(const k of Object.keys(service.distance))service.distance[k]+=Math.hypot(this.drive.x-p.x,this.drive.z-p.z);return;}
 const q=stepDrive(p,input,dt,world);
 if(Number.isFinite(p.trailerAngle)){const turn=q.yaw-p.yaw;const follow=q.speed*Math.sin(p.trailerAngle)*Math.min(.05,dt)/1.25;q.trailerAngle=Math.max(-.65,Math.min(.65,p.trailerAngle+turn-follow));}
 this.drive=drivingSurface(q,world)===null||collides(q,[...(world.surface?[]:this.obstacles()),...obstacles])||world.blocked?.(p,q)?{...p,speed:0,rpm:q.rpm,steer:q.steer,...(p.spec.twoWheeler?{bank:0}:{})}:q;
 const s=this.get(this.activeId)?.service;
 if(s&&this.drive===q){
  const meters=Math.hypot(q.x-p.x,q.z-p.z);
  for(const key of Object.keys(s.distance))s.distance[key]+=meters;
 }
 }
 visualParts(){return this.vehicles.filter(v=>!v.surfacePose).flatMap(v=>vehicleVisual(v,v.id===this.activeId&&this.drive?this.drive:v.kind==="mech"?{...(v.hangarPose||this.bayPose(v.bay)),yaw:mechParkYaw(v.hangarPose||this.bayPose(v.bay)),mechStance:0}:v.hangarPose||this.bayPose(v.bay)));}
}
// Convex footprint SAT rejects real overlap while allowing diagonal vehicles
// to clear neighbouring parking bays instead of colliding with their AABBs.
function convexFootprint(p){
 const pts=footprint(p).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const half=list=>{const result=[];for(const q of list){while(result.length>=2&&cross(result.at(-2),result.at(-1),q)<=0)result.pop();result.push(q);}return result;};
 return [...half(pts).slice(0,-1),...half(pts.slice().reverse()).slice(0,-1)];
}
function overlaps(a,b){
 for(const points of [a,b])for(let i=0;i<points.length;i++){
  const q=points[i],r=points[(i+1)%points.length],nx=r[1]-q[1],nz=q[0]-r[0],project=pts=>pts.map(([x,z])=>x*nx+z*nz);
  const pa=project(a),pb=project(b);
  if(Math.max(...pa)<=Math.min(...pb)+1e-9||Math.max(...pb)<=Math.min(...pa)+1e-9)return false;
 }
 return true;
}
export function collides(p,obstacles){const a=convexFootprint(p);return obstacles.some(q=>overlaps(a,convexFootprint(q)));}

export function workshopObstacles(model){const p=model.drive??model.parkedLocation??(model.position==="service"?SERVICE_BAY:PARKING);return [...(model.surfacePose?[]:[{...p,yaw:p.yaw??0,spec:driveSpec(model.spec)}]),...model.floor.visualParts().map(q=>({x:q.x,z:q.z,yaw:q.yaw??0,spec:{halfWidth:q.w/2,halfLength:q.d/2}}))];}
// Starter vehicles use the same persisted identity as other fleet assets.
 // No wallet debit, no duplication; keep existing or surface-parked vehicles.
 export function ensureMech(model,persist,options){return ensureStarterVehicle("mech",model,persist,options);}
 export function ensureMiningVehicle(model,persist,options){return ensureStarterVehicle("excavator",model,persist,options);}
 export function ensureMotorcycle(model,persist,options){return ensureStarterVehicle("motorcycle",model,persist,options);}
 export function ensureSecondMech(model,persist,options){
  return ensureStarterVehicle("mech",model,persist,options,2);
 }
 function ensureStarterVehicle(kind,model,persist,{avatar=null}={},ordinal=1){
 const fleet=model.fleet;
 if(model.fleetError||model.floorError)return {status:"unavailable",message:"車両・床上台帳の確認が必要です"};
 const owned=fleet.vehicles.filter(v=>v.kind===kind)[ordinal-1];
 if(owned)return {status:"exists",id:owned.id};
 const bays=fleet.freeBays(kind);
 if(!bays.length)return {status:"blocked",message:"空き駐車枠なし"};
 if(model.drive||fleet.drive||fleet.npcId||model.carousel.moving||model.turntableMotion||model.removalMotion||model.handling?.transit)return {status:"blocked",message:"車両停止・整備完了待ち"};
 const obstacles=[...fleet.obstacles(null),...workshopObstacles(model)];
 if(avatar)obstacles.push({...avatar,yaw:0,spec:{halfWidth:.35,halfLength:.35}});
 const bay=bays.find(index=>{const at=fleet.bayPose(index),candidate={...at,yaw:kind==="mech"?mechParkYaw(at):at.yaw,spec:purchasedSpec(kind),...(kind==="excavator"?{trailerAngle:0}:{})};return drivingSurface(candidate,{hatch:false})===0&&!collides(candidate,obstacles);});
 if(bay===undefined)return {status:"blocked",message:"配備先の安全確認待ち"};
 const before=fleet.vehicles.slice();
 try{
  const id=fleet.purchase(kind,bay);
  persist(model.snapshot());
  return {status:"created",id};
 }catch(error){
  fleet.vehicles=before;
  return {status:"failed",message:String(error?.message??error)};
 }
}
export function vehicleVisual(v,p){if(v.kind)return purchasedVehicleVisual(v,p);const {roles:r,values:val,spec:s}=v,[a,b,c,d,e,f]=v.frameBounds,cx=(a+b)/2,cz=(e+f)/2,rad=s.wheelRadius,baseY=rad+.07,get=id=>v.parts.find(q=>q.id===id);
 const pose=(q,x,y,z,yaw=0,extra={})=>{const [sx,sz]=vehiclePoint(p,x,z);return {...q,x:sx,y:(p.y??0)+y,z:sz,yaw:-p.yaw+yaw,color:[.65,.72,.77],...extra};};
 const out=r.frame.map(id=>{const q=get(id);return pose(q,q.x-cx,baseY+q.y-c,q.z-cz,q.yaw,{color:[.82,.48,.20]});});
 for(let i=0;i<r.axles.length;i++){const q=get(r.axles[i]),z=val.axleZ[i];out.push(pose(q,-q.h/2,rad,z,0,{axis:"x",wheelAngle:i===val.driveAxle?p.wheelAngle??0:0}));const wheelIds=v.n===2?[r.wheels[i]]:r.wheels.slice(i*2,i*2+2);
 for(const [j,id] of wheelIds.entries()){const t=get(id),x=v.n===2?0:(j===0?-v.track/2:v.track/2);out.push(pose(t,x-t.h/2,rad,z,0,{axis:"x",wheelAngle:p.wheelAngle??0,steer:i===0?-(p.steer??0):0,color:[.10,.12,.14]}));}}
 const anchor=pose({},0,baseY+d-c,val.engineZ);out.push(...engineVisual(v.engine,anchor,(p.wheelAngle??0)*s.ratio));
 for(const [k,x,y,z] of [["drive",-.18,baseY,val.axleZ[val.driveAxle]],["seat",0,baseY+d-c+.18,0],["steering",0,baseY+d-c+.38,val.axleZ[0]*.7],["brake",-.17,baseY+d-c+.38,val.axleZ[0]*.7],["throttle",.17,baseY+d-c+.38,val.axleZ[0]*.7]])out.push(pose(get(r[k]),x,y,z));
 return out;
}
export function transactFleet(model,ledger,action){if(model.fleet.npcId||model.removalMotion||!ledger||model.floorError||model.fleetError||model.drive||model.fleet.drive)return {ok:false,message:"製造不可：走行・台帳状態を確認"};const f=model.floor.snapshot(),v=model.fleet.snapshot();try{action(model.fleet,model.floor);ledger.save(model.snapshot());}catch(e){model.floor=new FloorFabrication(f);model.fleet=new VehicleFleet(v,model.carousel);return {ok:false,message:e.message};}ledger.refresh?.();return {ok:true,message:"車両台帳を保存しました"};}
