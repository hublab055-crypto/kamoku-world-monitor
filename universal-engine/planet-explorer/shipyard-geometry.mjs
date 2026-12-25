import {YARD_CENTER,YARD_TEMPLATES,YARD_SLOTS,shipLength,shipDesign} from "./shipyard.mjs?v=20261225-large-ship";
export const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
function tri(g,a,b,c,col){
 const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,k=g.positions.length/3;
 g.positions.push(...a,...b,...c);g.normals.push(...n.map(x=>x/l),...n.map(x=>x/l),...n.map(x=>x/l));g.colors.push(...col,...col,...col);g.indices.push(k,k+1,k+2);
}
const quad=(g,a,b,c,d,col)=>{tri(g,a,b,c,col);tri(g,a,c,d,col);};
function prism(g,rings,col){
 for(let j=1;j<rings.length;j++)for(let i=0;i<rings[j].length;i++){const k=(i+1)%rings[j].length;quad(g,rings[j-1][i],rings[j][i],rings[j][k],rings[j-1][k],col);}
 for(let i=1;i<rings[0].length-1;i++){tri(g,rings[0][0],rings[0][i+1],rings[0][i],col);const e=rings.at(-1);tri(g,e[0],e[i],e[i+1],col);}
}
export const box=(g,x,y,z,rx,h,rz,col)=>{const f=p=>[[x-rx,y,p],[x+rx,y,p],[x+rx,y+h,p],[x-rx,y+h,p]];prism(g,[f(z-rz),f(z+rz)],col);};
const ring=(x,y,z,w,h)=>[[x-w*.7,y-h,z],[x+w*.7,y-h,z],[x+w,y-h*.55,z],[x+w,y+h*.55,z],[x+w*.7,y+h,z],[x-w*.7,y+h,z],[x-w,y+h*.55,z],[x-w,y-h*.55,z]];
const steel=[.42,.50,.57],dark=[.13,.21,.27],light=[.70,.75,.78],amber=[1,.66,.13],blue=[.12,.69,.98],green=[.15,.78,.55],white=[.85,.86,.83];
/** Separate open orbital construction bay and industrial truss, length 380m.
 * Keep the full static structure below the original port's 65m approach plane. */
export function shipyardGeometry(){
 const g=mesh(),[x]=YARD_CENTER;
 // Truss spans out to the side of the station, clear of the normal dock.
 box(g,232,-17,-142,96,7,5,steel);box(g,232,-10,-142,96,1,4,amber);
 box(g,x,-22,0,84,6,190,dark);
 for(const side of [-1,1]){
  box(g,x+side*80,-16,0,4,4,190,steel);
  box(g,x+side*68,-12,0,3,3,186,light);
  box(g,x+side*76,49,0,3,2,182,steel);
  for(let z=-180;z<=180;z+=45){
   box(g,x+side*77,-16,z,3,66,3,steel);
   box(g,x+side*70,-10,z,10,4,3,steel);
   box(g,x+side*72,-5,z,2,1,2,green);
  }
  for(let z=-160;z<=160;z+=40)box(g,x+side*37,-16,z,11,12,5,steel);
 }
 for(const z of [-183,183]){box(g,x,-13,z,79,3,4,amber);box(g,x,49,z,79,3,3,steel);}
 // Machinery/storehouses at the far side, gantry rail and loading lights.
 box(g,x+91,-16,-118,8,21,49,steel);box(g,x+91,5,-118,8,2,49,blue);
 for(let z=-155;z<=-85;z+=14)box(g,x+91,4,z,8.5,1,3,light);
 return g;
}
export function shipyardCraneGeometry(){
 const g=mesh();box(g,0,43,0,78,5,4,amber);box(g,0,40,0,9,3,6,dark);
 box(g,0,38,0,.6,2,.6,light);box(g,0,36,0,4,2,3,amber);
 for(const side of [-1,1])box(g,side*7,35,0,2,1,2,steel);
 return g;
}
/** Local ship around its own center; structure and physical modules share
 * the persistent individual ship data. Geometry updates when a job commits. */
export function shipyardShipGeometry(s){
 const g=mesh();if(!s||s.structure===0)return g;
 const half=shipLength(s)/2,w=shipDesign(s).width/2,h=11+YARD_TEMPLATES[s.template].scale*3;
 box(g,0,-2,0,w*.27,5,half*.94,dark);
 if(s.structure>=2){
  for(let z=-half*.8;z<=half*.85;z+=20){
   // exposed transverse frame members and longitudinal stringers.
   box(g,0,2,z,w,3,1.1,steel);
   for(const side of [-1,1])box(g,side*w*.92,3,z,1.2,h*1.4,1.3,steel);
  }
  for(const side of [-1,1])box(g,side*w*.92,h*1.4+2,0,1.2,1.5,half*.87,light);
 }
 if(s.structure>=3){
  prism(g,[ring(0,h*.58,-half,w*shipDesign(s).bow/100,h*.45),ring(0,h*.58,-half*.72,w,h),ring(0,h*.58,half*.74,w,h),ring(0,h*.58,half,w*shipDesign(s).stern/100,h*.65)],steel);
  box(g,0,h*1.56,0,w*.68,1.5,half*.66,light);
  for(const side of [-1,1]){
   box(g,side*w*.83,h*.80,0,w*.13,2,half*.69,s.reinforced?dark:blue);
   if(s.reinforced)box(g,side*w*.94,h*.15,0,w*.13,h*.87,half*.67,dark);
  }
  for(let e=0;e<s.extensions;e++){const z=(e-(s.extensions-1)/2)*30;box(g,0,h*1.60,z,w*.69,1.5,1.25,amber);}
  for(const [slot,p] of Object.entries(s.modules||{})){
   if(!p||!Object.hasOwn(YARD_SLOTS,slot))continue;
   const c=p.variant==="enhanced"?amber:light,f=p.variant==="enhanced"?1.12:1;
   if(slot==="propulsion"){for(const side of [-1,1]){box(g,side*w*.55,h*.1,half*.90,w*.20*f,12,half*.10,c);box(g,side*w*.55,h*.35,half-2,w*.16*f,6,2,blue);}}
   if(slot==="reactor"){box(g,0,h*1.60,half*.30,w*.30,6*f,half*.14,c);box(g,0,h*1.60+6*f,half*.30,w*.22,.8,half*.11,green);}
   if(slot==="bridge"){box(g,0,h*1.58,-half*.58,w*.46,7*f,half*.10,c);box(g,0,h*1.58+4*f,-half*.68,w*.40,2,1.5,blue);}
   if(slot==="habitation"){box(g,-w*.35,h*1.57,-half*.18,w*.28,5*f,half*.19,white);for(let z=-half*.31;z<=-half*.05;z+=8)box(g,-w*.63,h*1.65,z,.3,1.4,2,blue);}
   if(slot==="cargo"){box(g,w*.32,h*1.57,-half*.03,w*.28,5*f,half*.27,c);for(let z=-half*.24;z<=half*.18;z+=12)box(g,w*.32,h*1.57+5*f,z,w*.27,.5,1,amber);}
  }
 }
 return g;
}
