import {frontGLSL,frontPhase} from "../planet/weather-fronts.mjs";
import {surfaceAlbedo} from "./surface-geology.mjs";

// One shared indexed grid. Coast coverage and elevation remain tied to the terrain sampler.
export function detailedSphere(terrain,planet,geoNormal,sample){
 const positions=[],colors=[],normals=[],indices=[],R=600,rows=180,cols=360;
 for(let j=0;j<=rows;j++){
  const lat=180*j/rows-90;
  for(let i=0;i<cols;i++){
   const lon=j===0||j===rows?0:i*360/cols-180;
   const n=geoNormal(lat,lon),s=sample(terrain,lat,lon);
   const h=s.elevationM,r=R+Math.max(0,h)*3*R/planet.radiusM;
   positions.push(n[0]*r,n[1]*r,n[2]*r);
   normals.push(...n);
   // One highp float holds the exact 24-bit color. Decode per vertex so
   // coastlines and habitat boundaries interpolate in RGB in the fragment stage.
   const [red,green,blue]=surfaceAlbedo(s,planet);
   const rgb=Math.round(red*255)*65536+Math.round(green*255)*256+Math.round(blue*255);
   // Interpolate distance to the coast, not the binary classification: a
   // straight beach should not climb the edges of the one-degree grid.
   // Islands have their own finer overlay. Do not grow a full-degree
   // diamond around an island that happens to intersect one grid vertex.
   const mainland=planet.id==="terra"&&Number.isFinite(s.continent)&&
     (s.category==="island"||s.water===(s.continent<=0));
   const coast=mainland?Math.min(1,Math.max(0,.5-s.continent*8)):s.water?1:0;
   colors.push(coast,h/3200,rgb);
   if(j<rows){
    const a=j*cols+i,b=j*cols+(i+1)%cols;
    indices.push(a,a+cols,b+cols,a,b+cols,b);
   }
  }
 }
 const ground={positions,normals,colors,indices};
 // Cloud height is set in the vertex stage. Reuse the same GPU buffers.
 return {R,ground};
}
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 fields;
uniform mat4 clip;
uniform highp int layer;
out vec3 point,eyeVector,albedo;
out vec2 data;
out float coverage;
${frontGLSL}
void main(){
 point=layer==1?normal*601.2:position;
 data=fields.xy;
 coverage=layer==1?cloudFraction(normal):0.;
 // The sea has its own shader. On the land side of coastal triangles
 // interpolate toward wet sand instead of letting ocean blue bleed inland.
 albedo=fields.x>=.5?vec3(.69,.63,.42):mod(floor(fields.z/vec3(65536.,256.,1.)),256.)/255.;
 vec4 eye=inverse(clip)*vec4(0,0,1,0);
 eyeVector=eye.xyz/eye.w-point;
 gl_Position=clip*vec4(point,1);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 point,eyeVector,albedo;
in vec2 data;
in float coverage;
uniform vec3 light,tint;
uniform highp int layer;
uniform float air,seed;
out vec4 color;
float hash(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
 vec3 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
 vec3 x=vec3(1,0,0),y=x.zxy,k=x.yzx;
 return mix(mix(mix(hash(i),hash(i+x),a.x),mix(hash(i+y),hash(i+x+y),a.x),a.y),
 mix(mix(hash(i+k),hash(i+k+x),a.x),mix(hash(i+k+y),hash(i+x+y+k),a.x),a.y),a.z);
}
float cloud(vec3 p){
 float f=0.,w=.52;
 for(int i=0;i<6;i++){f+=w*noise3(p);w*=.49;p=p.zxy*2.07+3.2;}return f;
}

void main(){
 vec3 n=normalize(point),v=normalize(eyeVector),l=normalize(light);
 float incidence=dot(n,l),face=dot(n,v);
 float day=smoothstep(-.13,.21,incidence);
 float sun=.105+.93*sqrt(max(0.,incidence))+.055*day;
 float rim=pow(1.-clamp(face,0.,1.),3.);
 vec3 p=n*vec3(19.,25.,19.)+seed;
 float warp=noise3(p*.25);
 float f=cloud(p+warp*3.);
 float footprint=length(fwidth(n));
 float fine=(noise3(p*16.+warp*4.)-.5)*(1.-smoothstep(.001,.004,footprint));
 float grain=(noise3(p*67.)-.5)*(1.-smoothstep(.00025,.001,footprint));
 if(layer==1){
  if(face<0. && length(eyeVector+point)>601.2)discard;
  float detail=.54*(f-.5)+.14*fine+.07*grain+.12*(warp-.5);
  float cover=smoothstep(.26,.81,coverage+detail);
  color=vec4(mix(vec3(.61,.7,.8),vec3(1.),cover)*sun+vec3(.09,.16,.22)*rim*day,cover*.84*air);
  return;
 }
 vec3 base;
 if(layer==2){
  base=tint*(.54+.76*f)+vec3(.16)*smoothstep(.53,.76,f);
 }else{
  float coast=data.x+(f-.5)*.28+.09*fine+.04*grain;
  float width=clamp(fwidth(coast),.018,.25);
  float sea=smoothstep(.5-width,.5+width,coast);
  float height=data.y+.24*(f-.5);
  vec3 land=albedo;
  float ridges=1.-abs(2.*noise3(p*5.+f*3.)-1.);
  land*=.68+.60*f+.26*fine+.14*grain+.32*(ridges-.5)*smoothstep(.12,.7,height);
  vec3 water=mix(vec3(.018,.12,.31),vec3(.025,.51,.61),1.-smoothstep(.48,.99,coast));
  water+=.4*pow(max(dot(reflect(-l,n),v),0.),65.);
  base=mix(land,water,sea);
 }
 vec3 haze=vec3(.21,.52,.97)*rim*air*(.14+.76*day);
 color=vec4((base*sun+haze)*(layer==3?tint:vec3(1)),1.);
}`;

export function planetProgram(gl,shader,planet){
 const program=gl.createProgram();
 let vs,fs;
 try{
  vs=shader(gl,gl.VERTEX_SHADER,vertex);fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const u={};
  for(const name of ["clip","light","layer","tint","seed","air","weatherSeed","phase"])u[name]=gl.getUniformLocation(program,name);
  return {
   draw(mesh,matrix,light,layer,body,previous,tint=[.62,.61,.59]){
    const air=Math.max(0,Math.min(1,(body?.pressure??1)*3));
    if(layer===1&&(body?.pressure??1)<.05)return;
    gl.useProgram(program);
    try{
     gl.uniformMatrix4fv(u.clip,false,matrix);gl.uniform3fv(u.light,light);
     gl.uniform1i(u.layer,layer);gl.uniform3fv(u.tint,tint);
     gl.uniform1f(u.air,air);gl.uniform1f(u.seed,((body?.seed??77)%997)*.017);
     if(layer===1){
      const seed=body?.id===planet?.id?planet?.seed:body?.seed;
      gl.uniform1ui(u.weatherSeed,(seed??77)>>>0);
      gl.uniform4fv(u.phase,frontPhase(planet?.timeDays??0));
     }
     mesh.draw();
    }finally{gl.useProgram(previous);}
   },
   destroy(){gl.deleteProgram(program);}
  };
 }catch(error){gl.deleteProgram(program);console.warn("Planet shader fallback",error);return null;}
 finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
}
