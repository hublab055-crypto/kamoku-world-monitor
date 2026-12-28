import {mesh,box} from "./shipyard-geometry.mjs?v=20261226-city";
import {HABITAT_RADIUS as R,HABITAT_CENTER as C,HABITAT_ENTRY as ENTRY,curveHabitatGeometry} from "./rotating-habitat.mjs?v=20261227-sphere";
import {SHAFT_VOID_HALF} from "./station-water-core.mjs?v=20261228-water-core";
const TAU=2*Math.PI;
function tri(g,a,b,c,color){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
 if(l<1e-8)return;
 const k=g.positions.length/3;g.positions.push(...a,...b,...c);g.normals.push(...n.map(v=>v/l),...n.map(v=>v/l),...n.map(v=>v/l));g.colors.push(...color,...color,...color);g.indices.push(k,k+1,k+2);
}
function quad(g,a,b,c,d,col){tri(g,a,b,c,col);tri(g,a,c,d,col);}
const polar=(a,b,r)=>[C[0]+r*Math.sin(b)*Math.sin(a),C[1]-r*Math.sin(b)*Math.cos(a),C[2]+r*Math.cos(b)];
const circle=(a,r,z)=>[C[0]+Math.sin(a)*r,C[1]-Math.cos(a)*r,z];
function tube(g,r,z0,z1,color,inner=0){
 for(let i=0;i<48;i++){const a=i*TAU/48,b=(i+1)*TAU/48;
  quad(g,circle(a,r,z0),circle(b,r,z0),circle(b,r,z1),circle(a,r,z1),color);
  if(inner>0)for(const z of [z0,z1])quad(g,circle(a,inner,z),circle(b,inner,z),circle(b,r,z),circle(a,r,z),color);
 }
}
/** Two polar openings remain clear for fixed shaft/optics. No rotating volume crosses the dock. */
export function rotatingShellGeometry(){
 const g=mesh(),n=96,m=44,cap=.145;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n,p=cap+(Math.PI-cap*2)*j/m,q=cap+(Math.PI-cap*2)*(j+1)/m;
  const col=j===21||j===22?(i%4===0?[.14,.7,.91]:[.30,.40,.49]):(i+j)%9===0?[.29,.40,.51]:[.52+(i%3)*.04,.60+(j%3)*.025,.67+(i%2)*.025];
  quad(g,polar(a,p,R+20),polar(b,p,R+20),polar(b,q,R+20),polar(a,q,R+20),col);
 }
 for(const sign of [-1,1]){
  const z=C[2]+sign*(R+20)*Math.cos(cap);
  tube(g,155,z-13,z+13,[.36,.47,.55],122);
 }
 return g;
}
export function fixedHabitatShaftGeometry(){
 const g=mesh(),metal=[.48,.59,.68],dark=[.24,.34,.44],glow=[.30,.78,.96];
 tube(g,13,C[2]-R-50,C[2]-SHAFT_VOID_HALF,metal,10);
 tube(g,13,C[2]+SHAFT_VOID_HALF,-174,metal,10);
 for(const z of [-175,C[2]+R-25,C[2]-R+25]){tube(g,32,z-20,z+20,dark,13);tube(g,34,z-3,z+3,glow,30);}
 // Annular radiation-filtering optical collectors around the sunward pole.
 const z=C[2]-R-24;
 for(let i=0;i<48;i++){const a=i*TAU/48,b=(i+1)*TAU/48;
  quad(g,circle(a,36,z),circle(b,36,z),circle(b,139,z+28),circle(a,139,z+28),i%4===0?metal:[.83,.75,.38]);
 }
 // Fixed axis is separate from a rotating transfer collar and radial elevator.
 return g;
}
export function rotatingHabitatLandscape(){
 const g=mesh(),n=120,m=46,cap=.145;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n,p=cap+(Math.PI-2*cap)*j/m,q=cap+(Math.PI-2*cap)*(j+1)/m;
  const f=Math.abs((p+q)/2-Math.PI/2),col=f<.44?((i+3*j)%17===0?[.13,.36,.51]:[.25+(i%4)*.025,.39+(j%3)*.04,.23]):[.31,.36,.36];
  // A separate inset landscape skin avoids gaps from exterior panel seams.
  quad(g,polar(b,p,R+5),polar(a,p,R+5),polar(a,q,R+5),polar(b,q,R+5),col);
 }
 return g;
}
export function habitatDistrictScenery(){
 const g=mesh(),road=[.24,.29,.32],green=[.23,.48,.30],facades=[[.74,.70,.61],[.46,.57,.65],[.64,.53,.42],[.79,.76,.69],[.51,.62,.62]],roof=[.25,.29,.32];
 // Walkable city is the original 474 m strip; the other city districts are
 // landscape LODs and never pretend to be interactive doorways.
 for(let i=0;i<52;i++){
  const z=ENTRY-(i+.5)*TAU*R/52;
  for(const side of [-1,1]){
   const lane=side*110;
   box(g,lane,11.85,z,8,.25,TAU*R/104-.2,road);
   for(let j=0;j<3;j++){
    const x=side*(82+j*51),h=9+((i*17+j*13+(side>0?7:0))%34),col=facades[(i+j)%facades.length];
    if((i+3*j)%7===0){
     box(g,x,9,z,17,3,23,green);
     for(let k=-1;k<=1;k++){box(g,x+k*8,12,z,.7,5,.7,[.37,.27,.18]);box(g,x+k*8,16,z,3.3,5,3.5,green);}
    }else{
     box(g,x,7,z,17,h+5,20,col);
     box(g,x,12+h,z,17.5,1.3,20.5,roof);
     for(const dz of [-1,1])box(g,x,16,z+dz*20.05,13,2,.1,[.29,.54,.67]);
    }
   }
   // Additional opposite-side central neighborhoods beyond the active district.
   if(i>=4){
    const x=side*33,h=10+(i*7%30);
    box(g,x,8,z,20,h,31,facades[(i+2)%facades.length]);
    box(g,x,8+h,z,20.5,1,31.5,roof);
   }
  }
 }
 return curveHabitatGeometry(g);
}
export function rotatingTransferGeometry(){
 const g=mesh(),steel=[.48,.58,.64],blue=[.19,.57,.76];
 // Rotate with the equatorial ground. The fixed axle travels through its collar.
 tube(g,25,C[2]-18,C[2]+18,steel,15);
 for(const side of [-1,1]){
  box(g,0,Math.min(C[1]+side*27,C[1]+side*(R-12)),C[2],5,R-39,5,steel);
  box(g,0,Math.min(C[1]+side*27,C[1]+side*(R-12)),C[2],2,R-39,6,blue);
 }
 return g;
}
