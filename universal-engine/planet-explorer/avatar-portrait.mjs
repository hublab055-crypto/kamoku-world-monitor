import {buildCavities} from "./avatar-cavities.mjs?v=portrait21";
// In the compact V10 rig the face and its expression deltas share one rest frame.
// All dimensions below are millimetres in that frame.
const bell=x=>Math.exp(-x*x);
const clamp=x=>Math.max(0,Math.min(1,x));
export function hasPortraitGrid(p){
 const g=p?.gaze;
 return p?.name==="Eyes, brows and lips"&&p.arrays?.positions?.length===3360*3&&
  g?.columns===35&&g.ranges?.length===2&&g.ranges.every(([start,count],i)=>start===1050*i&&count===455);
}
export function portraitMeshes(rig){
 const result=new Map();
 const l=rig?.faceLandmarks;
 if(!rig?.isV10||!l||l.length<6||!l.every(Number.isFinite)||l[0]<=0)return result;
 const [scale,lift,eyeX,eyeY,noseY,mouthY]=l;
 const parts=rig.primitives.filter(p=>["Face and skull","Neck and ears","Eyes, brows and lips"].includes(p.name));
 if(!parts.some(hasPortraitGrid))return result;
 const hair=rig.primitives.find(p=>p.name==="Layered hair");
 if(hair&&hair.textureImage==null){
  const uv=hairFlow(hair);
  if(uv)result.set(hair,{...hair,arrays:{...hair.arrays,uv}});
 }
 const mm=scale/1000;
 for(const p of parts){
  const a={...p.arrays},neck=p.name==="Neck and ears",features=hasPortraitGrid(p);
  if(neck&&a.positions.length!==1160*3)continue;
  for(const key of ["positions","normals","colors","morph0","morph1"])if(a[key])a[key]=a[key].slice();
  function surface(X,Y,Z,i){
   const x=Math.abs(X/mm),side=Math.sign(X),y=Y/mm-lift*1000,z=Z/mm;
   let dx=0,dy=0,dz=0,tone=1;
   if(!neck){
    // Ease the very narrow bottom rings into a rounded mandibular arc.
    const below=clamp((mouthY*1000-y-27)/51);
    dy=6*Math.log1p(Math.exp((mouthY*1000-y-52)/6));
    // Round the underside where a small number of rings converge.
    dy+=2.7*bell(x/15)*bell((y-mouthY*1000+54)/15);
    dx=x*.24*below*below;
   }
   if(neck){
    if(i<240){
     // Paired sternocleidomastoids diverge toward the mastoid process.
     const h=clamp((y-1420)/128),front=clamp((z+18)/30);
     const tendon=bell((x-12-34*h)/9)*Math.sin(Math.PI*h);
     dz=front*(2.2*tendon+1.3*bell(x/14)*bell((y-1490)/17));
     tone-=.045*tendon;
    }else{
     // Helix, antihelix, concha and tragus on the lateral surface.
     const v=(y-1604)/31,u=(z+12+v*6)/16;
     const r=Math.hypot(u,v),outer=clamp((x-(scale<1?95:101))/9);
     const bowl=bell((u-.12)/.46)*bell((v+.09)/.45);
     const ridge=bell((r-.81)/.13)+.72*bell((u+.32-.28*v)/.16)*bell(v/.65);
     dx=outer*(1.55*ridge-2.85*bowl+1.7*bell((u-.63)/.2)*bell((v+.08)/.23));
     tone+=outer*(.05*ridge-.28*bowl);
    }
   }else if(z>42){
    const front=clamp((z-42)/40),nose=y-1000*noseY,mouth=y-1000*mouthY;
    const eye=y-1000*eyeY,ex=x-1000*eyeX;
    const ala=bell((x-14)/6.7)*bell((nose+7)/6.5);
    const nostril=bell((x-10)/4.6)*bell((nose+10)/3.4);
    const philtrum=bell((mouth-13)/8)*(bell((x-4)/2.6)-.8*bell(x/2.7));
    const fold=bell((x-17+.48*(nose+10))/4)*bell((mouth-12)/18);
    const lid=bell((eye+13+.003*ex*ex)/3.3)*bell(ex/22);
    dz=front*(1.65*ala-1.05*nostril+.45*philtrum-.27*fold+.35*lid
      -.97*bell((mouth+15)/5)*bell(x/21)+1.1*bell((mouth+31)/12)*bell(x/24));
    // Compress the same orbital field on the skull, eyelids, globe and morphs.
    const orbit=bell((ex/37)**2)*bell((eye/21)**2)*front;
    dx-=orbit*(.225*ex+3.2)*clamp(x/14);
    dy-=orbit*(.236*eye+.45);
    const arch=bell((eye-25)/9)*bell(ex/29);
    dy+=front*arch*(1.5*bell((ex-8)/18)-.6*bell((ex-23)/14));
    const cheek=bell((x-52)/34)*bell((eye+28)/27);
    const socket=bell(ex/27)*bell(eye/16);
    const hollow=bell((x-64)/21)*bell((mouth-5)/26);
    const bridge=bell(x/14)*bell((nose-19)/26);
    dz+=front*(1.25*cheek-1.55*socket+1.15*arch-.72*hollow+1.35*bridge);
    dx+=front*(.48*cheek-.38*hollow);
    if(!features)dx-=2.1*bell((y-1530)/30)*bell((x-80)/26);
    dy+=front*1.12*cheek;
    dz+=front*.85*cheek;
    tone-=front*(.16*bell((eye-63)/18)+.17*bell((x-82)/12)*bell((eye-7)/50)+.11*socket+.03*hollow+.10*bell(ex/21)*bell((eye+10)/6)
     +.16*bell(x/17)*bell((nose+13)/5)+.1*bell(x/18)*bell((mouth+11)/5));
    // Recess only the facial shell behind the upper corneal arc.
    if(!features)dz-=front*(5.7*bell((ex/23)**2)*bell((eye-8)/8.8)
      +6.1*bell((ex+19)/10)*bell((eye+2)/8));
    // Support the upper lip with a gradual maxillary arc and ease the
    // transition into the philtrum. Keep the mouth seam shared.
    dz+=front*bell(x/23)*(2.65*bell((mouth-16)/10)+
      1.35*bell((mouth-5)/5)-.86*bell((mouth+5)/5)+.75*bell((mouth+14)/8));
    const lip=bell((x/27)**2)*bell(mouth/9);
    dy+=front*mouth*lip*.74;
    dz+=front*(1.65*lip+.9*bell((mouth+4)/3)*bell(x/17));
    tone-=front*(.34*nostril+.035*fold+.085*lid+.05*lip);
    if(features&&i>=2100&&a.colors[i*3+1]<a.colors[i*3]*.65)tone*=.91;
    if(features&&i<2100){
     const q=i%1050;
     // Keep lid margins, lash roots and the globe aperture in one frame.
     if(q<805){
      dx-=.107*(.775*ex-3.2)+1.18;
      dy+=.38*bell((ex+6)/13)*bell((eye-8)/6)+1.05*bell((ex+23)/9);
     }
     if(q<455)dz+=1.25*Math.sin(Math.PI*(q%35)/34)*Math.sin(Math.PI*Math.floor(q/35)/12);
     if(q>=455&&q<805)dy-=1.15*bell((ex-21)/11);
     if(q>=630&&q<665)tone*=.56;
     if(q>=665&&q<700)tone*=.76;
     if(q>=805){
      // Ease the brow arch into the temples and soften the inner edges.
      tone*=1.06+.18*bell((ex+17)/8);
      dy+=1.8*bell((ex+13)/10)-1.25*bell((ex-16)/11);
      dy-=.32*(eye-25);
      // Spread the coverage grid around the arch without moving the centre.
      const across=(Math.floor(q/35)-26)/3;
      dy+=1.6*across*Math.sin(Math.PI*(q%35)/34)**.45;
      dz+=.24*(1-across*across);
     }
     if(q<455)tone*=.92-.25*Math.pow(Math.floor(q/35)/12,3);
    }
   }
   return [X+side*dx*mm,Y+dy*mm,Z+dz*mm,tone];
  }
  const pos=a.positions;
  for(let j=0;j<pos.length;j+=3){
   const x=pos[j],y=pos[j+1],z=pos[j+2],v=surface(x,y,z,j/3);
   for(const key of ["morph0","morph1"]){
    const d=a[key];if(!d||!(d[j]||d[j+1]||d[j+2]))continue;
    const end=surface(x+d[j],y+d[j+1],z+d[j+2],j/3);
    for(let k=0;k<3;k++)d[j+k]=end[k]-v[k];
   }
   for(let k=0;k<3;k++){pos[j+k]=v[k];a.colors[j+k]*=v[3];}
   if(!neck&&!features&&z>42*mm){
    const cx=Math.abs(x/mm),cy=y/mm-lift*1000;
    const flush=bell((cx-47)/27)*bell((cy-eyeY*1000+30)/20)+.56*bell(cx/18)*bell((cy-noseY*1000)/15);
    const tint=bell((cx-54)/24)*bell((cy-eyeY*1000+28)/18);
    a.colors[j]*=1+.035*tint;
    a.colors[j+1]*=1-.078*flush-.044*tint;a.colors[j+2]*=1-.049*flush;
   }
  }
  // Fair only the lower jaw rings. Keep oral boundaries and expression
  // deltas out of the filter so lip sync remains anchored to the teeth.
  if(!neck&&!features&&pos.length===5600*3){
   for(let pass=0;pass<4;pass++){
    const prev=pos.slice(0,80*17*3);
    for(let r=1;r<16;r++)for(let c=0;c<80;c++){
     const i=3*(80*r+c),side=clamp((Math.abs(prev[i]/mm)-24)/28);
     const w=.66*clamp((16-r)/4)*(r<10?1:side);
     for(let k=i;k<i+3;k++)pos[k]+=w*((prev[k-240]+prev[k+240])*.5-prev[k]);
    }
   }
  }
  rebuild(pos,p.indices,a.normals);
  const detail={...p,arrays:a};
  result.set(p,features?withLashes(detail,mm):detail);
 }
 buildCavities(result,mm);
 for(const mesh of result.values())if(mesh.nares){
  const {positions,normals}=mesh.arrays;
  rebuild(positions,mesh.indices,normals);
 }
 return result;
}
function rebuild(p,idx,n){
 const sums=new Float32Array(n.length);
 for(let i=0;i<idx.length;i+=3){
  const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
  for(let k=0;k<3;k++){
   const s=(k+1)%3,t=(k+2)%3;
   const v=(p[b+s]-p[a+s])*(p[c+t]-p[a+t])-(p[b+t]-p[a+t])*(p[c+s]-p[a+s]);
   sums[a+k]+=v;sums[b+k]+=v;sums[c+k]+=v;
  }
 }
 for(let j=0;j<n.length;j+=3){
  const len=Math.hypot(sums[j],sums[j+1],sums[j+2]);
  if(len<1e-12)continue;
  const sign=sums[j]*n[j]+sums[j+1]*n[j+1]+sums[j+2]*n[j+2]<0?-1:1;
  for(let k=0;k<3;k++)n[j+k]=sign*sums[j+k]/len;
 }
}

