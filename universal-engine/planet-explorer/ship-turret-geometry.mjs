/** Original low-poly fictional turret visual meshes. Forward = -Z.
 * Base is hull-fixed, housing follows yaw, emitter follows yaw and pitch.
 */
import {TURRET_BASE_RADIUS_Y} from "./ship-turrets.mjs?v=20261231-bridge-decisions";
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
const tube=(z,x,r,n=12)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return [x+r*Math.cos(a),r*Math.sin(a),z];});
const rect=(y,x,z,rx,rz)=>[[x-rx,y,z-rz],[x+rx,y,z-rz],[x+rx,y,z+rz],[x-rx,y,z+rz]];
function box(g,x,y,z,rx,h,rz,c){rings(g,rect(y,x,z,rx,rz),rect(y+h,x,z,rx,rz),c);}
const armor=[.51,.62,.70],dark=[.13,.20,.27],metal=[.31,.42,.51],edge=[.68,.76,.80],glow=[.13,.80,.91],amber=[.95,.68,.22];
export function shipTurretGeometry(kind="pulse"){
 const base=mesh(),housing=mesh(),emitter=mesh(),indicator=mesh();
 const rapid=kind==="machinegun",small=kind==="ciws"||rapid,pod=kind==="missile",w=small?.56:pod?1.12:1.06;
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
  if(rapid){box(emitter,.34,-.25,-.30,.24,.50,.36,metal);box(emitter,.34,-.14,-.30,.25,.28,.37,dark);}
  for(const x of small?[0]:[-.39,.39]){
   const r=rapid?.11:small?.17:.20,tip=rapid?1.95:2.65;
   rings(emitter,tube(-.01,x,r),tube(-.9,x,r),metal);
   rings(emitter,tube(-.9,x,r*.72),tube(-tip+.22,x,r*.72),armor);
   rings(emitter,tube(-tip+.22,x,r),tube(-tip+.02,x,r),dark);
   rings(emitter,tube(-tip+.019,x,r*.58),tube(-tip+.015,x,r*.58),glow);
  }
 }
 return {base,housing,emitter,indicator};
}
export const TURRET_TRUNNION_Y=.63;
