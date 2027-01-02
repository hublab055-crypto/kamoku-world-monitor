// Water alone uses this pass. The ground grid, valley ribbon and lake sheet
// stay resident while the camera rotates. None of these waves affect physics.
import {geoLocal} from "./geo.mjs?v=ecology1";
import {regionalLake} from "./regional-landforms.mjs";

const clamp01=x=>Math.max(0,Math.min(1,Number(x)||0));
const finite=x=>Number.isFinite(x)?x:0;

export function oceanSurfaceMesh(patch){
 const {oceanMask,vertices,normals,indices,resolution,radiusM}=patch;
 const empty={positions:[],normals:[],colors:[],indices:[]};
 if(!oceanMask?.includes(1))return empty;
 // Reuse the terrain's already sampled ocean mask. Reject mixed triangles
 // instead of interpolating wave crests over a beach or a harbour platform.
 const kept=new Uint16Array(indices.length);
 let used=0;
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  if(oceanMask[a]&&oceanMask[b]&&oceanMask[c]){
   kept[used++]=a;kept[used++]=b;kept[used++]=c;
  }
 }
 if(!used)return empty;
 // Attribute 2 holds shore proximity and a geometric swell weight. A
 // boundary shared with a different patch is not necessarily a shoreline.
 const colors=new Float32Array(vertices.length),stride=resolution+1;
 const spacing=2*radiusM/resolution;
 const weight=clamp01((24-spacing)/14);
 for(let i=0;i<oceanMask.length;i++){
  if(!oceanMask[i])continue;
  const adjacent=i%stride>0&&!oceanMask[i-1]||
   i%stride<resolution&&!oceanMask[i+1]||
   i>=stride&&!oceanMask[i-stride]||
   i+stride<oceanMask.length&&!oceanMask[i+stride];
  colors[i*3]=adjacent?1:0;
  colors[i*3+1]=weight;
 }
 return {positions:vertices,normals,colors,indices:kept.subarray(0,used)};
}

// Integrate travel in metres. Multiplying absolute time by a changing wind
// speed would make the whole surface jump at the next weather transition.
export function waterMotion(previous,seconds,weather,wind){
 const time=Math.max(0,finite(seconds));
 const dt=Math.min(.2,Math.max(0,time-(previous?.time??time)));
 const east=finite(wind?.eastMps),north=finite(wind?.northMps);
 const rain=weather?.precipitation==="rain"?clamp01(weather.precipitationIntensity):0;
 const chop=clamp01(Math.hypot(east,north)/13+.17*rain);
 const cloud=clamp01(weather?.cloudCover);
 return {time,chop,rain,cloud,
  east:(previous?.east??0)+Math.max(-8,Math.min(8,east*.56))*dt,
  north:(previous?.north??0)+Math.max(-8,Math.min(8,north*.56))*dt,
  downstream:(previous?.downstream??0)+(1.28+rain*.65)*dt};
}