// Recover flow around each authored strip. Encode circular phase to avoid a
// discontinuity where the first and last columns meet on a closed lock.
export function hairFlow(p){
 const t=p.indices,count=p.arrays.positions.length/3;
 const uv=new Float32Array(count*2);
 let mapped=0;
 for(let j=0;j+5<t.length;){
  const reversed=t[j]>t[j+1]&&t[j+1]===t[j+2]+1;
  const start=reversed?t[j+2]:t[j],forward=t[j+1]===start+1;
  const step=forward?t[j+2]-start-1:t[j+1]-start;
  if(reversed){
   const width=t[j]-start-1;
   if(start+2*width<=count&&width>=5&&width<=160&&j+6*(width-1)<=t.length&&t[j+6*(width-2)+2]===start+width-2){
    for(let k=0;k<2*width;k++){
     const phase=Math.PI*(k%width)/width;
     uv[2*(start+k)]=.01*width*Math.cos(phase);uv[2*(start+k)+1]=.01*width*Math.sin(phase);
    }
    mapped+=width*2;j+=6*(width-1);continue;
   }
   j+=3;continue;
  }
  if(step<5||step>160||t[j+2]!==start+step+1){j+=3;continue;}
  const closed=forward&&t[j+6*(step-1)+1]===start;
  const cells=closed?step:step-1;
  let rows=0;
  while(j+cells*6<=t.length&&t[j]===start+rows*step&&
    t[j+2]===t[j]+step+1&&t[j+6*(cells-1)]===t[j]+cells-1){
   rows++;j+=cells*6;
  }
  if(!rows){j+=3;continue;}
  if(start+(rows+1)*step>count)continue;
  for(let r=0;r<=rows;r++)for(let c=0;c<step;c++){
   const i=start+r*step+c;
   const angle=(c/(closed?step:step*2)+start*.137)*Math.PI*2;
   const radius=step*.01;
   uv[2*i]=radius*Math.cos(angle);uv[2*i+1]=radius*Math.sin(angle);
  }
  mapped+=(rows+1)*step;
 }
 return mapped?uv:null;
}

// Tapered pairs of triangles follow both authored upper lid margins.
// Each tip rotates down as the Blink target closes.
function withLashes(part,mm){
 const a=part.arrays,first=a.positions.length/3;
 const lashes=2*30,vertices=5*lashes;
 const arrays={};
 for(const [k,v] of Object.entries(a)){
  const w=v.length/first;
  arrays[k]=new Float32Array(v.length+w*vertices);
  arrays[k].set(v);
 }
 const indices=new Uint32Array(part.indices.length+9*lashes);
 indices.set(part.indices);
 for(let l=0;l<lashes;l++){
  const right=l>=30,side=right?1:-1,col=2+l%30;
  const root=(right?1050:0)+630+col;
  const t=(right?col:34-col)/34;
  const len=mm*(1.5+3.7*Math.sin(t*2.5))*(1-.5*clamp((t-.72)/.24))*(.91+.09*Math.cos(l*11.4));
  const v=first+5*l,spread=(t-.3)*.75;
  for(let k=0;k<5;k++){
   const j=v+k,d=k===4?1:k>=2?.55:0;
   for(const [name,buffer] of Object.entries(a)){
    const w=buffer.length/first;
    arrays[name].set(buffer.subarray(root*w,(root+1)*w),j*w);
   }
   const offset=k===4?0:(k%2?1:-1)*mm*(k<2?.37:.22);
   arrays.positions[3*j]+=side*spread*len*d+offset;
   arrays.positions[3*j+1]+=len*(.12*d+.48*d*d);
   arrays.positions[3*j+2]+=mm*.18+len*d*.82;
   arrays.morph0[3*j+1]-=len*(.35*d+.48*d*d);
   arrays.colors.set([.051,.027,.018],3*j);
  }
  indices.set([v,v+1,v+2,v+2,v+1,v+3,v+2,v+3,v+4],part.indices.length+9*l);
 }
 return {...part,arrays,indices};
}


