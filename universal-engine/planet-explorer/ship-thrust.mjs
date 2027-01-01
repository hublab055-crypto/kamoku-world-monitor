import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {wingJets} from "./spacecraft-ground-geometry.mjs?v=roof-motion-1";

// All origins are nozzle lips in ship-local metres, with the bow facing -Z.
export function shipPlumes(v,input={}){
 if(!(v.fuel>0)||v.engineRunning===false||v.monitorBelly&&v.status==="atmosphere"||v.powerPlant?.available===false||v.isGrounded?.()||
    ["landed","touchdown","docked","preflight"].includes(v.status))return [];
 const jets=[],time=v.elapsedSeconds||0;
 const add=(origin,axis,sign,radius,length,power)=>{
  const phase=time*12+jets.length*1.87;
  jets.push({origin,axis,sign,width:radius*5.4,length:length*(1+.025*Math.sin(phase)),
   jet:[phase,power,power>=1?1:0]});
 };
 const engine=v.status==="atmosphere"?Math.max(0,Math.min(1,(v.shipSystems?.parts?.engine??100)/100)):1;
 const t=v.inWarp?1:Math.max(-1,Math.min(1,v.throttle||0))*engine;
 const power=Math.abs(t),reverse=t<0;
 if(power>.01){
  const size=2+14*power+(v.inWarp?120*(v.warpSpeed||0):0);
  for(const k of [-1,0,1]){
   if(reverse)add([k*1.8,2.95,k===0?-17.8:-17.08],2,-1,.23,size*.42,power);
   else add([k*2.15,6.8,22.05],2,1,.61,size,power);
  }
  for(const k of [-1,1]){
   if(reverse)add([k*(SHIP_HALF_WIDTH+.40),4.1,-11.38],2,-1,.29,size*.47,power);
   else add([k*(SHIP_HALF_WIDTH+1.15),4.1,20.75],2,1,.67,size*.86,power);
  }
 }
 const vol=Math.max(-1,Math.min(1,v.volThrottle||(v.status==="vtol"?.45:0)));
 if(Math.abs(vol)>.01)for(const k of [-1,1])add([k*2.7,1.8,2],1,-Math.sign(vol),.51,2+7*Math.abs(vol),Math.abs(vol));
 const levels=[input.strafe||0,(v.volThrottle||0)+(input.lift||0),t];
 for(const j of wingJets(engine===1?v:{...v,throttle:t},input))add(j.origin,j.axis,j.sign,j.radius,j.length,Math.min(1,Math.abs(levels[j.axis])));
 return jets;
}
