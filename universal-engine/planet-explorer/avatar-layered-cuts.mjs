// A succession of guide curves from the front hairline to the nape.
// Coordinates in millimetres in Lyra's bind frame; Mina is 11 mm lower.
// The first sample of each guide sits on the part, the last on a free end.
const envelope=[
 [[0,1667,104],[38,1661,106],[67,1640,90],[81,1594,73],[82,1520,73],[78,1450,104],[83,1380,158],[105,1300,165]],
 [[0,1726,79],[46,1720,83],[87,1682,76],[110,1610,62],[114,1527,61],[109,1447,77],[125,1350,147],[151,1268,171]],
 [[0,1765,39],[55,1755,41],[96,1703,40],[118,1622,27],[124,1544,19],[128,1480,11],[137,1398,-16],[156,1311,-109]],
 [[0,1782,-8],[51,1772,-9],[93,1726,-12],[115,1640,-21],[124,1557,-39],[124,1490,-56],[139,1380,-143],[148,1288,-178]],
 [[0,1778,-47],[38,1767,-52],[76,1728,-71],[96,1658,-91],[104,1560,-108],[111,1470,-116],[109,1366,-158],[95,1257,-171]],
 [[0,1759,-89],[20,1733,-112],[39,1689,-127],[55,1616,-134],[61,1547,-141],[68,1469,-153],[58,1379,-172],[52,1230,-175]],
 [[0,1740,-109],[0,1710,-130],[0,1655,-143],[0,1597,-149],[0,1534,-152],[0,1444,-166],[0,1357,-164],[0,1214,-164]]
];
const swept=[
 [[0,1667,104],[29,1664,95],[58,1641,79],[86,1610,20],[81,1571,-32],[92,1504,-45],[98,1409,-111],[119,1297,-175]],
 [[0,1726,79],[36,1711,78],[77,1670,65],[100,1626,12],[95,1576,-41],[103,1509,-44],[103,1413,-127],[124,1289,-169]],
 [[0,1765,39],[49,1755,41],[91,1703,36],[107,1646,-1],[104,1578,-48],[108,1511,-44],[124,1409,-141],[136,1321,-183]]
];
const clamp=x=>Math.min(1,Math.max(0,x));
function sample(path,f){
 const p=clamp(f)*(path.length-1),i=Math.min(path.length-2,Math.floor(p)),t=p-i;
 const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(i+2,path.length-1)];
 return b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
}
function normalize(v){
 const l=Math.hypot(...v)||1;
 return v.map(x=>x/l);
}
function normal(a,b){
 return normalize([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);
}
const diff=(a,b)=>a.map((x,i)=>x-b[i]);

// The asymmetric side part runs behind one ear. Shorter front sections
// on the centre part frame the cheek, leaving the eyelids unobstructed.
export function layeredCut(source,model,detail){
 const copper=model==="type39";
 if((!copper&&model!=="type38")||source.name!=="Layered hair")return source;
 // Reserve once per cached mesh. Each grid point adds at most two triangles.
 const rows=detail?40:24,cols=detail?65:37;
 const strands=detail?120:18,fringeCount=detail?31:11,steps=detail?24:16;
 const capacity=2*(rows*(cols+6+2*strands)+(detail?54*12*2:0)+4*2*fringeCount*steps);
 const pos=new Float32Array(capacity*3),norm=new Float32Array(capacity*3);
 const tex=new Float32Array(capacity*2),tri=new Uint32Array(capacity*6);
 let count=0,cursor=0;
 function vertex([x,y,z],n,angle,r){
  const i=count++,j=i*3;
  pos[j]=x*.001;pos[j+1]=(y-(copper?11:0))*.001;pos[j+2]=z*.001;
  norm[j]=n[0];norm[j+1]=n[1];norm[j+2]=n[2];
  tex[i*2]=r*Math.cos(angle);tex[i*2+1]=r*Math.sin(angle);
 }
 function cell(cols,reverse){
  const d=count-1,c=d-1,b=d-cols,a=b-1;
  tri[cursor++]=a;tri[cursor++]=reverse?b:c;tri[cursor++]=reverse?c:b;
  tri[cursor++]=b;tri[cursor++]=reverse?d:c;tri[cursor++]=reverse?c:d;
 }
 for(const side of [-1,1]){
  const tuck=copper&&side===1;
  const part=copper?31:1;
  const guides=envelope.map((path,i)=>tuck&&swept[i]?swept[i]:path);
  function position(u,t,row){
   let [x,y,z]=sample(row,u);
   const radial=Math.min(1,(1-u)*8);
   const root=clamp(1-t*2.25)*clamp((1-u)*2);
   const lift=clamp(t*14)*clamp((1-u)*10);
   const weight=clamp((t-.29)*2)*radial;
   const wave=(copper?8:5)*Math.sin(t*15+u*6+side)*weight;
   const ridge=lift*(1.55*Math.sin(u*96+t*2+side)+.6*Math.sin(u*161-t*4));

   const fly=Math.sin(u*17+side)*radial*clamp(1-t*2)*clamp(t*12);
   x=part*root+side*(x+wave+ridge*radial+.95*fly)+1.4*root*Math.sin(u*28)+1.55*root*Math.sin(u*8)+.47*root*Math.cos(123*u);
   y+=lift*clamp(1-3*t)*5+ridge*root-20*clamp((y-1679)/94)**1.4+1.1*fly;
   z+=ridge*Math.cos(u*Math.PI)+wave*.54;
   if(tuck){
    const layer=clamp((y-1600)/40)*clamp((z+5)/42);
    const radius=Math.hypot(x/99,(y-1610)/130,(z+4)/112);
    const outward=Math.max(0,1.145/radius-1)*layer*clamp(t*17);
    x+=x*outward;z+=(z+4)*outward;
    if(y<1618)z-=11*clamp((1618-y)/35)*clamp((y-1540)/48);
   }
   return [x,y,z];
  }
  // Keep a closed seam at the crown. The fine follow strands inherit
  // the frame and direction of the underlying loft at both resolutions.
  const surface=[];
  for(let i=0;i<rows;i++){
   const t=i/(rows-1);
   const row=guides.map(path=>sample(path,t));
   surface.push(Array.from({length:cols},(_,j)=>position(j/(cols-1),t,row)));
  }
  const frames=[];
  for(let i=0;i<rows;i++){
   const row=surface[i],frame=[];
   for(let j=0;j<cols;j++){
    const span=diff(row[Math.min(cols-1,j+1)],row[Math.max(0,j-1)]);
    const axis=diff(surface[Math.min(rows-1,i+1)][j],surface[Math.max(0,i-1)][j]);
    const n=normal(span,axis).map(x=>-side*x);
    frame.push(n);
    const u=j/(cols-1);
    vertex(row[j],n,u*5.8+side,1.236+.19*clamp(i*2.6/(rows-1))**1.3);
    if(j&&i)cell(cols,side<0);
   }
   frames.push(frame);
  }
  // Roll the face opening inward into the temples and jaw.
  for(let i=0;i<rows;i++){
   const t=i/(rows-1),p=surface[i][0],n=frames[i][0];
   const edge=clamp(1-t*1.7);
   for(let j=0;j<=5;j++){
    const w=j/5;
    const x=p[0]-side*(5+9*edge)*w;
    const y=p[1]+edge*6*w;
    const z=p[2]-(30+27*clamp(t*2))*w;
    const norm=normalize([n[0]-side*w*.68,n[1],n[2]]);
    vertex([x,y,z],norm,side-w*.21,1.31-.07*w);
    if(i&&j)cell(6,side>0);
   }
  }
  // Short hairs arch across the part and rejoin the crown.
  if(detail)for(let k=0;k<54;k++){
   const phase=k*2.39996+side,root=(k*.618034%1)*.64;
   const reach=5+(k%6),bend=1.5+1.4*Math.sin(phase);
   for(let i=0;i<=reach;i++){
    const t=i/reach,wave=Math.sin(t*Math.PI);
    const u=clamp(root+.038*Math.sin(phase)*t)*(cols-1);
    const j=Math.floor(u),f=u-j;
    const n=frames[i][j];
    const lift=wave*(3.6+2.4*Math.cos(phase*3));
    const p=surface[i][j].map((v,l)=>v+f*(surface[i][j+1][l]-v)+n[l]*lift);
    p[0]-=side*bend*(1-t);
    for(const sign of [-1,1]){
     const w=sign*(.025+.25*wave);
     vertex([p[0],p[1]+w,p[2]-w],n,phase+w*.01,.41);
    }
    if(i)cell(2,side<0);
   }
  }
  for(let k=1;k<=strands;k++){
   const start=k*.618034%1;
   const seed=k*11.7;
   for(let i=0;i<rows;i++){
    const t=i/(rows-1),taper=Math.sin(Math.PI*t)**.5;
    const u=clamp(start+.017*taper*Math.sin(6*t+seed))*(cols-1);
    const a=Math.min(cols-2,Math.floor(u)),f=u-a;
    const n=frames[i][a];
    const p=surface[i][a].map((v,l)=>v+(surface[i][a+1][l]-v)*f+
     n[l]*taper*(3+1.7*Math.sin(12*t+seed)+1.5*Math.cos(seed)));
    const dir=normalize(diff(surface[i][a+1],surface[i][a]));
    for(const sign of [-1,1]){
     const spread=sign*(.02+taper*(k%11 ? .35:1.45));
     vertex(p.map((v,l)=>v+spread*dir[l]),n,seed+spread*.009,.42);
    }
    if(i)cell(2,side<0);
   }
  }
  // A tapered veil follows the leading edge. Thin locks break the
  // outline in silhouette and fall at different lengths on each side.
  const fringe=tuck?[
   [[31,1668,105],[55,1657,97],[75,1640,85],[89,1625,53],[98,1619,14],[96,1587,-16]]
  ]:copper?[
   [[31,1666,106],[-15,1668,106],[-65,1641,95],[-84,1587,85],[-89,1500,86],[-85,1422,124],[-113,1330,173]]
  ]:[
   [[1,1666,106],[side*20,1650,113],[side*39,1631,110],[side*58,1615,98],[side*76,1599,93],[side*81,1550,86]],
   [[1,1667,106],[side*32,1658,113],[side*51,1633,105],[side*76,1596,101],[side*76,1540,100],[side*65,1495,110]],
   [[2,1668,106],[side*42,1660,109],[side*73,1611,88],[side*80,1555,86],[side*72,1490,95],[side*91,1430,129]]
  ];
  const flyaway=tuck?
   [[80,1649,74],[89,1627,56],[94,1612,38],[95,1592,29],[97,1570,32],[94,1552,42]]:copper?
   [[8,1666,107],[-42,1654,108],[-70,1622,102],[-80,1571,94],[-84,1520,80],[-77,1470,99]]:
   [[0,1664,106],[side*14,1643,114],[side*27,1621,118],[side*62,1608,114],[side*76,1580,104]];
  fringe.push(flyaway);
  for(const path of fringe)for(let k=0;k<fringeCount;k++){
   const phase=k*2.39996+side*.86;
   const u=(k*.618034%1)-.5;
   const length=k===0?1:.78+.21*Math.sin(phase);
   for(let i=0;i<steps;i++){
    const q=i/(steps-1),t=q*length;
    const p=sample(path,t),d=diff(sample(path,t+.002),sample(path,t-.002));
    const across=normalize([-d[1],d[0],0]);
    const fall=Math.sin(q*Math.PI)**.68;
    const width=.03+fall*(k===0?5:k%6 ? .3:1.25);
    const shift=fall*(k===0?0:31*u+3*Math.sin(t*7+phase));
    for(const sign of [-1,1]){
     const w=(shift+sign*width)*(path===flyaway ? .37:1);
     const point=p.map((v,j)=>v+across[j]*w);
     point[2]+=fall*(3.5*Math.cos(phase)+4)-Math.abs(w)*.12;
     if(path===flyaway)point[0]+=3*fall*Math.sin(q*7+phase);
     vertex(point,normalize([side*.32+w*.045,.3*(1-t),1]),phase+sign*width*.02,.42);
    }
    if(i)cell(2,true);
   }
  }
 }
 // The authored hair primitive is rigidly bound to the head. Reuse
 // its joint, weight, colour and zero-morph channels for every vertex.
 const arrays={positions:pos.subarray(0,3*count),normals:norm.subarray(0,3*count),uv:tex.subarray(0,2*count)};
 for(const [key,buffer] of Object.entries(source.arrays)){
  if(arrays[key])continue;
  const width=buffer.length*3/source.arrays.positions.length;
  const values=arrays[key]=new buffer.constructor(count*width);
  values.set(buffer.subarray(0,width));
  for(let i=width;i<values.length;i*=2)values.copyWithin(i,0,i);
 }
 return {...source,arrays,indices:tri.subarray(0,cursor)};
}
