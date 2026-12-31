import {MECH_SPEC,mechVisual} from "./crew-mech.mjs?v=20261230-mech-navigation";
import {armLinkPoints,bucketDetailPoint,cargoMass,BUCKET_LIMIT_KG,BED_LIMIT_KG} from "./excavator-work.mjs";
import {driveSpec,vehiclePerformanceLimits} from "./buggy-spec.mjs?v=20261220-free-bike";
import {vehiclePoint} from "./buggy-drive.mjs?v=20261231-bridge-decisions";
export const PURCHASED_TYPES=Object.freeze(["buggy","excavator","motorcycle","mech"]);
export const EXCAVATOR_SPEC=Object.freeze({name:"車輪式シャベルカー＋ダンプ",displacement:1200,torque:180,ratio:16,mass:1500,wheelRadius:.35,wheelbase:1.45,halfWidth:.84,halfLength:2.65,maxSpeed:5,idleRPM:800,maxRPM:3000,maxSteer:.48,suspensionTravel:.15});
const bikeBase={name:"探査バイク",displacement:350,torque:24,ratio:8,mass:155,wheelRadius:.32,wheelbase:1.44,halfWidth:.44,halfLength:1.10,idleRPM:900,maxRPM:8000,maxSteer:.62,suspensionTravel:.18,eyeHeight:1.55,twoWheeler:true};
export const MOTORCYCLE_SPEC=Object.freeze({...bikeBase,...vehiclePerformanceLimits(bikeBase)});
export const purchasedSpec=kind=>kind==="mech"?{...MECH_SPEC}:kind==="excavator"?{...EXCAVATOR_SPEC}:kind==="motorcycle"?{...MOTORCYCLE_SPEC}:driveSpec();
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const DEFAULT_ARM=Object.freeze({slew:0,boom:22,stick:-45,bucket:-20,dump:0});
export function restoreArm(raw){
 return Object.fromEntries(Object.entries({slew:[-180,180],boom:[0,36],stick:[-95,-15],bucket:[-80,45],dump:[0,48]}).map(([k,[lo,hi]])=>[k,Number.isFinite(raw?.[k])?clamp(raw[k],lo,hi):DEFAULT_ARM[k]]));
}
// Geometry in vehicle-local metres, front points to -Z. All links share pivots.
export function purchasedVehicleVisual(v,p){
 if(v.kind==="mech")return mechVisual(v,p);
 const id=v.id,parts=[],steel=[.23,.30,.33],dark=[.10,.13,.15],yellow=[.95,.65,.12],glass=[.18,.42,.51],silver=[.64,.70,.72];
 let n=0,assembly=null;
 const emit=(x,y,z,details,yaw=0,steer=0,wheelAngle=0)=>{
  const [a,b]=vehiclePoint(p,x,z);
  const index=n++;if(assembly&&v.service?.removed===assembly)return;
  parts.push({id:id+"-"+index,shape:"cube",x:a,y:(p.y??0)+y,z:b,yaw:-p.yaw+yaw,steer,wheelAngle,details});
 };
 const cube=(x,y,z,w,h,d,color,rx=0)=>({shape:"cube",x,y,z,w,h,d,color,rx,center:true});
 const box=(x,y,z,w,h,d,color)=>emit(x,y,z,[cube(0,0,0,w,h,d,color)]);
 const wheel=(x,z,r,steer=0,yaw=0)=>emit(x,r,z,[
 {shape:"cylinder",x:0,y:0,z:0,w:r*2,h:.22,d:r*2,color:dark,axis:"x",center:true},
 {shape:"cylinder",x:0,y:0,z:0,w:r*1.15,h:.24,d:r*1.15,color:silver,axis:"x",center:true}
 ],yaw,steer,p.wheelAngle??0);
 if(v.kind==="buggy"){
  for(const x of [-.62,.62])for(const z of [-.76,.76])wheel(x,z,.32,z<0?-(p.steer??0):0);
  box(0,.44,0,1.12,.15,1.86,steel);box(0,.69,.42,.63,.42,.55,silver);box(0,.67,-.19,.63,.25,.45,dark);box(0,.93,.04,.64,.49,.11,dark);
  box(0,.65,-.71,.87,.24,.40,yellow);for(const x of [-.42,.42])box(x,.62,.75,.18,.17,.36,yellow);
  emit(0,1.05,-.55,[cube(0,0,0,.62,.07,.08,dark),cube(0,-.12,0,.07,.25,.07,silver)]);return parts;
 }
 if(v.kind==="motorcycle"){
  // All geometry remains in local metres; the roll/pitch is shared by the
  // frame, wheels and rider. Front wheel/fork steer around their own pivots.
  const bank=p.bank??0,pitch=p.pitch??0,cb=Math.cos(bank),sb=Math.sin(bank),cp=Math.cos(pitch),sp=Math.sin(pitch),blue=[.13,.56,.70];
  const part=(role,x,y,z,details,steer=0,wheelAngle=0)=>{
   if(v.service?.removed===role)return;
   const u=x*cb+y*sb,h=-x*sb+y*cb,w=z*cp+h*sp;
   const [a,b]=vehiclePoint(p,u,w);
   parts.push({id:id+"-"+role,role,shape:"cube",x:a,y:(p.y??0)+h*cp-z*sp,z:b,yaw:-p.yaw,pitch,bank,steer,wheelAngle,details});
  };
  const cyl=(x,y,z,r,h,color,axis="y")=>({shape:"cylinder",x,y,z,w:r*2,h,d:r*2,color,axis,center:true});
  const turn=-(p.steer??0);
  for(const [role,z,steer] of [["frontWheel",-.72,turn],["rearWheel",.72,0]]){
   const spokes=Array.from({length:8},(_,i)=>cube(0,0,0,.065,.43,.035,silver,i*Math.PI/8));
   part(role,0,.32,z,[cyl(0,0,0,.32,.14,dark,"x"),cyl(0,0,0,.225,.152,steel,"x"),...spokes,cyl(0,0,0,.075,.19,silver,"x"),cyl(.08,0,0,.135,.025,silver,"x")],steer,p.wheelAngle??0);
  }
  part("frame",0,0,0,[
   cube(0,.49,.06,.13,.12,1.05,steel),cube(0,.62,-.13,.12,.11,.80,steel,-.48),
   cube(0,.54,.37,.12,.10,.58,steel,.40),cube(0,.52,.02,.30,.32,.35,silver),
   ...Array.from({length:5},(_,i)=>cube(0,.54+i*.034,-.06,.36,.014,.25,steel)),
   cube(0,.80,-.20,.36,.28,.49,blue,-.12),cube(0,.97,-.22,.12,.035,.13,silver),
   cube(0,.83,.26,.30,.11,.53,dark),cube(0,.725,.62,.29,.09,.47,blue,.16),
   cube(0,.77,.83,.18,.065,.065,[.85,.12,.09]),cube(0,.70,.88,.13,.065,.06,silver),
   ...[-.19,.19].map(x=>cube(x,.40,.38,.07,.08,.68,steel,.24)),
   cube(-.20,.49,.40,.045,.075,.58,dark,.24),cyl(-.205,.32,.72,.115,.04,silver,"x"),
   cube(.21,.63,.42,.11,.12,.54,silver,.16),cube(0,.44,.21,.69,.055,.07,steel)
  ]);
  part("fork",0,.32,-.72,[
   ...[-.13,.13].flatMap(x=>[cube(x,.27,.08,.065,.55,.07,silver,-.29),cube(x,.12,.035,.085,.24,.09,dark,-.29)]),
   cube(0,.37,.02,.27,.07,.50,blue),cube(0,.56,.16,.20,.12,.10,steel),
   cube(0,.70,.20,.075,.28,.075,silver,-.30),cube(0,.83,.24,.84,.075,.075,dark),
   ...[-.36,.36].map(x=>cube(x,.83,.24,.12,.095,.095,dark)),
   cube(0,.66,-.01,.23,.19,.18,blue),cube(0,.66,-.112,.17,.12,.03,[.95,.94,.76])
  ],turn);
  return parts;
 }
 // A compact rotating upper structure and a two-axle wheeled chassis.
 const a=restoreArm(v.arm),rad=Math.PI/180,theta=a.slew*rad,cy=Math.cos(theta),sy=Math.sin(theta);
 const swivel=(x,z)=>[cy*x+sy*z,-sy*x+cy*z-.80];
 const upper=(x,y,z,list)=>{const [u,w]=swivel(x,z);emit(u,y,w,list,theta);};
 assembly="wheels";
 for(const x of [-.66,.66])for(const z of [-1.48,-.08])wheel(x,z,.35,z<-.8?-(p.steer??0):0);
 assembly=null;
 box(0,.49,-.80,1.55,.28,1.85,steel);
 upper(0,.72,0,[{shape:"cylinder",x:0,y:0,z:0,w:1.24,h:.22,d:1.24,color:steel,center:true}]);
 upper(.22,1.05,.12,[cube(0,0,0,1.12,.57,1.37,yellow)]);
 upper(.38,1.57,-.06,[cube(0,0,0,.63,.78,.86,glass),cube(0,.42,0,.72,.09,.95,yellow),cube(-.30,0,0,.07,.79,.86,steel),cube(.30,0,0,.07,.79,.86,steel)]);
 // Folded configuration fits under the hatch. Three separate hydraulic links.
 const {pivot,elbow,wrist}=armLinkPoints(a);
 const link=(q,r,width,color)=>{const dy=r[1]-q[1],dz=r[2]-q[2],len=Math.hypot(dy,dz);upper(q[0],(q[1]+r[1])/2,(q[2]+r[2])/2,[cube(0,0,0,width,width,len,color,Math.atan2(-dy,dz))]);};
 link(pivot,elbow,.20,yellow);link(elbow,wrist,.15,yellow);
 const cylinderA=[pivot[0]+.12,pivot[1]-.16,pivot[2]+.20],cylinderB=[cylinderA[0],elbow[1],elbow[2]];link(cylinderA,cylinderB,.075,silver);
 assembly="bucket";
 const ore=v.excavationCargo,rockColor=bag=>bag?.ironOre?[.48,.29,.20]:[.48,.49,.47];
 const bucketPiece=(x,y,z,w,h,l,color)=>cube(...bucketDetailPoint(a,x,y,z),w,h,l,color,a.bucket*rad);
 const bucketLoad=cargoMass(ore?.bucket)/BUCKET_LIMIT_KG;
 upper(wrist[0],Math.max(.16,wrist[1]),wrist[2],[bucketPiece(0,0,0,.6,.13,.36,steel),bucketPiece(0,.10,-.14,.60,.22,.09,steel),...[-.23,0,.23].map(x=>bucketPiece(x,-.04,-.23,.10,.07,.14,silver)),...(bucketLoad>0?[bucketPiece(0,.13,0,.42,.10+.13*bucketLoad,.24,rockColor(ore.bucket))]:[])]);
 assembly=null;
 // Drawbar and raised U-section dump bed, joined at rear hinge.
 const angle=p.trailerAngle??0,c=Math.cos(angle),sn=Math.sin(angle),hitch=.16;
 const toTrailer=(x,z)=>[c*x+sn*(z-hitch),hitch-sn*x+c*(z-hitch)];
 const tr=(x,y,z,parts)=>{const [a,b]=toTrailer(x,z);emit(a,y,b,parts,angle);};
 tr(0,.35,.40,[cube(0,0,0,.12,.10,.68,steel)]);tr(0,.46,1.28,[cube(0,0,0,1.36,.17,1.70,steel)]);
 assembly="trailerWheels";
 for(const x of [-.62,.62])for(const z of [1.07,1.72]){const [a,b]=toTrailer(x,z);wheel(a,b,.30,0,angle);}
 const d=a.dump*rad,bed=(x,y,z)=>cube(x,y*Math.cos(d)-z*Math.sin(d),z*Math.cos(d)+y*Math.sin(d),1,.1,1,yellow,d);
 const plate=(x,y,z,w,h,l,color)=>({...bed(x,y,z),w,h,d:l,color});
 assembly="bed";
 tr(0,.63,2.08,[plate(0,0,-.78,1.38,.12,1.58,yellow),...[-.65,.65].map(x=>plate(x,.27,-.78,.09,.50,1.60,yellow)),plate(0,.27,-1.52,1.30,.50,.10,yellow),plate(0,.15,-.03,1.30,.28,.10,yellow),...(cargoMass(ore?.bed)>0?[plate(0,.16,-.78,1.12,.12+.22*cargoMass(ore.bed)/BED_LIMIT_KG,1.27,rockColor(ore.bed))]:[])]);
 return parts;
}
