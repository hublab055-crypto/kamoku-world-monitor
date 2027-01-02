import {DECK_RAMP,UPPER_Y,SHIP_STERN,SHIP_NOSE} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";

// Local centre and half-extents of the positions submitted to WebGL.
// Compute once at upload, never read back a GPU buffer during flight.
export function meshBounds(p){
 if(!p?.length||p.length%3)return null;
 let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
 for(let i=0;i<p.length;i+=3){
  x=Math.min(x,p[i]);X=Math.max(X,p[i]);
  y=Math.min(y,p[i+1]);Y=Math.max(Y,p[i+1]);
  z=Math.min(z,p[i+2]);Z=Math.max(Z,p[i+2]);
 }
 return [(x+X)/2,(y+Y)/2,(z+Z)/2,(X-x)/2,(Y-y)/2,(Z-z)/2];
}

// Reject only if the entire box is outside a single homogeneous clip plane.
// No perspective divide: safe for near-plane crossings and reflected models.
// Leave depth clipping to the GPU (large far/near ratio in orbital views).
export function outsideView(m,b){
 if(!b)return false;
 for(let row=0;row<2;row++)for(let s=-1;s<=1;s+=2){
  const x=m[3]+s*m[row],y=m[7]+s*m[4+row],z=m[11]+s*m[8+row],w=m[15]+s*m[12+row];
  const r=Math.abs(x)*b[3]+Math.abs(y)*b[4]+Math.abs(z)*b[5];
  const d=x*b[0]+y*b[1]+z*b[2]+w;
  if(d+r < -1e-5*(1+r+Math.abs(w)+Math.abs(x*b[0])+Math.abs(y*b[1])+Math.abs(z*b[2])))return true;
 }
 return false;
}

// The staircase is the only cutout in the opaque upper floor. Expand its
// bounds to cover the rail, floor thickness and approach to either landing.
const stair=[DECK_RAMP.x,UPPER_Y-.15,(DECK_RAMP.start+DECK_RAMP.end)/2,
 DECK_RAMP.halfWidth+.4,.6,(DECK_RAMP.end-DECK_RAMP.start)/2+.5];
export function floorHidesHangar(vp,eye,person){
 if(person.deck!=="upper"||person.buggyMounted||person.orbitalExterior||person.mechEVA)return false;
 const [x,y,z]=eye;
 return Math.abs(x)<SHIP_HALF_WIDTH-.3&&y>UPPER_Y+.35&&y<UPPER_Y+3.45&&
  z>SHIP_NOSE+.3&&z<SHIP_STERN-.3&&outsideView(vp,stair);
}

// A sightline from forward of the stairs through the floor opening must
// continue aft. The fixed workbenches and machine tools are all forward.
export function aboveForwardWorkshop(eye,person){
 const [x,y,z]=eye;
 return person.deck==="upper"&&!person.buggyMounted&&!person.orbitalExterior&&!person.mechEVA&&
  Math.abs(x)<SHIP_HALF_WIDTH-.3&&y>UPPER_Y+.35&&y<UPPER_Y+3.45&&
  z>SHIP_NOSE+.3&&z<DECK_RAMP.start-.5;
}

// The lower deck has no windows. Do not suppress anything on an open ramp,
// during EVA, or when the player could look up the stairwell.
export function enclosedLowerView(vp,eye,v){
 const p=v.interior,[x,y,z]=eye;
 return p.deck==="lower"&&!v.hatchOpen&&!p.hatchPassable&&!p.orbitalExterior&&
  !p.buggyMounted&&!p.mechEVA&&Math.abs(x)<SHIP_HALF_WIDTH-.3&&
  y>.25&&y<UPPER_Y-1.3&&z>SHIP_NOSE+.3&&z<SHIP_STERN-.3&&outsideView(vp,stair);
}
