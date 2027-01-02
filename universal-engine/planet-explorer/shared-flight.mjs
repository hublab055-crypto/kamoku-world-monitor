import {bodyById} from "./solar-system.mjs?v=20261112-warp";
import {PILOT_SEAT_Z} from "./ship-interior.mjs?v=acting19";
import {STEP} from "./hangar-carousel.mjs?v=20261222-walk-clearance";
const phases="docked ascent origin-orbit cruise approach flyby orbit entry atmosphere vtol touchdown landed".split(" ");
const numbers="flightDays launchDay progress departureElapsed ascentElapsed stageProgress elapsedSeconds heading attitudeYawDeg pitchDeg rollDeg volThrottle warpProgress warpSpeed fuel throttle airAltitude airEast airNorth airSpeed airVerticalVelocity routeVertical verticalVelocity routeAlong crossTrack".split(" ");
const flags="departurePending departedSurface warpEngaged warpArrived autopilot hatchOpen roofHatchOpen powerOn engineRunning hatchLocked".split(" ");
const round=n=>Math.round(n*1e6)/1e6;
const valid=(n,max=1e9)=>Number.isFinite(n)&&Math.abs(n)<=max;
const landable=id=>typeof id==="string"&&id.length<=48&&bodyById(id)?.landable;
const point=p=>p&&valid(p.x,60)&&valid(p.z,80)&&valid(p.yaw,1000);
const site=p=>p&&valid(p.lat,90)&&valid(p.lon,360)?{bodyId:landable(p.bodyId)?p.bodyId:null,lat:p.lat,lon:p.lon,yaw:valid(p.yaw)?p.yaw:0,...(valid(p.padElevationM,50000)?{padElevationM:p.padElevationM}:{})}:null;
const deck=d=>["upper","lower","roof","stairs"].includes(d)?d:"upper";
const lock=a=>({inner:!!a?.inner,pressure:valid(a?.pressure,1)?Math.abs(a.pressure):0});
function flight(v){
 if(!landable(v?.originId)||!phases.includes(v.status))return;
 const s={originId:v.originId,destinationId:landable(v.destinationId)?v.destinationId:null,status:v.status,
  launchSite:site(v.launchSite),landingSite:site(v.landingSite)};
 for(const k of numbers)if(valid(v[k]))s[k]=round(v[k]);
 for(const k of flags)s[k]=!!v[k];
 return s;
}
export function worldState(v,b,time){
 if(!v?.active||!b)return;
 const c=b.carousel,m=c.motion;
 return {ship:flight(v),time,angle:c.angle,turn:m&&[m.start,m.delta,m.elapsed,m.duration],
  air:lock(v.airlock),roof:lock(v.roofAirlock),park:b.parkedOnCarousel?null:b.parkedPose,
  crew:v.interior.crew.map(a=>[a.id,a.x,a.z,a.yaw,a.deck,a.moving,a.seated,a.suitOn])};
}
export function safeWorld(w){
 const ship=flight(w?.ship);
 if(!ship||!Array.isArray(w.crew)||!valid(w.angle,3.15))return;
 const t=w.turn;
 return {ship,time:valid(w.time)?w.time:null,angle:w.angle,park:car(w.park),
  turn:Array.isArray(t)&&t.length===4&&t.every(n=>valid(n,5))&&t[3]>0&&t[2]>=0&&t[2]<t[3]?t:null,
  air:lock(w.air),roof:lock(w.roof),
  crew:w.crew.slice(0,24).filter(a=>Array.isArray(a)&&typeof a[0]==="string"&&a[0].length<40&&point({x:a[1],z:a[2],yaw:a[3]}))
   .map(([id,x,z,yaw,d,m,s,u])=>[id,round(x),round(z),round(yaw),deck(d),!!m,!!s,!!u])};
}
function car(p){
 if(!point(p))return;
 return {x:round(p.x),z:round(p.z),y:valid(p.y,15)?round(p.y):0,yaw:round(p.yaw),
  wheelAngle:valid(p.wheelAngle)?round(p.wheelAngle):0,speed:valid(p.speed,100)?p.speed:0,
  bay:Number.isInteger(p.bay)&&p.bay>=0&&p.bay<16?p.bay:-1};
}
export function sharedFields(id,p){
 const extra={};
 if(id===1&&p?.world)extra.world=safeWorld(p.world);
 if(p?.pose?.zone==="ship:lower"){
  if(p.ride)extra.ride=car(p.ride);
  if(Number.isInteger(p.seat)&&p.seat>=1&&p.seat<=8&&p.seat!==id)extra.seat=p.seat;
  if(p.stop)extra.stop=car(p.stop);
 }
 if(Number.isSafeInteger(p?.seq)&&p.seq>0&&Number.isInteger(p.steps)&&valid(p.steps,3)){
  extra.seq=p.seq;extra.steps=p.steps;
 }
 return extra;
}
// Reserve each vehicle and passenger seat once, retaining existing occupants.
export function allocate(list,owners){
 const used=new Map();
 for(const m of list){
  if(!m.ride)continue;
  const key=m.ride.bay,old=owners.get(key);
  if(used.has(key)||old!==m.id&&list.some(a=>a.id===old&&a.ride?.bay===key))delete m.ride;
  else used.set(key,m.id);
 }
 for(const m of list){
  if(!m.seat)continue;
  const driver=list.find(a=>a.id===m.seat&&a.ride?.bay===-1);
  if(!driver||!m.pose||m.ride||used.has("seat")||owners.get("seat")!==m.id&&list.some(a=>a.id===owners.get("seat")&&a.seat===m.seat)||
     owners.get("seat")!==m.id&&Math.hypot(m.pose.x-driver.ride.x,m.pose.z-driver.ride.z)>5)delete m.seat;
  else used.set("seat",m.id);
 }
 owners.clear();for(const [k,id] of used)owners.set(k,id);
}
export function seatPose(p,side){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return {x:p.x+c*side-s*.35,z:p.z+s*side+c*.35,y:p.y,yaw:p.yaw};
}
export function applyWorld(v,b,w){
 if(!v?.isCrewTest||!w)return;
 Object.assign(v,w.ship);
 v.sharedReplica=true;
 Object.assign(v.airlock,w.air);Object.assign(v.roofAirlock,w.roof);v.syncAirlock();
 for(const [id,x,z,yaw,d,moving,seated,suitOn] of w.crew){
  const a=v.interior.crew.find(a=>a.id===id);
  if(a)Object.assign(a,{x,z,yaw,deck:d,moving,seated,suitOn});
 }
 if(!b.drive){b.parkedPose=w.park??null;b.parkedOnCarousel=!w.park;}
 const t=w.turn;
 b.carousel.angle=w.angle;b.carousel.motion=t?{start:t[0],delta:t[1],elapsed:t[2],duration:t[3]}:null;
}
export function depart(v){
 if(!v?.isCrewTest||v.status!=="docked"||v.interior.buggyMounted||v.hatchOpen||v.roofHatchOpen)return false;
 Object.assign(v.interior,{deck:"upper",x:0,z:PILOT_SEAT_Z});
 if(!v.seated&&!v.sit().ok)return false;
 for(const a of [v.airlock,v.roofAirlock])if(!a.cycle)a.pressure=1;
 return !!v.launch().pending;
}
export function advanceTrip(v,dt){
 v.tick(dt,{});
 if(v.departureReady)v.launch();
 if(v.status==="origin-orbit"&&v.seated){
  const to=v.originId==="terra"?"selene":"terra";
  if(v.chooseDestination(to,1).ok&&v.startTransfer().ok)v.autopilot=true;
  v.stand();
 }
}

