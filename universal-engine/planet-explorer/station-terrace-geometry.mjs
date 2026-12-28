import {TERRACE_ENTRY,TERRACE_END,TERRACE_HALF,RAMP_HALF,ALLEY_INNER,ALLEY_OUTER,terraceCellHeight,terraceSurface,cityElevation,terraceGrid} from "./station-terraces.mjs?v=20261228-terraces";
const FLOOR=12;
const mesh=()=>({positions:[],normals:[],colors:[],indices:[]});
function triangle(g,a,b,c,color){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
 if(l<1e-8)return;
 const k=g.positions.length/3;g.positions.push(...a,...b,...c);g.normals.push(...n.map(x=>x/l),...n.map(x=>x/l),...n.map(x=>x/l));g.colors.push(...color,...color,...color);g.indices.push(k,k+1,k+2);
}
const quad=(g,a,b,c,d,col)=>{triangle(g,a,b,c,col);triangle(g,a,c,d,col);};
const stone=[.53,.50,.44],edge=[.38,.39,.38],road=[.25,.30,.34],alley=[.61,.54,.45],plaza=[.68,.64,.55];
function cell(x0,x1,z0,z1){
 const x=(x0+x1)/2,z=(z0+z1)/2;
 const at=(xx,zz)=>[xx,FLOOR+terraceCellHeight(xx,zz,x,z),zz];
 return {x,z,corners:[at(x0,z0),at(x0,z1),at(x1,z1),at(x1,z0)]};
}
function surfaceColor(c,row,col){
 if(Math.abs(c.x)<=RAMP_HALF)return road;
 if(Math.abs(c.x)>ALLEY_INNER)return (col+row)%4===0?[.55,.48,.40]:alley;
 if(c.z<-286&&c.z>-302)return (col+row)%3===0?[.62,.59,.51]:plaza;
 if(terraceSurface(c.x,c.z).includes("石段"))return (row%2===0)?[.70,.67,.60]:[.64,.62,.55];
 return (col+row)%5===0?[.55,.56,.53]:[.61,.62,.58];
}
function sideFace(g,a,b,c,d,color){if(Math.abs(a[1]-d[1])>1e-6||Math.abs(b[1]-c[1])>1e-6)quad(g,a,b,c,d,color);}
function retaining(g,a,b){quad(g,a,b,[b[0],FLOOR-4,b[2]],[a[0],FLOOR-4,a[2]],stone);}
/** Top treads and vertical risers share the collision elevation function.
 * Chunks keep every index safely within the existing WebGL Uint16 format. */
export function stationTerraceGeometry({loop=false}={}){
 const {xs,zs}=terraceGrid(),cols=xs.length-1,rows=zs.length-1;
 const cells=Array.from({length:rows},(_,j)=>Array.from({length:cols},(_,i)=>cell(xs[i],xs[i+1],zs[j],zs[j+1])));
 const chunks=[];
 for(let start=0;start<rows;start+=32){
  const g=mesh();
  for(let j=start;j<Math.min(start+32,rows);j++)for(let i=0;i<cols;i++){
   const c=cells[j][i],p=c.corners;quad(g,...p,surfaceColor(c,j,i));
   if(i+1<cols){const q=cells[j][i+1].corners;sideFace(g,p[3],p[2],q[1],q[0],edge);}
   else retaining(g,p[3],p[2]);
   if(i===0)retaining(g,p[1],p[0]);
   if(j+1<rows){const q=cells[j+1][i].corners;sideFace(g,p[1],p[2],q[3],q[0],stone);}
   else if(!loop)retaining(g,p[2],p[1]);
   if(j===0&&!loop)retaining(g,p[0],p[3]);
  }
  chunks.push(g);
 }
 return chunks;
}
/** Shift existing buildings and furniture with the terrace they stand on.
 * Rebuild triangle normals after changing the vertices. Old flat cities
 * continue to consume their unchanged meshes. */
export function elevateCityScenery(g){
 for(let i=0;i<g.positions.length;i+=3)g.positions[i+1]+=cityElevation(g.positions[i],g.positions[i+2]);
 for(let i=0;i<g.positions.length;i+=9){
  const a=g.positions.slice(i,i+3),b=g.positions.slice(i+3,i+6),c=g.positions.slice(i+6,i+9);
  const u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
  if(l>1e-8)for(let j=0;j<3;j++)for(let k=0;k<3;k++)g.normals[i+j*3+k]=n[k]/l;
 }
 return g;
}