// Lyra's original cap, six tubular locks and three open fringe ribbons.
// Keep the skinning weights, UVs and vertex order for the long style.
export function centerPartHair(source){
 if(source.name!=="Layered hair"||source.arrays.positions.length!==7719*3)return null;
 const arrays={...source.arrays},p=arrays.positions=arrays.positions.slice();
 const normals=arrays.normals=arrays.normals.slice();
 const flow=arrays.uv=arrays.uv.slice();
 for(let i=0;i<3521;i++){
  const j=i*3,x=Math.abs(p[j]),y=p[j+1],z=p[j+2];
  const edge=clamp((z-.044)/.054)*clamp((1.724-y)/.09);
  const line=1.677-.062*(x/.09)**2-.002*bell(x/.012)+.00075*Math.sin(p[j]*306);
  const rim=i<88||i>=3345;
  p[j+1]+=edge*(rim?line-y:.041-.030*(x/.09)**2);
  // A shallow groove follows the part from the hairline to the crown.
  const groove=.003*bell(x/.009)*clamp((z+.015)/.045);
  p[j+1]-=groove+edge*.008*bell((x-.052)/.025);
  p[j+2]-=groove+edge*(.008+.006*bell((y-1.67)/.031));
  // Comb the crown away from the part and down toward the temples.
  const phase=8*(p[j+1]+5.7*x*x-.37*p[j+2]-.22*x+.0015*Math.sin(x*111));
  flow[2*i]=.88*Math.cos(phase);flow[2*i+1]=.88*Math.sin(phase);
 }
 // Interpolate the comb paths in millimetres, from the part to the shoulders.
 const paths=[
  [[1,1684,98],[36,1682,99],[70,1650,91],[88,1588,88],[91,1500,92],[93,1405,141],[106,1300,154]],
  [[3,1752,17],[46,1745,30],[86,1704,46],[105,1614,27],[108,1525,12],[116,1435,-25],[129,1340,-86]],
  [[2,1723,67],[44,1712,76],[81,1678,71],[98,1606,63],[102,1530,57],[106,1454,83],[118,1330,143]]
 ];
 function point(path,t){
  const q=clamp(t)*(path.length-1),i=Math.min(path.length-2,Math.floor(q)),u=q-i;
  const a=path[Math.max(i-1,0)],b=path[i],c=path[i+1],d=path[Math.min(i+2,path.length-1)];
  return b.map((v,k)=>v+.5*u*((c[k]-a[k])+u*((2*a[k]-5*v+4*c[k]-d[k])+u*(3*(v-c[k])+d[k]-a[k]))));
 }
 for(let lock=0;lock<9;lock++){
  const ribbon=lock>=6,side=lock<3||lock===6||lock===8?-1:1;
  const path=paths[ribbon?0:lock%3],rows=ribbon?26:24,cols=ribbon?7:12;
  const start=ribbon?7173+(lock-6)*182:5445+lock*288;
  for(let row=0;row<rows;row++){
   const t=row/(rows-1),u=ribbon?t*(lock===8?.49:.78):t;
   const [x,y,z]=point(path,u),before=point(path,u-.005),after=point(path,u+.005);
   const angle=Math.atan2(side*(after[0]-before[0]),before[1]-after[1]);
   const w=.035+.965*Math.pow(Math.sin(Math.PI*t),.48);
   for(let col=0;col<cols;col++){
    const j=3*(start+row*cols+col),phase=2*Math.PI*col/cols;
    const across=ribbon?side*((col-3)*2.6-(lock===8?15:10))*w:-Math.sin(phase)*[17,18,17][lock%3]*w;
    const depth=ribbon?(lock===8?9:14)*w-1.5*(col-3)**2*w:Math.cos(phase)*([15,37,26][lock%3])*w*(.45+.55*clamp(t*3));
    p.set([(side*x+across*Math.cos(angle))*.001,(y+across*Math.sin(angle)+side*2*t)*.001,(z+depth)*.001],j);
    normals.set(ribbon?[0,0,1]:[-Math.sin(phase)*Math.cos(angle),-Math.sin(phase)*Math.sin(angle),Math.cos(phase)],j);
   }
  }
 }
 rebuild(p,source.indices,normals);
 return {...source,arrays};
}


// Near-only tapered ribbons follow the six locks. Reuse each row's bone
// influences so the tips stay attached through head turns and animation.
export function fineHair(source){
 if(source.name!=="Layered hair"||source.arrays.positions.length!==7719*3)return source;
 const base=source.arrays,count=7719,rows=24,perLock=42,total=6*perLock;
 const arrays={};
 for(const [key,values] of Object.entries(base)){
  const out=new Float32Array((count+2*total*rows)*(values.length/count));
  out.set(values);arrays[key]=out;
 }
 const indices=new Uint32Array(source.indices.length+total*(rows-1)*6);
 indices.set(source.indices);
 const channels=Object.keys(base).filter(key=>key!=="uv").map(key=>({
  src:base[key],dst:arrays[key],stride:base[key].length/count,skin:key==="joints"||key==="weights"
 }));
 let cursor=source.indices.length;
 for(let s=0;s<total;s++){
  const lock=Math.floor(s/perLock),phase=s*2.39996;
  for(let row=0;row<rows;row++){
   const t=row/(rows-1),arc=Math.sin(Math.PI*t);
   const angle=phase+.32*Math.sin(t*5+phase);
   const u=(angle*6/Math.PI+12)%12,lo=Math.floor(u),mix=u-lo;
   const root=5445+lock*288+row*12,i=root+lo,j=root+(lo+1)%12;
   const v=count+2*(s*rows+row);
   const lift=arc*(.0009+.0017*(.5+.5*Math.cos(phase*3))+.001*Math.sin(7*t+phase));
   const width=.00036*(.05+Math.sqrt(arc))*(1+.32*Math.sin(phase));
   // Both edges use the same strand frame. Interpolate each attribute once.
   for(const {src,dst,stride,skin} of channels){
    for(let k=0;k<stride;k++){
     const a=src[stride*i+k],b=src[stride*j+k],o=stride*v+k;
     dst[o]=dst[o+stride]=skin?a:a+(b-a)*mix;
    }
   }
   for(let side=0;side<2;side++){
    const h=3*(v+side),w=width*(side?1:-1);
    for(let k=0;k<3;k++)arrays.positions[h+k]+=lift*arrays.normals[h+k];
    arrays.positions[h]+=w*(Math.cos(angle)<0?-1:1)*(.65+.35*Math.abs(Math.cos(angle)));
    arrays.positions[h+2]+=w*Math.sin(angle);
    arrays.uv[2*(v+side)]=0;
    arrays.uv[2*(v+side)+1]=0;
   }
   if(row){indices.set([v-2,v,v+1,v-2,v+1,v-1],cursor);cursor+=6;}
  }
 }
 return {...source,arrays,indices,combed:true};
}


