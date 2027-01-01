import {buildCavities} from "./avatar-cavities.mjs?v=dew14";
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
    dy=5*Math.log1p(Math.exp((mouthY*1000-y-53)/5));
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
 return {...source,arrays,indices};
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
export function hairlineWisps(source){
 const base=source.arrays,count=base.positions.length/3;
 if(source.name!=="Layered hair"||source.indices[2]!==89||count<3521)return source;
 const rows=10,strands=960,total=count+2*rows*strands;
 const arrays={},idx=new Uint32Array(source.indices.length+6*strands*(rows-1));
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
 const noise=k=>.5+.5*Math.sin(371.73*k+12*Math.sin(k*8.1));
 const channels=Object.keys(base).filter(key=>key!=="uv").map(key=>({
  buf:arrays[key],stride:base[key].length/count,skin:key==="joints"||key==="weights"
 }));
 let cursor=source.indices.length;
 for(let s=0;s<strands;s++){
  const seed=noise(s),col=(s+.7*seed)*36/strands-18,sign=Math.sign(col);
  const sweep=sign*(.18+.98*noise(s+31)),length=.001+.005*noise(s+84)**2;
  const root=3+noise(s+11)*4,lift=.0008+.002*noise(s+17),radius=.00016+.00022*noise(s+3);
  for(let row=0;row<rows;row++){
   const t=row/(rows-1),arc=Math.sin(Math.PI*t);
   const u=88+col+sweep*t*t+.09*arc*Math.sin(s+t*4);
   const v=(1-t)*root,r=Math.floor(v),c=Math.floor(u)%88;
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
    for(let k=0;k<3;k++)p[h+k]+=arrays.normals[h+k]*(arc*lift+.00028);
    // Reserved UV band identifies the tapered fringe for soft tip lighting.
    arrays.uv[2*(id+side)]=3+t;
    arrays.uv[2*(id+side)+1]=seed;
    p[h]+=width;p[h+1]-=length*t*t;p[h+2]-=sign*width*.6;
   }
   if(row){idx.set([id-2,id,id+1,id-2,id+1,id-1],cursor);cursor+=6;}
  }
 }
 return {...source,arrays,indices:idx};
}
