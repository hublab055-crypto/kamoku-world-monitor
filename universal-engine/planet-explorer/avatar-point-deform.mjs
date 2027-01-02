// Bind-space offsets in millimetres on the compact V10 portrait grids.
// Apply after the profile sculpt and before rebuilding normals and eye spheres.
// Use the same skin and lining anchors as buildCavities; the rig stays immutable.
const upperEye=["eyeInner","eyeUpperIn","eyeUpper","eyeUpperOut","eyeOuter"];
const lowerEye=["eyeInner","eyeLowerIn","eyeLower","eyeLowerOut","eyeOuter"];
const upperLip=["lipCenterTop","lipBow","lipUpperSide","lipCorner"];
const lowerLip=["lipBottom","lipLowerSide","lipCorner"];
const seam=["lipSeam","lipCorner"];
const channels=[0,1,2];
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
function curve(points,names,stops){
 const knots=names.map(name=>points[name]??[0,0,0]);
 return x=>{
  let i=1;
  while(i<stops.length-1&&x>stops[i])i++;
  const t=ease((x-stops[i-1])/(stops[i]-stops[i-1]));
  return channels.map(k=>mix(knots[i-1][k],knots[i][k],t));
 };
}

function lids({positions:p,morph0},points,mm){
 const stops=[0,8.5,17,25.5,34];
 const top=curve(points,upperEye,stops),bottom=curve(points,lowerEye,stops);
 for(const start of [0,1050]){
  const side=start?1:-1;
  for(let c=0;c<35;c++){
   const col=start?c:34-c;
   const up=top(col),lo=bottom(col);
   // Do not turn a near-closed corner inside out. Retain the original
   // small overlap at full closure by shifting both blink targets equally.
   const opening=Math.max(0,(p[3*(start+630+c)+1]-p[3*(start+595+c)+1])/mm);
   const correction=Math.max(0,lo[1]-up[1]-.68*opening)/2;
   up[1]+=correction;lo[1]-=correction;
   for(let k=0;k<2;k++){
    const unit=mm*(k===0?side:1);
    const a=lo[k]*unit,b=up[k]*unit;
    const closed=mix(a,b,.23);
    // Only the cap boundary changes. Protect the apex used by fitSpheres
    // to recover the unchanged center and the eyeball's optical frame.
    for(let row=0;row<=12;row++){
     const t=row/12;
     const rim=1-4*t*(1-t)*Math.sin(Math.PI*c/34);
     p[3*(start+35*row+c)+k]+=mix(a,b,t)*rim;
    }
    for(let row=13;row<=22;row++){
     const w=(row<=17?row-13:22-row)/4;
     const j=3*(start+35*row+c)+k;
     const delta=row<=17?a:b;
     p[j]+=w*delta;
     morph0[j]+=w*(closed-delta);
    }
    // A five-vertex lash follows its matching upper lid column.
    if(c>=2&&c<32)for(let n=0;n<5;n++){
     const j=3*(3360+(start?150:0)+(c-2)*5+n)+k;
     p[j]+=b;morph0[j]+=closed-b;
    }
   }
  }
 }
}

