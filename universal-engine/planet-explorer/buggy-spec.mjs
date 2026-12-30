// User-editable prototype specifications. Values in metres, kg, Nm, rpm, cc.
export const DEFAULT_BUGGY_SPEC=Object.freeze({name:"探索バギー",displacement:250,torque:18,maxRPM:6000,primaryRatio:3,driveTeeth:15,drivenTeeth:45,wheelDiameter:.64,track:1.4,mass:260,suspensionTravel:.12});
// The monitor's two-seat conversion is isolated from normal user-tuned specifications.
export const MONITOR_BUGGY_LAYOUT=Object.freeze({track:1.90,bodyWidth:1.72,seatOffset:.46,seatWidth:.57});
export function monitorBuggySpec(values={}){return {...validateBuggySpec(values),monitorTwoSeats:true};}
export const SPEC_LIMITS=Object.freeze({displacement:[100,650],torque:[5,55],maxRPM:[3000,9000],primaryRatio:[1,5],driveTeeth:[10,30],drivenTeeth:[20,75],wheelDiameter:[.48,.72],track:[1.0,1.5],mass:[180,450],suspensionTravel:[.04,.18]});
export function validateBuggySpec(values){
 const s={...DEFAULT_BUGGY_SPEC,...values};
 if(typeof s.name!=="string"||!s.name.trim()||s.name.length>40)throw Error("車両名は1～40文字");
 const result={name:s.name.trim()};if(values?.monitorTwoSeats===true)result.monitorTwoSeats=true;
 for(const [key,[lo,hi]] of Object.entries(SPEC_LIMITS)){
  const v=s[key];if(!Number.isFinite(v)||v<lo||v>(key==="track"&&values?.monitorTwoSeats===true?MONITOR_BUGGY_LAYOUT.track:hi)||(["driveTeeth","drivenTeeth","displacement","maxRPM"].includes(key)&&!Number.isInteger(v)))throw Error("仕様範囲外: "+key);
  result[key]=v;
 }
 if(result.drivenTeeth<result.driveTeeth)throw Error("従動スプロケットは駆動側以上の歯数");
 return result;
}
export function restoreBuggySpec(v){try{return validateBuggySpec(v);}catch{return {...DEFAULT_BUGGY_SPEC};}}
// Default exploration buggy stays at 43.2 km/h. Upgraded power, weight,
// gearing and tyre radius determine the simulated top speed independently
// of the ship/ramp and reverse limits enforced by stepDrive.
export const SURFACE_SPEED_CAP=30; // m/s, balance cap (108 km/h)
export const SPEED_UPGRADE_PRESET=Object.freeze({displacement:450,torque:36,maxRPM:8000,primaryRatio:3,driveTeeth:20,drivenTeeth:45});
export function vehiclePerformanceLimits({torque,maxRPM,ratio,wheelRadius,mass}){
 const gearMaxSpeed=maxRPM/ratio*2*Math.PI/60*wheelRadius;
 const powerKW=torque*maxRPM*2*Math.PI/60000;
 const referencePower=DEFAULT_BUGGY_SPEC.torque*DEFAULT_BUGGY_SPEC.maxRPM;
 // Abstract road-load balance, not a real engine/dynamometer prediction.
 const powerMaxSpeed=12*Math.sqrt(torque*maxRPM/referencePower*DEFAULT_BUGGY_SPEC.mass/mass);
 return {gearMaxSpeed,powerKW,maxSpeed:Math.min(SURFACE_SPEED_CAP,gearMaxSpeed,powerMaxSpeed)};
}
export function driveSpec(s){
 const spec=validateBuggySpec(s),ratio=spec.primaryRatio*spec.drivenTeeth/spec.driveTeeth,wheelRadius=spec.wheelDiameter/2;
 const track=spec.monitorTwoSeats?MONITOR_BUGGY_LAYOUT.track:spec.track;
 return {...spec,track,ratio,wheelRadius,wheelbase:1.52,halfWidth:track/2+.15,halfLength:.76+wheelRadius,
  ...vehiclePerformanceLimits({...spec,ratio,wheelRadius}),idleRPM:900,maxSteer:.55,range:100};
}
export function changedSlots(a,b){
 const out=new Set();
 if(["displacement","torque","maxRPM","primaryRatio"].some(k=>a[k]!==b[k]))out.add("engine");
 if(a.driveTeeth!==b.driveTeeth){out.add("chain");out.add("driveSprocket");}
 if(a.drivenTeeth!==b.drivenTeeth){out.add("chain");out.add("drivenSprocket");}
 if(a.track!==b.track){out.add("frontAxle");out.add("rearAxle");}
 if(a.track!==b.track||a.wheelDiameter!==b.wheelDiameter||a.suspensionTravel!==b.suspensionTravel)for(const i of ["wheel00","wheel01","wheel10","wheel11"])out.add(i);
 if(a.mass!==b.mass)out.add("engine");
 return [...out];
}
