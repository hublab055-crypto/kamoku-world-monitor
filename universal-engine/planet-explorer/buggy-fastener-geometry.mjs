// Unit-diameter fasteners. The head underside is Y=0; the threaded shank
// extends below it along -Y. Recessed drives are real indexed surfaces.
export const FASTENER_SHAPES=Object.freeze(["phillips","slotted","hex-head","hex-socket"]);
const TAU=2*Math.PI,steel=[.90,.92,.94],shaft=[.72,.75,.78],dark=[.23,.28,.31];
const fresh=()=>({positions:[],normals:[],colors:[],indices:[]});
const polar=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)];
const regular=(n,r,angle=0)=>Array.from({length:n},(_,i)=>[r*Math.cos(angle+i*TAU/n),r*Math.sin(angle+i*TAU/n)]);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const rect=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]];
const cross=(a,b)=>[[-a,-b],[a,-b],[a,-a],[b,-a],[b,a],[a,a],[a,b],[-a,b],[-a,a],[-b,a],[-b,-a],[-a,-a]];
function tri(b,a,c,d,color){
 const u=c.map((v,i)=>v-a[i]),v=d.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
 if(l<1e-10)return;
 const i=b.positions.length/3;
 b.positions.push(...a,...c,...d);for(let j=0;j<3;j++){b.normals.push(...n.map(x=>x/l));b.colors.push(...color);}
 b.indices.push(i,i+1,i+2);
}
const quad=(b,a,c,d,e,col)=>{tri(b,a,c,d,col);tri(b,a,d,e,col);};
function rayRadius(poly,angle){
 const d=[Math.cos(angle),Math.sin(angle)];let best=Infinity;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],c=poly[(i+1)%poly.length],e=[c[0]-a[0],c[1]-a[1]];
  const den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-10)continue;
  const r=(a[0]*e[1]-a[1]*e[0])/den,t=(a[0]*d[1]-a[1]*d[0])/den;
  if(r>=-1e-8&&t>=-1e-8&&t<=1+1e-8)best=Math.min(best,r);
 }
 return best;
}
const ring=(b,rb,rt,low,high,col,sides=20)=>{
 for(let i=0;i<sides;i++){
  const a=i*TAU/sides,c=(i+1)*TAU/sides;
  quad(b,polar(rb,low,a),polar(rt,high,a),polar(rt,high,c),polar(rb,low,c),col);
 }
};
export function fastenerGeometry(type){
 if(!FASTENER_SHAPES.includes(type))throw RangeError("Unknown fastener head");
 const b=fresh(),hex=type==="hex-head",outer=regular(hex?6:32,.5),height=type==="hex-socket"?.5:.34;
 const hole=type==="phillips"?cross(.085,.34):type==="slotted"?rect(.40,.075):type==="hex-socket"?regular(6,.27,Math.PI/6):null;
 const angles=[...outer,...(hole??[])].map(([x,z])=>(Math.atan2(z,x)+TAU)%TAU);
 const samples=[...new Set(angles.map(a=>a.toFixed(9)))].map(Number).sort((a,c)=>a-c);
 for(let i=0;i<samples.length;i++){
  const a=samples[i],c=samples[(i+1)%samples.length],r=rayRadius(outer,a),s=rayRadius(outer,c);
  const oa=polar(r,height,a),oc=polar(s,height,c);
  quad(b,polar(r,0,a),oa,oc,polar(s,0,c),steel);
  tri(b,[0,0,0],polar(r,0,a),polar(s,0,c),shaft);
  if(!hole){tri(b,oa,[0,height,0],oc,steel);continue;}
  const ra=rayRadius(hole,a),rc=rayRadius(hole,c),floor=height-.16,ia=polar(ra,height,a),ic=polar(rc,height,c),fa=polar(ra,floor,a),fc=polar(rc,floor,c);
  quad(b,oa,ia,ic,oc,steel);
  quad(b,ia,fa,fc,ic,dark);
  tri(b,fa,[0,floor,0],fc,dark);
 }
 // Shank and a five-turn helical ridge make axial rotation apparent.
 ring(b,.175,.215,-1.20,-1.06,shaft);ring(b,.215,.215,-1.06,0,shaft);
 for(let i=0;i<20;i++)tri(b,[0,-1.20,0],polar(.175,-1.20,i*TAU/20),polar(.175,-1.20,(i+1)*TAU/20),shaft);
 const turns=5,steps=turns*16;
 for(let i=0;i<steps;i++){
  const a=i/steps*TAU*turns,c=(i+1)/steps*TAU*turns,ya=-1.06+i/steps*.98,yc=-1.06+(i+1)/steps*.98;
  const bottom=(y)=>clamp(y-.049,-1.06,0),top=(y)=>clamp(y+.049,-1.06,0);
  quad(b,polar(.215,bottom(ya),a),polar(.285,ya,a),polar(.285,yc,c),polar(.215,bottom(yc),c),steel);
  quad(b,polar(.285,ya,a),polar(.215,top(ya),a),polar(.215,top(yc),c),polar(.285,yc,c),shaft);
 }
 if(!b.positions.every(Number.isFinite))throw Error("Invalid fastener geometry");
 return b;
}
