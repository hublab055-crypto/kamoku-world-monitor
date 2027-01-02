import {cabinPath} from "./monitor-tutorial.mjs?v=20261230-guide";
import {DECK_RAMP,deckTransition} from "./ship-hangar-layout.mjs?v=20270101-forward";

export function deckDestination(v){
 const p=v?.interior;
 if(!p||p.mode!=="interior"||p.seated||p.buggyMounted||p.mechMounted||p.greetings?.pair||
    v.airlockSequence||v.airlockWalk||v.carrierDocking?.visitor||v.departurePending)return null;
 if(p.deck==="ramp")return Math.cos(p.yaw)>0?"upper":"lower";
 return p.deck==="upper"?"lower":p.deck==="lower"?"upper":null;
}

export function stairsRoute(p,destination){
 const arrival=destination==="lower"?DECK_RAMP.end+.38:DECK_RAMP.start-.38;
 const path=cabinPath(p,q=>q.deck===destination&&Math.abs(q.z-arrival)<.33&&Math.abs(q.x-DECK_RAMP.x)<.48,deckTransition,.32);
 if(!path?.length)return null;
 let index=0,blocked=0;
 return {person:p,destination,advance(dt,turn=true){
  // Follow the actual walk mesh and stop if an actor or vehicle blocks the stairs.
  let budget=2.6*Math.min(dt,.08);
  while(index<path.length&&budget>1e-6){
   const q=path[index],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
   if(d<.001){index++;continue;}
   if(d>.5)return "blocked";
   const step=Math.min(d,budget);
   if(turn){
    const ahead=path[Math.min(index+3,path.length-1)];
    const diff=Math.atan2(ahead.x-p.x,p.z-ahead.z)-p.yaw;
    p.turn(Math.max(-step*1.65,Math.min(step*1.65,Math.atan2(Math.sin(diff),Math.cos(diff)))));
   }
   const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
   p.walk((dx*sin-dz*cos)/d,(dx*cos+dz*sin)/d,step/2.6);
   if(Math.hypot(q.x-p.x,q.z-p.z)>=d-.00001){
    blocked+=dt;
    return blocked>.65?"blocked":"walking";
   }
   blocked=0;budget-=step;
  }
  return index<path.length?"walking":p.deck===destination?"arrived":"blocked";
 }};
}
