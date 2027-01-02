// Local -Z faces the incoming flow or projectile. +Z points down the wake.
export function shieldMesh(){
 const positions=[],normals=[],indices=[],colors=[];
 const sides=64,steps=24;
 // Revolve two cubic arcs. The central depression and the lip share a
 // continuous surface, so the front stays concave even in profile.
 const arcs=[
  [[0,-3.48],[2.65,-3.48],[4.55,-6.9],[4.55,0]],
  [[4.55,0],[4.55,4.3],[.32,6.8],[0,11]]
 ];
 for(let j=0;j<=steps*2;j++){
  const k=j<steps?0:1,t=j/steps-k,u=1-t;
  const [a,b,c,d]=arcs[k];
  const point=i=>u**3*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t**3*d[i];
  const tangent=i=>u*u*(b[i]-a[i])+2*u*t*(c[i]-b[i])+t*t*(d[i]-c[i]);
  const r=point(0),z=point(1),dr=tangent(0),dz=tangent(1),len=Math.hypot(dr,dz);
  for(let i=0;i<=sides;i++){
   const angle=i*2*Math.PI/sides,x=Math.cos(angle),y=Math.sin(angle);
   positions.push(x*r,y*r,z);normals.push(x*dz/len,y*dz/len,-dr/len);colors.push(1,1,1);
   if(i&&j){
    const n=j*(sides+1)+i;
    if(j>1)indices.push(n-sides-2,n-sides-1,n);
    if(j<steps*2)indices.push(n-sides-2,n,n-1);
   }
  }
 }
 return {positions,normals,indices,colors};
}

export function shieldHit(p,amount,source){
 if(!p.spec?.mech||!(amount>0)||!(p.hull>0)||!p.engine)return amount;
 const origin=[p.x,(p.y??0)+2.7,p.z];
 const out=origin.map((v,i)=>v-source?.[i]);
 const axis=Math.hypot(...out)>.001?out:[-Math.sin(p.yaw||0),0,Math.cos(p.yaw||0)];
 const blocked=Math.round(amount*.30);
 p.shieldPulse={axis,remaining:.75};
 p.defenseFeedback="三層シールド 軽減 "+blocked+" ｜ 被弾 −"+(amount-blocked)+" HP";
 p.defenseFeedbackTime=2;
 return amount-blocked;
}

export function shieldParts(p,emit){
 const pulse=p.shieldPulse,air=!p.space&&!p.freeSpace&&p.airDensity>0&&!p.inWater;
 const flight=air?Math.max(p.plasma||0,p.cone||0,p.mach>=1?.46:0):0;
 const flash=(pulse?.remaining||0)/.75;
 if(Math.max(flight,flash)<.005)return;
 const [x,y,z]=flash>0?pulse.axis:[-p.vx,-p.vy,-p.vz];
 if(!(Math.hypot(x,y,z)>.001))return;
 const level=Math.min(1.25,.78*flight+1.25*Math.sqrt(flash));
 const details=[1,1.095,1.19].map((factor,i)=>{
  const scale=.6*factor;
  return {
  shape:"shield",x:0,y:0,z:0,w:scale,h:scale,d:scale,
  jet:[p.jetTime||0,level,5+i],color:[1,1,1]
 };});
 emit("shield",[p.x,(p.y??0)+2.7,p.z],details,Math.atan2(x,z),Math.atan2(-y,Math.hypot(x,z)));
}

export const shieldShader=`
vec4 shieldFx(vec3 p,vec3 eye,vec3 normal,vec3 params){
 float layer=params.z-5.;
 vec3 tint=layer<.5?vec3(1.,.48,.065):layer<1.5?vec3(1.,.095,.38):vec3(.06,.82,1.);
 float rim=1.-min(1.,abs(dot(normalize(normal),normalize(eye))));
 float lip=1.-smoothstep(-4.35,-3.45,p.z);
 float flow=.5+.5*cos(3.8*p.z-params.x*9.+layer*1.5);
 float energy=.009+.27*pow(rim,3.)+.34*pow(rim,12.)+.10*lip+.038*pow(flow,8.);
 return vec4(tint*params.y*energy,0.);
}`;