// Seconds in the actor's own face clock. A short closing stroke is
// followed by a longer release; the cycle varies without frame-time RNG.
export function restingExpression(t){
 const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 const clock=t+.33*Math.sin(t*.91)+.16*Math.sin(t*.47);
 const b=((clock%3.85)+3.85)%3.85;
 const blink=ease(b/.097)*(1-ease((b-.13)/.168));
 const breath=Math.sin(t*1.43);
 // Brief shifts between fixation points, shared by the two eyes.
 const fixation=t*.86,i=Math.floor(fixation),a=ease((fixation-i)*8);
 const drift=k=>(1-a)*Math.sin(i*k)+a*Math.sin((i+1)*k);
 return {blink,smile:.21+.024*breath+.012*Math.sin(t*.51),
  x:.012*drift(2.39),y:.014*drift(1.32)};
}

// Fine tapered wisps follow the first rows of the 88-column V10 scalp.
// Keep the original skinning channels and leave the distance mesh untouched.
export function hairlineWisps(source,character=false){
 const base=source.arrays,count=base.positions.length/3;
 if(source.name!=="Layered hair"||source.indices[2]!==89||count<3521)return source;
 // The original tubular locks are 24 rings of 12 vertices. Locate them
 // in the index buffer so appended centre-part fibres aren't treated as locks.
 const locks=[],rings=24,cols=12;
 const start=count>=6597?5445:3521;
 let offset=source.indices.indexOf(start);
 for(let i=start;offset>=0&&i+rings*cols<=count;i+=rings*cols){
  if(source.indices[offset]!==i||source.indices[offset+2]!==i+cols+1||
     source.indices[offset+67]!==i||source.indices[offset+6*(rings-1)*cols-1]!==i+rings*cols-1)break;
  locks.push(i);
  offset+=6*(rings-1)*cols;
 }
 const perLock=count>7719?18:32,loose=locks.length*perLock;
 const style=!character?null:source.combed?"part":count===7173?"bob":count===6597?"wave":count===4097?"crop":null;
 const rows=10,strands=style?560:960,first=count+2*rows*strands,total=first+2*rings*loose;
 const arrays={},idx=new Uint32Array(source.indices.length+6*(strands*(rows-1)+loose*(rings-1)));
 idx.set(source.indices);
 for(const [key,buf] of Object.entries(base)){
  arrays[key]=new buf.constructor(total*buf.length/count);
  arrays[key].set(buf);
 }
 const p=arrays.positions;
 // Soften polygon steps across the forehead while retaining the part.
 for(let i=0;i<88;i++){
  const j=i*3+1;
  p[j]=.54*base.positions[j]+.23*(base.positions[3*((i+87)%88)+1]+base.positions[3*((i+1)%88)+1]);
 }
 // Set the pointed ends of the tubes into the cap. The short swept
 // styles rejoin the cap at both ends, long hanging locks only at the root.
 if(!source.combed)for(const lock of locks){
  const short=start===3521;
  for(let row=0;row<rings;row++){
   const edge=short?Math.min(row,rings-1-row):row;
   const w=clamp(1-edge/(short?7:8)),blend=w*w*(3-2*w);
   for(let c=0;c<cols;c++){
    const j=3*(lock+row*cols+c);
    p[j]*=1-(short?.16:.21)*blend;
    if(!short){
     // Arc into the cap instead of leaving a tapered point above the part.
     const fold=clamp(1-row/(count===7173?10:8));
     p[j+2]-=(count===7173?.057:.031)*fold*fold;
     p[j+1]-=(count===7173?.030:.018)*fold*fold;
    }
    p[j+2]-=(short?.027:.029)*blend;
    p[j+1]+=(short?-.008:.008)*blend;
    if(short){
     // Sink the thick arcs into the cap; keep the lifted strands visible.
     p[j+2]-=(count===4097?.029:.016)*(1-blend);
     p[j+1]-=.009*(1-blend);
    }
   }
  }
 }
 if(count===4097){
  // On the two swept cuts, use a shared flow field on the cap and its
  // raised locks. Continue the same parting direction across the junction.
  const direction=Math.sign(base.positions[3*start]),normals=arrays.normals;
  for(let i=0;i<count;i++){
   const j=i*3,x=p[j],y=p[j+1]-p[1],z=p[j+2],u=direction*x;
   const front=clamp((z-.018)/.065);
   const rise=clamp((.061-y)/.065);
   const lift=(.21+rise*.32)*u+.0028*Math.sin(49*x+24*y)+.0015*Math.sin(105*u+86*y);
   const a=8*(y+4.65*x*x-.47*z+front*lift);
   arrays.uv[i*2]=.88*Math.cos(a);arrays.uv[i*2+1]=.88*Math.sin(a);
   if(i>=start){
    const len=Math.max(.0001,Math.hypot(x,y,z));
    const nx=.17*normals[j]+.83*x/len,ny=.17*normals[j+1]+.83*y/len,nz=.17*normals[j+2]+.83*z/len;
    const d=Math.max(.0001,Math.hypot(nx,ny,nz));
    normals.set([nx/d,ny/d,nz/d],j);
   }
  }
 }else if(!source.combed){
  // Blend the short cap into the sweep instead of a straight comb line.
  const sign=Math.sign(base.positions[3*start]);
  for(let i=0;i<3344;i++){
   const x=p[3*i],z=p[3*i+2],y=p[3*i+1]-p[1];
   const front=clamp((z-.006)/.069);
   const rise=clamp((y+.018)/.102);
   const sweep=start===3521?sign*.99:count===6597?-.82:Math.tanh((x-.020)*29)*.61;
   const shift=front*(sweep*rise+.095*Math.sin(42*x+20*y)+.022*Math.sin(111*x-57*y));
   const a=Math.atan2(base.uv[i*2+1],base.uv[i*2])+shift;
   arrays.uv[i*2]=.88*Math.cos(a);arrays.uv[i*2+1]=.88*Math.sin(a);
  }
 }
 // The back curtain is a 52 x 37 open strip. Eliminate the pointed
 // sawtooth hem, then separate the final centimetre in the fragment shader.
 if(start===5445&&source.indices[source.indices.indexOf(3521)+2]===3574){
  for(let r=0;r<10;r++)for(let c=0;c<52;c++){
   const j=(3521+r*52+c)*3,t=(1-r/10)**2;
   let sum=0;
   for(let k=-2;k<=2;k++)sum+=base.positions[j+1+3*(Math.max(0,Math.min(51,c+k))-c)]*(3-Math.abs(k));
   const curl=.0035*Math.sin(c*.65)+.0021*Math.cos(c*1.89)+.0019*Math.sin(c*.33);
   p[j+1]+=t*(sum/9-p[j+1]-.006+curl);
  }
 }
 if(style)shapeGroom(arrays,source.indices,count,style);
 const noise=k=>.5+.5*Math.sin(371.73*k+12*Math.sin(k*8.1));
 const channels=Object.keys(base).filter(key=>key!=="uv").map(key=>({
  buf:arrays[key],stride:base[key].length/count,skin:key==="joints"||key==="weights"
 }));
 let cursor=source.indices.length;
 for(let s=0;s<strands;s++){
  const seed=noise(s),span=style==="crop"?88:style?48:36;
  const col=(s+.7*seed)*span/strands-span*.5,sign=Math.sign(col);
  // Distribute the same ribbon budget between long flyaways across the
  // dome and fine, irregular hairs against the temples and forehead.
  const stray=s%4===0;
  const sweep=sign*(.24+1.43*noise(s+31)),length=.0008+.0045*noise(s+84)**2;
  const anchor=6+21*noise(s+9),heading=sign*(2+6*noise(s+22));
  const root=3+noise(s+11)*4,lift=.0007+.00185*noise(s+17),radius=.00013+.00019*noise(s+3);
  for(let row=0;row<rows;row++){
   const t=row/(rows-1),arc=Math.sin(Math.PI*t);
   const u=88+col+(stray?heading*t:sweep*t*t)+.11*arc*Math.sin(s+t*4);
   const v=(1-t)*root+(stray?anchor-5*t:0),r=Math.floor(v),c=Math.floor(u)%88;
   const i=r*88+c,j=r*88+(c+1)%88,x=u%1,y=v-r;
   const id=count+2*(s*rows+row);
   for(const {buf,stride,skin} of channels){
    for(let k=0;k<stride;k++){
     const a=stride*i+k,b=stride*j+k,w=stride*88,o=stride*id+k;
     buf[o]=buf[o+stride]=skin?buf[a]:
       (1-y)*((1-x)*buf[a]+x*buf[b])+y*((1-x)*buf[a+w]+x*buf[b+w]);
    }
   }
   for(let side=0;side<2;side++){
    const h=3*(id+side),width=(side?1:-1)*radius*(1-.72*t*t);
    for(let k=0;k<3;k++)p[h+k]+=arrays.normals[h+k]*(arc*lift*(stray?2.9:1)+.00028);
    // The scalp fringe fades into skin. A negative second component
    // keeps flyaways above the crown in the actual hair colour.
    arrays.uv[2*(id+side)]=3+t;
    arrays.uv[2*(id+side)+1]=stray?-1-seed:seed;
    p[h]+=width;p[h+1]+=stray?width*.45:-length*t*t;p[h+2]-=sign*width*.6;
   }
   if(row){idx.set([id-2,id,id+1,id-2,id+1,id-1],cursor);cursor+=6;}
  }
 }
 // Fan out the ends independently instead of meeting at a single cone.
 // Sample attributes directly along each lock to follow its animated pose.
 for(let s=0;s<loose;s++){
  const lock=locks[Math.floor(s/perLock)],phase=s*2.39996323;
  const bend=.095+.24*noise(s+9),spread=.0016+.006*noise(s+81)**3;
  const reach=1.9*noise(s+47)-.84,radius=.00018+.00025*noise(s+23);
  const root=first+2*rings*s;
  for(let row=0;row<rings;row++){
   const t=row/(rings-1),arc=Math.sin(Math.PI*t);
   const angle=phase+bend*Math.sin(6*t+phase)+.07*Math.sin(11*t+phase*2);
   const u=(angle*cols/(2*Math.PI)+cols)%cols,c=Math.floor(u),f=u-c;
   const i=lock+row*cols+c,j=lock+row*cols+(c+1)%cols,id=root+2*row;
   for(const {buf,stride,skin} of channels){
    for(let k=0;k<stride;k++){
     const a=buf[i*stride+k],b=buf[j*stride+k];
     buf[id*stride+k]=buf[(id+1)*stride+k]=skin?a:a+(b-a)*f;
    }
   }
   const lift=spread*(arc*(.73+.21*Math.sin(9*t+phase))+.89*t**4);
   const h=id*3;
   for(let k=0;k<3;k++){
    p[h+k]+=arrays.normals[h+k]*lift;
    if(row>15)p[h+k]+=(base.positions[i*3+k]-base.positions[(i-cols)*3+k])*reach*t**6;
   }
   for(let k=0;k<2;k++){
    const a=arrays.uv[2*i+k],b=arrays.uv[2*j+k];
    arrays.uv[id*2+k]=arrays.uv[id*2+2+k]=a+(b-a)*f;
   }
  }
  // Offset both edges perpendicular to the projected tangent, including
  // horizontal sweeps above the forehead. Endpoints taper to a fine tip.
  for(let row=rings-1;row>=0;row--){
   const id=root+2*row,h=id*3,t=row/(rings-1);
   const next=row===rings-1?h:h+6,prev=row===0?h:h-6;
   const dx=(row===rings-1?p[h]:(p[next]+p[next+3])*.5)-p[prev];
   const dy=(row===rings-1?p[h+1]:(p[next+1]+p[next+4])*.5)-p[prev+1];
   const w=radius*(.045+.955*Math.sqrt(Math.sin(Math.PI*t)))/Math.max(.0001,Math.hypot(dx,dy));
   p[h+3]=p[h]-w*dy;p[h+4]=p[h+1]+w*dx;p[h+5]=p[h+2];
   p[h]+=w*dy;p[h+1]-=w*dx;
   if(row){idx.set([id-2,id,id+1,id-2,id+1,id-1],cursor);cursor+=6;}
  }
 }
 const detailed={...source,arrays,indices:idx};
 const result=source.combed?combCrown(detailed):detailed;
 return style?frameFace(result,style):result;
}
// Comb two continuous sheets over the junctions of the long parting.
// Paths use the same head-local millimetres as centerPartHair.
function combCrown(source){
 const base=source.arrays,count=base.positions.length/3,rows=39,cols=45;
 const arrays={},n=count+2*rows*cols;
 for(const [key,buf] of Object.entries(base)){
  const out=new buf.constructor(n*buf.length/count);
  out.set(buf);arrays[key]=out;
 }
 const idx=new Uint32Array(source.indices.length+12*(rows-1)*(cols-1));
 idx.set(source.indices);
 let cursor=source.indices.length;
 const guides=[
  [[1,1671,104],[18,1672,109],[38,1667,112],[62,1650,109],[77,1617,107],[81,1568,105],[85,1520,102],[90,1470,96]],
  [[1,1700,107],[20,1703,109],[46,1695,109],[72,1675,110],[90,1638,106],[97,1589,101],[102,1538,90],[110,1480,72]],
  [[1,1727,79],[23,1730,86],[54,1720,93],[80,1697,98],[100,1658,91],[109,1619,77],[113,1560,53],[114,1500,23]],
  [[1,1755,51],[25,1753,59],[55,1741,66],[87,1714,73],[105,1677,65],[114,1630,53],[114,1578,32],[108,1520,4]],
  [[1,1772,12],[25,1769,23],[53,1753,32],[86,1728,38],[105,1695,21],[108,1648,9],[106,1591,-3],[99,1540,-10]]
 ];
 const spline=(points,t)=>{
  const h=t*(points.length-1),i=Math.min(points.length-2,Math.floor(h)),a=h-i;
  const prev=points[Math.max(0,i-1)],b=points[i],c=points[i+1],next=points[Math.min(i+2,points.length-1)];
  return b.map((v,k)=>v+.5*a*(c[k]-prev[k]+a*(2*prev[k]-5*v+4*c[k]-next[k]+a*(3*(v-c[k])+next[k]-prev[k]))));
 };
 for(let side=0;side<2;side++){
  const sign=side?1:-1;
  for(let row=0;row<rows;row++){
   const t=row/(rows-1),paths=guides.map(g=>spline(g,t));
   for(let col=0;col<cols;col++){
    const u=col/(cols-1),i=count+(side*rows+row)*cols+col;
    const [x,y,z]=spline(paths,u),sweep=Math.sin(Math.PI*t);
    const ripple=1.22*Math.sin(41*u+sign+t*3)+.64*Math.cos(85*u+t*6);
    const loose=t**4*(.6+.4*Math.sin(36*u+sign));
    const gap=-.59+.33*Math.cos(15*u)+.41*Math.sin(43*u);
    arrays.positions.set([(sign*(x+gap+t*ripple-14*loose)-5*u*u+1.6*Math.sin(7*u))*.001,
     (y+(ripple*.52+sign*1.1)*sweep+2*Math.sin(3*u+sign)*t-8*loose)*.001,
     (z+ripple*.28-28*loose-13*t**4)*.001],i*3);
    const phase=u*5.85+.045*Math.sin(21*u+4*t+side)+.019*Math.sin(39*u+7*t);
    const radius=1.22+t;
    arrays.uv.set([radius*Math.cos(phase),radius*Math.sin(phase)],2*i);
    const anchor=5445+288*(3*side+Math.min(2,Math.floor(u*3)))+12*Math.round(15*t);
    for(const key of ["colors","joints","weights","morph0","morph1"]){
     if(!base[key])continue;
     const stride=base[key].length/count;
     arrays[key].set(base[key].subarray(anchor*stride,(anchor+1)*stride),i*stride);
    }
    arrays.normals.set([sign*t,u*(1-t),1-u],i*3);
    if(col&&row){
     const a=i-cols-1,b=i-cols,c=i-1;
     idx.set(side?[a,c,i,a,i,b]:[a,i,c,a,b,i],cursor);cursor+=6;
    }
   }
  }
 }
 const newNormals=arrays.normals.subarray(count*3);
 const local=idx.slice(source.indices.length);
 for(let i=0;i<local.length;i++)local[i]-=count;
 rebuild(arrays.positions.subarray(count*3),local,newNormals);
 return {...source,arrays,indices:idx};
}

