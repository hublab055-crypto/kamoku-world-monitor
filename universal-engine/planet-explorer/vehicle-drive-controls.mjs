// Shared pedal logic for the hangar and planetary driving frames.
export const usesDriveHUD=kind=>kind==="motorcycle"||kind==="excavator"||kind==="mech";
export function pedalInput(p,pedals,steer,blocked=false){
 const reverse=pedals.back&&!pedals.accel;
 const changing=(reverse&&p.speed>.1)||(pedals.accel&&p.speed<-.1);
 const braking=blocked||pedals.brake||changing||pedals.accel&&pedals.back;
 return {throttle:(pedals.accel||pedals.back)&&!braking?1:0,brake:braking?1:0,steer,reverse};
}
export function equipmentExtended(item){
 if(item?.kind!=="excavator")return false;
 const a=item.arm;
 return Math.abs(a.slew)>5||a.dump>2||Math.abs(a.boom-22)>6||Math.abs(a.stick+45)>10||Math.abs(a.bucket+20)>12;
}
export function speedLabel(p,surface){
 const limit=surface?" / "+(p.spec.maxSpeed*3.6).toFixed(1):"";
 return (p.speed<-.05?"R ":"D ")+(Math.abs(p.speed)*3.6).toFixed(1)+limit+" km/h ｜ "+Math.round(p.rpm)+" rpm";
}