// Body 0 is sea, 1 is lake and 2 is the valley's river. Only displace
// resolvable wavelengths. Approximate the remaining slopes analytically.
const swell=`
vec3 swell(vec2 p){
 vec2 phase=vec2(dot(p,vec2(.112,.046)),dot(p,vec2(.049,-.181)))+
            motion.x*vec2(-.62,.81);
 vec2 amplitude=vec2(.67,.33);
 vec2 deriv=amplitude*cos(phase);
 return vec3(dot(amplitude,sin(phase)),
             deriv.x*vec2(.112,.046)+deriv.y*vec2(.049,-.181));
}
`;
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=2) in vec3 shore;
uniform mat4 vp;
uniform vec2 origin;
uniform vec4 motion,weather;
uniform float body;
out vec2 point;
out vec3 toEye;
out float edge,depth;
${swell}
void main(){
 vec3 local=position;
 point=position.xz+origin;
 edge=shore.x;
 if(body<.5){
  float wave=swell(point-motion.yz).x;
  float range=mix(.042,.15,weather.x)*shore.y*(1.-.70*edge);
  local.y+=.025+range*(1.+wave);
 }
 // Obtain the true eye for each stereo pass as well as the chase camera.
 vec4 eye=inverse(vp)*vec4(0.,0.,-1.,0.);
 toEye=eye.xyz-local*eye.w;
 gl_Position=vp*vec4(local,1.);
 depth=gl_Position.w;
 // Avoid depth ties with the existing sea plane high above the surface.
 if(body<.5)gl_Position.z-=gl_Position.w*3.e-7;
}`;

const fragment=`#version 300 es
precision highp float;
in vec2 point;
in vec3 toEye;
in float edge,depth;
uniform vec4 motion,weather,wake;
uniform vec3 sun,fog,sky;
uniform float body,wakeSize;
uniform vec4 lake;
out vec4 result;
${swell}
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float field(vec2 p){
 vec2 c=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(c),hash(c+vec2(1.,0.)),f.x),
            mix(hash(c+vec2(0.,1.)),hash(c+1.),f.x),f.y);
}
void main(){
 float t=motion.x,chop=weather.x,cloud=weather.y,rain=weather.z,quality=weather.w;
 bool sea=body<.5,river=body>1.5;
 float pixel=max(length(dFdx(point)),length(dFdy(point)));
 float detail=1.-smoothstep(.09,.47,pixel);
 float medium=1.-smoothstep(.75,4.,pixel);
 vec3 eye=normalize(toEye);
 bool below=eye.y<0.;
 vec2 flow=point-motion.yz;
 vec3 swellData=swell(flow)*(1.-smoothstep(5.,20.,pixel));
 float bank=clamp(edge,0.,1.),foam=0.,streak=0.,textureLight=0.;
 vec2 p=point-motion.yz*.25;
 vec2 slope=swellData.yz*(sea?.54+.78*chop:.17);
 float tangent=0.;
 if(river){
  // Same channel and width as landscape-relief.mjs. Here +Z points
  // downhill: riverLevel decreases by 4 m per kilometre toward the north.
  float z=point.y;
  float crossStream=point.x-(145.+21.*sin(z/155.)+9.*sin(z/61.));
  float width=14.+3.*sin(z/225.);
  tangent=(21./155.)*cos(z/155.)+(9./61.)*cos(z/61.);
  float lateral=crossStream/width;
  bank=smoothstep(.57,.90,abs(lateral));
  p=vec2(lateral*14.,z-motion.w);
  float riffle=field(p*vec2(.82,.16));
  float slow=field(vec2(p.x*1.4,(z-motion.w*.58)*.25));
  streak=mix(riffle,slow,bank);
  p.x+=.35*streak;
  foam=(.42+.51*bank)*smoothstep(.64,.91,streak);
  slope=vec2(.017,.028)*sin(p*vec2(1.68,2.56)+streak*5.);
 }else if(!sea){
  bank=smoothstep(.87,.96,length((point-lake.xy)/lake.zw));
 }
 if(medium>0.){
  // Crossing gravity waves and short wind-driven ripples. Filter each
  // band by its screen footprint before folding it into the normal.
  float curl=field(p*.94);
  float swellCurl=field(p*.23);
  vec2 a=vec2(dot(p,vec2(1.78,.94)),dot(p,vec2(-.73,2.57)));
  vec2 wave=sin(a+4.7*curl+5.3*swellCurl+vec2(-.92,.79)*t);
  textureLight=medium*(.11*wave.x+.09*wave.y+.12*(curl-.5));
  float amp=(river?.044:sea?.041:.022)+chop*.065;
  slope+=medium*amp*vec2(wave.x-.41*wave.y,.53*wave.x+wave.y);
  if(detail>0.&&quality<1.5){
   vec2 b=vec2(dot(p,vec2(8.8,-5.1)),dot(p,vec2(5.5,13.4)));
   float grain=field(p*3.7);
   textureLight+=.13*detail*(grain-.5);
   slope+=detail*amp*.62*sin(b+vec2(-3.1,3.4)*t+vec2(grain,curl)*6.5);
   if(rain>.01){
    // Staggered, expanding rain rings, anchored to the water in metres.
    vec2 tile=floor(point*1.85);
    float id=hash(tile);
    vec2 d=fract(point*1.85)-.5+.23*(vec2(id,fract(id*17.))-.5);
    float age=fract(t*1.84+id),r=length(d);
    float ring=1.-smoothstep(.018,.078,abs(r-.37*age));
    slope+=detail*rain*.16*ring*d/max(.001,r)*(1.-age);
   }
  }
  foam+=bank*medium*smoothstep(.67,.86,curl)*.83;
  if(sea)foam+=smoothstep(.60,.88,swellData.x)*smoothstep(.35,.88,chop)*
             smoothstep(.58,.91,curl)*medium;
  if(wakeSize>0.){
   vec2 v=(point-wake.xy)/wakeSize;
   float astern=-dot(v,wake.zw);
   float across=abs(dot(v,vec2(wake.w,-wake.z)));
   float tail=smoothstep(-.55,.3,astern)*(1.-smoothstep(2.,10.,astern));
   float ridge=across-(.36+.31*astern);
   float aft=tail*(1.-smoothstep(.05,.55,abs(ridge)));
   foam+=aft*(.41+.47*curl);
   slope+=wake.zw*.09*aft*sin(astern*7.-t*7.);
  }
 }
 slope.y-=slope.x*tangent;
 vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 if(below)n=-n;
 vec3 ray=reflect(-eye,n);
 float grazing=pow(1.-clamp(dot(eye,n),0.,1.),4.);
 float day=smoothstep(-.10,.42,sun.y);
 float brightness=.18+.82*day;
 float light=clamp(dot(n,sun),0.,1.);
 vec3 base=sea?vec3(.025,.235,.425):river?vec3(.043,.327,.35):vec3(.033,.265,.391);
 base=mix(base,vec3(.145,.55,.49),bank*.76);
 base*=brightness*(.75+.31*light+.13*swellData.x+.38*streak+textureLight);
 vec3 blue=mix(vec3(.015,.038,.095),vec3(.19,.44,.77),day);
 blue=mix(blue,vec3(.44,.49,.58)*brightness,cloud*.72);
 vec3 reflection=mix(sky,blue,sqrt(clamp(ray.y,0.,1.)));
 float alignment=max(0.,dot(ray,sun));
 float sunStrength=smoothstep(-.03,.18,sun.y)*(1.-.93*cloud);
 vec3 glint=mix(vec3(1.,.49,.24),vec3(1.,.95,.81),smoothstep(.0,.45,sun.y));
 glint*=sunStrength*(.24*pow(alignment,29.)+1.37*pow(alignment,mix(390.,120.,chop)));
 vec3 rgb=mix(base,reflection,.19+.73*grazing)+glint;
 if(below)rgb=mix(vec3(.014,.13,.20),vec3(.34,.68,.76),.74*abs(ray.y))*brightness+.33*glint;
 rgb=mix(rgb,vec3(.81,.95,.96)*brightness,min(.93,foam)*medium);
 float h=clamp((depth-fog.x)/max(1.,fog.y-fog.x),0.,1.);
 h=(1.-exp(-2.6*h))/(1.-exp(-2.6));
 result=vec4(mix(rgb,sky,h*fog.z),1.);
}`;

export function waterProgram(gl,shader){
 if(!gl.uniform2f||!gl.uniform4f||!gl.deleteShader||!gl.isEnabled)return null;
 const program=gl.createProgram();
 let vs,fs,motion;
 try{
  vs=shader(gl,gl.VERTEX_SHADER,vertex);
  fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const u={};
  for(const name of ["vp","origin","motion","weather","wake","wakeSize","lake","sun","fog","sky","body"])
   u[name]=gl.getUniformLocation(program,name);
  const draw=(renderer,vp,sun,s,weather,wind,quality=0,vehicle)=>{
   const {oceanWave,lakeWater,riverWater}=renderer;
   if(!oceanWave&&!lakeWater&&!riverWater)return;
   motion=waterMotion(motion,renderer.marineClock,weather,wind);
   const {cx,cz,terrain,lastFog:fog,groundPatchData}=renderer;
   const anchor=terrain.landscapeAnchor,center=groundPatchData.center;
   const inland=(lakeWater||riverWater)&&anchor?
    geoLocal(anchor.lat,anchor.lon,center.lat,center.lon,terrain.planet.radiusM):null;
   const cull=gl.isEnabled(gl.CULL_FACE);
   gl.useProgram(program);
   if(cull)gl.disable(gl.CULL_FACE);
   try{
    gl.uniformMatrix4fv(u.vp,false,vp);
    gl.uniform3fv(u.sun,sun);
    gl.uniform3fv(u.sky,fog.color);
    gl.uniform3fv(u.fog,[fog.startM,fog.endM,fog.opacity]);
    gl.uniform4f(u.lake,regionalLake.x,regionalLake.z,regionalLake.rx,regionalLake.rz);
    gl.uniform4f(u.motion,motion.time,motion.east,motion.north,motion.downstream);
    gl.uniform4f(u.weather,motion.chop,motion.cloud,motion.rain,quality);
    // At the surface a strafing M01 displaces water along its velocity,
    // even if the cockpit is looking sideways. Suppress the trail at depth.
    const mech=vehicle?.inWater&&vehicle?.spec?.mech?vehicle:null;
    const speed=mech?Math.hypot(finite(mech.vx),finite(mech.vz)):0;
    const scale=mech?1.9*clamp01((speed-.25)/2)*clamp01((5.5-finite(mech.depth))/2):
     !s.moving?0:s.travelMode==="swim"?.42:s.travelMode==="boat"?
     (renderer.marine?.boarded?.kind==="sailing_ship"?3.5:1.1):0;
    gl.uniform1f(u.wakeSize,scale);
    const pass=(id,mesh,x,z)=>{
     gl.uniform1f(u.body,id);
     gl.uniform2f(u.origin,x,z);
     if(scale>0){
      const source=mech||s;
      const dx=mech?finite(mech.vx)/speed:Math.sin(finite(s.yaw));
      const dz=mech?finite(mech.vz)/speed:Math.cos(finite(s.yaw));
      gl.uniform4f(u.wake,x+source.x-cx,z+source.z-cz,dx,dz);
     }
     mesh.draw();
    };
    if(oceanWave)pass(0,oceanWave,cx,cz);
    if(lakeWater)pass(1,lakeWater,inland?.eastM??cx,inland?.northM??cz);
    if(riverWater)pass(2,riverWater,inland?.eastM??cx,inland?.northM??cz);
   }finally{
    if(cull)gl.enable(gl.CULL_FACE);
    gl.useProgram(renderer.program);
   }
  };
  return {draw,destroy(){gl.deleteProgram(program);}};
 }catch(error){
  gl.deleteProgram(program);throw error;
 }finally{
  if(vs)gl.deleteShader(vs);
  if(fs)gl.deleteShader(fs);
 }
}
