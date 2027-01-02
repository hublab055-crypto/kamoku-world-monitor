// Game-only planet-relative flight. No fixed altitude ceiling; energy and gravity
// determine reachable height. The boost values are deliberately arcade balance.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=(n,f)=>Number.isFinite(n)?n:f;
const move=(a,b,n)=>a+clamp(b-a,-n,n);
export const SPACE_BOUNDARY_M=100000;
export function flightAir(height,environment={}){
 const h=Math.max(0,finite(height,0)),pressure=clamp(finite(environment.pressure,1),0,4);
 const density=h>=SPACE_BOUNDARY_M?0:pressure*Math.exp(-h/8500);
 const temperature=Math.max(185,finite(environment.temperatureC,16)+273.15-Math.min(10000,h)*.0065);
 return {density,soundSpeed:density>1e-5?Math.sqrt(1.4*287*temperature):0,space:h>=SPACE_BOUNDARY_M};
}
export function flightVelocity(p,{forward,side,yaw,up,down,levelFlight,verticalAxis,travelSpeed,dash,thrust,dt,environment={},fuel,oldLift}){
 const h=Math.max(0,finite(p.y,oldLift)),air=flightAir(h,environment),r=Math.max(10000,finite(environment.radiusM,6371000));
 const g=Math.max(.02,finite(environment.gravity,9.81)*(r/(r+h))**2);
 const boostTime=thrust&&dash&&(up||down||Math.abs(verticalAxis||0)>.05||Math.hypot(forward,side)>.05)?(p.boostTime??0)+dt:0;
 const auto=Number.isFinite(travelSpeed);
 const top=air.space?Math.max(p.spec?.spaceSpeed??14500,1.15*Math.sqrt(2*g*(r+h))):(p.spec?.airSpeed??1800);
 const boost=auto?travelSpeed>24:boostTime>=(p.spec?.boostDelay??.65),limit=auto?travelSpeed:boost?top:24,vertical=auto?55:boost?top:up?8:5;
 const axis=auto?verticalAxis/55:clamp(finite(verticalAxis,Number(up)-Number(down)),-1,1);
 const n=Math.max(1,Math.hypot(forward,side,boost&&!auto?axis:0));
 const targetX=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*limit/n,targetZ=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)*limit/n;
 let vx=finite(p.vx,0),vz=finite(p.vz,0),vy=finite(p.vy,0);
 if(up&&!p.upHeld&&oldLift<.05)vy=Math.max(5.4,vy);
 if(thrust){
  // Smooth acceleration and active braking instead of teleporting velocities.
  const accel=(air.space?boost?720:420:boost?185:Math.hypot(vx,vy,vz)>30?95:35)*(p.spec?.acceleration??1);
  vx=move(vx,targetX,accel*dt);vz=move(vz,targetZ,accel*dt);
  // With the stick centred, arrest even a boosted climb without kilometres of drift.
  const arrest=levelFlight&&!axis?Math.max(accel,Math.abs(vy)*8):accel;
  vy=move(vy,axis*vertical/n,arrest*dt);
  fuel=Math.max(0,fuel-dt*(.30+.12*Math.min(1,Math.hypot(forward,side,axis))+(boost?(p.spec?.boostCost??.34):0)));
 }else{
  // Thin air preserves momentum; aerodynamic drag reduces terminal fall speed
  // in dense air. This is a stylized simulation, not an engineering model.
  if(oldLift>.001||vy>0){
   // Arcade descent assist fades near ground, preserving short jump timing.
   const high=clamp((oldLift-8)/55,0,1),open=p.spread||0;
   const dive=vy<=0?high*(1-open*Math.min(1,air.density*5000)):0;
   vy-=g*(1+(p.diving?4.6:2.2)*dive)*dt;
   if(p.diving&&dash&&fuel>0&&p.hull!==0){
    vy-=dt*(air.space?720:210);
    fuel=Math.max(0,fuel-dt*.8);
   }
   const area=p.diving?.00018:.00125-.00069*high+.010*open;
   const drag=1/(1+air.density*Math.hypot(vx,vy,vz)*area*dt);
   vx*=drag;vz*=drag;vy*=drag;
  }
 }
 return {vx,vz,vy,fuel,boost:boost||!!(p.diving&&dash&&fuel>0&&p.hull!==0),boostTime,air};
}
export function landingEffect(speed){
 const v=Math.max(0,finite(speed,0)),dust=clamp((v-1.5)/12,0,1),shock=clamp((v-8)/32,0,1);
 return {impactSpeed:v,dustStrength:dust,landingStrength:shock,impactRadius:shock>0?3+17*shock:0,impactDamage:Math.round(clamp((v-22)*.7,0,120)),landingDuration:v>8?1.05:.55};
}
export function sonicState(p,speed,height,environment={},dt=0){
 const air=flightAir(height,environment),mach=air.soundSpeed?Math.max(0,speed)/air.soundSpeed:0;
 const armed=mach<.92||!air.soundSpeed?true:p.sonicArmed!==false;
 const emit=air.density>.0001&&mach>=1&&armed;
 return {mach,airDensity:air.density,freeSpace:air.space,sonicArmed:emit?false:armed,sonicSerial:(p.sonicSerial??0)+(emit?1:0),sonicTime:emit?.8:Math.max(0,(p.sonicTime??0)-dt),sonicOrigin:emit?[p.x,p.y,p.z]:p.sonicOrigin};
}
export function mechFlightSnapshot(p){
 if(p?.inWater)return {inWater:true,depth:p.depth,lift:0};
 if(!(p?.lift>.05))return null;
 return {lift:p.lift,vy:finite(p.vy,0),vx:finite(p.vx,0),vz:finite(p.vz,0),flightEngaged:!!p.flightEngaged,aimPitch:finite(p.aimPitch,0)};
}
export function restoreMechFlight(s){
 if(s?.inWater&&Number.isFinite(s.depth)&&s.depth>=0)return {inWater:true,depth:s.depth,lift:0,vx:0,vy:0,vz:0,flightEngaged:false,aimPitch:0};
 if(!s||!Number.isFinite(s.lift)||s.lift<=.05)return null;
 return {lift:s.lift,vy:finite(s.vy,0),vx:finite(s.vx,0),vz:finite(s.vz,0),flightEngaged:!!s.flightEngaged,aimPitch:clamp(finite(s.aimPitch,0),-1.35,1.35)};
}
