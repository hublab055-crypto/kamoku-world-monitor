// V10 head rings and columns. Distances are evaluated on the unmodified
// shell, so moving the chin cannot shift the reference point for a cheek.
// [handle, row, column, lateral / vertical / depth reach in millimetres].
const sites=[
 ["contourForehead",46,18,37,47,66],
 ["contourTemple",38,18,30,41,59],
 ["contourZygoma",30,18,30,37,60],
 ["contourMid",24,18,30,32,65],
 ["contourJaw",19,18,29,34,62],
 ["contourAngle",13,16,28,34,61],
 ["contourLower",8,16,30,31,54],
 ["contourChinSide",6,13,30,29,42],
 ["contourChinCurve",4,10,26,24,37],
 ["contourChin",4,0,29,27,39],
 ["cheekHigh",28,8,29,20,32],
 ["cheekOuter",28,12,30,24,37],
 ["cheekInner",26,4,23,21,28],
 ["cheekApple",24,8,27,24,35],
 ["cheekSide",22,13,31,28,37],
 ["cheekHollow",20,10,25,24,32],
 ["cheekLower",15,10,26,26,31],
 ["cheekMouth",18,7,21,21,26]
];
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const upper=["browInner","browUpperIn","browUpper","browArch","browTail"];
const lower=["browLowerStart","browLowerIn","browLower","browLowerOut","browTail"];
function browEdge(points,names,t,k){
 const i=Math.min(Math.floor(t),3),u=smooth(t-i);
 return (points[names[i]]?.[k]??0)*(1-u)+(points[names[i+1]]?.[k]??0)*u;
}
// Even when the edges remain vertically ordered, a large opposing X
// movement can fold triangles across the medial taper. Limit only edits
// that collapse a UV triangle, using one correction for the pair.
function keepBrowFacing(grids){
 const area=(p,a,b,c)=>(p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]);
 function folded({base,grid}){
  const collapsed=(a,b,c)=>{
   const prior=area(base,a,b,c);
   return prior>0&&area(grid,a,b,c)<.05*prior;
  };
  for(let row=0;row<6;row++)for(let c=0;c<34;c++){
   const i=3*(row*35+c);
   if(collapsed(i,i+3,i+108)||collapsed(i,i+108,i+105))return true;
  }
  return false;
 }
 for(let pass=0;pass<8&&grids.some(folded);pass++){
  for(const {base,grid} of grids)for(let i=0;i<grid.length;i++)grid[i]+=.25*(base[i]-grid[i]);
 }
}
function brows(p,points,mm){
 // Each brow's 35 x 7 coverage grid runs in the opposite direction to
 // its partner. Follow the lateral slope of the frontal bone as well as
 // the requested XY edit or the tail can sink through the forehead.
 const grids=[805,1855].map(i=>{
  const grid=p.subarray(3*i,3*(i+245));
  return {grid,base:grid.slice()};
 });
 for(const side of [-1,1]){
  const index=(row,c)=>3*((side<0?0:1050)+35*row+(side<0?34-c:c));
  const slope=[];
  for(let c=0;c<=34;c++){
   const a=index(26,Math.max(0,c-2)),b=index(26,Math.min(34,c+2));
   slope[c]=(p[b+2]-p[a+2])/Math.max(mm,Math.abs(p[b]-p[a]));
  }
  for(let c=0;c<=34;c++){
   const t=Math.max(0,(c-2)/8);
   const uX=browEdge(points,upper,t,0),lX=browEdge(points,lower,t,0);
   const uY=browEdge(points,upper,t,1),lY=browEdge(points,lower,t,1);
   // Blend the two borders together at the narrow medial taper. Keep
   // positive thickness when both edges are pushed towards the centre.
   const height=(p[index(29,c)+1]-p[index(23,c)+1])/mm;
   const spread=smooth(c/2);
   const span=Math.max((uY-lY)*spread,-.7*Math.max(0,height));
   for(let row=23;row<=29;row++){
    const j=index(row,c),v=(row-26)/6;
    const dx=.5*(lX+uX)+v*spread*(uX-lX);
    const dy=.5*(lY+uY)+v*span;
    p[j]+=side*mm*dx;
    p[j+1]+=mm*dy;
    p[j+2]+=mm*(slope[c]*dx+.22*Math.abs(dy));
   }
  }
 }
 keepBrowFacing(grids);
}

export function deformPortraitSurface(source,data,points,mm){
 if(source.cavities){
  if(Object.keys(points).some(k=>k.startsWith("brow")))brows(data.positions,points,mm);
  return;
 }
 if(!source.nares||!sites.some(([key])=>points[key]))return;
 const rest=source.arrays.positions,p=data.positions;
 const anchors=sites.map(([key,row,col,rx,ry,rz])=>{
  const j=3*(row*80+col);
  return {delta:points[key],x:Math.abs(rest[j]),y:rest[j+1],z:rest[j+2],
   ix:1/(rx*mm),iy:1/(ry*mm),iz:1/(rz*mm)};
 });
 // Compact inverse-distance interpolation. Include the fixed landmarks
 // too, so adding a small edit never changes the weights of the others.
 // The 1 in the denominator smoothly fades the field into unedited skin.
 for(let row=0;row<70;row++)for(let col=0;col<80;col++){
  const c=Math.min(col,80-col);
  // Guard shared borders of the mouth, nasal cavities and eye openings.
  const oral=smooth(Math.max((c-5)/3,(Math.abs(row-15.5)-.5)/2));
  const alar=smooth(Math.max((c-3)/2,(Math.abs(row-22)-2)/2));
  const orbit=smooth(Math.max((c-11)/3,(Math.abs(row-33)-3)/2));
  const mask=oral*alar*orbit;
  if(!mask)continue;
  const j=3*(row*80+col);
  const x=Math.abs(rest[j]),y=rest[j+1],z=rest[j+2];
  let dx=0,dy=0,dz=0,total=1;
  for(const a of anchors){
   const d=((x-a.x)*a.ix)**2+((y-a.y)*a.iy)**2+((z-a.z)*a.iz)**2;
   if(d>=1)continue;
   const w=(1-d)**2/(d+1e-8);
   total+=w;
   if(!a.delta)continue;
   dx+=w*a.delta[0];dy+=w*a.delta[1];dz+=w*a.delta[2];
  }
  const scale=mm*mask/total;
  p[j]+=scale*dx*Math.sign(rest[j])*smooth(x/(10*mm));
  p[j+1]+=scale*dy;p[j+2]+=scale*dz;
 }
}
