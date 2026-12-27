// Habitat superstructure sits above/forward of the existing flat dock. No face
// crosses the station's 48 m stern aperture, guidance lane, or drydock volume.
const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
const vsub=(a,b)=>a.map((n,i)=>n-b[i]);
const tri=(g,a,b,c,color)=>{
 const u=vsub(b,a),v=vsub(c,a),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
 if(l<1e-6)return;
 const i=g.positions.length/3;g.positions.push(...a,...b,...c);g.normals.push(...n.map(x=>x/l),...n.map(x=>x/l),...n.map(x=>x/l));g.colors.push(...color,...color,...color);g.indices.push(i,i+1,i+2);
};
const quad=(g,a,b,c,d,color)=>{tri(g,a,b,c,color);tri(g,a,c,d,color);};
const panel=(i,j)=>((i+j*3)%13===0?[.15,.46,.65]:(i+j)%7===0?[.32,.42,.51]:[.58+(i%3)*.045,.65+(j%3)*.025,.72+(i%2)*.04]);
const TAU=2*Math.PI,Z=-425;
function sphere(g){
 const n=36,m=20,R=178,Y=220;
 const point=(i,j,r=R)=>{const lon=TAU*i/n,lat=Math.PI*j/m-Math.PI/2;return [r*Math.cos(lat)*Math.cos(lon),Y+r*Math.sin(lat),Z+r*Math.cos(lat)*Math.sin(lon)];};
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const color=j===8||j===11?(i%4===0?[.19,.31,.39]:[.25,.60,.78]):panel(i,j);
  // Outward winding: longitude then descending latitude.
  quad(g,point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),color);
 }
 // Equatorial structural belt, alternating illumination and metal.
 for(let i=0;i<n;i++){
  const p=(k,y)=>[183*Math.cos(TAU*k/n),Y+y,Z+183*Math.sin(TAU*k/n)];
  quad(g,p(i,-4),p(i,4),p(i+1,4),p(i+1,-4),i%3===0?[.20,.73,.91]:[.31,.39,.47]);
 }
}
function pyramid(g){
 const base=[[0,42,-620],[-174,42,-295],[174,42,-295]],peak=[0,350,-405],steps=10;
 for(let face=0;face<3;face++){
  const a=base[face],b=base[(face+1)%3];
  const p=(i,j)=>a.map((v,k)=>v+(b[k]-v)*i/steps+(peak[k]-v)*j/steps);
  for(let j=0;j<steps;j++)for(let i=0;i<steps-j;i++){
   const color=j===3||j===6?(i%3===0?[.16,.33,.44]:[.30,.65,.78]):panel(i+face,j);
   tri(g,p(i,j),p(i+1,j),p(i,j+1),color);
   if(i+1<steps-j)tri(g,p(i+1,j),p(i+1,j+1),p(i,j+1),color);
  }
 }
 tri(g,base[0],base[2],base[1],[.31,.40,.46]);
}
function polyhedron(g){
 const n=8,rings=[[42,.66],[84,1],[135,1],[235,1],[288,.68],[315,.36]];
 const p=(i,j)=>{const [y,r]=rings[j],a=TAU*(i+.5)/n;return [178*r*Math.cos(a),y,Z+190*r*Math.sin(a)];};
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){
  const a=p(i,j),b=p(i,j+1),c=p(i+1,j+1),d=p(i+1,j);
  // Split each broad facet into panels with a continuous window band.
  const interp=(u,v)=>a.map((x,k)=>(x*(1-v)+b[k]*v)*(1-u)+(d[k]*(1-v)+c[k]*v)*u);
  for(let v=0;v<4;v++)for(let u=0;u<6;u++){
   const color=j===2&&(v===0||v===3)?(u%3===0?[.19,.31,.43]:[.23,.65,.82]):panel(i*6+u,j*4+v);
   quad(g,interp(u/6,v/4),interp(u/6,(v+1)/4),interp((u+1)/6,(v+1)/4),interp((u+1)/6,v/4),color);
  }
 }
 for(let i=0;i<n;i++){tri(g,[0,rings.at(-1)[0],Z],p(i+1,rings.length-1),p(i,rings.length-1),[.65,.72,.77]);tri(g,[0,42,Z],p(i,0),p(i+1,0),[.34,.40,.44]);}
}
export function stationExteriorGeometry(shape){
 const g=mesh();
 if(shape==="sphere")sphere(g);else if(shape==="pyramid")pyramid(g);else if(shape==="polyhedron")polyhedron(g);else throw new RangeError("Unknown station exterior");
 return g;
}