function lips(source,p,points,mm){
 const top=curve(points,upperLip,[0,4,11,17]);
 const bottom=curve(points,lowerLip,[0,11,17]);
 const center=curve(points,seam,[0,17]);
 const move=(i,d,w,side)=>{
  for(const k of channels)p[3*i+k]+=mm*w*d[k]*(k===0?side:1);
 };
 if(source.cavities){
  for(let c=0;c<35;c++){
   const x=Math.abs(c-17),side=Math.sign(c-17);
   const mid=center(x);
   for(const upper of [false,true]){
    const border=upper?top(x):bottom(x);
    for(let row=0;row<=8;row++){
     const j=3*(2100+c+35*(upper?26-row:row));
     for(const k of channels)p[j+k]+=mm*(k===0?side:1)*mix(border[k],mid[k],row/8);
    }
   }
   // Carry both inner edges into the mouth, tapering to zero at the throat.
   for(let row=0;row<5;row++){
    const first=source.cavities.mouthStart+70*row;
    move(first+c,mid,1-row/4,side);
    move(first+69-c,mid,1-row/4,side);
   }
  }
 }else{
  // The opening in the 80-column skin grid follows the two lip borders,
  // including their end columns. Fade into chin, cheek and philtrum.
  for(let c=-8;c<=8;c++){
   const col=(80+c)%80,side=Math.sign(c);
   const x=Math.min(17,Math.round(Math.abs(c)*3.4));
   const lateral=1-ease(Math.max(0,Math.abs(c)-5)/3);
   const lo=bottom(x),up=top(x);
   for(let j=0;j<3;j++){
    const w=lateral*(1-ease(j/3));
    move(80*(15-j)+col,lo,w,side);
    move(80*(16+j)+col,up,w,side);
   }
  }
 }
}

// A smooth falloff around each fitted landmark carries the whole alar
// cartilage, including the recessed cavity, without painting a new hole.
function nose(source,p,points,mm){
 const anchors=[];
 function add(name,i,radial,depth=radial){
  const d=points[name];
  if(!d)return;
  anchors.push({x:Math.abs(p[3*i]),y:p[3*i+1],z:p[3*i+2],d,
   r:1/(mm*radial),h:1/(mm*depth)});
 }
 const end=source.nares[1];
 add("noseRoot",34*80,24);
 add("noseBridge",29*80,22);
 add("noseTip",24*80,19);
 add("noseBase",20*80,12);
 add("noseWing",22*80+3,15,18);
 add("nostrilInner",end-56+12,8,14);
 add("nostrilOuter",end-56+5,8,14);
 for(let i=0;i<=end;i++){
  const j=3*i,x=Math.abs(p[j]),y=p[j+1],z=p[j+2];
  if(z<mm*42||x>mm*53)continue;
  let dx=0,dy=0,dz=0,sum=0;
  for(const a of anchors){
   const dist=((x-a.x)**2+(y-a.y)**2)*a.r*a.r+((z-a.z)*a.h)**2;
   if(dist>=1)continue;
   const w=1-ease(Math.sqrt(dist));
   dx+=a.d[0]*w;dy+=a.d[1]*w;dz+=a.d[2]*w;sum+=w;
  }
  const scale=mm/Math.max(1,sum);
  p[j]+=scale*dx*Math.sign(p[j])*Math.min(1,x/(5*mm));
  p[j+1]+=scale*dy;p[j+2]+=scale*dz;
 }
}

export function deformPortraitPoints(source,data,points,mm){
 if(!points||(!source.cavities&&!source.nares))return;
 const keys=Object.keys(points);
 if(source.cavities&&keys.some(k=>k.startsWith("eye")))lids(data,points,mm);
 const mouth=keys.some(k=>k.startsWith("lip"));
 const nasal=source.nares&&keys.some(k=>k.startsWith("nos"));
 if(!mouth&&!nasal)return;
 const p=data.positions;
 const coarse=source.nares&&source.detailRefined?3*(source.nares[1]+1):0;
 const before=coarse?p.slice(0,coarse):null;
 if(nasal)nose(source,p,points,mm);
 if(mouth)lips(source,p,points,mm);
 if(!before)return;
 // Subdivision is built from four triangles per base triangle. Apply each
 // shared midpoint's displacement only once, preserving authored curvature.
 const seen=new Uint8Array((p.length-coarse)/3);
 const idx=source.indices;
 for(let i=0;i<idx.length;i+=12)for(let j=0;j<12;j+=4){
  const mid=idx[i+j+1];
  if(seen[mid-coarse/3])continue;
  seen[mid-coarse/3]=1;
  const a=3*idx[i+j],b=3*idx[i+(j+4)%12];
  for(const k of channels)p[3*mid+k]+=.5*((p[a+k]-before[a+k])+(p[b+k]-before[b+k]));
 }
}