// Join the 52 columns at the back of the head to the corresponding
// crown columns. Continue their tangents and comb angles into the lengths
// instead of intersecting a flat panel with the bottom edge of the cap.
function joinLengths(arrays,bob,wave){
 const {positions:p,uv}=arrays;
 const crown=11,top=34;
 for(let c=0;c<52;c++){
  const column=18+c,anchor=88*crown+column;
  const angle=Math.atan2(uv[2*anchor+1],uv[2*anchor]),radius=.88;
  const drift=uv[2*(anchor+88)+1]*uv[2*anchor]-uv[2*(anchor+88)]*uv[2*anchor+1];
  for(let r=top;r>=0;r--){
   const i=3521+r*52+c,h=3*i,depth=top-r;
   const blend=clamp((depth-1)/(bob?22:17)),t=blend*blend*(3-2*blend);
   const cap=Math.max(0,crown-depth),source=3*(cap*88+column);
   const arch=Math.sin(t*Math.PI);
   const billow=(bob?.010:wave?.013:.009)*arch;
   p[h]=(1-t)*p[source]+t*p[h]+billow*Math.sin(column*Math.PI/44);
   p[h+2]=(1-t)*p[source+2]+t*p[h+2]+billow*Math.cos(column*Math.PI/44);
   const extrapolate=Math.min(0,crown-depth)*(bob?.006:.009);
   p[h+1]=(1-t)*(p[source+1]+extrapolate)+t*p[h+1];
   const swing=.043*Math.sin(depth*.27+c*.42)+.021*Math.sin(depth*.49+c*.55);
   const phase=angle-Math.min(depth,9)*drift/(radius*radius)*(1-t)+t*swing;
   if(bob&&r>4){
    const low=p[3*(3521+4*52+c)+1],high=p[3*anchor+1];
    p[h+1]+=.82*(low+(high-low)*(r-4)/30-p[h+1]);
   }
   uv[2*i]=radius*Math.cos(phase);uv[2*i+1]=radius*Math.sin(phase);
  }
  // Recess the scalp behind the new outer hair, including both duplicates
  // of the edge. Keep the side boundary in front of each ear.
  for(let r=-2;r<crown;r++){
   const j=3*(r<0?3345+88*(-r-1)+column:r*88+column);
   const tuck=clamp((crown-r)/6)*clamp(Math.min(c,51-c)/2);
   p[j]*=1-.14*tuck;p[j+2]*=1-.17*tuck;
  }
 }
}

