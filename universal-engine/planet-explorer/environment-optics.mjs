// Lightweight, shared atmospheric optics for WebGL2. Distances are metres.
// This is a real-time single-scattering approximation, not a radiative-transfer solver.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const finite=(v,d)=>Number.isFinite(v)?v:d;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
export function localSolarDirection(planet,lat,lon){
 const star=planet?.solarDirection;
 if(!star||typeof planet?.surfaceNormal!=="function"||!Number.isFinite(lat)||!Number.isFinite(lon))return [.4,.8,.2];
 // A direction on the rotated planet, expressed in its tangent east/up/north frame.
 const dir=[dot(planet.surfaceNormal(0,lon+90),star),dot(planet.surfaceNormal(lat,lon),star),dot(planet.surfaceNormal(lat+90,lon),star)];
 const length=Math.hypot(...dir);
 return length>0&&Number.isFinite(length)?dir.map(x=>x/length):[0,1,0];
}
export function environmentOptics({planet,lat=0,lon=0,pressure=1,weather={},heightM=0,quality=0,underwater=false}={}){
 const sun=localSolarDirection(planet,lat,lon),height=Math.max(0,finite(heightM,0));
 const air=clamp(finite(pressure,1),0,3),clouds=air<.05?0:clamp(finite(weather?.cloudCover,.2));
 const dawn=clamp((sun[1]+.13)/.32),day=clamp((sun[1]+.02)/.48);
 // Dust-rich Cinder, thin Nix atmosphere, blue terrestrial skies, vacuum Selene.
 const dusty=planet?.id==="cinder";
 const scattering=underwater?1:air===0?0:clamp((dusty ? .48 : Math.sqrt(air))*Math.exp(-height/12000));
 const night=[.012,.019,.043],twilight=dusty?[.62,.30,.15]:[.79,.35,.19];
 const dayZenith=dusty?[.39,.20,.13]:[.16,.39,.70];
 const dayHorizon=dusty?[.73,.45,.30]:[.62,.76,.88];
 const zenith=mix([.002,.004,.012],mix(night,dayZenith,day),scattering);
 const horizon=mix([.002,.004,.012],mix(mix(night,twilight,dawn),dayHorizon,day),scattering);
 const gray=[.49,.54,.60];
 const cloudy=clouds*.62*day;
 const sunColor=mix([1,.52,.23],[1,.96,.85],clamp(sun[1]*2.4));
 const brightness=.32+.68*clamp((sun[1]+.08)/.36);
 const tint=mix([.54,.68,1],[1,.95,.88],day).map(n=>n*brightness);
 return {sun,zenith:mix(zenith,gray,cloudy*scattering),horizon:mix(horizon,gray,cloudy*scattering),
  sunColor,tint,scattering,halo:quality>=2 ? .40 : 1-clouds*.55,clouds,dawn,day,underwater};
}
export function opticalFog(base,optics,{underwater=false,mode="auto"}={}){
 if(!base?.enabled||(!underwater&&optics.scattering===0))return {enabled:false,startM:0,endM:1,opacity:0,color:optics.horizon};
 if(underwater)return base;
 const density=Math.max(.12,optics.scattering),endM=Math.min(80000,base.endM/density);
 return {...base,endM,startM:Math.min(endM*.55,base.startM/density),color:optics.horizon,
  opacity:base.opacity*Math.min(1,optics.scattering*1.4)};
}
export function colonyHaze(mode){
 return mode==="off"?{startM:0,endM:1,opacity:0,color:[.35,.46,.55]}:
 {startM:35,endM:1800,opacity:mode==="light" ? .16 : .34,color:[.35,.46,.55]};
}
export function softShadowGeometry(segments=24){
 const positions=[0,0,0],normals=[0,1,0],colors=[1,1,1],indices=[];
 for(let i=0;i<segments;i++){
  const a=i*2*Math.PI/segments;positions.push(Math.cos(a),0,Math.sin(a));normals.push(0,1,0);colors.push(0,0,0);
  indices.push(0,1+(i+1)%segments,1+i);
 }
 return {positions,normals,colors,indices};
}
export const SKY_VERT=`#version 300 es
precision highp float;
uniform mat4 uVP;
out vec3 vRay;
void main(){
 vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);
 mat4 inv=inverse(uVP);
 vec4 a=inv*vec4(p,-1.0,1.0),b=inv*vec4(p,0.95,1.0);
 vRay=b.xyz/b.w-a.xyz/a.w; gl_Position=vec4(p,0.,1.);
}`;
export const SKY_FRAG=`#version 300 es
precision highp float;
in vec3 vRay;out vec4 fragColor;
uniform vec3 uZenith,uHorizon,uSun,uSunColor;
uniform vec2 uAirHalo;
uniform float uSkyOpacity;
void main(){
 vec3 ray=normalize(vRay);
 float h=pow(clamp(ray.y,0.,1.),.45);
 vec3 sky=mix(uHorizon,uZenith,h);
 float d=max(dot(ray,normalize(uSun)),0.);
 float disk=smoothstep(.99983,.99990,d)*smoothstep(-.025,.0,uSun.y);
 float halo=pow(d,24.)*uAirHalo.x*uAirHalo.y*smoothstep(-.15,.15,uSun.y);
 // Broad forward-scattering halo + compact solar disk, tone-limited for SDR.
 sky=sky+uSunColor*(halo*.38+disk*1.4+.39*pow(d,620.)*smoothstep(-.03,.04,uSun.y));
 fragColor=vec4(clamp(sky,0.,1.),uSkyOpacity);
}`;
