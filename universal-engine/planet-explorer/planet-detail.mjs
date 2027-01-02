import {districtGLSL} from "./district-shader.mjs";
import {frontGLSL,frontPhase} from "../planet/weather-fronts.mjs";
import {townRadiusM} from "./orbit-terrain-lod.mjs?v=approach2";
import {geoNormal} from "./geo.mjs?v=ecology1";
import {surfaceAlbedo} from "./surface-geology.mjs";

// One shared indexed grid. Coast coverage and elevation remain tied to the terrain sampler.
export function detailedSphere(terrain,planet,geoNormal,sample){
 const positions=[],colors=[],normals=[],indices=[],R=600,rows=180,cols=360;
 for(let j=0;j<=rows;j++){
  const lat=180*j/rows-90;
  for(let i=0;i<cols;i++){
   const lon=j===0||j===rows?0:i*360/cols-180;
   const n=geoNormal(lat,lon),s=sample(terrain,lat,lon);
   const h=s.elevationM,r=R+Math.max(0,h)*R/planet.radiusM;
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
out vec3 point,eyeVector,albedo,slopeNormal;
out vec2 data;
out float coverage;
${frontGLSL}
void main(){
 point=layer==1?normal*601.2:position;
 data=fields.xy;
 slopeNormal=normal;
 coverage=layer==1?cloudFraction(normal):0.;
 // The sea has its own shader. On the land side of coastal triangles
 // interpolate toward wet sand instead of letting ocean blue bleed inland.
 albedo=layer==4?fields:fields.x>=.5?vec3(.69,.63,.42):mod(floor(fields.z/vec3(65536.,256.,1.)),256.)/255.;
 vec4 eye=inverse(clip)*vec4(0,0,1,0);
 eyeVector=eye.xyz/eye.w-point;
 gl_Position=clip*vec4(point,1);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 point,eyeVector,albedo,slopeNormal;
in vec2 data;
in float coverage;
uniform vec3 light,tint;
uniform highp int layer;
uniform float air,seed,radiusM,ocean;
uniform vec4 towns[8];
uniform vec4 phase;
uniform highp int townCount;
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

${districtGLSL}
// Resolve local roads and fields only inside a visible town. A far-away
// district becomes a single anti-aliased light on the night side.
vec3 settlementColor(vec3 base,vec3 n,float pixel,float daylight,float water){
 if(water>.99)return base;
 for(int i=0;i<8;i++){
  if(i>=townCount)break;
  vec3 delta=(n-towns[i].xyz)*radiusM;
  float r=towns[i].w;
  float width=r+min(pixel*.88,12500.);
  float d2=dot(delta,delta);
  if(d2>max(5400000.,3.*width*width))continue;
  vec3 east=normalize(cross(towns[i].xyz,vec3(0.,1.,0.)));
  vec2 local=vec2(dot(delta,east),dot(delta,cross(east,towns[i].xyz)));
  vec3 town=district(base,local,r,pixel,daylight);
  float halo=exp(-2.*d2/(width*width));
  float distant=smoothstep(190.,850.,pixel)*(1.-smoothstep(2500.,35000.,pixel));
  town+=halo*distant*mix(vec3(1.,.64,.29),vec3(.21,.14,.08),daylight);
  return mix(town,base,water);
 }
 return base;
}

void main(){
 vec3 n=normalize(point),v=normalize(eyeVector),l=normalize(light);
 float incidence=dot(n,l),face=dot(n,v);
 float day=smoothstep(-.13,.21,incidence);
 float sun=.105+.93*sqrt(max(0.,incidence))+.055*day;
 float rim=pow(1.-clamp(face,0.,1.),3.);
 float footprint=length(fwidth(n));
 float pixel=max(length(dFdx(n)),length(dFdy(n)))*radiusM;
 if(layer==4){
  // Close orbital tile. Sample only resolvable frequencies of the canopy
  // field, with no tree geometry cost in this pass.
  vec3 ground=albedo;
  vec3 metres=n*radiusM;
  float wood=smoothstep(.04,.15,ground.g-max(ground.r,ground.b));
  float district=noise3(metres/3900.+seed);
  float relief=noise3(metres/960.+district*1.37+seed)-.5;
  float textureNoise=0.;
  if(pixel<800.)textureNoise=(noise3(metres/245.+relief*2.)-.5)*(1.-smoothstep(160.,800.,pixel));
  float crowns=0.;
  if(pixel<220.)crowns=(noise3(metres/84.+textureNoise)-.5)*(1.-smoothstep(45.,220.,pixel));
  float groves=smoothstep(.23,.72,district+.34*relief+.3*textureNoise);
  ground*=1.+relief*.20+.30*textureNoise+.23*crowns+wood*(.33*crowns-.11*groves);
  ground=mix(ground,ground*vec3(.84,.97,.86),wood*groves);
  float slope=dot(normalize(slopeNormal),l);
  float direct=.14+.93*sqrt(max(0.,slope))*day;
  float wet=albedo.b-albedo.r+.05*relief+.035*textureNoise;
  float water=ocean*(1.-smoothstep(.56,.74,albedo.r))*smoothstep(.05,.13,wet);
  float shoal=1.-smoothstep(.14,.45,wet);
  vec3 sea=mix(vec3(.018,.12,.31),vec3(.05,.45,.56),shoal)+.35*pow(max(dot(reflect(-l,n),v),0.),65.);
  vec3 shade=mix(ground*direct,sea*sun,water);
  shade=settlementColor(shade,n,pixel,smoothstep(-.04,.68,incidence),water);
  color=vec4(shade+vec3(.21,.52,.97)*rim*air*day*.76,1.);
  return;
 }
 // Carry the small billows with the weather front. All sampling is on
 // the unit sphere to avoid seams at the date line and the poles.
 vec3 airPoint=layer==1?vec3(phase.x*n.x+phase.y*n.z,n.y,phase.x*n.z-phase.y*n.x):n;
 vec3 p=airPoint*vec3(19.,25.,19.)+seed;
 float warp=noise3(p*.25);
 float f=cloud(p+warp*3.);
 float fine=(noise3(p*16.+warp*4.)-.5)*(1.-smoothstep(.001,.004,footprint));
 float grain=(noise3(p*67.)-.5)*(1.-smoothstep(.00025,.001,footprint));
 if(layer==1){
  if(face<0. && length(eyeVector+point)>601.2)discard;
  // Densely packed convection has a bright top with a shaded fringe.
  // Stretch the thinner ice clouds downwind between banks of cumulus.
  float detail=.62*(f-.5)+.15*fine+.085*grain+.12*(warp-.5);
  float body=smoothstep(.32,.83,coverage+detail);
  float tower=smoothstep(.71,.96,coverage)*smoothstep(.46,.78,f+fine*.18);
  vec3 filament=p*vec3(4.,21.,4.)+vec3(f,warp*11.+f*4.+phase.w,phase.z);
  float pixelSpan=max(length(dFdx(filament)),length(dFdy(filament)));
  float veil=smoothstep(.33,.70,noise3(filament)+grain*.15);
  veil*=smoothstep(.42,.72,f+fine*.24)*(1.-smoothstep(.26,.94,pixelSpan));
  veil*=smoothstep(.07,.29,coverage)*(1.-smoothstep(.39,.68,coverage));
  float cover=max(body,.36*veil);
  float distanceM=length(eyeVector)*radiusM/600.;
  float opacity=mix(.44,.84,smoothstep(30000.,260000.,distanceM));
  vec3 shade=mix(vec3(.54,.65,.76),vec3(.93,.96,.99),smoothstep(.19,.89,body)*.94+.09*tower);
  shade=mix(shade,vec3(.92,.93,1.),veil*(1.-body));
  color=vec4(shade*sun+vec3(.09,.16,.22)*rim*day,cover*opacity*air);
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
 vec3 lit=base*sun;
 if(layer==0)lit=settlementColor(lit,n,pixel,smoothstep(-.04,.68,incidence),smoothstep(.44,.56,data.x));
 color=vec4((lit+haze)*(layer==3?tint:vec3(1)),1.);
}`;

// Filter distant and behind-camera towns before the fragment program. Towns
// have geodetic addresses shared by the globe and every local approach tile.
export function visibleTowns(towns,matrix,out){
 let count=0;
 for(const t of towns??[]){
  if(!Number.isFinite(t?.lat)||Math.abs(t.lat)>=90||!Number.isFinite(t?.lon))continue;
  const n=geoNormal(t.lat,t.lon);
  const x=600*n[0],y=600*n[1],z=600*n[2];
  const project=k=>matrix[k]*x+matrix[k+4]*y+matrix[k+8]*z+matrix[k+12];
  const w=project(3);
  if(w<=0||Math.abs(project(0))>1.07*w||Math.abs(project(1))>1.07*w)continue;
  out.set(n,count*4);out[count*4+3]=townRadiusM(t.id);
  if(++count>=8)break;
 }
 return count;
}

export function planetProgram(gl,shader,planet,getTowns=()=>[]){
 const program=gl.createProgram();
 let vs,fs;
 try{
  vs=shader(gl,gl.VERTEX_SHADER,vertex);fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const u={},townBuffer=new Float32Array(32);
  for(const name of ["clip","light","layer","tint","seed","air","weatherSeed","phase","radiusM","ocean","townCount","towns[0]"])u[name]=gl.getUniformLocation(program,name);
  return {
   draw(mesh,matrix,light,layer,body,previous,tint=[.62,.61,.59]){
    const air=Math.max(0,Math.min(1,(body?.pressure??1)*3));
    if(layer===1&&(body?.pressure??1)<.05)return;
    gl.useProgram(program);
    try{
     gl.uniformMatrix4fv(u.clip,false,matrix);gl.uniform3fv(u.light,light);
     gl.uniform1i(u.layer,layer);gl.uniform3fv(u.tint,tint);
     gl.uniform1f(u.radiusM,body?.radiusM??planet?.radiusM??6371000);
     if(layer===4)gl.uniform1f(u.ocean,(body?.id??planet?.id)==="terra"?1:0);
     if(layer===0||layer===4){
      const count=(body?.id??planet?.id)==="terra"?visibleTowns(getTowns(),matrix,townBuffer):0;
      gl.uniform1i(u.townCount,count);
      if(count)gl.uniform4fv(u["towns[0]"],townBuffer);
     }
     gl.uniform1f(u.air,air);gl.uniform1f(u.seed,((body?.seed??77)%997)*.017);
     if(layer===1){
      const seed=body?.id===planet?.id?planet?.seed:body?.seed;
      gl.uniform1ui(u.weatherSeed,(seed??77)>>>0);
      gl.uniform4fv(u.phase,frontPhase(planet?.timeDays??0));
      gl.blendFuncSeparate?.(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
     }
     mesh.draw();
    }finally{
     if(layer===1)gl.blendFunc?.(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
     gl.useProgram(previous);
    }
   },
   destroy(){gl.deleteProgram(program);}
  };
 }catch(error){gl.deleteProgram(program);console.warn("Planet shader fallback",error);return null;}
 finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
}
