import {BRIDGE_STEPS,bridgeFloorOffset} from "./bridge-layout.mjs?v=20270101-forward";
import {ENGINE_ROOM,GENERATOR,RESERVE_BANK,ENGINE_PANEL} from "./ship-engine-room.mjs";
import {personalCabinSoup} from "./ship-personal-cabin-geometry.mjs?v=20261228-life";
import {ARMORY_SHELVES,ARMORY_SLOTS} from "./ship-armory-layout.mjs?v=20261224-access";
import {UPPER_BULKHEADS,upperDoorHalfWidth,ROOF_HULL_Y,ROOF_DECK_Y,SECURITY_HANGAR_PADS,ROOF_RAMP,ROOF_INNER_Z,ROOF_OUTER_Z,INNER_HATCH_Z} from "./ship-deck-operations.mjs?v=20261229-mech-return";
import {UPPER_Y,DECK_RAMP,CAROUSEL_CONSOLE,MACHINING_BAY,SERVICE_BAY,PARKING,deckHeight,SHIP_STERN,EXIT_RAMP,HATCH_HEIGHT,HATCH_SWITCH} from "./ship-hangar-layout.mjs?v=20270101-forward";
import {SHIP_WIDTH,SHIP_HALF_WIDTH,LIVING_FURNITURE} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
import {SHIP_CREW,SHIP_STATIONS,PILOT_SEAT_Z} from "./ship-interior.mjs?v=20270101-forward";
import {XR_HOTAS} from "./ship-hotas-vr.mjs?v=20270101-bridge-five";
import {shipCelestialPosition} from "./ship-view-controls.mjs?v=20270101-bridge-five";
import {starDirections,inertialToShip,shipSensorContacts} from "./ship-space-visuals.mjs?v=20270101-bridge-five";
import {bodyById} from "./solar-system.mjs?v=20261112-warp";
import {CREW_CUSHION,PILOT_CUSHION,crewSeatYaw,cushionTop} from "./ship-seat-alignment.mjs?v=20261231-bridge-decisions";
const rad=Math.PI/180;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function color(hex){const h=hex.replace("#","");return [parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];}
const palette={
 wall:[.15,.25,.33],dark:[.045,.085,.12],floor:[.17,.25,.29],
 roof:[.11,.16,.23],line:[.15,.58,.68],seat:[.16,.28,.38],
 crate:[.31,.32,.27],screen:[.13,.69,.67],frame:[.35,.47,.51],
 skin:[.83,.61,.43],uniform:[.18,.4,.56],uniform2:[.43,.29,.42],light:[.72,.91,.88]
};
const cubeFaces=[
 // corners given clockwise as observed from outside: normal
 {n:[0,0,1],p:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]},
 {n:[0,0,-1],p:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]},
 {n:[1,0,0],p:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]},
 {n:[-1,0,0],p:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]},
 {n:[0,1,0],p:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]},
 {n:[0,-1,0],p:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]}
];
function box(data,x,y,z,w,h,d,c){
 const col=Array.isArray(c)?c:palette[c]||palette.wall;
 for(const f of cubeFaces){
  const order=[0,1,2,0,2,3];
  for(const i of order){
   const p=f.p[i];
   data.push(x+p[0]*w/2,y+p[1]*h/2,z+p[2]*d/2,...f.n,...col);
  }
 }
}
// Low-poly structural rib between two points in the transverse plane.
function rib(data,x1,y1,x2,y2,z,width,depth,col){
 const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),cos=dx/length,sin=dy/length,start=data.length;
 box(data,0,0,z,length,width,depth,col);
 for(let i=start;i<data.length;i+=9){
  const x=data[i],y=data[i+1],nx=data[i+3],ny=data[i+4];
  data[i]=(x1+x2)/2+x*cos-y*sin;data[i+1]=(y1+y2)/2+x*sin+y*cos;
  data[i+3]=nx*cos-ny*sin;data[i+4]=nx*sin+ny*cos;
 }
}
// All fittings are upper-deck-local, outside the walk envelope or on existing furniture.
function bridgeDetail(a){
 const alloy=[.36,.41,.46],gunmetal=[.095,.13,.18],warm=[.54,.32,.14],
  pale=[.74,.85,.88],cyan=[.16,.64,.78],rubber=[.075,.09,.11];
 // Transverse canopy frames: leave the panoramic opening between ribs.
 for(const z of [-12.83,-10.15,-7.25]){
  for(const s of [-1,1]){
   rib(a,s*6.91,2.39,s*5.20,3.48,z,.13,.17,alloy);
   rib(a,s*5.20,3.48,s*2.30,3.53,z,.10,.17,alloy);
   rib(a,s*2.30,3.53,0,3.56,z,.085,.15,alloy);
   rib(a,s*6.94,2.51,s*5.20,3.48,z,.035,.20,pale);
   box(a,s*6.84,.16,z,.18,.27,.23,gunmetal);
  }
 }
 // Sill instruments hug the existing front wall; no freestanding console.
 for(const s of [-1,1]){
  for(const x of [3.46,4.18,4.90,5.62,6.34]){
   box(a,s*x,1.12,-12.88,.59,.62,.14,gunmetal);
   box(a,s*x,1.21,-12.795,.48,.30,.028,cyan);
   for(const dx of [-.15,0,.15])box(a,s*x+dx,.98,-12.795,.055,.045,.033,dx===0?warm:pale);
  }
  for(const z of [-11.8,-9.0,-6.1,-3.8,-1.2,1.4,3.7]){
   if(s===-1&&z>-4.48)continue; // private cabin has its own wall fittings
   box(a,s*6.94,.56,z,.12,.74,1.08,gunmetal);
   box(a,s*6.86,.58,z,.045,.055,.84,alloy);
   box(a,s*6.86,.94,z,.045,.035,.84,cyan);
  }
 }
 // The wider stair-side doorway and its trim match the walk collision opening.
 for(const z of UPPER_BULKHEADS){
  const half=upperDoorHalfWidth(z);
  for(const s of [-1,1]){
   box(a,s*(half+.135),1.52,z,.16,2.88,.38,alloy);
   box(a,s*(half+.135),1.58,z-.205,.045,2.34,.035,cyan);
   box(a,s*(half+.135),1.58,z+.205,.045,2.34,.035,cyan);
   rib(a,s*(half+.115),2.98,s*(half+.525),3.28,z,.15,.40,alloy);
   box(a,s*(half+.625),3.20,z-.17,.22,.11,.07,warm);
  }
  box(a,0,3.21,z,half*2-.01,.12,.39,alloy);
  box(a,0,3.13,z-.21,1.32,.035,.045,pale);
  box(a,0,3.13,z+.21,1.32,.035,.045,pale);
 }
 // Recessed-looking deck seams (top surface only); no raised collision.
 for(const z of [-12.0,-9.5,-7.0,-3.5,-1.0,1.5,4.0]){
  box(a,0,.014+bridgeFloorOffset(z),z,2.72,.008,.025,rubber);
  for(const s of [-1,1])box(a,s*1.22,.015+bridgeFloorOffset(z+.10),z+.10,.22,.009,.045,warm);
 }
 // Ceiling utilities and light strips are kept above head height.
 for(const s of [-1,1])for(const z of [-3.6,-.7,2.2]){
  box(a,s*2.25,3.36,z,.20,.16,2.44,gunmetal);
  box(a,s*2.25,3.255,z,.09,.035,2.22,pale);
  box(a,s*2.47,3.41,z,.07,.07,2.44,alloy);
 }
}