// Shape the compact rigs before the fine fibres inherit their positions.
// The crown is 38 rings of 88 vertices with two duplicate rows at the root.
function shapeGroom(arrays,indices,count,style){
 const {positions:p,normals,uv}=arrays;
 const crop=style==="crop",wave=style==="wave",bob=style==="bob";
 for(let i=0;i<3521;i++){
  const j=3*i,r=i<3344?Math.floor(i/88):i===3344?38:0,c=(i<3345?i:i-3345)%88;
  const a=Math.min(c,88-c);
  if(crop){
   // Narrow the sideburn in front of the ear and taper the hair to the nape.
   const tail=clamp((a-23)/10)*clamp(1-r/9)**2;
   p[j+1]+=.005*bell((a-24)/1.5)*clamp(1-r/5);
   p[j+2]+=.053*tail;
   p[j]*=1-.065*tail;
   p[j+1]-=.009*tail;
   if(a>=14&&a<=23&&r<7){
    const t=clamp((a-14)/8),root=1-r/7;
    const z=[71,64,57,50,44,39,34,28,20,-13][a-14];
    const y=[1755,1751,1745,1741,1733,1725,1712,1699,1686,1696][a-14];
    p[j+2]+=(z*.001-p[j+2])*root;
    p[j+1]+=(y*.001-p[j+1])*root;
    p[j]*=1-(.041*t+.029*t*t)*root;
   }
  }
  if(wave||bob){
   const temple=bell((a-18)/6.5)*clamp(1-r/16)**2;
   p[j+1]-=(wave?.053:.04)*temple;
   p[j]*=1+temple*.04;
  }
  // Soften the conical dome and continue the flow into the curtain below.
  const cap=clamp((r-12)/26);
  p[j+1]-=cap**3*(bob?.003:.006);
  const flick=.0017*Math.sin(.81*c+.11*r)+.0011*Math.sin(1.41*c-.16*r);
  const lift=flick*(1-cap*cap);
  p[j]+=lift*normals[j];p[j+1]+=lift*normals[j+1];p[j+2]+=lift*normals[j+2];
  if((crop||style==="part")&&a>13){
   const blend=clamp((a-13)/(crop?5:12)),u=2*Math.PI*c/88;
   const phase=u+.05*Math.sin(4*u+r*.16)+.018*Math.sin(9*u-.11*r)+r*.006;
   const angle=Math.atan2(uv[2*i+1],uv[2*i]);
   const q=angle+blend*Math.atan2(Math.sin(phase-angle),Math.cos(phase-angle));
   uv[2*i]=.88*Math.cos(q);uv[2*i+1]=.88*Math.sin(q);
  }
 }
 if(!crop){
  // Ease the jagged ends of the back panel and fold the tips underneath.
  for(let i=3521;i<5341;i++){
   const j=3*i,r=Math.floor((i-3521)/52),c=(i-3521)%52,t=1-r/34;
   const x=p[j],z=p[j+2];
   const ripple=.004*Math.sin(.84*c+5*t)+.003*Math.sin(.61*c-2*t);
   const tip=clamp((t-.68)/.32)**2;
   const curl=wave?.008*Math.sin(t*9+c*.22):.003*Math.cos(t*6+.23*c);
   p[j]=x*(1-(bob?.11:wave?.18:.08)*tip-(wave?.13:bob?.026:0)*Math.sin(t*Math.PI))+Math.sign(x)*(ripple+curl)*Math.sin(t*Math.PI);
   p[j+2]=z*(1-(bob?.23:wave?.10:.066)*tip)+(ripple+curl)*t;
   p[j+1]+=tip*(.006*Math.sin(c*.32)+.003*Math.cos(c*.79));
  }
  joinLengths(arrays,bob,wave);
  // Fold the original duplicate hem behind the last visible row.
  for(let i=5341;i<5445;i++){
   const j=3*i,edge=3*(3521+(i-5341)%52+(i>=5393?0:52)),inset=.982;
   p[j]=p[edge]*inset;p[j+1]=p[edge+1]+.003;p[j+2]=p[edge+2]*inset;
   uv.copyWithin(2*i,2*edge/3,2*edge/3+2);
  }
  if(bob||wave){
   // Taper the front lengths progressively and turn the ends towards
   // the neck. The procedural flyaways below then follow this curve.
   for(let tube=5445;tube<count;tube+=288)for(let r=14;r<24;r++){
    const tip=(r-14)/9,offset=(tube+12*r)*3;
    let x=0,z=0;
    for(let j=offset;j<offset+36;j+=3){x+=p[j]/12;z+=p[j+2]/12;}
    const roll=tip*tip*(bob?.011:.007);
    for(let j=offset;j<offset+36;j+=3){
     p[j]+=(x-p[j])*.40*tip-Math.sign(x)*roll;
     p[j+2]+=(z-p[j+2])*.36*tip-roll;
    }
   }
   for(let i=5445;i<count;i++){
    const j=3*i,x=p[j],y=p[j+1];
    const left=x<0,fall=clamp((1.67-y)/.19);
    const swing=wave?.008*Math.sin((y-1.48)*34+(left?0:1)):.003*Math.sin(27*y);
    p[j]=x*(1-fall*(wave?.122:.07))+Math.sign(x)*swing*fall;
    p[j+1]+=(left?.004:-.009)*fall;
    p[j+2]+=.004*fall*Math.sin(30*y);
   }
  }
 }
 rebuild(p.subarray(0,3*count),indices,normals.subarray(0,3*count));
 if(!crop)for(let c=0;c<52;c++){
  const src=18+c+88*11,hem=3521+34*52+c;
  normals.copyWithin(3*src,3*(src+88),3*(src+89));
  normals.copyWithin(3*hem,3*src,3*src+3);
  uv.copyWithin(2*hem,2*src,2*src+2);
 }
}

