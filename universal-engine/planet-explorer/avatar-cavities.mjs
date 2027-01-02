import {jawSkin,jawUnit,lipTrack} from "./avatar-jaw.mjs?v=jaw18";
// Compact V10 topology. Preserve the authored lid rim, eye palette indices
// and lip borders. All dimensions use the actor's own rest scale.
export function buildCavities(layers,mm){
 const skull=[...layers.values()].find(p=>p.name==="Face and skull");
 const face=[...layers.values()].find(p=>p.name==="Eyes, brows and lips");
 if(!face||!skull||skull.arrays.positions.length!==5600*3||
    skull.indices.length!==33120||face.arrays.positions.length!==3660*3||
    face.textureImage!=null||skull.textureImage!=null)return;
 const head=skull.arrays,src=face.arrays;
 const mid=2397,upper=2747;
 const width=(src.positions[3*2414]-src.positions[3*2380])/2;
 const y0=(src.positions[mid*3+1]+src.positions[upper*3+1])*.5;
 const z0=src.positions[mid*3+2];
 if(!(width>16*mm&&width<45*mm&&Math.abs(head.positions[3601]-y0)<12*mm))return;
 // Untextured parts store jaw displacement and tongue excursion in spare UVs.
 head.uv=new Float32Array(head.uv.length);
 const cut=[];
 for(let i=0;i<skull.indices.length;i+=3){
  const tri=skull.indices.subarray(i,i+3);
  if(tri.every(k=>(k>=1200&&k<1360)&&(k%80<=5||k%80>=75)))continue;
  cut.push(...tri);
 }
 skull.indices=new Uint32Array(cut);
 for(let k=0;k<5600;k++){
  const j=k*3,x=Math.abs(head.positions[j])/width,y=(head.positions[j+1]-y0)/mm;
  // The second channel drives cheek skin near a moving mouth corner.
  // Its exact border values are shared with the lip grid below.
  if(head.positions[j+2]>0){
   const side=(x-1)/.43,height=y/11;
   head.uv[2*k+1]=Math.exp(-side*side-height*height);
  }
  head.uv[2*k]=jawUnit(mm)*jawSkin(x*width/mm,y,head.positions[j+2]/mm);
 }
 // Put the edges of the skin opening under the upper and lower vermilion.
 for(const top of [false,true])for(let i=-5;i<=5;i++){
  const k=(top?1280:1200)+(i+80)%80,col=Math.round(17+i*3.4),lip=(top?3010:2100)+col;
  const d=1-((col-17)/17)**2;
  for(let j=0;j<3;j++){
   head.positions[3*k+j]=src.positions[3*lip+j]+(j===2?-.32*mm:j===1?(top?-1.6:1.6)*Math.sqrt(d)*mm:0);
   head.morph1[3*k+j]=src.morph1[3*lip+j];
  }
  head.positions[3*k+1]-=4.4*mm*(1-d);
  const edge=Math.abs(col-17)/17;
  const u=Math.max(0,(edge-.12)/.88);
  head.uv[k*2+1]=u*u*(3-2*u);
  head.uv[k*2]=lipTrack(mm,edge,top);
 }
 const a=Object.fromEntries(Object.entries(src).map(([k,v])=>[k,Array.from(v)]));
 a.uv.fill(0);
 // Relax the corners at rest. Bring both wet margins together; the
 // existing smile target and the independent jaw track can separate them.
 for(let c=0;c<35;c++){
  const lo=2380+c,hi=2730+c;
  const gap=src.positions[3*hi+1]-src.positions[3*lo+1];
  const corner=mm*4.4*((c-17)/17)**2;
  for(let row=0;row<27;row++){
   const i=2100+35*row+c;
   const seal=row<9?row/8:row>=18?(row-26)/8:0;
   a.positions[3*i+1]+=(gap*.51)*seal-corner;
   const border=Math.min(row,26-row,8)/8;
   const dome=Math.sin(Math.PI*border);
   const breadth=1-((c-17)/17)**2;
   a.positions[3*i+2]+=mm*breadth*(row<9?.88:.59)*dome;
   const shade=(1-.26*border**4)*(1-.24*(1-breadth)**2);
   for(let j=0;j<3;j++)a.colors[3*i+j]*=shade;
  }
 }
 const ids=[];
 // Remove the old mouth stripe and the flat tooth decal.
 for(let i=0;i<face.indices.length;i+=3){
  const tri=face.indices.subarray(i,i+3);
  if(tri.some(k=>k>=2415&&k<2730||k>=3045&&k<3360))continue;
  ids.push(...tri);
 }
 for(let i=2100;i<3045;i++){
  a.uv[2*i]=lipTrack(mm,Math.abs(i%35-17)/17,i>=2415);
 }
 const unit=v=>{const len=Math.hypot(...v)||1;return v.map(x=>x/len);};
 const pos=k=>a.positions.slice(k*3,k*3+3);
 const add=(p,n,color,dy=0,lift=0,ref=mid,follow=0)=>{
  const k=a.positions.length/3;
  a.positions.push(...p);a.normals.push(...unit(n));a.colors.push(...color);
  a.uv.push(dy,lift);
  for(const key of ["weights","joints"])a[key].push(...src[key].subarray(ref*4,ref*4+4));
  for(const key of ["morph0","morph1"])for(let j=0;j<3;j++)a[key].push(src[key][3*ref+j]*follow);
  return k;
 };
 const quad=(a,b,c,d)=>ids.push(a,b,c,a,c,d);
 const tau=Math.PI*2;
 // Fixed spherical eyes. Keep the eye palette grid on the anterior cap;
 // close each latitude around the posterior pole, with no blink deformation.
 const globes=[];
 for(const start of [0,1050]){
  const rim=[];
  for(let c=0;c<35;c++)rim.push(start+c);
  for(let r=1;r<=12;r++)rim.push(start+35*r+34);
  for(let c=33;c>=0;c--)rim.push(start+420+c);
  for(let r=11;r>0;r--)rim.push(start+35*r);
  // Ease the temporal ends onto the sphere before fitting the lid rims.
  // Use the same map for the aperture, lid tissue and attached lashes.
  const side=start?1:-1;
  const midline=Array.from({length:35},(_,c)=>pos(start+210+c)[1]);
  for(let j=0;j<955;j++){
   const lash=j>=805;
   const i=lash?3360+(start?150:0)+j-805:start+j;
   const col=lash?2+Math.floor((j-805)/5):j%35;
   const edge=start?34-col:col;
   if(edge>11)continue;
   const t=1-edge/12,w=t*t;
   const y=midline[col];
   if(j<455){
    // Fade the exposed sclera into the moist lid margin at the canthus.
    const shade=Math.exp(-.16*edge*edge);
    for(let k=0;k<3;k++)a.colors[3*i+k]*=1-shade*[.35,.56,.58][k];
   }
   a.positions[3*i]-=side*mm*(4.6*w+.6*Math.exp(-edge*edge));
   const dy=a.positions[3*i+1]-y;
   const curve=.66*Math.sin(edge*Math.PI/12)**2;
   a.positions[3*i+1]=y-mm*.48*w+dy*(1-.28*w)+mm*curve*(dy<0?1:.18);

  }
  // Retain each actor's iris hue; the shader projects the pupil on the sphere.
  const pigment=[0,1,2].map(k=>[222,223,231,232].reduce((sum,col)=>sum+src.colors[3*(start+col)+k],0)/4);
  const apex=pos(start+227),radius=mm*30;
  const center=[apex[0]*.87,apex[1],apex[2]+mm*2.3-radius];
  for(let i=start;i<start+455;i++){
   const dx=a.positions[3*i]-center[0],dy=a.positions[3*i+1]-center[1];
   const v=unit([dx,dy,Math.sqrt(Math.max(0,radius*radius-dx*dx-dy*dy))]);
   for(let k=0;k<3;k++){
    a.positions[i*3+k]=center[k]+radius*v[k];
    a.colors[3*i+k]=pigment[k];
    a.normals[i*3+k]=v[k];a.morph0[i*3+k]=a.morph1[i*3+k]=0;
   }
  }
  const first=a.positions.length/3;
  for(let r=1;r<=9;r++){
   for(const ref of rim){
    const q=pos(ref),dx=q[0]-center[0],dy=q[1]-center[1];
    const phi=Math.atan2(dy,dx),theta=Math.atan2(Math.hypot(dx,dy),q[2]-center[2]);
    const angle=theta+(Math.PI-theta)*r/10;
    const v=[Math.sin(angle)*Math.cos(phi),Math.sin(angle)*Math.sin(phi),Math.cos(angle)];
    add(v.map((x,j)=>center[j]+radius*x),v,[.48,.42,.38],0,0,ref);
   }
   for(let j=0;j<rim.length;j++){
    const k=(j+1)%rim.length,b=first+(r-1)*rim.length;
    quad(r===1?rim[k]:b+k-rim.length,r===1?rim[j]:b+j-rim.length,b+j,b+k);
   }
  }
  const pole=add([center[0],center[1],center[2]-radius],[0,0,-1],[.32,.23,.19],0,0,start);
  for(let j=0;j<rim.length;j++)ids.push(pole-rim.length+(j+1)%rim.length,pole-rim.length+j,pole);
  globes.push({start,first,pole,center,radius});
  // Keep the lid edges and lash roots just outside the corneal surface.
  for(let j=0;j<500;j++){
   const i=j<350?start+455+j:3360+(start?150:0)+j-350;
   const offset=3*i;
   const outside=(x,y)=>center[2]+Math.sqrt(Math.max(0,radius**2-(x-center[0])**2-(y-center[1])**2))+.38*mm;
   const x=a.positions[offset],y=a.positions[offset+1],z=a.positions[offset+2];
   const col=j<350?j%35:2+Math.floor((j-350)/5);
   const outer=Math.max(0,1-(start?34-col:col)/7);
   const open=Math.max(z,outside(x,y))+.22*outer*mm;
   if(j<350){
    const row=Math.floor(j/35),upper=row>=5;
    const seam=pos(start+col)[1]*.77+pos(start+420+col)[1]*.23;
    const amount=upper?(9-row)/4:(row/4);
    if(outer>0){
     const weight=outer*outer*amount;
     const tone=upper?.77:.88;
     for(let k=0;k<3;k++)a.colors[offset+k]+=(a.colors[3*(start+(upper?770:455)+col)+k]*tone-a.colors[offset+k])*weight;
    }
    a.morph0[offset]=0;
    a.morph0[offset+1]=(seam-y+(upper?-.24:.24)*mm)*amount;
    // Distribute the lid tissue between the crease and the closing line.
    if(amount>0&&amount<1){
     const edge=pos(start+(upper?770:455)+col)[1];
     a.morph0[offset+1]=edge+(seam-edge)*amount-y;
    }
   }else{
    const root=start+630+2+Math.floor((j-350)/5);
    a.morph0[offset]=0;
    a.morph0[offset+1]=a.morph0[3*root+1]-(j%5===4?3.5:j%5>=2?1.5:0)*mm;
   }
   const closed=Math.max(z+a.morph0[offset+2],outside(x+a.morph0[offset],y+a.morph0[offset+1])+.75*mm);
   a.positions[offset+2]=open;a.morph0[offset+2]=closed-open;
   if(j<350&&outer===1){
    const row=Math.floor(j/35);
    if(row===4||row===5){
     a.positions[offset+1]=midline[col]-mm*.48;
     a.morph0[offset+1]=0;
     a.morph0[offset+2]=0;
    }
   }
  }
 }
 const mouthStart=a.positions.length/3;
 // A continuous mucosal lining from both lips to the back of the mouth.
 const path=[...Array.from({length:35},(_,i)=>2380+i),...Array.from({length:35},(_,i)=>2764-i)];
 let last=path;
 for(const depth of [1.2,5,15,31,48]){
  const t=depth/48;
  const row=path.map((ref,i)=>{
   const p=pos(ref),top=i>=35,side=(ref%35-17)/17;
   const c=1-Math.abs(side)**2;
   const shade=.52*Math.exp(-depth/9)+.025;
   return add([p[0]*(1-.27*t),p[1]+(top?1:-1)*mm*Math.min(depth*.6,8)*c,p[2]-depth*mm],
    [-side,top?-1:1,.2],[shade*.36,shade*.047,shade*.048],a.uv[ref*2]*(1-t),0,ref,1-t);
  });
  for(let j=0;j<70;j++){const k=(j+1)%70;quad(last[j],last[k],row[k],row[j]);}
  last=row;
 }
 const throat=add([0,y0,z0-56*mm],[0,0,1],[.009,.001,.003]);
 for(let j=0;j<70;j++)ids.push(last[j],last[(j+1)%70],throat);
 const teeth=[];
 const arches=[[0,.294,.526,.762,1.002,1.245,1.482],[0,.222,.46,.717,.98,1.237,1.482]];
 const enamel=[.80,.98,1,.64,.6,.5],incline=[-.86,-.21,.02,.19,.28,.30];
 const point=(x,y,z)=>[x*width/29,y0+y*mm,z0+z*mm];
 // Incisors, canines and premolars follow two parabolic dental arches.
 for(const lower of [false,true]){
  const sign=lower?-1:1,jaw=lower?jawUnit(mm):0;
  for(const side of [-1,1])for(let tooth=0;tooth<6;tooth++){
   // A wider upper central incisor, shorter lateral and tapered canine.
   // Accumulate angular widths to preserve contact along the dental arch.
   const ends=arches[Number(lower)];
   const angle=(ends[tooth]+ends[tooth+1])*.5,ca=Math.cos(angle),sa=Math.sin(angle)*side;
   const halfSpan=Math.tan(angle-ends[tooth]);
   const radius=lower?24:26,h=tooth===2?8:7;
   const edge=(lower?[.02,.19,-.22,.18,.25,.34]:[-.38,.49,-.06,.31,.49,.7])[tooth];
   const x=radius*sa,z=radius*ca-34;
   const first=a.positions.length/3;
   for(const [row,[y,w,d]] of [[-.1,.66,.48],[.35,.95,.76],[2,1,1],[h,.91,1],[h+1,.74,.8],[h+4,1.3,1.2]].entries()){
    for(let k=0;k<12;k++){
     const u=k*tau/12,s=Math.sin(u),c=Math.cos(u);
     const soft=v=>Math.sign(v)*Math.pow(Math.abs(v),.56);
     const across=soft(s)*(radius+1.35)*halfSpan*w,deep=soft(c)*2.35*d;
     const tip=tooth===2?.93*Math.abs(s):.33*s*s+.16*s*side;
     const height=sign*(y+(lower?1.7:-1.25)+(edge+tip+.08*side)*Math.max(0,1-row*.33));
     // Side walls and the gum line receive less bounce than the front.
     const shade=(lower?.265:.55)*Math.exp(-.10*tooth*tooth)*
      enamel[row]*(1-.24*Math.pow(Math.abs(s),5));
     const color=row>=4?[.22,.049,.055]:[shade,shade*.947,shade*(row<2?.90:.855)];
     const v=add(point(x+ca*across+sa*deep,height,z-sa*across+ca*deep),
      [ca*s*s*s+sa*c,sign*incline[row],ca*c-sa*s*s*s],color,jaw);
     if(row){const b=k===11?v-11:v+1; if(lower)quad(v-12,v,b,b-12);else quad(v-12,b-12,b,v);}
    }
   }
   for(let j=1;j<11;j++)ids.push(first,first+j,first+j+1);
   teeth.push({first,lower});
  }
 }
 const tongue=a.positions.length/3;
 for(let r=0;r<=16;r++)for(let k=0;k<32;k++){
  const lat=(r/16-.5)*Math.PI,lon=k*tau/32;
  const x=Math.cos(lat)*Math.sin(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.cos(lon);
  const groove=Math.exp(-x*x*95)*Math.max(0,y);
  const shade=.37+.63*Math.max(0,z);
  const v=add(point(18*x,-8+5.6*y+1.6*z-.38*groove,-28+16*z),[x,y*2,z],
   [shade*(.184-.028*groove),shade*.037,shade*.045],jawUnit(mm)*(.56+.05*z),mm*(1+z)*2.3);
  if(r){const b=k===31?v-31:v+1;quad(v-32,b-32,b,v);}
 }
 face.arrays=Object.fromEntries(Object.entries(a).map(([k,v])=>[k,new Float32Array(v)]));
 face.indices=new Uint32Array(ids);
 face.cavities={globes,mouthStart,teeth,tongue};skull.jaw=true;
 sculptNares(skull,mm);
}

// The eyeball never morphs. Its two unused GPU morph slots can carry
// the local lower and upper rim heights instead, with no extra attributes.
// Keep the CPU globe untouched so it remains a sphere in every expression.
export function apertureStreams(source,data){
 if(!source.cavities||!data.morph0||!data.morph1)return data;
 const {positions:p,morph0:blink,morph1:smile}=data;
 const out={...data,morph0:blink.slice(),morph1:smile.slice()};
 for(const {start} of source.cavities.globes){
  for(const [stream,rim] of [[out.morph0,595],[out.morph1,630]]){
   for(let col=0;col<35;col++){
    const y=3*(start+rim+col)+1;
    for(let row=0;row<13;row++){
     const j=3*(start+35*row+col);
     stream[j]=p[y];stream[j+1]=blink[y];stream[j+2]=smile[y];
    }
   }
  }
 }
 return out;
}

// The shader needs the customized globe, not the default sphere. Recover
// its center from the apex after the sphere fit and cache once per mesh.
export function eyeShells(source,data){
 if(!source.cavities)return null;
 return source.cavities.globes.map(({start,center,radius})=>{
  if(!data||data.positions===source.arrays.positions)return new Float32Array([...center,radius]);
  const r=radius*(data.radiusScale??1),j=3*(start+227);
  return new Float32Array([0,1,2].map(k=>data.positions[j+k]-r*data.normals[j+k]).concat(r));
 });
}

/** Keep fitted eye sockets customizable without stretching the globe itself. */
export function fitSpheres(source,data){
 if(!source.cavities||!data||data.positions===source.arrays.positions)return data;
 for(const {start,first,pole,center,radius:originalRadius} of source.cavities.globes){
  const radius=originalRadius*(data.radiusScale??1);
  const at=(start+227)*3;
  const anchor=center.map((x,k)=>x+data.positions[at+k]-source.arrays.positions[at+k]);
  // Keep the corneal apex seated against the lid as the radius changes.
  anchor[2]+=originalRadius-radius;
  for(const [lo,hi] of [[start,start+455],[first,pole+1]])for(let i=lo;i<hi;i++){
   const j=3*i;
   const offset=anchor.map((v,k)=>data.positions[j+k]-v);
   const len=Math.hypot(...offset)||1;
   for(let k=0;k<3;k++){
    data.normals[j+k]=offset[k]/len;
    data.positions[j+k]=anchor[k]+radius*data.normals[j+k];
    data.morph0[j+k]=data.morph1[j+k]=0;
   }
  }
 }
 return data;
}

// Replace two small patches of the 80-column V10 face grid. The original
// midline is shared by both openings and forms the columella.
function sculptNares(skull,mm){
 const src=skull.arrays;
 const at=(r,c)=>r*80+(c+80)%80;
 const border=[[20,0],[20,1],[20,2],[20,3],[21,3],[22,3],[23,3],
  [24,3],[24,2],[24,1],[24,0],[23,0],[22,0],[21,0]];
 const count=src.positions.length/3,steps=border.length;
 const rings=[
  // Lateral radius, vertical radius, depth shift, brightness.
  [8.3,5.5,-.55,1],[6.85,3.65,-.05,1],[5.02,2.32,.12,.94],
  [3.94,1.99,-.21,.58],[3.32,1.53,-2.15,.18],[2.85,.86,-5.6,.044]
 ];
 const total=count+2*(steps*rings.length+1);
 const a=Object.fromEntries(Object.entries(src).map(([key,buf])=>{
  const next=new Float32Array(total*buf.length/count);next.set(buf);return [key,next];
 }));
 const idx=[];
 for(let i=0;i<skull.indices.length;i+=3){
  const tri=skull.indices.subarray(i,i+3);
  if(!tri.every(v=>v>=1600&&v<2000&&(v%80<=3||v%80>=77)))idx.push(...tri);
 }
 // Feather the hard transition from the alar rim into the upper lip.
 for(const side of [-1,1])for(let r=20;r<=24;r++)for(let c=1;c<=3;c++){
  if(r!==20&&r!==24&&c!==3)continue;
  const i=at(r,c*side),weight=c===3?.43:.24;
  for(let k=0;k<3;k++){
   const mean=(src.positions[3*(i-1)+k]+src.positions[3*(i+1)+k]+
    src.positions[3*(i-80)+k]+src.positions[3*(i+80)+k])*.25;
   a.positions[3*i+k]+=weight*(mean-src.positions[3*i+k]);
  }
 }
 const centers=[];
 let next=count;
 for(const side of [-1,1]){
  let prev=border.map(([r,c])=>at(r,c*side));
  const ref=at(22,side),skin=at(24,side*2);
  // Track the underside of the ala toward the upper lip. Translate the
  // whole inner cavity so its depth stays fixed; the two outer rings
  // feather the offset back to the original facial grid below.
  const y0=src.positions[ref*3+1]-3.90*mm;
  const z0=src.positions[ref*3+2]-.12*mm;
  function add(u,v,depth,shade){
   const i=next++;
   for(const key of ["joints","weights","morph0","morph1"]){
    const w=key.startsWith("morph")?3:4;
    a[key].set(src[key].subarray(ref*w,ref*w+w),i*w);
   }
   a.positions.set([side*(9.25+u)*mm,y0+(v-.17*u-.76*depth)*mm,z0+((1.28+.15*Math.tanh(v))*v-.52*u+depth)*mm],3*i);
   for(let k=0;k<3;k++)a.colors[3*i+k]=src.colors[3*skin+k]*shade;
   return i;
  }
  function tri(i,j,k){if(side>0)idx.push(i,j,k);else idx.push(i,k,j);}
  for(const [rx,ry,d,s] of rings){
   const row=border.map(([r,c])=>{
    const phi=Math.atan2((r-22)/2,(c-1.5)/1.5);
    const u=Math.cos(phi),v=Math.sin(phi);
    // Blend the alar transition into the surrounding cheek and columella.
    const i=add(rx*u,ry*v*(1+.24*u),d,s),edge=at(r,side*c);
    const blend=rx>8?.51:rx>6?.13:0;
    for(let k=0;k<3;k++)a.positions[3*i+k]+=blend*(src.positions[3*edge+k]-a.positions[3*i+k]);
    return i;
   });
   for(let k=0;k<steps;k++){
    const j=(k+1)%steps;
    tri(prev[k],prev[j],row[j]);tri(prev[k],row[j],row[k]);
   }
   prev=row;
  }
  // Preserve room for the skin between the lowered opening and lip.
  // On flatter noses the first row could otherwise fold onto the border.
  const start=next-steps*rings.length;
  for(const c of [1,2]){
   const bottom=at(20,side*c),lip=at(19,side*c),outer=start+c,inner=outer+steps;
   const y=k=>a.positions[3*k+1];
   const span=y(inner)-y(lip);
   a.positions[3*bottom+1]=y(lip)+.46*span;
   a.positions[3*outer+1]=y(lip)+.74*span;
   const z=k=>a.positions[3*k+2];
   a.positions[3*bottom+2]=.48*z(bottom)+.52*(.78*z(lip)+.22*z(inner));
   a.positions[3*outer+2]=.30*z(outer)+.70*(.54*z(bottom)+.46*z(inner));
  }
  const base=add(0,0,-6.7,.018);centers.push(base);
  for(let k=0;k<steps;k++)tri(prev[k],prev[(k+1)%steps],base);
 }
 skull.arrays=a;skull.indices=new Uint32Array(idx);skull.nares=centers;
}