export function sharedFlight(context,button,label,close,log){
 let slot=0,preview,backup,travel=false,seat=0,driver,request,previous,stop,seq=0,room=[];
 const handled=new Map();
 function leaveSeat(){
  const p=preview?.interior;
  if(p&&p.sharedSeat){
   const a=p.yaw;
   for(const d of [1.65,-2.6,2.4]){
    const x=p.x+d*Math.cos(a),z=p.z+d*Math.sin(a);
    if(p.canOccupy(x,z,{deck:"lower"})){Object.assign(p,{x,z});break;}
   }
   p.buggyMounted=false;delete p.sharedSeat;delete p.buggyEyeY;delete p.buggyHeading;
  }
  seat=0;driver=null;
 }
 function reset(){
  leaveSeat();
  if(backup){
   const {b,planet,angle,motion,parkedPose,parkedOnCarousel,time,wide}=backup;
   delete preview.sharedReplica;
   delete b.online; b.monitorTwoSeats=wide;
   if(slot!==1){
    if(b.drive||b.fleet.drive){b.drive=null;b.fleet.abort();preview.interior.buggyMounted=false;}
    Object.assign(b.carousel,{angle,motion});Object.assign(b,{parkedPose,parkedOnCarousel});
    if(planet)planet.timeDays=time;
   }
  }
  slot=0;backup=preview=previous=request=stop=null;travel=false;handled.clear();room=[];
  button.hidden=true;label.textContent="";
 }
 function read(){
  const {v,b,planet}=context();
  if(!slot||!v?.active||!b)return {};
  const own=b.drive??b.fleet.drive;
  const ride=own&&car({...own,bay:b.drive?-1:b.fleet.get(b.fleet.activeId)?.bay});
  if(ride)stop=null;
  if(previous?.bay===-1&&!ride)stop=car(b.parkedLocation);
  previous=ride;
  return {world:slot===1?worldState(v,b,planet?.timeDays):undefined,ride:ride||undefined,
   seat:seat||undefined,stop:stop||undefined,...request};
 }
 function sync(id,list){
  const {v,b,planet}=context();
  if(!v?.active||!b||v.monitorIntro||id!==1&&!v.isCrewTest){if(slot)reset();return;}
  if(preview!==v){
   reset();slot=id;preview=v;
   backup={b,planet,time:planet?.timeDays,angle:b.carousel.angle,motion:b.carousel.motion,
    parkedPose:b.parkedPose,parkedOnCarousel:b.parkedOnCarousel,wide:b.monitorTwoSeats};
   b.online={cars:new Map(),guest:slot!==1};b.monitorTwoSeats=true;
  }
  room=list;b.online.passenger=!!seat;
  const world=list[0]?.world,cars=b.online.cars;
  cars.clear();
  for(const a of list)if(a.ride&&a.id!==slot)cars.set(a.ride.bay,a.ride);
  if(slot===1){
   for(const k of handled.keys())if(!list.some(a=>a.id===k))handled.delete(k);
   for(const a of list){
    if(a.id===1)continue;
    if(a.seq&&handled.get(a.id)!==a.seq){
     handled.set(a.id,a.seq);
     if(!cars.size&&a.pose?.zone==="ship:lower"&&b.canIndex(a.pose)&&
        (v.interior.deck!=="lower"||b.canIndex(v.interior)))b.carousel.start(a.steps*STEP);
    }
    if(a.stop&&b.online.lastDriver===a.id&&!a.ride&&!b.drive&&!cars.has(-1)&&
       Math.hypot(a.stop.x-b.online.lastCar.x,a.stop.z-b.online.lastCar.z)<2){
     const pad=b.carousel.slot(0);
     b.parkedOnCarousel=Math.hypot(pad.x-a.stop.x,pad.z-a.stop.z)<.8;
     b.parkedPose=b.parkedOnCarousel?null:a.stop;
    }
   }
   const last=list.find(a=>a.ride?.bay===-1);
   b.online.lastDriver=last?.id;b.online.lastCar=last?.ride;
  }else if(world){
   if(b.online.angle!=null&&Math.abs(b.carousel.angle-b.online.angle)>1e-5){
    const d=b.carousel.angle-b.online.angle;
    request={seq:++seq,steps:Math.round(Math.atan2(Math.sin(d),Math.cos(d))/STEP)};
   }
   applyWorld(v,b,world);b.online.angle=world.angle;
   if(planet&&world.time!=null)planet.timeDays=world.time;
  }
  if(cars.has(-1)&&b.drive||b.fleet.drive&&cars.has(b.fleet.get(b.fleet.activeId)?.bay)){
   b.drive=null;b.fleet.abort();v.interior.buggyMounted=false;log("この車両は運転中です");
  }
  for(const a of list){
   const r=a.ride??list.find(m=>m.id===a.seat)?.ride;
   if(!r||!a.pose)continue;
   a.pose={...a.pose,...seatPose(r,a.seat ? .46 : r.bay===-1 ? -.46 : 0),motion:"Seated",rideSeat:true};
  }
  driver=list.find(a=>a.id===seat)?.ride;
  if(seat&&(!driver||list.some(a=>a.seat===seat&&a.id!==slot)))leaveSeat();
  const p=v.interior;
  const near=list.find(a=>a.id!==slot&&a.ride?.bay===-1&&Math.hypot(p.x-a.ride.x,p.z-a.ride.z)<=4);
  const join=near&&!b.drive&&!b.fleet.drive&&!p.buggyMounted&&p.deck==="lower"&&!list.some(a=>a.seat);
  const launch=slot===1&&v.isCrewTest&&v.status==="docked"&&!travel;
  button.hidden=!(seat||join||launch);
  button.textContent=seat?"バギーから降りる":join?near.name+" のバギーに同乗":"全員で離陸・自動航行";
  label.textContent=(slot===1?"操縦担当　":"ホストの船　")+(v.departurePending?"離陸準備中":v.phase);
  button.onclick=()=>{
   if(seat)leaveSeat();
   else if(join){seat=near.id;driver=near.ride;frame(0);}
   else if(launch){
    if(b.drive||b.fleet.drive||room.some(a=>a.ride)||!depart(v)){label.textContent="車両から降りて外ハッチを閉じてください";return;}
    travel=true;
   }
   close();
  };
 }
 function frame(dt){
  if(!slot||context().v!==preview)return;
  if(travel){
   advanceTrip(preview,dt);
   if(preview.status==="docked"&&!preview.departurePending)travel=false;
  }
  if(seat&&driver){
   const p=preview.interior;
   const target=seatPose(driver,.46);
   if(p.sharedSeat&&dt>0){
    const f=1-Math.exp(-16*dt);
    for(const k of ["x","z"])target[k]=p[k]+(target[k]-p[k])*f;
   }
   Object.assign(p,target,{deck:"lower",sharedSeat:true,buggyMounted:true,buggyEyeY:driver.y+1.35,buggyHeading:driver.yaw});
  }
 }
 function disconnect(){
  const {v,exit}=context();
  const restore=(slot>1||travel)&&v===preview&&v?.isCrewTest;
  reset();
  if(restore)exit?.();
 }
 return {read,sync,reset,disconnect,frame,get guest(){return slot>1;},get flying(){return travel;}};
}
