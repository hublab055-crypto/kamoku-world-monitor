const sat=x=>Math.min(1,Math.max(0,x));
export function airEffects(p,dt){
 const speed=Math.hypot(p.vx,p.vy,p.vz),air=!p.space&&!p.freeSpace&&p.airDensity>0;
 // Stylized stagnation heating, modulated by atmospheric density and speed.
 const flux=Math.sqrt(Math.max(0,p.airDensity||0)/.002)*(speed/1150)**3;
 const heat=air&&p.vy<0?sat((flux-.08)*1.35)*sat(-p.vy/150)*sat((speed-450)/360)*sat((p.y-6000)/11000):0;
 const plasma=air?(p.plasma||0)+(heat-(p.plasma||0))*(1-Math.exp(-dt*3)):0;
 const cone=air&&p.airDensity>.0001&&p.mach>=1?sat((2.6-p.mach)/1.5):0;
 const pull=Math.max(sat((speed-55)/315),!p.thrust?sat(-p.vy/38)*.57:0);
 return {plasma,cone,cameraPull:(p.cameraPull||0)+(pull-(p.cameraPull||0))*(1-Math.exp(-dt*2.5))};
}

// Rotational surfaces around local +Z (downstream). z also serves as streamwise UV.
export function atmosphereMesh(kind){
 const g={positions:[],indices:[],colors:[],normals:[]};
 const steps=kind==="wave"?2:32,sides=48;
 for(let j=0;j<=steps;j++){
  const angle=Math.PI*j/steps,wave=kind==="wave";
  const t=wave?j/steps:(1-Math.cos(angle))/2,r=wave?.93+.07*t:Math.sin(angle);
  for(let i=0;i<=sides;i++){
   const a=i*2*Math.PI/sides,x=Math.cos(a),y=Math.sin(a);
   g.positions.push(x*r,y*r,t);g.normals.push(x*r,y*r,wave?0:2*t-1);g.colors.push(1,1,1);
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
 // The spherical field stays centred on the torso regardless of attitude.
 const radius=3.62+.32*(p.spread||0);
 emit("plasma",-radius,radius,2*radius,p.plasma,2);
 emit("cone",-3.85,3.85,7.7,p.cone,3);
 if(p.sonicTime>0){
  const t=1-p.sonicTime/.8;
  emit("wave",t*14,1.8+t*18,.09,(1-t)**2,4);
 }
}
export const atmosphereShader=`
vec4 atmosphereFx(vec3 p,vec3 eye,vec3 params){
 float t=p.z,a=atan(p.y,p.x+.00001),clock=params.x,level=params.y;
 if(params.z>3.5)return vec4(vec3(.63,.87,1.)*level*sin(t*3.14159)*.64,0.);
 // Uniform shield geometry with a translucent core and brighter edges.
 vec3 normal=normalize(vec3(p.xy,2.*t-1.));
 float edge=pow(1.-abs(dot(normal,normalize(eye))),2.);
 float shimmer=.96+.04*sin(clock*9.+t*21.);
 vec3 shade=params.z>2.5?mix(vec3(.34,.69,.92),vec3(.85,.96,1.),edge)
                          :mix(vec3(.98,.16,.035),vec3(1.,.71,.29),edge);
 return vec4(shade*(.055+.48*edge)*level*shimmer,0.);
}`;
