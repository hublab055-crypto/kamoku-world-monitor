import {SECURITY_HANGAR_PADS,ROOF_DECK_Y} from "./ship-deck-operations.mjs?v=20261231-m01-utility";

const clamp=x=>Math.min(1,Math.max(0,x));
function ease(x){const u=clamp(x);return u*u*(3-2*u);}
const mix=(a,b,t)=>a+(b-a)*t;
export const sortieDuration=7;

// The ship and maintenance lane fit within this ellipse. Check the whole
// segment so a contact on the far side cannot draw fire through the hull.
function clearLane(a,b){
 const x=a.x/26,z=(a.z-5)/35,dx=(b.x-a.x)/26,dz=(b.z-a.z)/35;
 const k=clamp(-(x*dx+z*dz)/(dx*dx+dz*dz||1));
 return (x+k*dx)**2+(z+k*dz)**2>1;
}

// Separate from the stern lock. Wait for both roof leaves, then launch
// to opposite sides. Freeze the patrol phase on recall for a continuous lift.
export function advanceSortie(team,v,ship,dt){
 if(team.returning){
  team.launch=Math.max(0,(team.launch??0)-dt);
  return;
 }
 if(v?.active!==false&&v?.roofProtection?.travel>0)return;
 team.launch=Math.min(sortieDuration,(team.launch??0)+dt);
 if(team.launch<sortieDuration)return;
 team.watch=(team.watch??0)+dt;
 const guard=sortiePose(team,0);
 let closest=null,range=95;
 for(const u of ship.surfaceEncounter?.living??[]){
  if(u.faction!=="hostile"||u.hp<=0)continue;
  const d=Math.hypot(u.x-guard.x,u.z-guard.z);
  if(d<range&&clearLane(guard,u)){closest=u;range=d;}
 }
 team.contact=closest?{x:closest.x,z:closest.z}:null;
 team.cooldown=Math.max(0,(team.cooldown??0)-dt);
 if(closest&&range<65&&!team.cooldown){
  ship.surfaceEncounter.damage(closest,12);
  team.cooldown=.6;
 }
}
export function sortiePose(team,index,ground=()=>0){
 const pad=SECURITY_HANGAR_PADS[index],guard=index===0,side=guard?-1:1;
 const t=team.launch-(guard?0:.8),clock=team.watch??0;
 const across=ease((t-1)/3.2),down=ease((t-4.2)/2);
 // Sweep from port around the bow to starboard, keeping the buggy exit clear.
 const phase=clock*(guard ? .095 : .21);
 const arc=Math.PI*(1-Math.cos(phase))/2;
 const x=mix(pad.x,guard?-35*Math.cos(arc):22,across);
 const z=mix(pad.z,guard?5-38*Math.sin(arc):11+9*Math.sin(phase),across);
 const deck=ROOF_DECK_Y+.09;
 const y=mix(deck+5*ease(t),ground(x,z)??-2,down);
 const scan=Math.sin(clock*2.3);
 const heading=guard?(team.contact?Math.atan2(team.contact.x-x,z-team.contact.z):arc-.5*Math.PI+.62*Math.sin(clock*.8)):-Math.PI/2+.12*scan;
 return {x,y,z,yaw:mix(side*Math.PI/2*ease(t),heading,down),
  security:true,utility:!guard,stance:.8+.2*ease(t),thrust:t>0&&t<6.2,
  gaitPhase:guard?arc*6:phase*3,gaitBlend:down*Math.abs(guard?Math.sin(phase):Math.cos(phase)),scan,
  actionTime:guard?Math.max(0,.6-(team.cooldown??0)):.225*(1+scan),
  checking:!guard&&down===1};
}
