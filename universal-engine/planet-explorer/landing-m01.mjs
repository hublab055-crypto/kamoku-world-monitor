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
 // Stop the patrol to engage without stopping the mechanic's clock.
 team.guardWatch=(team.guardWatch??team.watch??0)+(team.contact?0:dt);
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
// Arc length lookup for the elliptical patrol. Derive the step clock from
// total distance, including the return leg, so saves need no extra state.
const segments=128, patrolLength=[0];
for(let i=1;i<=segments;i++){
 const a=Math.PI*(i-.5)/segments;
 patrolLength.push(patrolLength[i-1]+Math.PI/segments*Math.hypot(35*Math.sin(a),38*Math.cos(a)));
}
function walkPose(clock,guard,contact){
 const phase=clock*(guard ? .055 : .105);
 const direction=Math.sin(phase),u=(1-Math.cos(phase))/2,arc=Math.PI*u;
 const x=guard?-35*Math.cos(arc):22,z=guard?5-38*Math.sin(arc):20-18*u;
 const dx=guard?35*Math.sin(arc):0,north=guard?38*Math.cos(arc):1;
 const tangent=Math.atan2(dx,north);
 // Turn through the outboard side at the end of each pass. The maintenance
 // unit keeps its tool facing the plating and steps sideways along the hull.
 const turn=ease(.5+direction/(guard ? .14 : .32));
 const heading=guard?tangent-Math.PI*(1-turn):-Math.PI/2+.36*(2*turn-1);
 const yaw=guard&&contact?Math.atan2(contact.x-x,z-contact.z):heading;
 const relative=tangent-yaw,sign=Math.sign(direction);
 const n=Math.min(segments-1,Math.floor(u*segments));
 const along=guard?mix(patrolLength[n],patrolLength[n+1],u*segments-n):18*u;
 const length=guard?patrolLength[segments]:18;
 const legs=Math.floor(phase/Math.PI);
 const distance=legs*length+(legs%2?length-along:along);
 // During the planted 64% of a walking cycle each foot travels 1.64 m.
 // Short lateral steps keep the 0.74 m boots on their own sides.
 const stride=guard?1:.29;
 const gaitPhase=distance*(2*Math.PI*.64/(1.64*stride));
 return {x,z,yaw,gaitPhase,gaitBlend:guard&&contact?0:ease(Math.abs(direction)/.14),
  gaitForward:sign*stride*Math.cos(relative),gaitSide:sign*stride*Math.sin(relative)};
}

export function sortiePose(team,index,ground=()=>0){
 const pad=SECURITY_HANGAR_PADS[index],guard=index===0,side=guard?-1:1;
 const t=team.launch-(guard?0:.8),clock=(guard?team.guardWatch:null)??team.watch??0;
 const across=ease((t-1)/3.2),down=ease((t-4.2)/2);
 const walk=walkPose(clock,guard,team.contact);
 const x=mix(pad.x,walk.x,across),z=mix(pad.z,walk.z,across);
 const deck=ROOF_DECK_Y+.09;
 const y=mix(deck+5*ease(t),ground(x,z)??-2,down);
 const scan=Math.sin(clock*2.3);
 const work=team.returning?0:ease(clock/.6);
 return {...walk,x,y,z,yaw:mix(side*Math.PI/2*ease(t),walk.yaw,down),
  security:true,utility:!guard,stance:.8+.2*ease(t),thrust:t>0&&t<6.2,
  gaitBlend:walk.gaitBlend*work,scan,
  actionTime:guard?Math.max(0,.6-(team.cooldown??0)):.225*(1+scan)*work,
  checking:!guard&&down===1&&!team.returning};
}
