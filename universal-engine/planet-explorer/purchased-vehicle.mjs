import {driveSpec} from "./buggy-spec.mjs?v=20261220-speed-upgrade";
import {vehiclePoint} from "./buggy-drive.mjs?v=20261219-uc-market";
export const PURCHASED_TYPES=Object.freeze(["buggy","excavator"]);
export const EXCAVATOR_SPEC=Object.freeze({name:"車輪式シャベルカー＋ダンプ",displacement:1200,torque:180,ratio:16,mass:1500,wheelRadius:.35,wheelbase:1.45,halfWidth:.84,halfLength:2.65,maxSpeed:5,idleRPM:800,maxRPM:3000,maxSteer:.48,suspensionTravel:.15});
export const purchasedSpec=kind=>kind==="excavator"?{...EXCAVATOR_SPEC}:driveSpec();
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const DEFAULT_ARM=Object.freeze({slew:0,boom:22,stick:-45,bucket:-20,dump:0});
export function restoreArm(raw){
 return Object.fromEntries(Object.entries({slew:[-180,180],boom:[0,36],stick:[-95,-15],bucket:[-80,45],dump:[0,48]}).map(([k,[lo,hi]])=>[k,Number.isFinite(raw?.[k])?clamp(raw[k],lo,hi):DEFAULT_ARM[k]]));
}
// Geometry in vehicle-local metres, front points to -Z. All links share pivots.
export function purchasedVehicleVisual(v,p){
 const id=v.id,parts=[],steel=[.23,.30,.33],dark=[.10,.13,.15],yellow=[.95,.65,.12],glass=[.18,.42,.51],silver=[.64,.70,.72];
 let n=0;
 const emit=(x,y,z,details,yaw=0,steer=0,wheelAngle=0)=>{
  const [a,b]=vehiclePoint(p,x,z);
  parts.push({id:id+"-"+n++,shape:"cube",x:a,y:(p.y??0)+y,z:b,yaw:-p.yaw+yaw,steer,wheelAngle,details});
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
 // A compact rotating upper structure and a two-axle wheeled chassis.
 const a=restoreArm(v.arm),rad=Math.PI/180,theta=a.slew*rad,cy=Math.cos(theta),sy=Math.sin(theta);
 const swivel=(x,z)=>[cy*x+sy*z,-sy*x+cy*z-.80];
 const upper=(x,y,z,list)=>{const [u,w]=swivel(x,z);emit(u,y,w,list,theta);};
 for(const x of [-.66,.66])for(const z of [-1.48,-.08])wheel(x,z,.35,z<-.8?-(p.steer??0):0);
 box(0,.49,-.80,1.55,.28,1.85,steel);
 upper(0,.72,0,[{shape:"cylinder",x:0,y:0,z:0,w:1.24,h:.22,d:1.24,color:steel,center:true}]);
 upper(.22,1.05,.12,[cube(0,0,0,1.12,.57,1.37,yellow)]);
 upper(.38,1.57,-.06,[cube(0,0,0,.63,.78,.86,glass),cube(0,.42,0,.72,.09,.95,yellow),cube(-.30,0,0,.07,.79,.86,steel),cube(.30,0,0,.07,.79,.86,steel)]);
 // Folded configuration fits under the hatch. Three separate hydraulic links.
 const pivot=[-.35,1.12,-.35],b=a.boom*rad,s=b+a.stick*rad;
 const end=(q,length,angle)=>[q[0],q[1]+Math.sin(angle)*length,q[2]-Math.cos(angle)*length];
 const elbow=end(pivot,.75,b),wrist=end(elbow,.60,s);
 const link=(q,r,width,color)=>{const dy=r[1]-q[1],dz=r[2]-q[2],len=Math.hypot(dy,dz);upper(q[0],(q[1]+r[1])/2,(q[2]+r[2])/2,[cube(0,0,0,width,width,len,color,Math.atan2(-dy,dz))]);};
 link(pivot,elbow,.20,yellow);link(elbow,wrist,.15,yellow);
 const cylinderA=[pivot[0]+.12,pivot[1]-.16,pivot[2]+.20],cylinderB=[cylinderA[0],elbow[1],elbow[2]];link(cylinderA,cylinderB,.075,silver);
 upper(wrist[0],Math.max(.16,wrist[1]),wrist[2],[cube(0,0,0,.6,.13,.36,steel,a.bucket*rad),cube(0,.10,-.14,.60,.22,.09,steel,a.bucket*rad),...[-.23,0,.23].map(x=>cube(x,-.04,-.23,.10,.07,.14,silver,a.bucket*rad))]);
 // Drawbar and raised U-section dump bed, joined at rear hinge.
 const angle=p.trailerAngle??0,c=Math.cos(angle),sn=Math.sin(angle),hitch=.16;
 const toTrailer=(x,z)=>[c*x+sn*(z-hitch),hitch-sn*x+c*(z-hitch)];
 const tr=(x,y,z,parts)=>{const [a,b]=toTrailer(x,z);emit(a,y,b,parts,angle);};
 tr(0,.35,.40,[cube(0,0,0,.12,.10,.68,steel)]);tr(0,.46,1.28,[cube(0,0,0,1.36,.17,1.70,steel)]);
 for(const x of [-.62,.62])for(const z of [1.07,1.72]){const [a,b]=toTrailer(x,z);wheel(a,b,.30,0,angle);}
 const d=a.dump*rad,bed=(x,y,z)=>cube(x,y*Math.cos(d)-z*Math.sin(d),z*Math.cos(d)+y*Math.sin(d),1,.1,1,yellow,d);
 const plate=(x,y,z,w,h,l,color)=>({...bed(x,y,z),w,h,d:l,color});
 tr(0,.63,2.08,[plate(0,0,-.78,1.38,.12,1.58,yellow),...[-.65,.65].map(x=>plate(x,.27,-.78,.09,.50,1.60,yellow)),plate(0,.27,-1.52,1.30,.50,.10,yellow),plate(0,.15,-.03,1.30,.28,.10,yellow)]);
 return parts;
}
