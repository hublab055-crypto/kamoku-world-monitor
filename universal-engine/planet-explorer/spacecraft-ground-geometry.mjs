import {SHIP_STERN,EXIT_RAMP,SHIP_ROOF_Y,HATCH_HEIGHT,UPPER_Y} from "./ship-hangar-layout.mjs?v=20261231-bridge-decisions";
import {SECURITY_HANGAR_PADS,ROOF_HULL_Y,ROOF_RAMP} from "./ship-deck-operations.mjs?v=20261229-mech-return";
import {SHIP_HALF_WIDTH} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
/** Procedural reusable exterior mesh; forward is local -Z and rear hatch follows SHIP_STERN. */
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l);};
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const builder=()=>({positions:[],normals:[],colors:[],indices:[]});
function tri(g,a,b,c,color){
 const n=unit(cross(sub(b,a),sub(c,a))),k=g.positions.length/3;
 g.positions.push(...a,...b,...c);g.normals.push(...n,...n,...n);
 g.colors.push(...color,...color,...color);g.indices.push(k,k+1,k+2);
}
function quad(g,a,b,c,d,col){tri(g,a,b,c,col);tri(g,a,c,d,col);}
function box(g,x,y,z,rx,h,rz,col){
 const p=[[x-rx,y,z-rz],[x+rx,y,z-rz],[x+rx,y+h,z-rz],[x-rx,y+h,z-rz],
 [x-rx,y,z+rz],[x+rx,y,z+rz],[x+rx,y+h,z+rz],[x-rx,y+h,z+rz]];
 for(const [a,b,c,d] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[1,5,6,2],[4,0,3,7]])
  quad(g,p[a],p[b],p[c],p[d],col);
}
// Swept bevelled armour and circular duct nozzles applied only outside
// the walkable cabin. The hangar opening, landing feet and ramp stay intact.
function loft(g,rings,col){
 for(let j=1;j<rings.length;j++)for(let i=0;i<rings[j].length;i++){
  const k=(i+1)%rings[j].length;quad(g,rings[j-1][i],rings[j][i],rings[j][k],rings[j-1][k],col);
 }
 for(let i=1;i<rings[0].length-1;i++){
  const a=rings[0],b=rings.at(-1);tri(g,a[0],a[i+1],a[i],col);tri(g,b[0],b[i],b[i+1],col);
 }
}
function octagon(x,y,z,w,h){
 return [[x-w*.7,y-h,z],[x+w*.7,y-h,z],[x+w,y-h*.65,z],[x+w,y+h*.65,z],[x+w*.7,y+h,z],[x-w*.7,y+h,z],[x-w,y+h*.65,z],[x-w,y-h*.65,z]];
}
function nozzle(g,x,y,z,r,depth,col,glow){
 const count=18,point=(i,r,z)=>[x+r*Math.cos(i*2*Math.PI/count),y+r*Math.sin(i*2*Math.PI/count),z];
 for(let i=0;i<count;i++){
  const a=point(i,r,z),b=point(i+1,r,z),c=point(i+1,r*.68,z),d=point(i,r*.68,z);
  quad(g,point(i,r*.84,z-depth),point(i+1,r*.84,z-depth),b,a,col);
  quad(g,a,b,c,d,col);
  quad(g,d,c,point(i+1,r*.68,z-depth*.28),point(i,r*.68,z-depth*.28),[.09,.14,.19]);
  tri(g,[x,y,z-depth*.28],point(i,r*.68,z-depth*.28),point(i+1,r*.68,z-depth*.28),glow);
 }
}
export function spacecraftGroundGeometry(open=false,gearDown=true,rampEndY=-2){
 const g=builder(),hull=[.44,.56,.63],dark=[.075,.12,.17],frame=[.20,.32,.42],
  light=[.21,.86,.90],yellow=[.98,.72,.23],glass=[.07,.29,.46],ramp=[.27,.35,.42];
 // Flight deck, tapered nose and broad engine block
 box(g,0,2.0,(SHIP_STERN-11.7)/2,SHIP_HALF_WIDTH+.12,.18,(SHIP_STERN+11.7)/2,hull);
 box(g,0,2+HATCH_HEIGHT,(SHIP_STERN-11.7)/2,SHIP_HALF_WIDTH+.12,ROOF_HULL_Y-HATCH_HEIGHT,(SHIP_STERN+11.7)/2,hull);
 for(const side of [-1,1])box(g,side*(SHIP_HALF_WIDTH+.05),2.18,(SHIP_STERN-11.7)/2,.07,HATCH_HEIGHT-.18,(SHIP_STERN+11.7)/2,hull);
 box(g,0,2.18,-11.7,SHIP_HALF_WIDTH+.12,HATCH_HEIGHT-.18,.14,hull);
 box(g,0,5.5+UPPER_Y-3.2,-9.9,2.85,2.6,3.6,hull);
 for(let side of [-1,1]){
  box(g,side*2.7,7.4+UPPER_Y-3.2,-9.6,.31,1.10,2.9,glass);
  box(g,side*2.2,2.6,-13.4,.32,1.2,.22,frame);
  box(g,side*(SHIP_HALF_WIDTH+.12),3.6,4,.14,1.2,13.5,frame);
  // Delta wing in plan (triangular aerodynamic profile).
  const s=side;
  tri(g,[s*(SHIP_HALF_WIDTH-.3),3.2,-4],[s*(SHIP_HALF_WIDTH+3.4),3.0,4],[s*(SHIP_HALF_WIDTH-.4),3.0,9],hull);
  tri(g,[s*(SHIP_HALF_WIDTH-.4),3.0,9],[s*(SHIP_HALF_WIDTH+3.4),3.0,4],[s*(SHIP_HALF_WIDTH-.3),3.2,-4],hull);
  if(gearDown)for(const z of [-9.0,16.0]){
   box(g,side*(SHIP_HALF_WIDTH-2.5),0,z,.45,2.3,.43,frame);
   box(g,side*(SHIP_HALF_WIDTH-1.85),.12,z,1.15,.22,1.0,dark);
  }
  box(g,side*2.4,3.9,-11.1,.20,.20,1.55,light);
 }
 box(g,0,7.2+UPPER_Y-3.2,-13.5,4.3,1.7,.6,hull);
 box(g,0,8.37+UPPER_Y-3.2,-10.9,4.0,.24,3.0,glass);
 // Raised defense platform, a separate tier with open access-ramp slot.
 const platformBottom=ROOF_HULL_Y+2,platformHeight=SHIP_ROOF_Y-platformBottom;
 box(g,0,platformBottom,(ROOF_RAMP.start-6.8)/2,SHIP_HALF_WIDTH,platformHeight,(ROOF_RAMP.start+6.8)/2,frame);
 for(const side of [-1,1])box(g,side*(SHIP_HALF_WIDTH+ROOF_RAMP.halfWidth)/2,platformBottom,(ROOF_RAMP.start+ROOF_RAMP.end)/2,(SHIP_HALF_WIDTH-ROOF_RAMP.halfWidth)/2,platformHeight,(ROOF_RAMP.end-ROOF_RAMP.start)/2,frame);
 box(g,0,platformBottom,(ROOF_RAMP.end+SHIP_STERN)/2,SHIP_HALF_WIDTH,platformHeight,(SHIP_STERN-ROOF_RAMP.end)/2,frame);
 box(g,0,SHIP_ROOF_Y-.05,4,1.2,.26,12.5,frame);
 for(const pad of SECURITY_HANGAR_PADS){box(g,pad.x,SHIP_ROOF_Y,pad.z,1.7,.09,2.1,dark);for(const side of [-1,1])box(g,pad.x+side*1.65,SHIP_ROOF_Y,pad.z+1.9,.075,3.4,.075,frame);box(g,pad.x,SHIP_ROOF_Y+3.32,pad.z+1.1,1.7,.20,1.03,frame);}
 // Low tapered bow under the existing flight-deck glazing. Keep the
 // forward sightline, interior shell, side passages and stern ramp intact.
 loft(g,[octagon(0,2.85,-17.6,.95,.43),octagon(0,2.95,-15.1,3.4,.65),
  octagon(0,3.05,-12.0,SHIP_HALF_WIDTH,.88)],hull);
 for(const x of [-2.2,0,2.2])nozzle(g,x,2.95,x===0?-17.8:-15.75,.35,-.50,frame,light);
 // Twin swept side nacelles and panel seams, inspired by the supplied
 // sketch's elongated outline and paired fore/aft propulsion ports.
 for(const sign of [-1,1]){
  const x=sign*(SHIP_HALF_WIDTH+1.15);
  loft(g,[octagon(sign*(SHIP_HALF_WIDTH+.35),4.1,-11.2,.48,.65),
   octagon(x,4.1,-6.2,1.25,1.2),octagon(x,4.1,15.7,1.55,1.36),
   octagon(x,4.1,20.5,1.15,1.08)],frame);
  nozzle(g,x,4.1,20.75,1.0,1.25,hull,[.98,.28,.12]);
  nozzle(g,sign*(SHIP_HALF_WIDTH+.40),4.1,-11.38,.44,-.65,frame,light);
  for(const z of [-5,1,7,13])box(g,sign*(SHIP_HALF_WIDTH+2.45),4.0,z,.07,.18,1.05,light);
  // Separate hull armour plates; do not cover windows or roof turrets.
  for(const z of [-7,1,9,16])box(g,sign*(SHIP_HALF_WIDTH-.65),SHIP_ROOF_Y-.05,z,.52,.18,2.3,hull);
 }
 // Main engine block with recessed glowing circular exhausts.
 for(const x of [-2.15,0,2.15]){
  loft(g,[octagon(x,6.8,18.1,.66,.64),octagon(x,6.8,20.25,.88,.83)],dark);
  nozzle(g,x,6.8,22.05,.92,1.8,frame,[.98,.31,.15]);
 }
 // Hatch frame and interior passage (closed/open geometry variants).
 const w=EXIT_RAMP.halfWidth;
 for(const side of [-1,1]){box(g,side*(SHIP_HALF_WIDTH+w)/2,2.0,SHIP_STERN,(SHIP_HALF_WIDTH-w)/2,HATCH_HEIGHT,.15,hull);box(g,side*(w+.09),2.05,SHIP_STERN,.09,HATCH_HEIGHT,.17,frame);}
 box(g,0,2+HATCH_HEIGHT,SHIP_STERN,SHIP_HALF_WIDTH,ROOF_HULL_Y-HATCH_HEIGHT,.15,hull);
 box(g,0,2+HATCH_HEIGHT,SHIP_STERN,w,.18,.17,frame);
 // Illuminated exterior airlock control, just right of the rear hatch.
 // Remains available whether the hatch is closed or the boarding ramp is open.
 box(g,w+.42,2.89,SHIP_STERN+.18,.30,.58,.17,frame);
 box(g,w+.42,3.03,SHIP_STERN+.28,.22,.28,.06,yellow);
 box(g,w+.42,3.18,SHIP_STERN+.34,.12,.11,.055,light);
 if(!open){
  box(g,0,2.0,SHIP_STERN,w,HATCH_HEIGHT,.20,dark);
  box(g,0,3.0,SHIP_STERN+.22,.34,.15,.045,yellow);
 }else{
  box(g,0,2.0,SHIP_STERN,w,.16,.25,frame);
  // Docking ramp slopes down to ground approximately at +17 metres.
  tri(g,[-w,2.02,EXIT_RAMP.start],[w,2.02,EXIT_RAMP.start],[w,2+rampEndY+.02,EXIT_RAMP.end],ramp);
  tri(g,[-w,2.02,EXIT_RAMP.start],[w,2+rampEndY+.02,EXIT_RAMP.end],[-w,2+rampEndY+.02,EXIT_RAMP.end],ramp);
  if(rampEndY===0){for(const side of [-1,1])box(g,side*(w-.06),2, (EXIT_RAMP.start+EXIT_RAMP.end)/2,.05,.68,(EXIT_RAMP.end-EXIT_RAMP.start)/2,frame);box(g,0,2,EXIT_RAMP.end-.05,w,.68,.05,frame);}
  for(const x of [-w+.08,w-.08])quad(g,[x-.04,2.05,EXIT_RAMP.start],[x+.04,2.05,EXIT_RAMP.start],[x+.04,2+rampEndY+.05,EXIT_RAMP.end],[x-.04,2+rampEndY+.05,EXIT_RAMP.end],yellow);
 }
 return g;
}

