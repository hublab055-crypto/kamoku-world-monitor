// One transparent volume per nozzle. Local y=1 is the lip, y=0 the plume tip.
export function jetPlume(x,y,z,p,k,side=false){
 const phase=(p.jetTime??0)*12+k*1.9;
 const boost=!side&&!!p.boost;
 const effort=Math.min(1,Math.hypot(p.vx??0,p.vy??0,p.vz??0)/18);
 const power=boost?1:.28+.32*effort;
 const h=(side?.92:1.2+power*3.95)*(1+.023*Math.sin(phase)+.014*Math.sin(phase*2.31));
 const width=side?.56:1.04;
 return {shape:"cube",center:true,x:side?x+k*h/2:x,y:side?y:y-h/2,z,w:width,d:width,h,
  rx:side?-Math.PI/2:0,ry:side?k*Math.PI/2:0,
  jet:[phase,power,boost?1:0],color:[.25,.78,1]};
}

// Project the viewing ray onto the nozzle axis in local coordinates. This gives
// a round end view and a soft profile from the side without stacked particles.
export const exhaustFragment=`
vec4 exhaust(vec3 p,vec3 eye,vec3 params){
 vec3 ray=normalize(eye);
 float a=dot(ray.xz,ray.xz);
 float along=-dot(p.xz,ray.xz)/max(a,1e-7);
 float axial=1.-(p.y+ray.y*along);
 float t=clamp(axial,0.,1.);
 float nearEnd=abs(axial-t);
 float dist=length(p.xz+ray.xz*along);
 float endRadius=length(p.xz+ray.xz*((1.-p.y)/(abs(ray.y)>.0001?ray.y:.0001)));
 float side=smoothstep(.015,.18,a);
 float u=mix(0.,t,side);
 float r=mix(endRadius,dist,side);
 float time=params.x, power=params.y, boost=params.z;
 float flow=sin(48.*u-time*2.)+.48*sin(91.*u-3.*time);
 float width=.145+.045*power+.032*u*flow;
 float radial=r/max(.07,width);
 // Standing compression cells stay locked to the nozzle while gas streams past.
 float cycle=5.25*u+.018*sin(time);
 float diamond=1.-abs(2.*fract(cycle)-1.);
 float edge=radial-.87*diamond;
 float cells=boost*(1.-smoothstep(.45,.96,u));
 float rim=exp(-19.*edge*edge)*cells;
 float core=exp(-4.*radial*radial)*(1.-.65*u);
 float glow=exp(-1.65*radial*radial);
 float wake=exp(-.54*radial*radial);
 float fill=(1.-smoothstep(-.20,.20,edge))*cells;
 float fade=(1.-smoothstep(.48,1.,u))*(1.-side*smoothstep(0.,.035,nearEnd));
 vec3 rgb=vec3(.11,.33,1.)*wake*(.43+.13*sin(28.*radial+time-37.*u)*u)+vec3(.03,.50,1.)*glow*(.56+.1*flow)
         +vec3(.44,.74,1.)*core+vec3(1.,.72,.46)*rim*.55
         +vec3(.70,.58,.98)*fill*.64+vec3(.73,.86,1.)*glow*exp(-18.*u);
 return vec4(rgb*fade,0.);
}
`;
