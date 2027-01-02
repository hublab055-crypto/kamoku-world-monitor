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
    emit(d,a,v,col2);emit(v,a,u,col2);emit(v,u,[xx,yy+ry,zz],col);
   }else emit(d,a,[xx,yy+ry,zz],col);
   emit(a,d,[xx,yy-ry*.72,zz],shade(col2,.78));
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
 // Curved, tapered wood. Parallel-transport one radial vector between
 // joints so adjacent lengths share the same ring even around a bend.
 function bough(path,radii,n,col){
  let u,previous;
  for(let k=0;k<path.length;k++){
   const axis=norm(sub(path[Math.min(k+1,path.length-1)],path[Math.max(0,k-1)]));
   u=u?norm(cross(cross(axis,u),axis)):norm(cross(axis,Math.abs(axis[1])>.91?[1,0,0]:[0,1,0]));
   const v=cross(axis,u);
   const ring=Array.from({length:n},(_,i)=>{
    const angle=i*tau/n,r=radii[k]*(.98+.08*Math.sin(i*3.8));
    return add(add(path[k],u,r*Math.cos(angle)),v,r*Math.sin(angle));
   });
   if(previous)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const tone=shade(col,.78+.31*((i*11+4)%7)/6+.042*k);
    emit(previous[i],previous[j],ring[j],tone);
    emit(previous[i],ring[j],ring[i],tone);
   }
   previous=ring;
  }
 }
 const radial=(at,a,r,lift)=>[at[0]+r*Math.cos(a),at[1]+lift,at[2]+r*Math.sin(a)];
 // Folded leaf with a raised central vein. Use distinct pointed maple
 // lobes, broad egg-shaped leaves, and narrow hanging willow blades.
 function leaflet(at,angle,length,lift,col,ratio=.34){
  const end=radial(at,angle,length,lift);
  const delta=length*ratio;
  const vein=mix(at,end,.47);vein[1]+=delta*.55;
  for(const side of [-1,1]){
   const shape=type.startsWith("maple-")?[[.21,.61],[.33,.37],[.58,1.07],[.61,.38]]:
    [[.32,.88],[.67,.75]];
   let prev=at;
   for(let j=0;j<=shape.length;j++){
    let p=end;
    if(j<shape.length){
     const [t,amt]=shape[j];
     p=radial(mix(at,end,t),angle+side*Math.PI*.5,delta*amt,side*delta*.30);
    }
    const tone=shade(col,(side===1?.9:.75)+.26*j/shape.length);
    if(side===1)emit(prev,p,vein,tone);else emit(p,prev,vein,tone);
    prev=p;
   }
  }
 }
 if(form==="round"||form==="willow"){
  const base=[0,0,0],r=w*(type==="birch"?.085:.123),willow=form==="willow";
  if(!detail){
   stem(base,[0,h*.76,0],r,r*.41,bark,3);
   crown([0,h*.72,0],w,h*.28,w,leaf,5,false);
   return true;
  }
  const fork=[w*.035,h*.40,-w*.03],top=[-w*.07,h*.87,w*.04];
  if(near){
   bough([base,[-w*.026,h*.16,0],fork,mix(fork,top,.52),top],[r*1.44,r,r*.79,r*.48,r*.12],11,bark);
   // Buttresses taper into the soil. Coastal trees stand on stilt roots.
   const stilt=type==="mangrove";
   for(let i=0;i<(stilt?7:5);i++){
    const a=i*2.4,R=w*(stilt?.72:.33)*(1+.22*Math.sin(2*i+1));
    const knee=radial(base,a,R*(stilt?.78:.45),h*(stilt?.15:.055));
    bough([[0,h*(stilt?.33:.12),0],knee,radial(base,a+.14,R,-.085)],[r*.73,r*.42,r*.10],5,bark);
   }
  }else{
   stem(base,fork,r,r*.81,bark);
   stem(fork,top,r*.81,r*.16,bark);
   if(type==="mangrove")for(let i=0;i<4;i++)
    stem([0,h*.32,0],radial(base,i*tau/4,w*.72,-.08),r*.77,r*.18,bark,3);
  }
  for(let i=0;i<7;i++){
   const t=i/6,a=i*2.4+.24;
   const start=mix(fork,top,.70*t);
   const reach=w*(.73-.18*t+.065*Math.sin(4.4*i));
   const tip=radial(base,a,reach,h*(.60+.25*t+.025*Math.sin(i)));
   const elbow=radial(mix(start,tip,.56),a+.95,w*.08,-h*.032);
   const color=shade(leaf,.81+.24*t+.08*(i%3));
   if(near)bough([start,elbow,tip],[r*(.52-.15*t),r*.31,r*.095],5,bark);
   else stem(start,tip,r*.52,r*.15,bark,3);
   // Leave gaps underneath for the branch forks and the hanging fruit.
   const core=mix(tip,top,.13);
   crown(core,w*(near?.35:.51),h*(near?.096:.15),w*(near?.33:.51),color,5,false);
   if(spec.fruit){
    const spur=radial(tip,a+.23,w*.25,-h*.062);
    stem(tip,spur,r*.09,r*.043,bark,3);
    fruit(spur,i);
   }
   if(!near)continue;
   for(let j=0;j<4;j++){
    const angle=a+(j-1.5)*.95;
    const joint=mix(elbow,tip,j%2?.63:.90);
    const end=radial(tip,angle,w*(.32+.072*(j%2)),h*(j===0?.115:j===1?.091:j===2?-.021:-.08));
    const knuckle=radial(mix(joint,end,.65),angle+.9,w*.045,h*.028);
    bough([joint,knuckle,end],[r*.135,r*.078,r*.025],3,shade(bark,1.1));
    const count=willow?8:7;
    const hang=radial(end,angle,w*.07,-h*(.155+.025*((i+j)%4)));
    if(willow)stem(end,hang,.014,.005,shade(bark,.88),3);
    for(let k=0;k<count;k++){
     const u=willow?(k+1)/count:.35+.65*(k+1)/count;
     const node=willow?mix(end,hang,u):u<.5?mix(joint,knuckle,u*2):mix(knuckle,end,u*2-1);
     const heading=angle+(k%2?1:-1)*(.68+.86*Math.sin(u*3.14))+.24*Math.sin(i+k*5);
     const length=w*(willow?.154:type==="birch"?.19:.229)*(.89+.15*Math.cos(k*2+i));
     leaflet(node,heading,length,willow?-length:length*(.45+.66*Math.sin(k*2.3+i)),
      shade(color,.89+.35*u+.15*Math.cos(k+i)),willow?.25:type.startsWith("maple-")?.57:.46);
    }
   }
  }
  crown(top,w*.40,h*.094,w*.40,shade(leaf,1.15),sides,near);
  if(near)for(let i=0;i<5;i++){
   const a=i*2.4;
   const end=radial(top,a,w*(.30-.03*i),h*(.06+.014*i));
   stem(top,end,r*.14,r*.05,bark,3);
   for(let k=0;k<4;k++){
    const azimuth=a+.35+k*1.7;
    leaflet(mix(top,end,.64+.12*k),azimuth,w*.22,h*(k%2?.038:-.023),
      shade(leaf,.92+.078*k),willow?.28:.46);
   }
  }
  return true;
 }
 if(form==="conifer"){
  if(!detail){
   stem([0,0,0],[0,h*.6,0],w*.13,w*.08,bark,3);
   crown([0,h*.49,0],w,h*.50,w,leaf,5,false);
   return true;
  }
  stem([0,0,0],[0,h*.96,0],w*.15,w*.025,bark);
  const layers=7;
  for(let i=0;i<layers;i++){
   const t=i/(layers-1),r=w*(1-.74*t),root=[0,h*(.32+t*.57),0];
   const shadeLeaf=shade(leaf,.8+.36*t);
   crown(root,r*(near?.55:1),h*.12,r*(near?.55:1),shadeLeaf,near?7:5,false);
   if(!near)continue;
   for(let j=0;j<7;j++){
    const a=i*2.4+j*tau/7;
    const bend=radial(root,a,r*.73,r*(-.25+.11*Math.sin(i*4.8+j)));
    const tip=radial(root,a,r*(.93+.11*Math.sin(2*j)),r*(-.11+.083*Math.cos(4*i+j)));
    bough([root,bend,tip],[r*.047,r*.024,r*.008],3,bark);
    // Paired sprays of needles with bright new growth at the tips.
    for(let k=0;k<4;k++){
     const joint=mix(root,bend,(k+1)*.25);
     for(const side of [-1,1]){
      const angle=a+side*(.87-.1*k);
      const end=radial(joint,angle,r*.45,r*(.29-.092*k));
      blade(joint,end,r*.193,shade(shadeLeaf,.81+.123*k));
     }
    }
    blade(bend,radial(tip,a,r*.17,r*.08),r*.132,shade(shadeLeaf,1.21));
   }
  }
  return true;
 }
 if(form==="fan"||form==="fern"||form==="reed"){
  const fan=form==="fan",reed=form==="reed",fern=type==="giant-fern";
  const origin=fan?[w*.12,h*.85,0]:[0,0,0];
  if(fan){
   if(near){
    const trunk=[0,0,0],rings=11;
    for(let k=0;k<rings;k++){
     const taper=w*(.11-.046*k/rings);
     stem(mix(trunk,origin,k/rings),mix(trunk,origin,(k+1)/rings),
      taper,taper*.86,shade(bark,.81+.1*(k%4)),7);
    }
   }else stem([0,0,0],origin,w*.10,w*.06,bark);
  }
  const count=near?9:mid?6:4;
  for(let i=0;i<count;i++){
   const a=i*tau/count,tip=[w*Math.cos(a),reed?h:fan?h*.77:h*(.62+.18*(i%2)),w*Math.sin(a)];
   const midp=mix(origin,tip,.6);midp[1]+=h*.18;
   const tone=shade(leaf,.84+i%3*.11);
   if(!detail){
    blade(origin,tip,w*(fan?.25:.18),tone);
    continue;
   }
   if(near&&(fan||fern)){
    bough([origin,midp,tip],[w*.029,w*.021,w*.008],4,shade(leaf,.76));
    for(let k=1;k<=9;k++){
     const t=k/10,center=t<.6?mix(origin,midp,t/.6):mix(midp,tip,(t-.6)/.4);
     const spread=w*(.075+.20*Math.sin(t*3.14));
     for(const sign of [-1,1]){
      const angle=a+sign*(fan?.92:1.28),rise=fan?-spread*(.25+t*.5):spread*.18;
      blade(center,radial(center,angle,spread,rise),w*(fan?.065:.041),shade(tone,.89+.21*t));
     }
    }
   }else{
    blade(origin,midp,w*.17,tone);
    blade(midp,tip,w*.20,shade(tone,.89));
   }
   if(fan&&i%2===0)fruit(mix(origin,midp,.5),i);
   if(reed&&i%3===0){
    const head=[tip[0]*.6,h*(.82+(i%4)*.06),tip[2]*.6];
    stem(origin,head,.015,.012,shade(leaf,.76),3);
    stem(head,add(head,[tip[0]*.085,.24,tip[2]*.085]),.045,.028,[.65,.42,.20],5);
    if(near)for(let j=0;j<7;j++){
     const bud=add(head,[0,j*.028,0]);
     blade(bud,radial(bud,j*2.4,.072,.098),.027,[.82,.67,.41]);
    }
   }
   if(near&&type==="agave"){
    stem(origin,midp,.015,.012,shade(leaf,1.33),3);
    stem(midp,tip,.012,.006,shade(leaf,1.2),3);
    stem(tip,radial(tip,a,.055,.023),.013,.002,bark,3);
   }
  }
  return true;
 }
 if(form==="cactus"){
  if(!detail){
   stem([0,0,0],[0,h,0],w*.36,w*.28,leaf,4);
   crown([0,h,0],w*.28,w*.24,w*.28,shade(leaf,1.09),4,false);
   for(const side of [-1,1])blade([0,h*.35,0],[side*w,h*.74,.01],w*.32,leaf);
   return true;
  }
  if(near)for(let i=0;i<8;i++){
   const a=i*tau/8;
   const low=radial([0,0,0],a,w*.35,0),high=radial([0,h,0],a,w*.27,0);
   stem(low,high,w*.046,w*.037,shade(leaf,1.12),4);
   for(let j=0;j<8;j++){
    const bud=mix(low,high,.1+j*.115);
    stem(bud,radial(bud,a,w*.091,.023),.014,.001,[.79,.70,.45],3);
   }
  }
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
  if(near){
   for(let i=0;i<5;i++){
    const a=i*tau/5;
    crown([Math.cos(a)*w*.57,h*.84,Math.sin(a)*w*.57],w*.09,h*.06,w*.09,[.94,.81,.69],4,false);
   }
   for(let i=0;i<20;i++){
    const a=i*tau/20,base=[0,h*.61,0];
    const rim=radial(base,a,w*.92,h*.10);
    emit(base,rim,radial(base,a+.08,w*.76,h*.039),[.86,.71,.53]);
   }
  }
  return true;
 }
 if(form==="flower"){
  if(!detail){
   for(let i=0;i<3;i++){
    const at=radial([0,h*.82,0],i*tau/3,w*.47,0);
    blade([0,0,0],at,w*.13,[.30,.61,.20]);
    emit(radial(at,i,.15,0),radial(at,i,-.15,0),add(at,[0,h*.21,0]),leaf);
   }
   return true;
  }
  const n=near?4:2;
  for(let i=0;i<n;i++){
   const a=i*tau/n,at=[Math.cos(a)*w*.45,h*(.78+i%2*.22),Math.sin(a)*w*.45];
   stem([0,0,0],at,.032,.018,[.27,.55,.25],3);
   blade(mix([0,0,0],at,.35),[at[0]*1.8,h*.48,at[2]*1.8],w*.18,[.30,.61,.20]);
   if(!near)crown(at,w*.42,h*.125,w*.42,leaf,4,false);
   else{
    const petals=type==="sunbloom"?11:6;
    for(let j=0;j<petals;j++){
     const angle=j*tau/petals;
     const tilt=type==="bluebell"?-.13:type==="crystalflower"?.16:.076;
     leaflet(at,angle,w*.4,h*tilt,shade(leaf,.89+.12*(j%3)),petals===6?.48:.26);
    }
    crown(at,w*.14,h*.054,w*.14,type==="sunbloom"?[.47,.21,.09]:[.96,.76,.25],6,false);
   }
  }
  return true;
 }
 // Ground-hugging rosettes grow from visible forked stems.
 for(let i=0;i<(near?5:2);i++){
  const a=i*2.4,at=radial([0,h*(.47+.05*(i%3)),0],a,w*.39,0);
  crown(at,w*.56,h*.43,w*.54,shade(leaf,.83+.08*i),sides,near);
  if(!near)continue;
  stem([0,0,0],at,w*.032,w*.016,type==="moss"?leaf:bark,4);
  for(let j=0;j<4;j++){
   const angle=a+(j-1.5)*.94;
   const tip=radial(at,angle,w*.42,h*(j%2?.29:.03));
   stem(at,tip,w*.015,w*.006,type==="moss"?leaf:bark,3);
   for(let k=-1;k<=1;k++)leaflet(tip,angle+k*1.13,w*.215,h*(k?.083:.19),
    shade(leaf,.92+.065*(i+k)));
  }
 }
 return true;
}
