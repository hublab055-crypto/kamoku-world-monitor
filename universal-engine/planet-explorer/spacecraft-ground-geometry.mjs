import {SHIP_STERN,EXIT_RAMP,SHIP_ROOF_Y,HATCH_HEIGHT,UPPER_Y} from "./ship-hangar-layout.mjs?v=20270101-forward";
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

// Rounded trunk fairings leave the walkable roof, glazing and stern door clear.
function fairing(g,side,hull){
 const w=SHIP_HALF_WIDTH;
 const rings=[[-14.0,4.1,.12,6.7,2.35],[-13.6,5,2.45,6.7,3.6],
  [-12.8,6,3.65,6.8,4.3],[-11.6,7,4.24,6.85,4.85],
  [-9,8.4,4,6.9,4.95],[-5,w-.15,3,6.9,5],
  [2,w-.15,3.35,6.9,5],[10,w-.15,3.25,6.9,5],
  [17,w-.15,2.92,6.9,5],[21,w-.15,2.35,6.9,4.99],
  [23.5,w-.15,1.56,6.9,4.93],[24.7,w-.15,.75,6.9,4.7],
  [25,w-.15,.1,6.9,3.8]].map(([z,x,r,y,h])=>{
   const ring=Array.from({length:21},(_,i)=>{
    const t=i*Math.PI/20;
    return [side*(x+r*Math.sin(t)),y-h*Math.cos(t),z];
   });
   return side<0?ring.reverse():ring;
  });
 loft(g,rings,hull);
}
export const TIP_X=61,TIP_Z=16;
const TIP_Y=6.9;
const ports=[
 {axis:0,offset:1.58,r:.46},{axis:1,offset:1.92,r:.64},{axis:2,offset:3.06,r:.82}
];
function portCenter(side,axis,sign,legacy=false){
 const p=[side*(legacy?SHIP_HALF_WIDTH+12.4:TIP_X),TIP_Y,legacy?4:TIP_Z];
 p[axis]+=sign*ports[axis].offset;
 return p;
}
function wing(g,side,hull,frame,light,legacy){
 const tip=legacy?SHIP_HALF_WIDTH+12.4:TIP_X;
 const aft=legacy?4:TIP_Z;
 // Elliptical sections swept back to the lower half of the pod.
 const rings=(legacy?[[12,1,8.1,4.9,1.05],[15,1.8,6.8,4.92,.91],
  [19,3,4.7,5,.74],[tip,4,2.42,5.66,.52]]:[
  [9.9,5.7,18.3,6.75,5.04],[12,5.9,17.5,6.75,4.97],
  [15,6.2,16.6,6.6,4.56],[19,6.5,15,6.4,3.65],
  [24,7,13,6.1,2.75],[32,8,10.1,5.85,1.9],
  [42,10.4,7.8,5.75,1.35],[51,13,5.7,5.88,1],
  [57,14.85,3.95,6.17,.76],[tip,aft,2.42,6.55,.55]
 ]).map(([x,z,w,y,h])=>
   Array.from({length:24},(_,i)=>{
    const t=i*Math.PI/12;
    return [side*x,y+h*Math.cos(t),z+side*w*Math.sin(t)];
   }));
 loft(g,rings,hull);
 const pod=[[-2.9,.59],[-2.54,.8],[-1.8,.96],[0,1],[1.8,.96],[2.54,.8],[2.9,.59]];
 loft(g,pod.map(([z,s])=>Array.from({length:24},(_,i)=>{
  const t=i*Math.PI/12;
  return [side*tip+1.45*s*Math.cos(t),TIP_Y+1.78*s*Math.sin(t),aft+z];
 })),hull);
 for(const {axis,r} of ports)for(const sign of [-1,1]){
  const origin=portCenter(side,axis,sign,legacy),start=g.positions.length;
  nozzle(g,0,0,0,r,.64,frame,light);
  for(const data of [g.positions,g.normals])for(let i=start;i<data.length;i+=3){
   const [x,y,z]=data.slice(i,i+3);
   const p=axis===0?[sign*z,y,-sign*x]:axis===1?[x,sign*z,-sign*y]:[sign*x,y,sign*z];
   for(let j=0;j<3;j++)data[i+j]=p[j]+(data===g.positions?origin[j]:0);
  }
 }
}
// Local +Z is aft. Exhaust points opposite the commanded acceleration.
export function wingJets(v,input={}){
 if(!(v.fuel>0)||v.powerPlant?.available===false||v.isGrounded?.()||
    ["docked","landed","touchdown","preflight"].includes(v.status))return [];
 const jets=[],commands=[-input.strafe,-((v.volThrottle||0)+(input.lift||0)),v.inWarp?1:v.throttle];
 for(const {axis,r} of ports){
  const value=commands[axis];
  if(!Number.isFinite(value)||Math.abs(value)<.01)continue;
  const sign=Math.sign(value),amount=Math.min(1,Math.abs(value));
  for(const side of [-1,1]){
   const limit=axis===0&&side!==sign?2.9:axis===2?8:5;
   jets.push({origin:portCenter(side,axis,sign),axis,sign,radius:r*.64,
    length:(.45+(limit-.45)*amount)*(.96+.04*Math.sin((v.elapsedSeconds||0)*28))});
  }
 }
 return jets;
}

