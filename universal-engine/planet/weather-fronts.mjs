import {noise3, clamp} from "./planet-core.mjs";

// Advect the spherical field eastward. Calculate phases on the CPU so even an
// old save keeps its sub-day precision when sent to WebGL. No date-line seam.
export function frontPhase(days){
  const angle=days*.215;
  return [Math.cos(angle),Math.sin(angle),Math.sin(days*1.83),Math.cos(days*3.71)];
}
export function cloudFraction(n,seed,timeDays){
  const [c,s,a,b]=frontPhase(timeDays);
  const x=c*n.x+s*n.z,y=n.y,z=c*n.z-s*n.x;
  const front=noise3(9*x+a,15*y,9*z+b*.5,seed+200);
  const bank=noise3(35*x,51*y+a*2,35*z+b,seed+236);
  const cell=noise3(96*x+b*4,96*y,96*z+a,seed+268);
  return clamp(.48+front*.64+bank*.39+cell*.23,0,1);
}

// WebGL counterpart of hash3/noise3 and cloudFraction. Only evaluated at
// globe vertices, so finer lighting detail can stay in the fragment shader.
export const frontGLSL=`
uniform highp uint weatherSeed;
uniform vec4 phase;
float fieldHash(ivec3 cell,uint seed){
 uvec3 p=uvec3(cell);
 uint h=(p.x^seed)*374761393u;
 h=(h^(p.y*668265263u))*2246822519u;
 h=(h^(p.z*1274126177u))*3266489917u;
 h=(h^(h>>13u))*1274126177u;
 return float(h^(h>>16u))/4294967295.;
}
float fieldNoise(vec3 p,uint seed){
 ivec3 i=ivec3(floor(p)),x=ivec3(1,0,0),y=x.zxy,z=x.yzx;
 vec3 a=fract(p);a=a*a*(3.-2.*a);
 return 2.*mix(mix(mix(fieldHash(i,seed),fieldHash(i+x,seed),a.x),
  mix(fieldHash(i+y,seed),fieldHash(i+y+x,seed),a.x),a.y),
  mix(mix(fieldHash(i+z,seed),fieldHash(i+z+x,seed),a.x),
  mix(fieldHash(i+y+z,seed),fieldHash(i+x+y+z,seed),a.x),a.y),a.z)-1.;
}
float cloudFraction(vec3 n){
 vec3 p=vec3(phase.x*n.x+phase.y*n.z,n.y,phase.x*n.z-phase.y*n.x);
 float a=phase.z,b=phase.w;
 float front=fieldNoise(p*vec3(9,15,9)+vec3(a,0.,b*.5),weatherSeed+200u);
 float bank=fieldNoise(p*vec3(35,51,35)+vec3(0.,a*2.,b),weatherSeed+236u);
 float cell=fieldNoise(p*96.+vec3(b*4.,0.,a),weatherSeed+268u);
 return clamp(.48+front*.64+bank*.39+cell*.23,0.,1.);
}`;
