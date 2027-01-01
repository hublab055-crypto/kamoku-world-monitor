// Shared by the avatar and inspection view. Inputs are in the same space.
export const ORBIT_FINISH=`
vec3 orbitFinish(vec3 base,vec3 N,vec3 V,vec3 L,bool crystal,vec2 uv){
 vec3 R=reflect(-V,N);
 float edge=pow(1.-clamp(dot(N,V),0.,1.),4.);
 float strip=smoothstep(.72,.97,dot(R,normalize(vec3(-.34,.51,.8))));
 if(crystal){
  float rim=smoothstep(.43,.5,length(uv-.5));
  return base*(1.-rim*.38)+vec3(.62,.83,1.)*(.18*edge+.095*strip+.035*rim);
 }
 float key=max(dot(N,L),0.);
 float metal=smoothstep(.14,.41,max(base.r,base.g));
 float highlight=pow(max(dot(R,L),0.),44.);
 float sky=.45+.55*smoothstep(-.28,.65,R.y);
 vec3 lit=base*(.48+.50*key+.23*sky);
 if(base.g>.88 && base.r<.6)return mix(lit,base,.74);
 return lit+vec3(.84,.93,1.)*(.06+metal*.94)*(.37*highlight+.24*strip+.19*edge);
}`;
