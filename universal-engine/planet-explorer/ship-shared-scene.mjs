import {entryProfile} from "./ship-entry-profile.mjs";
import {bodyById} from "./solar-system.mjs?v=20261112-warp";
/** Shared WebGL2 geometry: the cabin is drawn on the same framebuffer and view matrix as the world. */
import {ESCAPE_ALTITUDE_M} from "./ship-journey.mjs?v=20261231-reentry";
import {createShipGeometry} from "./ship-interior-3d.mjs?v=20261229-mech-return";
export function triangleSoupToIndexed(soup){
 if(!soup||soup.length%9!==0)throw Error("Ship mesh data must have position/normal/color stride 9");
 const vertices=soup.length/9;
 if(vertices>65535)throw Error("Ship mesh exceeds 16-bit index limit");
 const positions=[],normals=[],colors=[],indices=[];
 for(let i=0;i<vertices;i++){
  const o=i*9;positions.push(soup[o],soup[o+1],soup[o+2]);
  normals.push(soup[o+3],soup[o+4],soup[o+5]);
  colors.push(soup[o+6],soup[o+7],soup[o+8]);indices.push(i);
 }
 return {positions,normals,colors,indices};
}
export function sharedShipInteriorGeometry(open=false,rampEndY=-2){
 return triangleSoupToIndexed(createShipGeometry(open,false,rampEndY,false));
}
export function celestialBallGeometry(color=[.5,.65,.84],rings=22,sectors=42){
 const positions=[],normals=[],colors=[],indices=[];
 for(let i=0;i<=rings;i++){
  const phi=i*Math.PI/rings;
  for(let j=0;j<=sectors;j++){
   const theta=j*2*Math.PI/sectors;
   const x=Math.sin(phi)*Math.cos(theta),y=Math.cos(phi),z=Math.sin(phi)*Math.sin(theta);
   positions.push(x,y,z);normals.push(x,y,z);colors.push(...color);
  }
 }
 for(let i=0;i<rings;i++)for(let j=0;j<sectors;j++){
  const k=i*(sectors+1)+j;
  indices.push(k,k+sectors+1,k+1,k+1,k+sectors+1,k+sectors+2);
 }
 return {positions,normals,colors,indices};
}
/** Coordinate mapping from starship world frame to its local camera origin; floor at y=0. */
export function groundScenePhase(voyage){
 const status=voyage?.status||"docked",p=Math.max(0,Math.min(1,voyage?.stageProgress||0));
 const near=status==="docked"||status==="landed"||status==="touchdown"||status==="ascent"||status==="entry"||status==="atmosphere"||status==="vtol";
 const pressure=bodyById(voyage?.flightBodyId||voyage?.destinationId||voyage?.originId)?.pressure??1;
 const entry=status==="entry"?entryProfile(p,pressure):null;
 const lift=status==="ascent"?Math.pow(p,2)*7000:entry?entry.altitudeM:["atmosphere","vtol"].includes(status)?Math.max(0,voyage.airAltitude||0):0;
 const air=Math.min(1,Math.pow(Math.max(0,pressure),.35));
 const sky=status==="docked"||status==="landed"||status==="touchdown"?air:
   status==="ascent"?(1-p)*air:entry?entry.sky:status==="atmosphere"?air*Math.max(0,Math.min(1,(ESCAPE_ALTITUDE_M-lift)/5000)):status==="vtol"?air:0;
 // Ground detail begins high and overlaps the expanding globe during the
 // cloud/haze interval. At handoff to manual flight both use the same altitude.
 const showGround=near&&(entry?lift<=19000:status==="ascent"?lift<1100:true);
 return {near,lift,sky,entry,showGround,
  showGlobe:!["atmosphere","vtol","docked","landed","touchdown"].includes(status)&&!(entry&&lift<=12000)};
}