/** A front flight-deck glazing insert, with two visible seated crew silhouettes.
 * Exterior hull uses opaque vertex colors, so the crew's upper bodies live
 * immediately behind the highlighted glazing surface, not behind the opaque
 * nose bulkhead. They remain visible from outside in all flight modes.
 */
export function spacecraftCockpitCrewWindowGeometry({standIns=true}={}){
 const g=builder(),glass=[.045,.21,.31],frame=[.32,.62,.67],
  uniform1=[.20,.46,.61],uniform2=[.35,.43,.54],skin=[.79,.57,.40],dark=[.10,.16,.21],
  light=[.38,.83,.86];
 // Actual facade on the existing forward canopy; frame outlines the window.
 box(g,0,4.37,-14.17,3.7,.99,.06,glass);
 for(const x of [-1.86,0,1.86])box(g,x,4.37,-14.24,.055,1.03,.035,frame);
 for(const y of [4.37,5.36])box(g,0,y,-14.24,3.83,.045,.035,frame);
 if(standIns)for(const [x,uniform] of [[-1.0,uniform1],[1.0,uniform2]]){
  // Distinct seated figures with neck, face and uniform above the consoles.
  box(g,x,4.39,-14.30,.77,.37,.035,uniform);
  box(g,x,4.63,-14.33,.17,.15,.043,skin);
  box(g,x,4.79,-14.36,.30,.30,.048,skin);
  box(g,x,4.99,-14.39,.31,.105,.04,dark);
  box(g,x-.085,4.81,-14.415,.025,.02,.02,dark);
  box(g,x+.085,4.81,-14.415,.025,.02,.02,dark);
  box(g,x,4.37,-14.37,.24,.035,.035,light);
 }
 for(let i=1;i<g.positions.length;i+=3)g.positions[i]+=UPPER_Y-3.2;
 return g;
}
