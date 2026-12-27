// ASTRA-01 uses a rotating spherical frame around the fixed Z-axis.
// Existing visitor/NPC positions remain in metres in the local city chart.
export const HABITAT_RADIUS=1000;
export const HABITAT_CENTER=Object.freeze([0,12,-1800]);
export const HABITAT_FLOOR=12;
export const HABITAT_ENTRY=-173;
export const HABITAT_OMEGA=Math.sqrt(9.80665/HABITAT_RADIUS);
export const HABITAT_RPM=HABITAT_OMEGA*60/(2*Math.PI);
export const habitatGravity=(x,elevation=0)=>HABITAT_OMEGA**2*Math.max(0,Math.sqrt(Math.max(0,HABITAT_RADIUS**2-x*x))-elevation)/9.80665;
export const rotatingHabitat=id=>id==="orbital-station";
export function habitatSpin(seconds){
 const period=2*Math.PI/HABITAT_OMEGA;
 return ((seconds%period)+period)%period*HABITAT_OMEGA;
}
export function mapHabitatPoint(x,y,z){
 const a=(HABITAT_ENTRY-z)/HABITAT_RADIUS,r=Math.sqrt(Math.max(0,HABITAT_RADIUS**2-x*x))-(y-HABITAT_FLOOR);
 return [r*Math.sin(a),HABITAT_CENTER[1]-r*Math.cos(a),HABITAT_CENTER[2]+x];
}
export function habitatFrame(x,z){
 const a=(HABITAT_ENTRY-z)/HABITAT_RADIUS,s=Math.sin(a),c=Math.cos(a);
 // Right along the fixed axis, up INWARD, back opposite the circumferential motion.
 const right=[0,0,1],up=[-s,c,0],back=[-c,-s,0],p=mapHabitatPoint(x,HABITAT_FLOOR,z);
 const t=p.map((v,i)=>v-right[i]*x-up[i]*HABITAT_FLOOR-back[i]*z);
 return [...right,0,...up,0,...back,0,...t,1];
}
export function spinHabitatMatrix(seconds){
 const a=habitatSpin(seconds),c=Math.cos(a),s=Math.sin(a),y=HABITAT_CENTER[1];
 return [c,s,0,0,-s,c,0,0,0,0,1,0,y*s,y*(1-c),0,1];
}
export function inverseHabitatFrame(m){
 const t=m.slice(12,15);
 return [m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,
  -(m[0]*t[0]+m[1]*t[1]+m[2]*t[2]),-(m[4]*t[0]+m[5]*t[1]+m[6]*t[2]),-(m[8]*t[0]+m[9]*t[1]+m[10]*t[2]),1];
}
export function curveHabitatGeometry(g){
 const positions=[],normals=[];
 for(let i=0;i<g.positions.length;i+=3){
  const [x,y,z]=g.positions.slice(i,i+3),[nx,ny,nz]=g.normals.slice(i,i+3),m=habitatFrame(x,z);
  positions.push(...mapHabitatPoint(x,y,z));
  normals.push(m[0]*nx+m[4]*ny+m[8]*nz,m[1]*nx+m[5]*ny+m[9]*nz,m[2]*nx+m[6]*ny+m[10]*nz);
 }
 return {...g,positions,normals};
}
// Intersect a camera ray with the actual inner sphere; keep collision and
// destination in the original logical visitor coordinates.
export function habitatFloorRay(person,ray,eyeHeight=1.62,heightAt=null){
 if(typeof heightAt==="function")return terracedFloorRay(person,ray,eyeHeight,heightAt);
 const m=habitatFrame(person.x,person.z),o=mapHabitatPoint(person.x,HABITAT_FLOOR+eyeHeight,person.z).map((v,i)=>v-HABITAT_CENTER[i]);
 const d=[0,1,2].map(i=>m[i]*ray[0]+m[4+i]*ray[1]+m[8+i]*ray[2]),a=d.reduce((s,v)=>s+v*v,0),b=o.reduce((s,v,i)=>s+v*d[i],0),c=o.reduce((s,v)=>s+v*v,0)-HABITAT_RADIUS**2;
 const disc=b*b-a*c;if(!(a>0)||disc<0||ray[1]>=-.025)return null;
 const t=(-b+Math.sqrt(disc))/a;if(t<0||t*Math.sqrt(a)>120)return null;
 const hit=o.map((v,i)=>v+t*d[i]),angle=Math.atan2(hit[0],-hit[1]);
 return {x:hit[2],z:HABITAT_ENTRY-HABITAT_RADIUS*angle};
}
// Ray in the player tangent frame, converted to the actual rotating terrain.
// March a short, bounded distance, then refine the first contact; risers are
// treated as a solid boundary rather than selecting the street behind them.
function terracedFloorRay(person,ray,eyeHeight,heightAt){
 if(ray[1]>=-.025)return null;
 const m=habitatFrame(person.x,person.z),h=heightAt(person.x,person.z);
 const o=mapHabitatPoint(person.x,HABITAT_FLOOR+h+eyeHeight,person.z).map((v,i)=>v-HABITAT_CENTER[i]);
 const d=[0,1,2].map(i=>m[i]*ray[0]+m[i+4]*ray[1]+m[i+8]*ray[2]),len=Math.hypot(...d);
 if(!(len>0))return null;
 const sample=t=>{
  const p=o.map((v,i)=>v+t*d[i]/len),x=p[2],z=HABITAT_ENTRY-HABITAT_RADIUS*Math.atan2(p[0],-p[1]);
  const elevation=Math.sqrt(Math.max(0,HABITAT_RADIUS**2-x*x))-Math.hypot(p[0],p[1]);
  return {x,z,above:elevation-heightAt(x,z)};
 };
 let prev=0;
 for(let t=.2;t<=120;t+=.2){
  const hit=sample(t);
  if(hit.above<=0){
   let a=prev,b=t;for(let i=0;i<20;i++){const mid=(a+b)/2;if(sample(mid).above>0)a=mid;else b=mid;}
   const q=sample(b);return {x:q.x,z:q.z};
  }
  prev=t;
 }
 return null;
}