// Two armoured bays and a low centre shutter share the roof airlock flight interlock.
export {roofShieldClosed} from "./roof-protection.mjs";
export const roofLeaves=[...SECURITY_HANGAR_PADS.map(p=>[p.x,1.82]),[ROOF_RAMP.x,ROOF_RAMP.halfWidth+.35]]
 .flatMap(([x,half])=>[-1,1].map(side=>({x,side,pivot:x+side*half})));
export function roofShieldGeometry(leaf){
 const g=builder(),plate=[.44,.56,.63],edge=[.20,.32,.42];
 function cover(x,front,rear,half,height,rake){
  if(leaf&&leaf.x!==x)return;
  // Each leaf has a swept leading face and a recessed central seal.
  const profile=[[front,0],[front+rake,height],[rear-.38,height],[rear,0]];
  for(const side of [-1,1]){
   if(leaf&&leaf.side!==side)continue;
   const line=offset=>profile.map(([z,y])=>[x+side*offset,y,z]);
   const inner=line(.035),outer=line(half);
   for(let j=0;j<3;j++){
    const points=[inner[j],inner[j+1],outer[j+1],outer[j]];
    quad(g,...(side>0?points:points.reverse()),j===1?plate:edge);
   }
   quad(g,...(side>0?outer.reverse():outer),edge);
   // The sliding inner edge stays open above the stowed machine.
  }
  if(leaf?.side===1)return;
  const seam=profile.map(([z,y])=>[x-.035,y*.985,z]);
  for(let j=0;j<3;j++){
   const right=i=>[x+.035,seam[i][1],seam[i][2]];
   quad(g,seam[j],seam[j+1],right(j+1),right(j),edge);
  }
 }
 for(const p of SECURITY_HANGAR_PADS)cover(p.x,p.z-4.45,p.z+2.65,1.82,3.85,2.22);
 cover(ROOF_RAMP.x,ROOF_RAMP.start-.72,ROOF_RAMP.end+.52,ROOF_RAMP.halfWidth+.35,1.16,.68);
 return g;
}
function bowSkin(g,hull){
  // Curved lower nose meets the bridge sill at the same height as the interior.
  loft(g,[[-15.15,3.2,4.5],[-14.6,6.5,3.3],[-13.1,10.5,2.3],[-11.5,10.6,2]].map(([z,w,b])=>
   [[-w*.72,b,z],[w*.72,b,z],[w,b+1.25,z],[w,6.85,z],[-w,6.85,z],[-w,b+1.25,z]]),hull);
  // Sill follows the curved glass instead of projecting through the front seats.
  for(let i=-12;i<12;i++){
   const a=canopyPoint(i/12,0),b=canopyPoint((i+1)/12,0);
   quad(g,[a[0],6.84,a[2]],[b[0],6.84,b[2]],b,a,hull);
   quad(g,[a[0],6.84,a[2]],[b[0],6.84,b[2]],[b[0],6.84,-12.9],[a[0],6.84,-12.9],hull);
  }
}
export function bridgeSurround(){
 const g=builder(),hull=[.44,.56,.63];
 bowSkin(g,hull);
 for(const side of [-1,1])wing(g,side,hull,[.20,.32,.42],[.21,.86,.90],false);
 return g;
}
export function spacecraftGroundGeometry(open=false,gearDown=true,rampEndY=-2,legacy=false){
 const g=builder(),hull=[.44,.56,.63],dark=[.075,.12,.17],frame=[.20,.32,.42],
  light=[.21,.86,.90],yellow=[.98,.72,.23],glass=[.07,.29,.46],ramp=[.27,.35,.42];
 if(!legacy){
  // Flattened hexagonal heat shield with longitudinal wear strips.
  const sections=[[-15.1,3,4.3],[-14,7,3.1],[-11.7,11.7,1.55],[20,11.7,1.55],[24.45,10.5,1.8]];
  loft(g,sections.map(([z,w,b])=>[[-w*.8,b,z],[w*.8,b,z],[w,b+.42,z],[w*.8,b+.84,z],[-w*.8,b+.84,z],[-w,b+.42,z]]),dark);
  for(const x of [-7,7])box(g,x,1.47,4,.21,.1,15.6,frame);
  bowSkin(g,hull);
  for(const x of [-1.8,0,1.8])nozzle(g,x,5.9,-15.28,.35,-.50,frame,light);
  box(g,0,7.2,(SHIP_STERN-6.8)/2,SHIP_HALF_WIDTH+.12,3.7,(SHIP_STERN+6.8)/2,hull);
 }else{
  box(g,0,2+HATCH_HEIGHT,(SHIP_STERN-11.7)/2,SHIP_HALF_WIDTH+.12,ROOF_HULL_Y-HATCH_HEIGHT,(SHIP_STERN+11.7)/2,hull);
 }
 // Flight deck, tapered nose and broad engine block
 box(g,0,2.0,(SHIP_STERN-11.7)/2,SHIP_HALF_WIDTH+.12,.18,(SHIP_STERN+11.7)/2,hull);
 for(const side of [-1,1])box(g,side*(SHIP_HALF_WIDTH+.05),2.18,(SHIP_STERN-11.7)/2,.07,HATCH_HEIGHT-.18,(SHIP_STERN+11.7)/2,hull);
 box(g,0,2.18,-11.7,SHIP_HALF_WIDTH+.12,HATCH_HEIGHT-.18,.14,hull);
 if(legacy)box(g,0,5.5+UPPER_Y-3.2,-9.9,2.85,2.6,3.6,hull);
 for(let side of [-1,1]){
  if(legacy)box(g,side*2.7,7.4+UPPER_Y-3.2,-9.6,.31,1.10,2.9,glass);
  box(g,side*2.2,2.6,-13.4,.32,1.2,.22,frame);
  box(g,side*(SHIP_HALF_WIDTH+.12),3.6,4,.14,1.2,13.5,frame);
  if(legacy)fairing(g,side,hull);
  wing(g,side,hull,frame,light,legacy);
  if(gearDown)for(const z of [-9.0,16.0]){
   const x=side*(SHIP_HALF_WIDTH-2.25);
   box(g,x,0,z,1.62,.29,1.55,dark);
   box(g,x,.29,z,1.38,.21,1.29,frame);
   for(const end of [-1,1]){
    box(g,x,.49,z+end*.63,.47,.98,.35,hull);
    box(g,x,1.13,z+end*.63,.64,1.01,.49,frame);
    box(g,x,1.19,z+end*.63,.66,.095,.51,yellow);
   }
  }
  box(g,side*2.4,3.9,-11.1,.20,.20,1.55,light);
 }
 if(legacy)box(g,0,7.2+UPPER_Y-3.2,-13.5,4.3,1.7,.6,hull);
 if(legacy)box(g,0,8.37+UPPER_Y-3.2,-10.9,4.0,.24,3.0,glass);
 // Raised defense platform, a separate tier with open access-ramp slot.
 const platformBottom=ROOF_HULL_Y+2,platformHeight=SHIP_ROOF_Y-platformBottom;
 box(g,0,platformBottom,(ROOF_RAMP.start-6.8)/2,SHIP_HALF_WIDTH,platformHeight,(ROOF_RAMP.start+6.8)/2,frame);
 for(const side of [-1,1])box(g,side*(SHIP_HALF_WIDTH+ROOF_RAMP.halfWidth)/2,platformBottom,(ROOF_RAMP.start+ROOF_RAMP.end)/2,(SHIP_HALF_WIDTH-ROOF_RAMP.halfWidth)/2,platformHeight,(ROOF_RAMP.end-ROOF_RAMP.start)/2,frame);
 box(g,0,platformBottom,(ROOF_RAMP.end+SHIP_STERN)/2,SHIP_HALF_WIDTH,platformHeight,(SHIP_STERN-ROOF_RAMP.end)/2,frame);
 box(g,0,SHIP_ROOF_Y-.05,legacy?4:4.9,1.2,.26,legacy?12.5:11.6,frame);
 for(const pad of SECURITY_HANGAR_PADS){box(g,pad.x,SHIP_ROOF_Y,pad.z,1.7,.09,2.1,dark);for(const side of [-1,1])box(g,pad.x+side*1.65,SHIP_ROOF_Y,pad.z+1.9,.075,3.4,.075,frame);if(legacy)box(g,pad.x,SHIP_ROOF_Y+3.32,pad.z+1.1,1.7,.20,1.03,frame);}
 // Low tapered bow under the existing flight-deck glazing. Keep the
 // forward sightline, interior shell, side passages and stern ramp intact.
 if(legacy){
 const bow=[[-17.6,.96,2.95,.61],[-17.35,1.67,3.03,.88],[-16.8,2.23,3.25,1.17],
  [-15.9,2.62,3.7,1.66],[-15.1,3.42,4,2.02],[-14.1,5.5,4.22,2.34],
  [-13.25,8.45,4.23,2.37],[-11.5,10.6,4.23,2.37]];
 loft(g,bow.map(([z,w,y,h])=>Array.from({length:32},(_,i)=>{
  const t=i*Math.PI/16;
  return [w*Math.cos(t),y+h*Math.sin(t),z];
 })),hull);
 // Rounded brow above the crew window.
 loft(g,[[-14.16,4.14,.24],[-13.86,5.4,1.03],[-12.8,7,1.58],[-11.5,9,1.82]]
  .map(([z,w,h])=>Array.from({length:25},(_,i)=>{
   const t=i*Math.PI/24;
   return [w*Math.cos(t),7.85+h*2*Math.sin(t),z];
  })),hull);
 for(const x of [-1.8,0,1.8])nozzle(g,x,2.95,x===0?-17.8:-17.08,.35,-.50,frame,light);
 }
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

function canopyPoint(u,t){
  const angle=t*Math.PI/2;
  return [10.5*u,7.66+4.24*Math.sin(angle),-6.8-(8.34-2.04*u*u)*Math.cos(angle)];
 }
// Both views use exterior coordinates. The cabin origin is two metres higher.
export function spacecraftCockpitCrewWindowGeometry({frame=false}={}){
 const g=builder(),rail=[.17,.22,.27],glass=[.29,.58,.72];
 const point=canopyPoint;
 for(let j=0;j<18;j++){
  const a=j/18,b=(j+1)/18;
  if(!frame||j===0)for(let i=-12;i<12;i++){
   const u=i/12,v=(i+1)/12;
   if(!frame)quad(g,point(u,a),point(v,a),point(v,b),point(u,b),glass);
   else for(const t of [0,.985])quad(g,point(u,t),point(v,t),point(v,t+.015),point(u,t+.015),rail);
  }
  for(const u of [-1,-.4,.4,1])if(frame)
   quad(g,point(u-.009,a),point(u+.009,a),point(u+.009,b),point(u-.009,b),rail);
  for(const u of [-1,1]){
   const p=point(u,a),q=point(u,b);
   if(!frame)quad(g,p,q,[q[0],7.66,q[2]],[p[0],7.66,p[2]],glass);
  }
 }
 return g;
}
