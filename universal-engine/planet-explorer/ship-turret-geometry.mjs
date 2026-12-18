/** Original low-poly fictional turret visual meshes. Forward = -Z.
 * Base is hull-fixed, housing follows yaw, cradle follows pitch,
 * and the cylindrical emitter slides along its own axis.
 */
import {TURRET_BASE_RADIUS_Y} from "./ship-turrets.mjs?v=20261218-roof-turrets";
const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function tri(g,a,b,c,color){
 const n=cross(sub(b,a),sub(c,a)),len=Math.hypot(...n)||1,k=g.positions.length/3;
 g.positions.push(...a,...b,...c);for(let i=0;i<3;i++){g.normals.push(...n.map(v=>v/len));g.colors.push(...color);}
 g.indices.push(k,k+1,k+2);
}
function rings(g,r0,r1,col){
 for(let i=0;i<r0.length;i++){const j=(i+1)%r0.length;tri(g,r0[i],r1[j],r0[j],col);tri(g,r0[i],r1[i],r1[j],col);}
 for(let i=1;i<r0.length-1;i++){tri(g,r0[0],r0[i],r0[i+1],col);tri(g,r1[0],r1[i+1],r1[i],col);}
}
const oct=(y,rx,rz)=>Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return [Math.cos(a)*rx,y,Math.sin(a)*rz];});
const rect=(y,x,z,rx,rz)=>[[x-rx,y,z-rz],[x+rx,y,z-rz],[x+rx,y,z+rz],[x-rx,y,z+rz]];
function box(g,x,y,z,rx,h,rz,c){rings(g,rect(y,x,z,rx,rz),rect(y+h,x,z,rx,rz),c);}
// Round visual shells in the XY plane along Z. 24 facets give a circular silhouette.
function roundZ(g,x,y,z0,z1,r0,r1,col){
 const circle=(z,r)=>Array.from({length:24},(_,i)=>{
  const a=i*Math.PI/12;return [x+r*Math.cos(a),y-r*Math.sin(a),z];
 });
 // Reverse ring order to preserve outward face normals for the Z axis.
 rings(g,circle(z0,r0),circle(z1,r1),col);
}
const armor=[.51,.62,.70],dark=[.13,.20,.27],metal=[.31,.42,.51],edge=[.68,.76,.80],glow=[.13,.80,.91],amber=[.95,.68,.22];
export function shipTurretGeometry(kind="pulse"){
 const base=mesh(),housing=mesh(),cradle=mesh(),emitter=mesh(),indicator=mesh();
 const small=kind==="ciws",pod=kind==="missile",w=small?.56:pod?1.12:1.06;
 const bottom=-TURRET_BASE_RADIUS_Y;
 rings(base,oct(bottom,w,w),oct(bottom+.16,w,w),dark);
 rings(base,oct(bottom+.16,w,w),oct(.07,w*.76,w*.76),metal);
 rings(base,oct(.07,w*.73,w*.73),oct(.20,w*.73,w*.73),edge);
 rings(housing,oct(.14,w*.79,w*.80),oct(.72,w*.98,w*.87),armor);
 rings(housing,oct(.72,w*.98,w*.87),oct(small?.86:1.05,w*.68,w*.63),metal);
 box(housing,0,.68,-w*.70,w*.65,.20,.14,dark);
 box(indicator,0,small?.85:1.04,.10,w*.34,.035,.20,glow);
 if(pod){
  box(emitter,0,-.30,-.55,.85,.64,1.12,dark);
  box(emitter,0,-.24,-.61,.80,.52,1.10,armor);
  for(const x of [-.48,0,.48]){
   box(emitter,x,-.15,-1.73,.20,.32,.075,metal);
   box(emitter,x,-.10,-1.82,.15,.22,.035,amber);
  }
 }else{
  for(const x of small?[0]:[-.39,.39]){
   const r=small?.17:.20;
   // The stationary pitch collar and sliding cylindrical emitter overlap visually.
   roundZ(cradle,x,0,-.83,-.10,r*1.30,r*1.30,metal);
   roundZ(cradle,x,0,-.91,-.80,r*1.39,r*1.39,edge);
   roundZ(cradle,x,0,-.22,-.09,r*1.38,r*1.38,dark);
   roundZ(emitter,x,0,-2.62,-.33,r*.74,r*.74,armor);
   roundZ(emitter,x,0,-2.67,-2.44,r*.98,r*.98,dark);
   roundZ(emitter,x,0,-2.68,-2.66,r*.64,r*.64,glow);
   roundZ(emitter,x,0,-1.44,-1.31,r*.89,r*.89,edge);
   roundZ(emitter,x,0,-1.11,-.94,r*.90,r*.90,metal);
   // Decorative telescoping damper: a fixed outer shell and bright sliding rod.
   // This is a stylised animation prop, not a physical hydraulic simulation.
   const side=x<0?-1:1,actX=x+side*r*1.65;
   roundZ(cradle,actX,0,-.78,-.18,r*.35,r*.35,dark);
   roundZ(emitter,actX,0,-1.04,-.48,r*.17,r*.17,edge);
  }
 }
 return {base,housing,cradle,emitter,indicator};
}
export const TURRET_TRUNNION_Y=.63;
