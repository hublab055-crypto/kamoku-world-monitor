import {box} from "./shipyard-geometry.mjs?v=20261225-large-ship";
import {HABITAT_CENTER as C} from "./rotating-habitat.mjs?v=20261228-terraces";
import {WATER_RADIUS,FISH_PENS,INNER_TRANSFER_RADIUS,SHAFT_VOID_HALF} from "./station-water-core.mjs?v=20261228-water-core";
import {RING_IDS,ringOffset} from "./station-rings.mjs?v=20261228-water-core";
const TAU=Math.PI*2,mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
function tri(g,a,b,c,col){const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-8)return;const k=g.positions.length/3;g.positions.push(...a,...b,...c);g.normals.push(...n.map(v=>v/l),...n.map(v=>v/l),...n.map(v=>v/l));g.colors.push(...col,...col,...col);g.indices.push(k,k+1,k+2);}
const quad=(g,a,b,c,d,col)=>{tri(g,a,b,c,col);tri(g,a,c,d,col);};
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const spherePoint=(r,a,b)=>[r*Math.sin(b)*Math.cos(a),r*Math.sin(b)*Math.sin(a),r*Math.cos(b)];
export function waterCoreGeometry(){
 const g=mesh(),r=WATER_RADIUS,n=64,m=32;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=TAU*i/n,b=TAU*(i+1)/n,p=Math.PI*j/m,q=Math.PI*(j+1)/m,c=[.10+.025*((i+j)%3),.44+.05*(j%3),.76+.04*(i%3)];
 quad(g,add(C,spherePoint(r,a,p)),add(C,spherePoint(r,b,p)),add(C,spherePoint(r,b,q)),add(C,spherePoint(r,a,q)),c);}
 return g;
}
// Torus-shaped ribs support a sealed transparent spherical pressure vessel.
function torus(g,center,r,t,axis,color,n=64,m=8){
 const place=(a,b)=>{const v=[(r+t*Math.cos(b))*Math.cos(a),(r+t*Math.cos(b))*Math.sin(a),t*Math.sin(b)];const p=axis===0?[v[2],v[0],v[1]]:axis===1?[v[0],v[2],v[1]]:v;return add(center,p);};
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=TAU*i/n,b=TAU*(i+1)/n,c=TAU*j/m,d=TAU*(j+1)/m;quad(g,place(a,c),place(b,c),place(b,d),place(a,d),color);}
}
export function waterCoreCageGeometry(){
 const g=mesh();for(let axis=0;axis<3;axis++)torus(g,C,WATER_RADIUS+1,1.4,axis,[.56,.75,.79]);
 for(const pen of FISH_PENS){const center=add(C,pen.center);for(let axis=0;axis<3;axis++)torus(g,center,pen.radius,.35,axis,[.37,.68,.64],32,4);}
 // Four fixed axial service girders bridge the hollow middle without entering the tank or the rotating transfer corridor.
 const steel=[.39,.51,.57];for(const side of [-1,1]){box(g,C[0]+side*181,C[1]-1.2,C[2],1.2,2.4,SHAFT_VOID_HALF,steel);box(g,C[0],C[1]+side*181-1.2,C[2],1.2,2.4,SHAFT_VOID_HALF,steel);box(g,C[0]+side*166,C[1]-1,C[2],15,2,1.2,steel);box(g,C[0],C[1]+side*166-15,C[2],1,30,1.2,steel);}
 for(const z of [-SHAFT_VOID_HALF,-155,155,SHAFT_VOID_HALF])torus(g,add(C,[0,0,z]),181,1.5,2,steel,48,6);
 // Annular service conduits are outside the clear central water volume.
 for(const z of [-SHAFT_VOID_HALF,SHAFT_VOID_HALF])torus(g,add(C,[0,0,z]),28,3,2,[.48,.59,.64],48,6);
 return g;
}
export function innerTransferGuideGeometry(){
 const result=[];
 for(const id of RING_IDS.slice(0,-1)){const g=mesh(),mid=(ringOffset(id)+ringOffset(id+1))/2;
 // Fixed cylindrical rail at the axial seam. Carriers meet it only at low tangential speed.
 for(const dx of [-7,7])torus(g,add(C,[0,0,mid+dx]),INNER_TRANSFER_RADIUS+2,1.5,2,[.51,.66,.72]);
 result.push(g);}
 return result;
}
export function coreFishGeometry(){
 const g=mesh(),pel=[.53,.68,.70],belly=[.76,.81,.75],fin=[.26,.42,.51];
 const nose=[0,0,.95],tail=[0,0,-.72],ridge=[[0,.23,.05],[.23,0,.05],[0,-.18,.05],[-.23,0,.05]];
 for(let i=0;i<4;i++){const a=ridge[i],b=ridge[(i+1)%4];tri(g,nose,a,b,i===1||i===2?belly:pel);tri(g,tail,b,a,pel);}
 tri(g,tail,[0,.34,-1.14],[0,-.34,-1.14],fin);tri(g,[0,.16,-.1],[0,.42,-.35],[0,.12,-.55],fin);
 for(const side of [-1,1])tri(g,[side*.16,-.06,.25],[side*.48,-.13,-.12],[side*.16,-.10,-.28],fin);
 return g;
}
