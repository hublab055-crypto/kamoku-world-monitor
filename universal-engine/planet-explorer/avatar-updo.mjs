// Lyra's high knot is built in bind-space millimetres. All strands
// share the scalp's head joint. Fine fibres sit on top of the same
// silhouette at conversational distance.
const {sin,cos,PI,exp,sqrt,hypot,atan2}=Math;
const tau=PI*2;
const bell=x=>exp(-x*x);
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const unit=([x,y,z])=>{const r=hypot(x,y,z)||1;return [x/r,y/r,z/r];};
const spline=(path,t)=>{
 const x=t*(path.length-1),i=Math.min(path.length-2,Math.floor(x)),f=x-i;
 const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
 return b.map((v,j)=>v+.5*f*((c[j]-a[j])+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*v-3*c[j]+d[j]-a[j]))));
};

export function updoHair(source,detail,wispy=false){
 if(source.name!=="Layered hair"||source.arrays.positions.length!==7719*3)return source;
 const xyz=[],normals=[],uv=[],faces=[];
 function strip(rows,cols,point){
  const first=xyz.length/3;
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   const [x,y,z,n,angle,freq]=point(r/rows,c/cols);
   xyz.push(.001*x,.001*y,.001*z);
   normals.push(...unit(n));
   uv.push(freq*cos(angle),freq*sin(angle));
   if(!c||!r)continue;
   const i=first+r*(cols+1)+c,j=i-cols-1;
   faces.push(j-1,j,i,j-1,i,i-1);
  }
 }

 // Comb towards the tie, not towards the geometric pole of the scalp.
 function scalp(a,t,lift){
  const arc=Math.acos(Math.max(-1,Math.min(1,cos(a))));
  const start=1665+(wispy?(23+4*sin(13*a)+3*cos(32*a))*bell(arc/.67):0)-90*smooth((arc-.27)/1.15)-74*smooth((arc-1.64)/.69)
    -38*bell((arc-1.33)/.09)+12*bell((arc-1.61)/.164)+2*sin(7*a);
  const phi0=Math.asin((start-1630)/(start>1630?121:165));
  const phi=phi0*(1-t)+1.57078*t;
  const w=sin(phi),r=cos(phi),u=sin(a)*r,v=cos(a)*r;
  const theta=atan2(u-.07*w,.7*v+.69*w);
  const tuck=wispy?bell(arc/.78)*(9+2*sin(7*a)):0;
  const spread=lift+.61*sin(17*theta+.7*v)+.24*cos(34*theta+1.6*v)-(11+tuck)*(1-smooth(t/(.059+tuck*.006)));
  const x=u*(101+spread),z=-10+v*((v>0?131:139)+spread);
  const y=1630+w*((w>0?121:165)+spread)+.8*sin(16*theta)*r;
  return [x,y,z,[u*1.16,w,v],theta*2,.99];
 }
 strip(detail?42:24,detail?114:72,(r,c)=>scalp(c*tau,r,0));
 // Swept trailing loops around the fastening point.
 function knot(a,t,lift){
  const b=t*tau,flow=a+PI*t+.2*sin(2*b);
  const ring=37+22*cos(b)+2*sin(5*flow)+2*cos(7*flow)+lift;
  const depth=38*sin(b)+3*cos(3*flow)+2*sin(5*flow);
  const x=15+1.16*ring*sin(flow),y=1725+.76*ring*cos(flow)+.65*depth;
  const z=-101+.65*ring*cos(flow)-.76*depth;
  return [x,y,z,[sin(flow)*cos(b),.76*cos(flow)*cos(b)+.65*sin(b),.65*cos(flow)*cos(b)-.76*sin(b)],a,.58];
 }
 strip(detail?33:22,detail?68:42,(r,c)=>knot(c*tau,r,0));

 // A layered curtain. The widths are half-widths, tapering through the
 // eyebrow line. Offset part and uneven ends avoid a mirrored fringe.
 const cuts=[
  [[6,1732,31,14],[2,1709,92,11],[-2,1674,120,5],[5,1635,119,2],[20,1615,115,.08]],
  [[-5,1732,40,18],[-16,1704,95,17],[-18,1661,120,7],[-15,1629,116,3],[-5,1610,112,.04]],
  [[-10,1729,56,17],[-25,1696,101,18],[-29,1662,117,10],[-33,1630,113,4],[-46,1610,104,.05]],
  [[-18,1730,40,21],[-41,1699,90,18],[-49,1663,105,14],[-58,1626,100,6],[-75,1590,84,.05]],
  [[10,1735,34,16],[15,1700,102,19],[17,1657,120,9],[25,1626,112,4],[41,1608,108,.05]],
  [[13,1735,44,14],[30,1697,99,18],[33,1650,112,13],[51,1617,104,7],[65,1600,97,.04]],
  [[21,1730,37,22],[45,1693,90,19],[58,1652,95,12],[66,1615,91,6],[81,1588,80,.04]]
 ];
 if(wispy){
  // Arc away from the part, then split into individual tips over the brow.
  // Horizontal offsets at the hairline, mid-length and tip, then tip drop.
  const fringeShape=[
   [-1,-5,-1,3],[-3,-9,-9,6],[-6,-11,-10,3],[-3,-6,-6,3],
   [3,1,-5,7],[3,6,6,3],[3,6,6,3]
  ];
  for(const [i,path] of cuts.entries()){
   const [root,bend,tip,drop]=fringeShape[i];
   path[2][0]+=root;path[2][2]+=3;
   path[3][0]+=bend;path[3][1]+=3;path[3][2]+=2;
   path[4][0]+=tip;path[4][1]-=drop;
  }
 }
 for(const s of [-1,1]){
  for(const path of [
   [[31,1730,38,17],[62,1692,78,20],[78,1645,74,17],[86,1591,57,9],[93,1545,48,6],[80,1509,61,3],[82,1487,57,2],[92,1469,59,.04]],
   [[64,1701,41,14],[85,1659,50,13],[95,1612,32,17],[94,1566,30,12],[93,1531,28,7],[102,1506,28,.05]],
   [[41,1721,52,19],[69,1667,85,17],[78,1614,79,9],[83,1570,65,6],[86,1521,71,2],[76,1497,80,.04]],
   [[59,1694,40,17],[89,1650,32,16],[97,1614,24,15],[96,1583,16,9],[95,1551,26,1.5],[93,1539,28,.04]]
  ])cuts.push(path.map(([x,y,z,w],k)=>[s*x,y+s*k*1.25,z+s*k*.83,w]));
 }
 // Fine in-between strands break up the exposed hairline.
 const solid=cuts.length;
 if(wispy)for(const [l,r] of [[1,0],[2,1],[0,4],[4,5],[5,6],[2,3]]){
  cuts.push(cuts[l].map(([x,y,z,w],k)=>{
   const [X,Y,Z]=cuts[r][k];
   return [(x+X)/2,(y+Y)/2+2,(z+Z)/2+1.5,w*.78];
  }));
 }
 cuts.forEach((path,i)=>{
  const fibre=i>=solid,fringe=i<7||fibre;
  const point=(t,u,lift,delta)=>{
   const [x,y,z,width]=spline(path,t);
   const a=1.14*x/98,off=u*width*(wispy&&fringe?1.19:1)*(1-(fringe?.66:.48)*smooth((t-.34)/.57))+delta;
   // Bury the roots and emerge in a narrow crown around the hairline.
   const bulge=.145*width*(1-u*u)+lift-10*(1-smooth((t-.24)/.2));
   const X=x+off*cos(a)+bulge*sin(a),Z=z-off*sin(a)+bulge*cos(a);
   // Match the phase of the swept crown near the roots.
   const phase=atan2(X/101-.07*(y-1630)/121,.7*(Z+10)/131+.69*(y-1630)/121);
   return [X,y,Z,[sin(a+u*.21),Math.max(-.1,(y-1642)/115),cos(a+u*.21)],
    2*phase+.14*u*smooth((t-.45)/.35),.99];
  };
  const soft=wispy&&fringe;
  const narrowing=soft&&!fibre?[.65,.65,.83,.26,.83,.44,.26][i]:0;
  if(!fibre)strip(detail?25:14,detail?6:4,(t,c)=>{
   const u=c*2-1;
   // Fan out each fringe panel towards the part, then feather the edge
   // into fine shafts before it reaches the forehead.
   const taper=narrowing*smooth((t-.32)/.28);
   return point(t,u*(1-taper),0,0);
  });
  const count=soft&&!fibre?(detail?35:12):(detail?17:5);
  for(let k=0;k<count;k++){
   const seed=i*19+k*2.39996,root=sin(seed*5.53),extent=.953+.136*cos(4*seed);
   const w=soft?.32+.12*sin(seed*3):.44+.14*sin(seed*3);
   strip(soft?(detail?11:8):(detail?17:11),1,(r,c)=>{
    const t=r*extent*(fibre?.896:1),delta=(fringe?1.06:.85)*sin(r*4+seed)*r*r*7.5,loose=1.6+2.4*cos(seed);
    const spread=soft?(fibre?.92:.7):1;
    const bend=soft?delta*.60+sin(seed*3.1)*2.6*sin(PI*r):delta;
    const width=soft?w*(1.37-.44*smooth((r-.44)/.3)):w;
    const p=point(Math.min(1,t),root*spread,sin(PI*r)*loose+.51,bend+(c-.5)*2*width*sqrt(1-r)+.001*c);
    p[1]-=Math.max(0,t-1)*126;
    // The renderer uses U above 3.53 for skin-tinted fine hair.
    // Fade towards that tone as each shaft thins towards the end.
    p[4]=0;
    p[5]=soft?3.54+(.16+.035*sin(seed*4.1))*smooth((r-.37)/.44):0;
    return p;
   });
  }
 });
 if(detail){
  for(let i=0;i<182;i++){
   const a=1.16+3.94*(i+.59*sin(i*1.99))/181;
   strip(9,1,(r,c)=>{
    const p=scalp(a+.036*sin(3*r+a*5)*r+(c-.5)*.008*(1.001-r),.139*(1-r),0);
    p[1]-=r*r*(1.5+15*(.5+.5*sin(i*1.97)));
    p[0]*=1+.068*r; p[2]*=1+.06*r;
    return p;
   });
  }
  for(let i=0;i<218;i++){
   const a=i*2.39996;
   strip(10,1,(r,c)=>{
    const drift=(c-.5)*.0045*sin(PI*r)+.032*sin(3*r+a)*r;
    const lift=(2.8+2.6*sin(3*a))*sin(PI*r)-.7;
    if(i<66)return knot(a+drift,.15+r*.64,lift);
    return scalp(a+drift,r*(.36+.25*cos(a*4)),lift);
   });
  }
 }
 const count=xyz.length/3,joints=new Float32Array(count*4),weights=new Float32Array(count*4);
 const colors=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  joints[4*i]=source.arrays.joints[0];weights[4*i]=1;
  colors[3*i]=.038;colors[3*i+1]=.023;colors[3*i+2]=.019;
 }
 const arrays={positions:Float32Array.from(xyz),normals:Float32Array.from(normals),uv:Float32Array.from(uv),
  joints,weights,colors,morph0:new Float32Array(count*3),morph1:new Float32Array(count*3)};
 return {...source,arrays,indices:Uint32Array.from(faces),doubleSided:true};
}
