const sat=x=>Math.min(1,Math.max(0,x));
export function airEffects(p,dt){
 const speed=Math.hypot(p.vx,p.vy,p.vz),air=!p.space&&!p.freeSpace&&p.airDensity>0;
 const heat=air&&p.vy<0?sat((speed-480)/580)*sat(-p.vy/150)*sat(p.airDensity*18000)*sat((p.y-6000)/11000):0;
 const plasma=air?(p.plasma||0)+(heat-(p.plasma||0))*(1-Math.exp(-dt*3)):0;
 const cone=air&&p.airDensity>.0001&&p.mach>=1?sat((2.6-p.mach)/1.5):0;
 const pull=sat((speed-55)/315);
 return {plasma,cone,cameraPull:(p.cameraPull||0)+(pull-(p.cameraPull||0))*(1-Math.exp(-dt*2.5))};
}

// Rotational surfaces around local +Z (downstream). z also serves as streamwise UV.
export function atmosphereMesh(kind){
 const g={positions:[],indices:[],colors:[],normals:[]};
 const steps=kind==="wave"?2:18,sides=48;
 for(let j=0;j<=steps;j++){
  const t=j/steps,r=kind==="wave"?.93+.07*t:kind==="cone"?.055+.945*t:Math.sqrt(1-Math.exp(-12*t))*(.76+.24*t);
  for(let i=0;i<=sides;i++){
   const a=i*2*Math.PI/sides,x=Math.cos(a),y=Math.sin(a);
   g.positions.push(x*r,y*r,t);g.normals.push(x,y,0);g.colors.push(1,1,1);
   if(i&&j){const b=j*(sides+1)+i;g.indices.push(b-sides-2,b-1,b,b-sides-2,b,b-sides-1,b);}
  }
 }
 return g;
}
export function atmosphereParts(p,fx){
 if(p.space||p.freeSpace||!(p.airDensity>0))return;
 const speed=Math.hypot(p.vx,p.vy,p.vz);
 if(!(speed>0))return;
 const axis=[-p.vx/speed,-p.vy/speed,-p.vz/speed];
 const yaw=Math.atan2(axis[0],axis[2]),pitch=Math.asin(-axis[1]),time=p.jetTime||0;
 const emit=(shape,offset,r,d,strength,kind)=>{
  if(!(strength>.005))return;
  fx(shape,[p.x,p.y+2.7,p.z],[{shape,x:0,y:0,z:offset,w:r,h:r,d,jet:[time,strength,kind],color:[1,1,1]}],yaw,pitch);
 };
 emit("plasma",-3.35,3.45,8+6*p.plasma,p.plasma,2);
 emit("cone",-1.7,4.5,4.8*Math.max(1,p.mach),p.cone,3);
 if(p.sonicTime>0){
  const t=1-p.sonicTime/.8;
  emit("wave",t*14,1.8+t*18,.09,(1-t)**2,4);
 }
}
export const atmosphereShader=`
vec4 atmosphereFx(vec3 p,vec3 params){
 float t=p.z,a=atan(p.y,p.x),clock=params.x,level=params.y;
 if(params.z>3.5)return vec4(vec3(.63,.87,1.)*level*sin(t*3.14159)*.64,0.);
 float streak=sin(a*19.+3.*sin(a*7.+clock*3.)-t*13.+clock*12.);
 float eddy=sin(45.*a+3.*streak+clock*9.-t*32.);
 if(params.z>2.5){
  float rim=exp(-120.*(t-.67)*(t-.67));
  float mist=smoothstep(.10,.48,t)*(1.-smoothstep(.59,1.,t+.045*streak));
  return vec4(vec3(.72,.88,1.)*(mist*(.22+.04*eddy)+.24*rim)*level,0.);
 }
 float hot=clamp(1.-1.9*t+.14*streak+.08*eddy,0.,1.);
 vec3 glow=mix(vec3(1.,.085,.014),vec3(1.,.68,.19),hot)+vec3(.36,.32,.65)*pow(hot,5.);
 float tail=1.-smoothstep(.28,1.,t+.12*streak+.07*eddy);
 return vec4(glow*level*tail*(.51+.13*streak+.11*eddy),0.);
}`;
