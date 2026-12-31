// Full independent rotating habitat rings. Coordinates are metres in their own charts.
import {HABITAT_RADIUS as R,HABITAT_ENTRY as ENTRY,HABITAT_OMEGA,habitatSpin,habitatFrame,habitatFloorRay,spinHabitatMatrix} from "./rotating-habitat.mjs?v=20261228-terraces";
import {CITY_MIN_Z,cityWalls,cityNearby,cityDistrict,endCityChat} from "./station-city.mjs?v=20261231-starway-business";
import {cityElevation,terraceSurface} from "./station-terraces.mjs?v=20261228-terraces";
import {INNER_TRANSFER_RADIUS,RADIAL_LIFT_SECONDS,SYNC_SECONDS,TRANSFER_SECONDS,CORE_STATUS} from "./station-water-core.mjs?v=20261228-water-core";
export {TRANSFER_SECONDS};
import {ringGreeneryLayout} from "./station-greenery-layout.mjs?v=20261228-station-greenery";
const mod=(n,m)=>((n%m)+m)%m,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const RING_LENGTH=2*Math.PI*R,RING_END=ENTRY-RING_LENGTH,RING_HALF=100,RING_SPACING=208,RING_IDS=Object.freeze([-2,-1,0,1,2]);
export const RING_WALK_X=RING_HALF-3.5,RING_WALK_INNER=RING_HALF-8;
export const RING_NAMES=Object.freeze({"-2":"A・西外リング","-1":"B・西リング","0":"C・中央リング","1":"D・東リング","2":"E・東外リング"});
export const RING_STOPS=12,STOP_DISTANCE=RING_LENGTH/RING_STOPS,TRAM_SPEED=28,TRAM_DWELL=12,EV_SPEED=18,TRAM_COUNT=3;
export const ringId=p=>RING_IDS.includes(p?.habitatRing)?p.habitatRing:0;
export const ringOffset=id=>id*RING_SPACING,ringSign=id=>Math.abs(id)%2===0?1:-1,ringClock=()=>Date.now()/1000;
export const ringZ=z=>ENTRY-Math.max(.000001,mod(ENTRY-z,RING_LENGTH));
export const ringDistance=z=>mod(ENTRY-z,RING_LENGTH);
export const ringDeltaZ=(to,from)=>mod(to-from+RING_LENGTH/2,RING_LENGTH)-RING_LENGTH/2;
export const inOriginalDistrict=(id,z)=>id===0&&z<ENTRY&&z>=CITY_MIN_Z;
// Each district's flat terraces occupy most of its sector; transitions are
// gradual ramps at the sector borders. Cross-section rises to outer building rows.
const LEVELS=[0,3,9,15,6,12,18,9,3,15,6,0];
function districtHeight(z){const d=ringDistance(z),i=Math.min(RING_STOPS-1,Math.floor(d/STOP_DISTANCE)),u=d-i*STOP_DISTANCE,h=LEVELS[i];
 if(u<32)return (LEVELS[mod(i-1,RING_STOPS)]+h)/2+(h-LEVELS[mod(i-1,RING_STOPS)])*u/64;
 if(u>STOP_DISTANCE-32)return h+(LEVELS[(i+1)%RING_STOPS]-h)*(u-(STOP_DISTANCE-32))/64;
 return h;
}
const axialTerrace=x=>2.4*clamp((Math.abs(x)-15)/7,0,1)+3.6*clamp((Math.abs(x)-49)/12,0,1);
const originalHeight=(x,z)=>cityElevation(x,z)+3.6*clamp((Math.abs(x)-62)/8,0,1)*clamp((ENTRY-z)/24,0,1);
export function ringElevation(id,x,z){
 z=ringZ(z);const next=districtHeight(z)+axialTerrace(x);if(id!==0)return next;
 if(z>=CITY_MIN_Z)return originalHeight(x,z);
 const blend=clamp((CITY_MIN_Z-z)/64,0,1);
 return (originalHeight(x,CITY_MIN_Z)*(1-blend)+next*blend)*clamp((z-RING_END)/64,0,1);
}
export function ringDistrict(id,p){if(inOriginalDistrict(id,p.z))return cityDistrict(p);return ["中央駅前","石畳街","庭園住宅","技術区","和風街","物流区","展望住宅","商業区","公園通り","文化区","学園区","運河広場"][Math.floor(ringDistance(p.z)/STOP_DISTANCE)%RING_STOPS];}
export const ringSurface=(id,x,z)=>Math.abs(x)>=RING_WALK_INNER?"リング間歩道":inOriginalDistrict(id,z)&&Math.abs(x)<62?terraceSurface(x,z):Math.abs(x)>61?"高台住宅街":Math.abs(x)<4.5?"環状交通路":"市街地";
const walls=cityWalls().slice(5);
export function ringBuildings(id){
 const out=[];for(let d=42,i=0;d<RING_LENGTH-25;d+=84,i++){
 for(const side of [-1,1])for(const row of [0,1]){
 if(id===0&&d<570&&row===0)continue;
 if(mod(i+side+id*2+row*3+6,9)===0)continue;
 const z=ENTRY-d+(side===1?8:-8)+(row?5:0),x=side*(row?79+(i%2)*2:34+(i%3)*3),rx=row?8+i%3:8+i%3,rz=12+i%4*3,h=8+mod(i*7+side+id*13+row*11+100,33);
 const heights=[ringElevation(id,x,z),...[-1,1].flatMap(a=>[-1,1].map(b=>ringElevation(id,x+a*(rx+.5),z+b*(rz+.5))))];
 if(Math.max(...heights)-Math.min(...heights)>.06)continue; // never put a building across a ramp
 out.push({x,z,rx,rz,h,side,row,type:mod(i+side+id+row,4)});}
 }return out;
}
const buildings=new Map(RING_IDS.map(id=>[id,ringBuildings(id)]));
const greenery=new Map(RING_IDS.map(id=>[id,Object.freeze(ringGreeneryLayout(id,buildings.get(id),{entry:ENTRY,length:RING_LENGTH,stopDistance:STOP_DISTANCE}))]));
export const ringGreenery=id=>greenery.get(id)||[];
export function ringCanWalk(id,x,z,r=.36){
 if(!RING_IDS.includes(id)||![x,z].every(Number.isFinite)||Math.abs(x)>RING_HALF-r)return false;
 z=ringZ(z);
 if(inOriginalDistrict(id,z)&&walls.some(w=>x>w.x0-r&&x<w.x1+r&&z>w.z0-r&&z<w.z1+r))return false;
 return !buildings.get(id).some(b=>Math.abs(x-b.x)<b.rx+r&&Math.abs(ringDeltaZ(z,b.z))<b.rz+r)&&!ringGreenery(id).some(b=>Math.abs(x-b.x)<b.rx+r&&Math.abs(ringDeltaZ(z,b.z))<b.rz+r);
}
export function ringFrame(id,x,z){const m=habitatFrame(x+ringOffset(id),z);for(let i=0;i<3;i++)m[12+i]+=m[i]*ringOffset(id);return m;}
export const ringSpinMatrix=(id,seconds)=>spinHabitatMatrix(seconds*ringSign(id));
export function ringRay(p,ray,eyeHeight=1.62){
 const id=ringId(p),offset=ringOffset(id),q=habitatFloorRay({...p,x:p.x+offset},ray,eyeHeight,(x,z)=>ringElevation(id,x-offset,z));
 return q?{x:q.x-offset,z:ringZ(q.z)}:null;
}
export const ringStop=i=>ringZ(ENTRY-15-mod(i,RING_STOPS)*STOP_DISTANCE);
export function closestRingStop(z){const i=mod(Math.round((ringDistance(z)-15)/STOP_DISTANCE),RING_STOPS),at=ringStop(i);return {i,z:at,distance:Math.abs(ringDeltaZ(at,z)),name:(i+1)+"番停留所"};}
const LEG=TRAM_DWELL+STOP_DISTANCE/TRAM_SPEED,CYCLE=LEG*RING_STOPS;
export function tramPose(seconds,id){const t=mod(seconds+id*CYCLE/TRAM_COUNT,CYCLE),i=Math.floor(t/LEG),phase=t-i*LEG,stopped=phase<TRAM_DWELL;return {id,x:-1.65,z:ringZ(ENTRY-i*STOP_DISTANCE-15-(stopped?0:(phase-TRAM_DWELL)*TRAM_SPEED)),stopped,stop:i,wait:stopped?TRAM_DWELL-phase:0};}
export const ringTrams=seconds=>Array.from({length:TRAM_COUNT},(_,i)=>tramPose(seconds,i));
export function beginRingTransfer(p,target,seconds=ringClock()){
 const from=ringId(p),dir=Math.sign(target-from);
 if(!RING_IDS.includes(target)||Math.abs(target-from)!==1||p.ringRide||p.ringTransfer||p.x*dir<RING_WALK_INNER)return {ok:false,message:"隣接リング側の歩道へ移動してください"};
 const z0=ringZ(p.z),end=seconds+TRANSFER_SECONDS,angle=ringDistance(z0)/R+ringSign(from)*habitatSpin(seconds);
 const z1=ringZ(ENTRY-R*(angle-ringSign(target)*habitatSpin(end)));
 p.ringTransfer={from,to:target,start:seconds,end,angle,x0:p.x,x1:-dir*RING_WALK_X,z0,z1,h0:ringElevation(from,p.x,z0),h1:ringElevation(target,-dir*RING_WALK_X,z1)};
 endCityChat(p);return {ok:true,message:"内側連絡床に乗りました。上昇・速度同期・下降で隣のリングへ移ります"};
}
export function transferPose(p,seconds=ringClock()){
 const t=p.ringTransfer;if(!t)return null;
 const dt=clamp(seconds-t.start,0,TRANSFER_SECONDS),u=dt/TRANSFER_SECONDS,ease=v=>v*v*(3-2*v);
 const a=ringSign(t.from),b=ringSign(t.to),lift=RADIAL_LIFT_SECONDS,sync=SYNC_SECONDS;
 const x0=ringOffset(t.from)+t.x0,x1=ringOffset(t.to)+t.x1,r0=Math.sqrt(R*R-x0*x0)-t.h0,r1=Math.sqrt(R*R-x1*x1)-t.h1;
 let x=x0,radius=r0,angle=t.angle,stage="上昇";
 if(dt<lift){radius=r0+(INNER_TRANSFER_RADIUS-r0)*ease(dt/lift);angle+=HABITAT_OMEGA*a*dt;}
 else if(dt<lift+sync){const q=dt-lift;stage="内側リング同期";x=x0+(x1-x0)*ease(q/sync);radius=INNER_TRANSFER_RADIUS;angle+=HABITAT_OMEGA*(a*lift+a*q+(b-a)*q*q/(2*sync));}
 else{const q=dt-lift-sync;stage="下降";x=x1;radius=INNER_TRANSFER_RADIUS+(r1-INNER_TRANSFER_RADIUS)*ease(q/lift);angle+=HABITAT_OMEGA*(a*lift+(a+b)*sync/2+b*q);}
 return {x,z:ringZ(ENTRY-R*angle),height:Math.sqrt(R*R-x*x)-radius,radius,stage,progress:u};
}
export function finishRingTransfer(p,seconds=ringClock()){const t=p.ringTransfer;if(!t||seconds<t.end)return false;p.habitatRing=t.to;p.x=t.x1;p.z=t.z1;delete p.ringTransfer;return true;}
export const ringRideHeight=p=>p.ringRide?.kind==="tram"?2.3:p.ringRide?.kind==="ev"?1.9:1.62;
export function ringServices(p,seconds=ringClock()){
 if(p.ringTransfer||p.spokeLevel&&p.spokeLevel!=="outer")return [];
 const id=ringId(p),out=[],push=(id,name,x,z,distance,available=true)=>out.push({id,name,x,z,distance,available});
 if(p.ringRide){const tram=p.ringRide.kind==="tram"?tramPose(seconds,p.ringRide.id):null;push("ring-disembark",tram&&!tram.stopped?"トラム停車後に降車":"降りる",p.x,p.z,0,!tram||tram.stopped);return out;}
 if(id===0)push("ring-return","固定港へ戻る",0,ENTRY-1,Math.hypot(p.x,ringDeltaZ(ENTRY-1,p.z)),Math.hypot(p.x,ringDeltaZ(ENTRY-1,p.z))<5);
 for(const dir of [-1,1])if(RING_IDS.includes(id+dir))push("ring-transfer-"+(dir<0?"left":"right"),RING_NAMES[id+dir]+"へ乗り移る",dir*RING_WALK_X,p.z,Math.abs(dir*RING_WALK_X-p.x),p.x*dir>=RING_WALK_INNER);
 const stop=closestRingStop(p.z),distance=Math.hypot(p.x-3,ringDeltaZ(stop.z,p.z));
 if(distance<=45){const train=ringTrams(seconds).find(t=>t.stopped&&t.stop===stop.i);push("ring-tram",train?"トラムに乗る":stop.name+"・トラム待ち",3,stop.z,distance,distance<=9);push("ring-ev","環状EVに乗る",3,stop.z,distance,distance<=9);push("ring-water","中央水源・養殖状況",3,stop.z,distance+1,distance<=9);}
 return out;
}
export function ringAction(p,action,seconds=ringClock()){
 if(!p||p.ringTransfer)return {ok:false,message:"居住区の利用可能な場所へ進んでください"};
 const id=ringId(p),near=ringServices(p,seconds).find(s=>s.id===action&&s.available);
 if(!near)return {ok:false,message:"利用できる位置・状態ではありません"};
 if(action==="ring-water")return {ok:true,message:"中央球形水槽：半径"+CORE_STATUS.waterRadius+"m・容量"+Math.round(CORE_STATUS.waterCapacityM3).toLocaleString()+"m³／食用魚の養殖区画"+CORE_STATUS.pens+"基／"+CORE_STATUS.waterTreatment};
 if(action==="ring-transfer-left"||action==="ring-transfer-right")return beginRingTransfer(p,id+(action.endsWith("left")?-1:1),seconds);
 if(action==="ring-return"){p.x=0;p.z=ENTRY+1.6;delete p.habitatRing;endCityChat(p);return {ok:true,message:"固定港の連絡口に戻りました"};}
 if(action==="ring-tram"){const stop=closestRingStop(p.z),tram=ringTrams(seconds).find(t=>t.stopped&&t.stop===stop.i);if(!tram)return {ok:false,message:"次のトラムをお待ちください"};p.ringRide={kind:"tram",id:tram.id};p.x=tram.x;p.z=tram.z;endCityChat(p);return {ok:true,message:"トラムに乗車しました"};}
 if(action==="ring-ev"){p.ringRide={kind:"ev"};p.x=3.1;p.z=closestRingStop(p.z).z;endCityChat(p);return {ok:true,message:"環状EV：移動スティックで前進・後退と車線内移動"};}
 if(action==="ring-disembark"){p.x=6.1;delete p.ringRide;return {ok:true,message:"歩道に降りました"};}
 return {ok:false,message:"操作できません"};
}
export function walkRing(p,dt,input,seconds=ringClock()){
 const before={x:p.x,z:p.z};if(p.ringTransfer){finishRingTransfer(p,seconds);return 0;}
 const id=ringId(p),forward=input.forward||0,strafe=input.strafe||0;
 if(p.ringRide?.kind==="tram"){const t=tramPose(seconds,p.ringRide.id);p.x=t.x;p.z=t.z;return Math.abs(ringDeltaZ(p.z,before.z));}
 if(p.ringRide?.kind==="ev"){p.x=clamp(p.x+strafe*dt*4,2.2,4.1);p.z=ringZ(p.z-forward*EV_SPEED*dt*(Math.cos(p.yaw)>=0?1:-1));return Math.hypot(p.x-before.x,ringDeltaZ(p.z,before.z));}
 const speed=6*dt/Math.max(1,Math.hypot(forward,strafe)),dx=(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*strafe)*speed,dz=(-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*strafe)*speed;
 if(p.spokeLevel&&p.spokeLevel!=="outer"){
  const nx=clamp(p.x+dx,-60,60),nz=clamp(p.z+dz,CITY_MIN_Z+1,ENTRY-3);
  if(ringCanWalk(0,nx,p.z))p.x=nx;if(ringCanWalk(0,p.x,nz))p.z=nz;return Math.hypot(p.x-before.x,p.z-before.z);
 }
 if(id===0&&p.z>ENTRY-3&&p.z+dz>=ENTRY&&Math.abs(p.x)<4.5){p.z+=dz;delete p.habitatRing;return Math.hypot(p.x-before.x,p.z-before.z);}
 if(ringCanWalk(id,p.x+dx,p.z))p.x+=dx;if(ringCanWalk(id,p.x,p.z+dz))p.z=ringZ(p.z+dz);
 if(Math.abs(p.x)>=RING_HALF-2&&Math.sign(dx)===Math.sign(p.x)&&RING_IDS.includes(id+Math.sign(p.x)))beginRingTransfer(p,id+Math.sign(p.x),seconds);
 p.habitatRing=id;return Math.hypot(p.x-before.x,ringDeltaZ(p.z,before.z));
}
export function ringNearby(p,seconds=ringClock()){const near=ringServices(p,seconds);if(!p.ringTransfer&&!p.ringRide&&inOriginalDistrict(ringId(p),p.z))near.push(...cityNearby(p));return near.sort((a,b)=>a.distance-b.distance);}
