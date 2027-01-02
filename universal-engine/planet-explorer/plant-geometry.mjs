import {plantSpec} from "./plant-catalog.mjs?v=ecology1";
const tau=Math.PI*2, mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const shade=(a,v)=>a.map(n=>Math.min(1,n*v));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d);};
const add=(a,b,s=1)=>a.map((x,i)=>x+b[i]*s);
/** Append faceted original plant geometry in metre coordinates, using the engine's mesh writer. */
export function appendPlant(tri,b,type,{lod="near",stage="ripe",x=0,y=0,z=0,scale=1,rotation=0}={}){
 const spec=plantSpec(type);if(!spec)return false;
 const {height:h,width:w,leaf,bark,form}=spec;
 const near=lod==="near",mid=lod==="mid",detail=near||mid,sides=near?8:mid?5:4;
 const c=Math.cos(rotation),s=Math.sin(rotation);
 const point=p=>[x+(p[0]*c+p[2]*s)*scale,y+p[1]*scale,z+(-p[0]*s+p[2]*c)*scale];
 const emit=(a,d,e,col)=>tri(b,point(a),point(d),point(e),col);
 function stem(a,d,r1,r2,col,n=sides){
  const axis=norm(sub(d,a)),u=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const ring=(p,r,i)=>add(add(p,u,r*Math.cos(i*tau/n)),v,r*Math.sin(i*tau/n));
  for(let i=0;i<n;i++){
   const aa=ring(a,r1,i),bb=ring(a,r1,i+1),cc=ring(d,r2,i+1),dd=ring(d,r2,i);
   emit(aa,bb,cc,col);emit(aa,cc,dd,col);
  }
 }
 function crown(at,rx,ry,rz,col,n=sides,rounded=detail){
  const [xx,yy,zz]=at,ring=(i,level=0,f=1)=>[xx+rx*f*Math.cos(i*tau/n),yy+ry*level,zz+rz*f*Math.sin(i*tau/n)];
  for(let i=0;i<n;i++){
   const a=ring(i),d=ring(i+1),col2=shade(col,.84+.16*(i%3)/2);
   if(rounded){
    const u=ring(i,.58,.68),v=ring(i+1,.58,.68);
    emit(a,d,v,col2);emit(a,v,u,col2);emit(u,v,[xx,yy+ry,zz],col);
   }else emit(a,d,[xx,yy+ry,zz],col);
   emit(d,a,[xx,yy-ry*.72,zz],shade(col2,.78));
  }
 }
 function blade(a,d,width,col){
  const dx=d[0]-a[0],dz=d[2]-a[2],l=Math.hypot(dx,dz)||1;
  const mid=mix(a,d,.48),left=[mid[0]-dz/l*width,mid[1],mid[2]+dx/l*width],right=[mid[0]+dz/l*width,mid[1],mid[2]-dx/l*width];
  const ridge=[mid[0],mid[1]+width*.15,mid[2]];
  emit(a,left,ridge,col);emit(left,d,ridge,col);emit(d,right,ridge,shade(col,.8));emit(right,a,ridge,shade(col,.8));
 }
 function fruit(at,i){
  if(!spec.fruit||stage==="rest"||!detail)return;
  if(stage==="flower"){crown(at,.10,.085,.10,[.96,.81,.72],4,false);return;}
  const r=stage==="growing"?.13:.23;
  const col=stage==="growing"?[.47,.67,.28]:shade(spec.fruit,.85+.15*(i%3)/2);
  const center=add(at,[0,-r*1.35,0]);stem(at,center,.025,.015,bark,3);
  crown(center,r,r*1.2,r,col,5,near);
  if(near)blade(at,add(at,[r*1.2,.05,r*.5]),r*.43,leaf);
 }
 if(form==="round"||form==="willow"){
  const base=[0,0,0],upper=[w*.10,h*.78,0];
  const trunkRadius=Math.max(.16,w*.14);
  if(detail){stem(base,[0,h*.43,0],trunkRadius,trunkRadius*.68,bark);stem([0,h*.43,0],upper,trunkRadius*.68,trunkRadius*.20,shade(bark,1.12));}
  else stem(base,upper,trunkRadius,trunkRadius*.48,bark,4);
  if(!detail){crown([0,h*.73,0],w,h*.26,w,leaf,5,false);return true;}
  // Exposed stilt roots distinguish mangroves from inland willows.
  if(type==="mangrove"){
   const count=near?7:4;
   for(let i=0;i<count;i++){
    const a=i*tau/count,reach=w*(i%2?.64:.86);
    const knee=[reach*.78*Math.cos(a),h*(.08+.03*(i%3)),reach*.78*Math.sin(a)];
    stem([0,h*(.28+.05*(i%3)),0],knee,w*.09,w*.055,bark,4);
    stem(knee,[reach*Math.cos(a+.15),-.2,reach*Math.sin(a+.15)],w*.055,w*.025,shade(bark,.8),4);
   }
  }
  const branches=near?6:3;
  for(let i=0;i<branches;i++){
   const a=(i+.27)*tau/branches,reach=w*(i%2?.76:.57),tip=[Math.cos(a)*reach,h*(.67+.065*(i%3)),Math.sin(a)*reach];
   stem([0,h*(.35+.055*i),0],tip,trunkRadius*.48,trunkRadius*.13,bark,near?5:3);
   crown(tip,w*(near?.54:.72),h*(form==="willow"?.16:.20),w*.55,shade(leaf,.90+.11*(i%3)),sides,near);
   if(near){
    for(let j=0;j<3;j++){
     const angle=a+(j-1)*.84,start=add(tip,[Math.cos(angle)*w*.24,.08,Math.sin(angle)*w*.24]);
     const end=add(start,[Math.cos(angle)*w*.34,h*(j===1?.115:.035),Math.sin(angle)*w*.34]);
     stem(tip,end,trunkRadius*.14,trunkRadius*.035,shade(bark,.83),3);
     for(let k=0;k<4;k++){
      const theta=angle+k*2.4;
      blade(end,add(end,[Math.cos(theta)*w*.23,h*(k%2?.054:-.045),Math.sin(theta)*w*.23]),w*.085,shade(leaf,.79+.115*k));
     }
     blade(start,[start[0]+Math.cos(angle)*w*.46,start[1]+(form==="willow"?-h*.20:h*.07),start[2]+Math.sin(angle)*w*.46],w*.22,leaf);
    }
   }
   if(spec.fruit)fruit([tip[0]*1.36,tip[1]-h*.10,tip[2]*1.36],i);
  }
  crown([w*.05,h*.85,0],w*.60,h*.16,w*.60,shade(leaf,1.1),sides,near);
  return true;
 }
 if(form==="conifer"){
  stem([0,0,0],[0,h*.90,0],w*.16,w*.02,bark);
  const layers=near?7:mid?3:2;
  for(let i=0;i<layers;i++){
   const t=i/(layers-1),r=w*(1-.68*t);
   crown([0,h*(.34+t*.48),0],r,h*(near?.13:.22),r,shade(leaf,.86+.18*t),near?10:5,false);
  }return true;
 }
 if(form==="fan"||form==="fern"||form==="reed"){
  const top=form==="fan"?h*.85:0;
  if(form==="fan")stem([0,0,0],[w*.12,top,0],w*.10,w*.06,bark);
  const count=near?9:mid?6:4;
  for(let i=0;i<count;i++){
   const a=i*tau/count,origin=[form==="fan"?w*.12:0,top,0],tip=[w*Math.cos(a),form==="reed"?h:form==="fan"?h*.77:h*(.62+.18*(i%2)),w*Math.sin(a)];
   const midp=mix(origin,tip,.6);midp[1]+=h*.18;
   blade(origin,midp,w*.17,leaf);blade(midp,tip,w*.20,shade(leaf,.85+i%3*.07));
   if(form==="fan"&&i%2===0)fruit(mix(origin,tip,.45),i);
   if(form==="reed"&&detail&&i%3===0){
    const head=[tip[0]*.6,h*(.82+(i%4)*.06),tip[2]*.6];
    stem(origin,head,.015,.012,shade(leaf,.76),3);
    stem(head,add(head,[tip[0]*.085,.24,tip[2]*.085]),.045,.028,[.65,.42,.20],5);
   }
   if(form==="fern"&&near&&type==="giant-fern"){
    for(let k=1;k<=4;k++){
     const center=mix(origin,midp,k/4);
     for(const sign of [-1,1]){
      const length=sign*w*(.2+.03*k);
      blade(center,add(center,[Math.sin(a)*length,.1,-Math.cos(a)*length]),w*.05,leaf);
     }
    }
   }
  }return true;
 }
 if(form==="cactus"){
  stem([0,0,0],[0,h,0],w*.36,w*.28,leaf,near?8:5);
  crown([0,h,0],w*.28,w*.24,w*.28,shade(leaf,1.09),near?8:5,false);
  for(let i=0;i<(near?4:2);i++){
   const a=i*tau/4,elbow=[Math.cos(a)*w,h*.43,Math.sin(a)*w];
   stem([0,h*.35,0],elbow,w*.22,w*.19,leaf);
   const tip=[elbow[0],h*.75,elbow[2]];
   stem(elbow,tip,w*.19,w*.13,leaf);
   if(detail)crown(tip,w*.145,w*.21,w*.145,[.95,.32,.29],5,false);
  }return true;
 }
 if(form==="fungus"){
  stem([0,0,0],[0,h*.78,0],w*.23,w*.14,bark);
  crown([0,h*.73,0],w,h*.20,w,leaf,near?10:6,detail);
  if(near)for(let i=0;i<5;i++){const a=i*tau/5;crown([Math.cos(a)*w*.57,h*.84,Math.sin(a)*w*.57],w*.09,h*.06,w*.09,[.94,.81,.69],4,false);}
  return true;
 }
 if(form==="flower"){
  const n=near?4:2;
  for(let i=0;i<n;i++){
   const a=i*tau/n,at=[Math.cos(a)*w*.45,h*(.78+i%2*.22),Math.sin(a)*w*.45];
   stem([0,0,0],at,.032,.018,[.27,.55,.25],3);
   blade(mix([0,0,0],at,.35),[at[0]*1.8,h*.48,at[2]*1.8],w*.18,[.30,.61,.20]);
   crown(at,w*.42,h*.125,w*.42,leaf,near?6:4,near);
   if(near)crown(add(at,[0,h*.11,0]),w*.12,h*.04,w*.12,[.96,.76,.25],4,false);
  }return true;
 }
 // Shrubs and moss retain broad ground-hugging silhouettes.
 for(let i=0;i<(near?4:2);i++){
  const a=i*tau/4,at=[Math.cos(a)*w*.32,h*.55,Math.sin(a)*w*.32];
  crown(at,w*.65,h*.45,w*.60,shade(leaf,.83+.08*i),sides,near);
 }return true;
}
