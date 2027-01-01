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
    dz=front*(3.65*ala-2.55*nostril+.84*philtrum-.66*fold+.62*lid
      -.97*bell((mouth+15)/5)*bell(x/21)+1.1*bell((mouth+31)/12)*bell(x/24));
    const lip=bell((x/27)**2)*bell(mouth/9);
    dy+=front*mouth*lip*.52;
    dz+=front*(1.65*lip+.9*bell((mouth+4)/3)*bell(x/17));
    tone-=front*(.59*nostril+.08*fold+.085*lid+.05*lip);
    if(features&&i>=2100&&a.colors[i*3+1]<a.colors[i*3]*.65)tone*=.91;
    if(features&&i<2100){
     const q=i%1050;
     if(q<455)dz+=1.25*Math.sin(Math.PI*(q%35)/34)*Math.sin(Math.PI*Math.floor(q/35)/12);
     if(q>=630&&q<665)tone*=.63;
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
  }
  rebuild(pos,p.indices,a.normals);
  result.set(p,{...p,arrays:a});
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