function sphere(data,x,y,z,r,c){
 const col=Array.isArray(c)?c:palette[c]||palette.wall;
 const rings=17,sectors=26;
 function v(a,b){
  const phi=Math.PI*a/rings,theta=Math.PI*2*b/sectors;
  const nx=Math.sin(phi)*Math.cos(theta),ny=Math.cos(phi),nz=Math.sin(phi)*Math.sin(theta);
  return [x+nx*r,y+ny*r,z+nz*r,nx,ny,nz,...col];
 }
 for(let a=0;a<rings;a++)for(let b=0;b<sectors;b++){
  for(const vtx of [v(a,b),v(a+1,b+1),v(a+1,b),v(a,b),v(a,b+1),v(a+1,b+1)])data.push(...vtx);
 }
}
export function createShipCrewStandIn(crew,seated=false){
 const a=[];
 const c=crew.id.startsWith("security")?[.24,.30,.40]:crew.id==="engineer"?"uniform2":"uniform";
 if(seated){
  const y=cushionTop(CREW_CUSHION);
  box(a,0,y+.29,0,.49,.55,.32,c);
  sphere(a,0,y+.79,0,.20,"skin");
  for(const side of [-1,1]){
   box(a,side*.14,y+.085,.18,.20,.17,.49,"dark");
   box(a,side*.14,y-.20,.39,.18,.48,.19,"dark");
   box(a,side*.32,y+.26,.09,.15,.43,.17,c);
  }
  return new Float32Array(a);
 }
 box(a,0,.93,0,.49,.98,.32,c);
 sphere(a,0,1.65,0,.21,"skin");
 for(const side of [-1,1]){
  box(a,side*.14,.29,0,.18,.56,.19,"dark");
  box(a,side*.32,1.08,0,.15,.68,.17,c);
 }
 return new Float32Array(a);
}
export function createShipGeometry(open=false,standIns=true,rampEndY=-2,includeCabin=true){
 const a=[];
 // Main pressure hull uses the shared width and deck dimensions.
 for(const step of BRIDGE_STEPS){box(a,0,step.y-.18,(step.from+step.to)/2,SHIP_WIDTH,.36,step.to-step.from,"floor");box(a,0,step.y+.012,step.to-.027,SHIP_WIDTH,.024,.055,"line");}
 box(a,0,-.18,(DECK_RAMP.start+BRIDGE_STEPS.at(-1).to)/2,SHIP_WIDTH,.36,DECK_RAMP.start-BRIDGE_STEPS.at(-1).to,"floor");
 for(const [lo,hi] of [[-SHIP_HALF_WIDTH,DECK_RAMP.x-DECK_RAMP.halfWidth],[DECK_RAMP.x+DECK_RAMP.halfWidth,SHIP_HALF_WIDTH]])box(a,(lo+hi)/2,-.17,(DECK_RAMP.start+SHIP_STERN)/2,hi-lo,.36,SHIP_STERN-DECK_RAMP.start,"floor");
 // Panoramic flight deck: side glazing and two skylights are genuinely open.
 // Keeping solid pressure-hull sections aft avoids fake painted-on windows.
 const roofY=ROOF_DECK_Y-UPPER_Y-.13;
 const hullRoofY=ROOF_HULL_Y-UPPER_Y-.13;
 box(a,0,hullRoofY,(ROOF_RAMP.start-6.8)/2,SHIP_WIDTH,.26,ROOF_RAMP.start+6.8,"roof");
 for(const side of [-1,1])box(a,side*(SHIP_HALF_WIDTH+ROOF_RAMP.halfWidth)/2,hullRoofY,(ROOF_RAMP.start+ROOF_RAMP.end)/2,SHIP_HALF_WIDTH-ROOF_RAMP.halfWidth,.26,ROOF_RAMP.end-ROOF_RAMP.start,"roof");
 // Roof slab has a real opening around the exterior-access ramp, not an invisible floor.
 box(a,0,roofY,(ROOF_RAMP.start-6.8)/2,SHIP_WIDTH,.26,ROOF_RAMP.start+6.8,"roof");
 for(const side of [-1,1])box(a,side*(SHIP_HALF_WIDTH+ROOF_RAMP.halfWidth)/2,roofY,(ROOF_RAMP.start+ROOF_RAMP.end)/2,SHIP_HALF_WIDTH-ROOF_RAMP.halfWidth,.26,ROOF_RAMP.end-ROOF_RAMP.start,"roof");
 box(a,0,roofY,(ROOF_RAMP.end+SHIP_STERN)/2,SHIP_WIDTH,.26,SHIP_STERN-ROOF_RAMP.end,"roof");
 for(const side of [-1,1]){
  box(a,side*(SHIP_HALF_WIDTH-2.32),3.67,-10,4.7,.26,6.15,"roof");
  box(a,side*(SHIP_HALF_WIDTH+.08),1.71,(SHIP_STERN-6.8)/2,.23,3.5,SHIP_STERN+6.8,"wall");
  box(a,side*(SHIP_HALF_WIDTH+.08),.045,-10,.23,.09,6.15,"frame");
  box(a,side*(SHIP_HALF_WIDTH+.08),3.24,-10,.23,.91,6.15,"wall");
  for(const z of [-12.90,-10.15,-7.18])
   box(a,side*(SHIP_HALF_WIDTH+.08),1.49,z,.27,2.98,.20,"frame");
  for(const z of [-12.8,-10,-7.2])box(a,side*(SHIP_HALF_WIDTH-2.65),3.58,z,4.8,.12,.12,"frame");
 }
 box(a,0,3.66,-12.95,SHIP_WIDTH,.27,.38,"roof");
 box(a,0,3.66,-7.08,SHIP_WIDTH,.27,.38,"roof");
 box(a,0,3.63,-10,.09,.13,5.9,"frame");
 // Upper aft wall is sealed; roof access is via the dedicated chamber.
 box(a,0,1.7,SHIP_STERN+.08,SHIP_WIDTH,3.5,.27,"wall");
 // Front observation glazing is open to the view of the approaching world.
 box(a,-(SHIP_HALF_WIDTH+3.2)/2,1.7,-13.08,SHIP_HALF_WIDTH-3.2,3.5,.32,"wall");
 box(a,(SHIP_HALF_WIDTH+3.2)/2,1.7,-13.08,SHIP_HALF_WIDTH-3.2,3.5,.32,"wall");
 box(a,0,.045,-13.08,6.4,.09,.32,"frame");
 box(a,0,3.30,-13.08,6.4,.70,.32,"wall");
 // Keep collision and geometry in sync, including the broad stair-side entrance.
 for(const z of UPPER_BULKHEADS){
  const half=upperDoorHalfWidth(z);
  box(a,-(SHIP_HALF_WIDTH+half)/2,1.72,z,SHIP_HALF_WIDTH-half,3.48,.26,"wall");
  box(a,(SHIP_HALF_WIDTH+half)/2,1.72,z,SHIP_HALF_WIDTH-half,3.48,.26,"wall");
  box(a,0,3.23,z,half*2,.50,.32,"frame");
  box(a,-half+.055,1.75,z,.13,2.75,.20,"frame");
  box(a,half-.055,1.75,z,.13,2.75,.20,"frame");
 }
 // Corridor strips guide player to the sections.
 for(const x of [-1.52,1.52]){
  box(a,x,.025,0,.055,.05,25.5,"line");
  box(a,x,3.48,0,.075,.09,25.5,"line");
 }
 // Captain chair: unobstructed front glazing and controls on the armrests.
 box(a,0,PILOT_CUSHION.centerY,PILOT_SEAT_Z,.95,PILOT_CUSHION.height,1.05,"seat");
 box(a,0,1.12,PILOT_SEAT_Z+.55,1.0,1.35,.20,"seat");
 box(a,0,.29,PILOT_SEAT_Z,.28,.75,.28,"frame");
 for(const x of [-.65,.65]){
  box(a,x,.82,PILOT_SEAT_Z+.10,.24,.18,1.05,"seat");
  box(a,x,.72,PILOT_SEAT_Z+.40,.12,.62,.16,"frame");
  box(a,x,.96,PILOT_SEAT_Z-.25,.14,.09,.20,"screen");
 }
 for(const [x,z] of [[-.65,PILOT_SEAT_Z-.25],[-.65,PILOT_SEAT_Z+.15],[.65,PILOT_SEAT_Z-.25],[.65,PILOT_SEAT_Z+.15]]){
  box(a,x,.97,z,.13,.08,.13,"light");
 }
 // Small matching HOTAS mounting plates at the exact Quest grip targets.
 // The moving throttle/stick assemblies are rendered on these plates in render.mjs.
 for(const grip of Object.values(XR_HOTAS)){
  box(a,grip.x,.79,grip.z,.29,.06,.29,"dark");
  box(a,grip.x,.85,grip.z,.21,.026,.22,"frame");
 }
 // Captain seat shell, headrest, trim and pedestal: do not change cushion datum or HOTAS targets.
 const seatZ=PILOT_SEAT_Z;
 box(a,0,1.65,seatZ+.66,.56,.30,.18,[.30,.36,.40]);
 box(a,0,1.65,seatZ+.535,.48,.23,.09,[.42,.28,.17]);
 box(a,0,.22,seatZ,.67,.12,.70,"dark");
 for(const side of [-1,1]){
  box(a,side*.44,.45,seatZ+.03,.09,.22,.94,"frame");
  box(a,side*.49,1.12,seatZ+.61,.10,.92,.12,"frame");
  box(a,side*.65,.74,seatZ+.12,.19,.10,.81,"dark");
  box(a,side*.65,.78,seatZ+.44,.22,.07,.10,"frame");
 }
 bridgeDetail(a);
 for(const side of [-1,1]){box(a,side*4.35,.12,-12.12,1.20,1.14,.62,"dark");box(a,side*4.35,.72,-12.12,1.16,.12,.58,"frame");box(a,side*4.35,.80,-12.12,1.05,.06,.46,"screen");}
 // Thin cyan combiner marks on the front window; target HUD is drawn through it.
 for(const x of [-1.4,1.4])box(a,x,1.75,-13.05,.035,.30,.025,"line");
 // Individual crew cabins now share the personal-cabin geometry and collision layout.
 // Fire-control console at the starboard cockpit seats.
 box(a,5.45,.62,-10.45,1.3,1.24,1.55,"dark");
 box(a,5.45,1.32,-10.45,1.18,.14,1.45,"frame");
 for(const z of [-10.93,-10.45,-9.97])box(a,5.01,1.44,z,.65,.10,.35,"screen");
 // Armory: two facing open rows, no furniture or door across the aisle.
 for(const rack of ARMORY_SHELVES){
  const back=rack.z+(rack.kind==='weapons'?.26:-.26);
  box(a,rack.x,1.25,back,rack.width,2.5,.07,"dark");
  for(const y of [.16,.90,1.64,2.45])box(a,rack.x,y,rack.z,rack.width,.08,rack.depth,"frame");
  for(let n=0;n<=ARMORY_SLOTS.length;n++){
   const x=rack.x-rack.width/2+n*rack.width/ARMORY_SLOTS.length;
   box(a,x,1.25,rack.z,.065,2.5,rack.depth,"frame");
  }
  for(const slot of ARMORY_SLOTS)box(a,slot.x,2.32,rack.z+(rack.kind==='weapons'?-.31:.31),.78,.13,.035,"line");
 }
 // Painted floor strip indicates the walk-in aisle from the security corridor.
 box(a,-5.25,.016,14.97,8.1,.018,.12,"line");
 box(a,4.9,.90,14.75,1.5,1.80,2.2,"frame");
 for(const z of [14.15,14.75,15.35])box(a,4.11,1.45,z,.07,.46,.38,"light");
 // Dedicated upper-deck pressure room: both bulkheads have independent doors.
 for(const z of [ROOF_INNER_Z,ROOF_OUTER_Z]){
  for(const side of [-1,1])box(a,side*(SHIP_HALF_WIDTH+ROOF_RAMP.halfWidth)/2,1.62,z,SHIP_HALF_WIDTH-ROOF_RAMP.halfWidth,3.24,.22,"wall");
  box(a,0,3.03,z,ROOF_RAMP.halfWidth*2,.40,.24,"frame");
  box(a,ROOF_RAMP.halfWidth+.15,1.30,z-.12,.22,.42,.10,"screen");
 }
 for(const side of [-1,1])box(a,side*(ROOF_RAMP.halfWidth+.12),1.63,(ROOF_INNER_Z+ROOF_OUTER_Z)/2,.22,3.26,ROOF_OUTER_Z-ROOF_INNER_Z,"wall");
 // Five bridge duty seats on the lower tier; separate captain chair.
 for(const crew of SHIP_CREW){
  if(crew.deck==="lower"||!crew.seated||crew.id.startsWith("security"))continue;
  const cx=crew.x,cz=crew.z,yaw=crewSeatYaw(crew),c=Math.cos(yaw),s=Math.sin(yaw),start=a.length;
  box(a,0,CREW_CUSHION.centerY,0,.72,CREW_CUSHION.height,.70,"seat");
  box(a,0,1.04,-.31,.75,.98,.15,"seat");
  box(a,0,.27,0,.17,.48,.17,"frame");
  for(const side of [-1,1])box(a,side*.42,.76,0,.105,.13,.62,"frame");
  // Keep the cushion and avatar pose unchanged; detail only the rear and frame.
  box(a,0,1.48,-.38,.48,.23,.12,"frame");
  box(a,0,1.48,-.285,.41,.18,.07,[.42,.28,.17]);
  box(a,0,.15,0,.55,.10,.54,"dark");
  for(const side of [-1,1]){
   box(a,side*.34,.43,0,.07,.16,.65,"frame");
   box(a,side*.36,1.04,-.38,.07,.70,.08,"frame");
  }
  if(crew.bridgeRole){
   const accent=({navigator:[.24,.95,1],companion:[1,.58,.26],helmsman:[.32,.78,1],"bridge-engineer":[.35,1,.69],communications:[.81,.62,1]})[crew.id];
   box(a,0,.43,.62,.13,.86,.12,"frame");
   box(a,0,.86,.62,.86,.065,.17,"dark");
   box(a,0,.90,.62,.76,.012,.08,accent);
   // Floating open corners, fine reticle and two banks of capacitive keys.
   for(const side of [-1,1]){
    for(const sign of [-1,1]){
     box(a,side*.46,1.22+sign*.19,.55,.014,.10,.009,accent);
     box(a,side*.385,1.22+sign*.24,.55,.16,.012,.009,accent);
    }
    for(let i=0;i<5;i++)box(a,side*(.19+.05*i),1.37,.545,.032,.018+.05*((i+crew.id.length)%5)/5,.009,accent);
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)
     box(a,side*(.195+.095*i),1.09+.078*j,.545,.074,.012,.009,accent);
   }
   for(let i=0;i<24;i++){
    const t=i*Math.PI/12,u=t+.21;
    rib(a,.134*Math.cos(t),1.21+.134*Math.sin(t),.134*Math.cos(u),1.21+.134*Math.sin(u),.55,.009,.008,accent);
   }
   box(a,0,1.21,.55,.15,.009,.008,accent);
   box(a,0,1.21,.55,.009,.15,.008,accent);
  }
  for(let i=start;i<a.length;i+=9){
   const x=a[i],z=a[i+2],nx=a[i+3],nz=a[i+5];
   a[i]=cx+c*x+s*z;a[i+1]+=bridgeFloorOffset(cz);a[i+2]=cz-s*x+c*z;
   a[i+3]=c*nx+s*nz;a[i+5]=-s*nx+c*nz;
  }
 }
 for(let j=0;j<9;j++){
  const z=-11.1+j*2.7;
  box(a,-SHIP_HALF_WIDTH+.02,3.05,z,.1,.18,1.5,"line");
  box(a,SHIP_HALF_WIDTH-.02,3.05,z,.1,.18,1.5,"line");
 }
 // Starfield is rendered in the external inertial layer, never welded to
 // the cabin mesh: changing the ship's yaw/pitch rotates the visible stars.
 if(standIns)for(const crew of SHIP_CREW){
  if(crew.deck==="lower")continue;
  const geometry=createShipCrewStandIn(crew,crew.seated),yaw=crewSeatYaw(crew),c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=0;i<geometry.length;i+=9){
   const x=geometry[i],z=geometry[i+2],nx=geometry[i+3],nz=geometry[i+5];
   geometry[i]=crew.x+c*x+s*z;geometry[i+1]+=bridgeFloorOffset(crew.z);geometry[i+2]=crew.z-s*x+c*z;
   geometry[i+3]=c*nx+s*nz;geometry[i+5]=-s*nx+c*nz;
   for(let j=0;j<9;j++)a.push(geometry[i+j]);
  }
 }
 // Glazing seals, raised aluminium reveals and overhead service runs.
 for(const k of [-1,1]){
  for(const x of [3.13,3.18])box(a,k*x,1.51,-12.90,.035,2.86,.055,x===3.13?"dark":"frame");
  for(const y of [.13,2.90])box(a,k*1.57,y,-12.90,3.14,.045,.075,"frame");
  for(const y of [.13,2.75])box(a,k*10.39,y,-10,.08,.06,5.8,"frame");
 }
 // Raise the existing cockpit and living deck; leave the workshop at Y=0.
 for(let i=1;i<a.length;i+=9)a[i]+=UPPER_Y;
 if(includeCabin)for(const n of personalCabinSoup(undefined,UPPER_Y))a.push(n);
 box(a,0,-.17,(SHIP_STERN-13.1)/2,SHIP_WIDTH,.36,SHIP_STERN+13.1,"floor");
 for(const side of [-1,1]){
  box(a,side*(SHIP_HALF_WIDTH+.08),UPPER_Y/2,(SHIP_STERN-13.1)/2,.23,UPPER_Y,SHIP_STERN+13.1,"wall");
  box(a,side*(SHIP_HALF_WIDTH+EXIT_RAMP.halfWidth)/2,UPPER_Y/2,SHIP_STERN+.08,SHIP_HALF_WIDTH-EXIT_RAMP.halfWidth,UPPER_Y,.27,"wall");
 }
 // Round pipe bundles, insulated cables and band clamps along both decks.
 for(const side of [-1,1])for(const [height,start] of [[UPPER_Y-.95,-12.7],[UPPER_Y+2.52,-6.6]]){
  const x=side*(SHIP_HALF_WIDTH-.24);
  for(const [dy,r,col] of [[0,.105,[.48,.57,.64]],[.26,.068,[.56,.33,.17]],[-.22,.031,[.055,.08,.11]],[-.31,.029,[.13,.43,.54]],[-.40,.027,[.73,.34,.12]]]){
   for(let n=0;n<10;n++){
    const segment=i=>{const t=i*Math.PI/5;return [Math.cos(t),Math.sin(t)]};
    for(const [i,z] of [[n,start],[n,24],[n+1,24],[n,start],[n+1,24],[n+1,start]]){
     const [nx,ny]=segment(i);a.push(x+r*nx,height+dy+r*ny,z,nx,ny,0,...col);
    }
   }
  }
  for(let z=start+.36;z<24;z+=2.2){
   box(a,x,height-.06,z,.24,.86,.063,"frame");
   box(a,x-side*.13,height-.06,z,.035,.14,.09,"dark");
   box(a,side*(SHIP_HALF_WIDTH-.06),height-1.29,z,.10,1.36,.085,"frame");
  }
 }
 box(a,0,UPPER_Y/2,-13.08,SHIP_WIDTH,UPPER_Y,.27,"wall");
 box(a,0,(HATCH_HEIGHT+UPPER_Y)/2,SHIP_STERN+.08,EXIT_RAMP.halfWidth*2,UPPER_Y-HATCH_HEIGHT,.28,"wall");
 if(!open)box(a,0,HATCH_HEIGHT/2,SHIP_STERN+.17,EXIT_RAMP.halfWidth*2,HATCH_HEIGHT,.28,"dark");
 box(a,HATCH_SWITCH.x,HATCH_SWITCH.y,HATCH_SWITCH.z+.08,.38,.52,.14,"frame");
 box(a,HATCH_SWITCH.x,HATCH_SWITCH.y,HATCH_SWITCH.z-.012,.24,.24,.06,open?[.16,.85,.48]:[.92,.56,.14]);
 const slope=(x1,x2,z1,z2,y1,y2)=>{
  const n=[0,1,(y1-y2)/(z2-z1)],len=Math.hypot(...n),normal=n.map(v=>v/len);
  const col=palette.frame,points=[[x1,y1,z1],[x1,y2,z2],[x2,y2,z2],[x2,y1,z1]];
  for(const i of [0,1,2,0,2,3])a.push(...points[i],...normal,...col);
  for(let k=0;k<=12;k++){const t=k/12;box(a,(x1+x2)/2,y1+(y2-y1)*t+.012,z1+(z2-z1)*t,x2-x1,.025,.045,"line");}
 };
 // Stair is wholly supported by the fixed carousel hub, clear of the rotating ring.
 slope(DECK_RAMP.x-DECK_RAMP.halfWidth,DECK_RAMP.x+DECK_RAMP.halfWidth,DECK_RAMP.descentStart,DECK_RAMP.end,UPPER_Y,0);
 for(const side of [-1,1])for(let k=0;k<=10;k++){const t=k/10;box(a,DECK_RAMP.x+side*DECK_RAMP.halfWidth,deckHeight("ramp",DECK_RAMP.start+(DECK_RAMP.end-DECK_RAMP.start)*t)+.43,DECK_RAMP.start+(DECK_RAMP.end-DECK_RAMP.start)*t,.09,.85,.09,"frame");}
 // Upper-floor rail stops an accidental step into the stair opening.
 for(const side of [-1,1]){
  const len=DECK_RAMP.openingEnd-DECK_RAMP.start;
  box(a,DECK_RAMP.x+side*DECK_RAMP.halfWidth,UPPER_Y+.68,DECK_RAMP.start+len/2,.08,.10,len,"frame");
  for(let k=0;k<=4;k++)box(a,DECK_RAMP.x+side*DECK_RAMP.halfWidth,UPPER_Y+.34,DECK_RAMP.start+len*k/4,.07,.68,.07,"frame");
 }
 // Inner bulkhead stays fixed; sliding panel is separately drawn from live state.
 for(const side of [-1,1])box(a,side*(SHIP_HALF_WIDTH+EXIT_RAMP.halfWidth)/2,UPPER_Y/2,INNER_HATCH_Z,SHIP_HALF_WIDTH-EXIT_RAMP.halfWidth,UPPER_Y,.22,"wall");
 box(a,0,3.04,INNER_HATCH_Z,EXIT_RAMP.halfWidth*2,.30,.22,"frame");
 // Raised exterior access ramp. Its floor and guardrails align with the roof slab.
 slope(-ROOF_RAMP.halfWidth,ROOF_RAMP.halfWidth,ROOF_RAMP.start,ROOF_RAMP.end,UPPER_Y,ROOF_DECK_Y);
 for(const side of [-1,1])for(let k=0;k<=10;k++){const t=k/10;box(a,side*ROOF_RAMP.halfWidth,UPPER_Y+(ROOF_DECK_Y-UPPER_Y)*t+.42,ROOF_RAMP.start+(ROOF_RAMP.end-ROOF_RAMP.start)*t,.09,.84,.09,"frame");}
 // Low exterior rails define the safe roof walking area.
 for(const side of [-1,1]){
  box(a,side*(SHIP_HALF_WIDTH-.08),ROOF_DECK_Y+.30,(SHIP_STERN-6.8)/2,.09,.60,SHIP_STERN+6.8,"frame");
  box(a,side*(SHIP_HALF_WIDTH+ROOF_RAMP.halfWidth)/2,ROOF_DECK_Y+.28,ROOF_RAMP.end-.20,SHIP_HALF_WIDTH-ROOF_RAMP.halfWidth,.56,.09,"frame");
 }
 box(a,0,ROOF_DECK_Y+.28,-6.75,SHIP_WIDTH,.56,.09,"frame");
 box(a,0,ROOF_DECK_Y+.28,SHIP_STERN-.05,SHIP_WIDTH,.56,.09,"frame");
 for(const pad of SECURITY_HANGAR_PADS){box(a,pad.x,ROOF_DECK_Y+.045,pad.z,3.4,.09,4.2,"frame");for(const side of [-1,1]){box(a,pad.x+side*1.65,ROOF_DECK_Y+1.7,pad.z+1.9,.15,3.4,.15,"frame");box(a,pad.x+side*1.65,ROOF_DECK_Y+.5,pad.z+1.0,.15,1,1.8,"wall");}box(a,pad.x,ROOF_DECK_Y+3.42,pad.z+1.10,3.4,.20,2.05,"roof");}
 if(open){
  slope(-EXIT_RAMP.halfWidth,EXIT_RAMP.halfWidth,EXIT_RAMP.start,EXIT_RAMP.end,0,rampEndY);
  if(rampEndY===0){
   for(const side of [-1,1])box(a,side*(EXIT_RAMP.halfWidth-.06),.34,(EXIT_RAMP.start+EXIT_RAMP.end)/2,.10,.68,EXIT_RAMP.end-EXIT_RAMP.start,"frame");
   box(a,0,.34,EXIT_RAMP.end-.05,2*EXIT_RAMP.halfWidth,.68,.10,"frame");
  }
 }
 box(a,DECK_RAMP.x,UPPER_Y-.17,(DECK_RAMP.openingEnd+SHIP_STERN)/2,2*DECK_RAMP.halfWidth,.36,SHIP_STERN-DECK_RAMP.openingEnd,"floor");
 // Enclosed lower-deck machinery room.
 const er=ENGINE_ROOM;
 for(const side of [-1,1]){
  box(a,side*(SHIP_HALF_WIDTH+er.doorHalf)/2,UPPER_Y/2,er.wallZ,SHIP_HALF_WIDTH-er.doorHalf,UPPER_Y,er.wallThickness,"wall");
  box(a,side*(er.doorHalf+.06),er.doorHeight/2,er.wallZ,.14,er.doorHeight,.32,"frame");
 }
 box(a,0,(UPPER_Y+er.doorHeight)/2,er.wallZ,er.doorHalf*2,UPPER_Y-er.doorHeight,er.wallThickness,"frame");
 const g=GENERATOR,b=RESERVE_BANK,p=ENGINE_PANEL;
 box(a,g.x,.28,g.z,g.width,.56,g.depth,"frame");
 box(a,g.x,1.42,g.z,g.width-.25,1.9,g.depth-.18,"dark");
 for(const dz of [-.95,0,.95])box(a,g.x,1.45,g.z+dz,g.width,2.25,.18,"frame");
 box(a,g.x,2.58,g.z,g.width-.4,.16,g.depth-.25,"frame");
 for(const dx of [-.6,0,.6])box(a,b.x+dx,1,b.z,.52,2,b.depth,"dark");
 box(a,b.x,.12,b.z,b.width,.24,b.depth,"frame");
 box(a,p.x,.6,p.z,p.width,1.2,p.depth,"dark");
 box(a,p.x,1.3,p.z,p.width,.15,p.depth,"frame");
 if(standIns)for(const crew of SHIP_CREW.filter(c=>c.deck==="lower")){
  const geometry=createShipCrewStandIn(crew,false),yaw=crew.yaw,c=Math.cos(yaw),sn=Math.sin(yaw);
  for(let j=0;j<geometry.length;j+=9){const x=geometry[j],z=geometry[j+2],nx=geometry[j+3],nz=geometry[j+5];geometry[j]=crew.x+c*x+sn*z;geometry[j+2]=crew.z-sn*x+c*z;geometry[j+3]=c*nx+sn*nz;geometry[j+5]=-sn*nx+c*nz;for(let k=0;k<9;k++)a.push(geometry[j+k]);}
 }
 // Lower workshop and large component service area markings.
 for(const b of [SERVICE_BAY,MACHINING_BAY]){
  for(const side of [-1,1]){
   box(a,b.x+side*b.width/2,.012,b.z,.055,.025,b.depth,"line");
   box(a,b.x,.012,b.z+side*b.depth/2,b.width,.025,.055,"line");
  }
 }
 // Fixed console on the starboard side of the ramp landing.
 const {x:cx,z:cz,width,depth}=CAROUSEL_CONSOLE;
 box(a,cx,.48,cz,.23,.94,.25,"frame");
 box(a,cx,1.02,cz,width,.19,depth,"dark");
 for(const dx of [-.18,0,.18])box(a,cx+dx,1.124,cz,.125,.025,.21,dx?[.23,.8,.9]:[1,.62,.15]);
 for(const x of [-5.9,0,5.9])for(const z of [-10,-4,2,8,14,19])box(a,x,3.0,z,.52,.055,1.3,"light");
 return new Float32Array(a);
}
const vs=`attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;
uniform mat4 uVP;varying vec3 vColor;varying vec3 vNormal;varying float vDist;
void main(){gl_Position=uVP*vec4(aPos,1.);vColor=aColor;vNormal=aNormal;vDist=gl_Position.w;}`;
const fs=`precision mediump float;varying vec3 vColor,vNormal;varying float vDist;
void main(){vec3 n=normalize(vNormal);float light=.60+.35*max(0.,dot(n,normalize(vec3(-.4,.8,-.3))));
vec3 c=vColor*light;float fog=clamp((vDist-22.)/55.,0.,.76);gl_FragColor=vec4(mix(c,vec3(.025,.05,.085),fog),1.);}`;
function compile(gl,type,source){
 const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||"Shader compile failed");
 return shader;
}
function program(gl){
 const p=gl.createProgram();
 const a=compile(gl,gl.VERTEX_SHADER,vs),b=compile(gl,gl.FRAGMENT_SHADER,fs);
 gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||"Shader link failed");
 gl.deleteShader(a);gl.deleteShader(b);return p;
}
function perspective(fov,aspect,near,far){
 const f=1/Math.tan(fov/2),nf=1/(near-far);
 return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
}
function view(x,y,z,yaw,pitch){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const f=[sy*cp,sp,-cy*cp],right=[cy,0,sy],up=[-sy*sp,cp,cy*sp];
 return new Float32Array([
 right[0],up[0],-f[0],0, right[1],up[1],-f[1],0,
 right[2],up[2],-f[2],0,
 -right[0]*x-right[1]*y-right[2]*z,
 -up[0]*x-up[1]*y-up[2]*z,f[0]*x+f[1]*y+f[2]*z,1
 ]);
}
function multiply(a,b){
 const o=new Float32Array(16);
 for(let col=0;col<4;col++)for(let row=0;row<4;row++){
  let n=0;for(let k=0;k<4;k++)n+=a[k*4+row]*b[col*4+k];o[col*4+row]=n;
 }return o;
}
export function installShipInterior3D(canvas,{get}){
 if(!canvas)return {render:()=>false,destroy:()=>{}};
 let gl=null,p=null,buf=null,sceneCount=0,loc=null,planetBuffer=null,openBuffer=null,openSceneCount=0;
 try{
  gl=canvas.getContext("webgl",{alpha:false,antialias:true,depth:true});
  if(!gl)throw Error("WebGL not available");
  p=program(gl);
  const geometry=createShipGeometry();
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);
  sceneCount=geometry.length/9;
  const openGeometry=createShipGeometry(true);
  openBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,openBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,openGeometry,gl.STATIC_DRAW);
  openSceneCount=openGeometry.length/9;
  planetBuffer=gl.createBuffer();
  loc={pos:gl.getAttribLocation(p,"aPos"),normal:gl.getAttribLocation(p,"aNormal"),
   color:gl.getAttribLocation(p,"aColor"),vp:gl.getUniformLocation(p,"uVP")};
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
 }catch(e){console.warn("Ship 3D display unavailable:",e);gl=null;}
 function bind(buffer){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [attr,offset] of [[loc.pos,0],[loc.normal,12],[loc.color,24]]){
   if(attr<0)continue;
   gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,36,offset);
  }
 }
 function render(){
  const state=get();if(!gl||!state?.voyage||!state?.interior)return false;
  const {voyage,interior}=state;
  const dpr=Math.min(1.5,window.devicePixelRatio||1);
  const width=Math.max(1,Math.floor(canvas.clientWidth*dpr));
  const height=Math.max(1,Math.floor(canvas.clientHeight*dpr));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  // Atmosphere visibly thins during liftoff and reappears during reentry.
  const skyIntensity=["docked","landed"].includes(voyage.status)?1:
   voyage.status==="ascent"?1-(voyage.stageProgress||0):
   voyage.status==="entry"?(voyage.stageProgress||0):0;
  gl.viewport(0,0,width,height);
  gl.clearColor(.018+.29*skyIntensity,.04+.49*skyIntensity,.071+.60*skyIntensity,1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);
  const vp=multiply(perspective(88*rad,width/height,.08,180),view(interior.x,1.62+deckHeight(interior.deck??"upper",interior.z,interior.hatchPassable,interior.rampEndY),interior.z,interior.yaw,interior.pitch));
  gl.uniformMatrix4fv(loc.vp,false,vp);
  // The target and origin are actual perspective spheres behind the forward observation pane.
  // Their visible angular size changes as the voyage progresses.
  const target=bodyById(voyage.destinationId),origin=bodyById(voyage.originId);
  const planetData=[];
  const yaw=voyage.attitudeYawDeg||0,pitch=voyage.pitchDeg||0;
  const airborne=!["docked","landed","touchdown"].includes(voyage.status);
  if(airborne)for(const {xyz,brightness} of starDirections(115)){
   const pos=inertialToShip(xyz.map(v=>v*115),yaw,pitch);
   box(planetData,...pos,.12+brightness*.13,.12+brightness*.13,.12,
    [brightness*.85,brightness*.95,brightness]);
  }
  if(target){
   const approaching=voyage.status==="entry"?Math.max(voyage.progress,voyage.stageProgress||0):voyage.progress;
   const targetMark=shipSensorContacts(voyage).find(c=>c.id==="planet");
   const direction=targetMark?.position||shipCelestialPosition({yawDeg:yaw,pitchDeg:pitch,distance:43,baseY:2});
   const magnitude=Math.hypot(...direction)||1;
   const pos=direction.map(v=>v*43/magnitude);
   sphere(planetData,...pos,1.8+Math.pow(approaching,2.5)*15,color(target.color));
  }else if(origin){
   const pos=shipCelestialPosition({yawDeg:voyage.attitudeYawDeg,pitchDeg:voyage.pitchDeg,distance:50,baseY:-2});
   sphere(planetData,...pos,["docked","landed"].includes(voyage.status)?11:4,color(origin.color));
  }
  if(target&&origin&&voyage.progress<.78){
   const pos=shipCelestialPosition({yawDeg:(voyage.attitudeYawDeg||0)+18,pitchDeg:voyage.pitchDeg,distance:70,baseY:4});
   sphere(planetData,...pos,5*Math.pow(1-voyage.progress,2),color(origin.color));
  }
  if(!voyage.interior.engineRoomDoorOpen)box(planetData,0,ENGINE_ROOM.doorHeight/2,ENGINE_ROOM.wallZ,ENGINE_ROOM.doorHalf*2,ENGINE_ROOM.doorHeight,.22,"dark");
  if(voyage.roofAirlock&&!voyage.roofAirlock.inner)box(planetData,0,UPPER_Y+1.34,ROOF_INNER_Z,ROOF_RAMP.halfWidth*2,2.72,.22,"dark");
  if(!voyage.roofHatchOpen)box(planetData,0,UPPER_Y+1.34,ROOF_OUTER_Z,ROOF_RAMP.halfWidth*2,2.72,.22,"dark");
  if(voyage.airlock&&!voyage.airlock.inner)box(planetData,0,HATCH_HEIGHT/2,INNER_HATCH_Z,EXIT_RAMP.halfWidth*2,HATCH_HEIGHT,.22,"dark");
  gl.bindBuffer(gl.ARRAY_BUFFER,planetBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(planetData),gl.DYNAMIC_DRAW);
  bind(planetBuffer);gl.drawArrays(gl.TRIANGLES,0,planetData.length/9);
  if(voyage.hatchOpen){bind(openBuffer);gl.drawArrays(gl.TRIANGLES,0,openSceneCount);}
  else{bind(buf);gl.drawArrays(gl.TRIANGLES,0,sceneCount);}
  return true;
 }
 function destroy(){if(!gl)return;if(buf)gl.deleteBuffer(buf);if(openBuffer)gl.deleteBuffer(openBuffer);if(planetBuffer)gl.deleteBuffer(planetBuffer);if(p)gl.deleteProgram(p);}
 return {render,destroy,supported:Boolean(gl)};
}