// Cross sections of the face-framing locks, in head-local millimetres.
// Interleaved ribbons split and rejoin rather than ending in a solid tube.
const guides={
 part:[
  [[2,1684,104],[31,1678,112],[61,1648,107],[82,1590,105],[84,1529,95],[78,1476,100],[67,1414,122]],
  [[2,1703,89],[42,1697,97],[77,1676,111],[98,1634,99],[106,1571,87],[115,1503,64],[130,1436,68]],
  [[5,1739,55],[48,1731,74],[88,1700,84],[111,1641,68],[116,1575,31],[116,1507,4],[127,1410,-18]]
 ],
 bob:[
  [[27,1680,74],[-4,1677,113],[-43,1661,111],[-72,1633,98],[-91,1577,87],[-88,1502,73],[-74,1450,58]],
  [[25,1692,76],[52,1683,96],[82,1647,90],[99,1606,77],[98,1549,82],[94,1493,75],[84,1431,53]],
  [[19,1710,45],[-37,1706,63],[-80,1685,57],[-108,1641,52],[-119,1579,56],[-125,1511,47],[-107,1456,37]],
  [[28,1715,43],[58,1700,58],[84,1670,46],[113,1630,44],[121,1560,44],[126,1492,39],[102,1445,15]]
 ],
 wave:[
  [[-31,1685,69],[6,1680,113],[54,1665,114],[83,1637,105],[76,1595,107],[97,1551,89],[86,1503,86]],
  [[-24,1698,76],[-62,1675,84],[-86,1639,79],[-102,1603,70],[-87,1558,79],[-94,1510,67],[-78,1462,57]],
  [[-21,1720,52],[-69,1704,47],[-93,1676,30],[-111,1622,33],[-110,1576,37],[-113,1534,13],[-108,1488,3]],
  [[-19,1735,43],[47,1723,58],[84,1697,53],[111,1651,50],[104,1593,43],[119,1512,28],[109,1461,12]]
 ],
 crop:[
  [[-57,1798,62],[-39,1798,97],[-10,1791,116],[23,1786,118],[63,1775,99],[83,1754,71],[91,1722,39]],
  [[-65,1817,55],[-42,1826,80],[-7,1827,99],[37,1819,102],[70,1805,84],[90,1771,61],[98,1740,26]],
  [[-51,1852,23],[-30,1863,45],[8,1865,56],[44,1855,58],[76,1826,57],[100,1798,34],[105,1762,6]],
  [[-42,1784,70],[-59,1775,86],[-75,1765,77],[-87,1754,65],[-94,1742,45],[-97,1724,26],[-98,1703,13]]
 ]
};
// Thin, shorter guide locks leave the bulk along the temples. Their
// offsets in depth matter especially in a profile or three-quarter view.
const edges={
 part:[
  [[-5,1691,98],[-24,1676,114],[-51,1654,115],[-63,1612,109],[-66,1570,103],[-73,1524,94],[-77,1485,90]],
  [[5,1686,100],[35,1675,113],[63,1656,114],[75,1615,108],[72,1564,102],[73,1515,96],[85,1444,105]]
 ],
 bob:[
  [[20,1696,82],[4,1685,107],[-24,1673,116],[-51,1652,109],[-68,1618,99],[-72,1578,91],[-76,1540,87]],
  [[32,1688,85],[53,1670,102],[72,1649,101],[80,1617,96],[81,1574,93],[77,1530,83],[64,1495,80]]
 ],
 wave:[
  [[-33,1698,81],[-60,1672,95],[-73,1646,99],[-74,1615,103],[-87,1589,90],[-83,1556,78],[-74,1527,80]],
  [[-31,1693,91],[0,1678,117],[37,1663,124],[67,1641,120],[69,1614,107],[65,1580,103],[81,1543,91]]
 ],
 crop:[
  [[-77,1779,61],[-88,1763,62],[-96,1747,50],[-101,1734,40],[-103,1721,33],[-100,1698,29],[-98,1676,24]],
  [[78,1785,60],[90,1766,64],[96,1755,54],[100,1738,43],[104,1719,31],[100,1698,26],[98,1674,24]],
  [[-55,1811,79],[-47,1804,107],[-22,1790,118],[6,1776,122],[36,1771,116],[61,1765,103],[77,1756,83]]
 ]
};

function frameFace(source,style){
 const rows=24,core=style==="part"?6:4,groups=core+edges[style].length,perGroup=48;
 const base=source.arrays,count=base.positions.length/3,first=count+2*rows*groups*perGroup;
 const fringe=style==="crop"?0:384,total=first+fringe*16;
 const arrays={},indices=new Uint32Array(source.indices.length+6*((rows-1)*groups*perGroup+fringe*7));
 for(const [key,buf] of Object.entries(base)){
  const stride=buf.length/count,out=arrays[key]=new buf.constructor(total*stride);
  out.set(buf);
  // Compact V10 hair is rigidly attached to the head.
  if(key==="joints"||key==="weights"||key==="colors")for(let i=count;i<total;i++)
   for(let k=0;k<stride;k++)out[i*stride+k]=buf[k];
 }
 indices.set(source.indices);
 let cursor=source.indices.length;
 const {positions:p,normals:n,uv}=arrays,noise=x=>Math.sin(21.31*x+4*Math.sin(7.2*x));
 const path=guides[style];
 for(let g=0;g<groups;g++){
  const edge=g>=core,temple=style==="crop"&&edge&&g<core+2;
  const strand=edge?edges[style][g-core]:path[g%path.length],mirror=edge||g<path.length?1:-1;
  for(let s=0;s<perGroup;s++){
   const seed=g*perGroup+s,root=count+seed*rows*2;
   const side=mirror*Math.sign(strand[strand.length-1][0]),u=(s/(perGroup-1)-.5)*2;
   // Several neighbouring fibres follow one guide before soft separation.
   const bundle=Math.floor(seed/6),bias=edge?.65*noise(bundle)+.35*noise(seed):noise(seed);
   const spread=(temple?2.8:edge?5:style==="crop"?15:11)*u+1.4*bias;
   const radius=(edge?.24+.10*noise(8+seed):.215+.13*noise(8+seed))*.001;
   for(let r=0;r<rows;r++){
    const t=r/(rows-1),q=5.94*t*(temple?.92+.08*noise(seed+39):edge?.87+.13*(.7*noise(bundle+39)+.3*noise(seed+39)):.94+.06*noise(seed+39)),i=Math.floor(q),f=q-i;
    const a=strand[Math.max(0,i-1)],b=strand[i],c=strand[i+1],d=strand[Math.min(6,i+2)];
    const id=root+r*2,j=id*3;
    for(let k=0;k<3;k++){
     const v=b[k]+.5*f*(c[k]-a[k]+f*((2*a[k]-5*b[k]+4*c[k]-d[k])+f*(3*(b[k]-c[k])+d[k]-a[k])));
     p[j+k]=(k===0?mirror:1)*v*.001;
    }
    const arc=Math.sin(Math.PI*t);
    const bend=spread*(.17+arc)+1.8*(edge?bias:noise(seed+15))*Math.sin(8*t+u);
    const divergence=(edge?4*bias+1.3*noise(seed+31):9*noise(seed*2)+4*noise(seed+31))*t**2*(temple?.3:1);
    p[j]+=.001*side*(bend*clamp(2*t)+divergence);
    p[j+1]+=.001*bend*(1-t);
    p[j+2]+=.001*(3*arc*(edge?bias:noise(seed-7))+divergence*.8+(temple?6*u:0));
    const theta=3*u+.12*noise(seed)+.085*Math.sin(4*t+u*4);
    for(let h=0;h<2;h++){
     n.set([side*(temple?.91:.32),.35*(1-t),temple?.38:.92],j+3*h);
     uv.set([.12*Math.cos(theta+h*.03),.12*Math.sin(theta+h*.03)],2*(id+h));
    }
    if(r){indices.set([id-2,id,id+1,id-2,id+1,id-1],cursor);cursor+=6;}
   }
   for(let r=rows-1;r>=0;r--){
    const j=3*(root+r*2),prev=r?j-6:j,next=r===rows-1?j:j+6;
    const dx=p[next]-p[prev],dy=p[next+1]-p[prev+1];
    const w=radius*(.035+Math.sqrt(Math.sin(Math.PI*r/(rows-1))))/Math.max(.0001,Math.hypot(dx,dy));
    p[j+3]=p[j]+w*dy;p[j+4]=p[j+1]-w*dx;p[j+5]=p[j+2]-w*dy*side*.59;
    p[j]-=w*dy;p[j+1]+=w*dx;p[j+2]+=w*dy*side*.59;
   }
  }
 }
 // Follow the outer curtain with tapered strands crossing the hem.
 for(let s=0;s<fringe;s++){
  const u=(s+.5)*51/fringe,c=Math.floor(u),f=u-c,reach=.008+.005*noise(s+21)+.004*Math.sin(.95*u);
  const radius=.00036+.00015*noise(s+84),phase=s*2.39996;
  for(let r=0;r<8;r++){
   const id=first+2*(s*8+r),t=r/7,w=radius*(1-.94*t*t);
   const i=3521+(7-r)*52+c,lift=.002+.002*noise(s)*Math.sin(Math.PI*t);
   for(let k=0;k<3;k++){
    const a=3*i+k,j=3*id+k;
    const normal=n[a]+f*(n[a+3]-n[a]);
    const x=p[a]+f*(p[a+3]-p[a])+normal*lift;
    const tangle=.002*t*Math.sin(phase+5*t)+.003*t*t*Math.sin(1.44*u);
    p[j]=x+(k===1?-reach*t**3:tangle);
    const across=k===0?Math.cos(u*.0616):k===2?Math.sin(u*.0616):0;
    p[j+3]=p[j]+w*across;
    p[j]-=w*across;
    n[j]=n[j+3]=normal;
   }
   for(let k=0;k<2;k++){
    const a=2*i+k;
    uv[2*id+k]=uv[2*id+2+k]=uv[a]+f*(uv[a+2]-uv[a]);
   }
   if(r){indices.set([id-2,id,id+1,id-2,id+1,id-1],cursor);cursor+=6;}
  }
 }
 // Round the apex while maintaining clearance above the skull. Move
 // stray fibres and cap vertices through the same continuous field.
 const top={part:1.773,bob:1.766,wave:1.782,crop:1.890}[style];
 for(let j=0;j<p.length;j+=3){
  const u=clamp((p[j+1]-top+.104)/.104);
  p[j+1]-=(style==="part"?.010:.016)*u*u*(3-2*u);
 }
 return {...source,arrays,indices};
}
