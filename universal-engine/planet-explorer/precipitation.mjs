// World-space rain and snow in one draw. A repeating local volume follows
// the observer without uploading particles or requiring a screen overlay.
const vertex=`#version 300 es
precision highp float;
uniform mat4 vp;
uniform vec3 eye;
uniform vec2 origin,wind;
uniform float time,flakes,amount,daylight;
out vec2 uv;
out float alpha;
float rand(float i){return fract(sin(i)*43758.5453);}
void main(){
 int k=gl_VertexID%6;
 uv=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);
 float id=float(gl_VertexID/6)+1.;
 float seed=rand(id*23.17);
 vec3 unit=vec3(rand(id*13.38),seed,rand(id*87.19));
 vec2 drift=wind*mix(.46,.19,flakes);
 vec3 velocity=vec3(drift.x,-mix(11.+seed*4.,.75+seed,flakes),drift.y);
 vec3 span=vec3(26.,18.,26.);
 vec3 pos=unit*span+time*velocity;
 pos.xz-=mod(origin,span.xz);
 pos.xz+=flakes*vec2(sin(id+time*1.8),cos(id-time*.9))*.4;
 vec3 delta=mod(pos-eye+.5*span,span)-.5*span;
 vec3 center=eye+delta;
 vec4 clip=vp*vec4(center,1.);
 vec4 tip=vp*vec4(center+velocity*.026,1.);
 vec2 slope=tip.xy*clip.w-clip.xy*tip.w;
 vec2 axis=normalize(slope+vec2(.00001,.00001));
 float width=mix(.008,.024,flakes)*(.7+seed*.6);
 float extent=mix(.18,.025,flakes);
 clip.xy+=axis*extent*uv.y+vec2(-axis.y,axis.x)*width*uv.x;
 gl_Position=clip;
 float d=length(delta);
 alpha=smoothstep(.65,2.,d)*(1.-smoothstep(7.,12.,d))*mix(.43,.89,flakes)*
       (.45+.55*daylight)*smoothstep(0.,.14,amount);
}`;
const fragment=`#version 300 es
precision highp float;
uniform float flakes;
in vec2 uv;
in float alpha;
out vec4 color;
void main(){
 float shape=mix((1.-abs(uv.x))*(1.-uv.y*uv.y),1.-smoothstep(.28,1.,length(uv)),flakes);
 color=vec4(mix(vec3(.72,.86,1.),vec3(.98,.99,1.),flakes),alpha*shape);
}`;

export function particleCount(weather,height,quality=0){
 if(!weather||weather.precipitation==="none"||height>=320)return 0;
 return Math.round((quality>=2?850:quality===1?1600:2700)*
   Math.min(1,Math.max(0,weather.precipitationIntensity))*Math.min(1,(320-height)/80));
}
export function precipitationProgram(gl,shader){
 if(!gl.drawArrays||!gl.uniform2f||!gl.deleteShader||!gl.isEnabled)return null;
 const program=gl.createProgram();
 let vs,fs;
 try{
  vs=shader(gl,gl.VERTEX_SHADER,vertex);fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const u={};
  for(const name of ["vp","eye","origin","wind","time","flakes","daylight","amount"])u[name]=gl.getUniformLocation(program,name);
  return {
   draw(previous,vp,eye,cx,cz,wind,time,daylight,weather,count){
    const cull=gl.isEnabled(gl.CULL_FACE);
    gl.useProgram(program);gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    try{
     gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3fv(u.eye,eye);
     gl.uniform2f(u.origin,cx,cz);gl.uniform2f(u.wind,wind.eastMps,wind.northMps);
     gl.uniform1f(u.time,time);gl.uniform1f(u.daylight,daylight);
     gl.uniform1f(u.flakes,weather.precipitation==="snow"?1:0);
     gl.uniform1f(u.amount,weather.precipitationIntensity);
     gl.drawArrays(gl.TRIANGLES,0,6*count);
    }finally{
     gl.depthMask(true);gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);
     gl.useProgram(previous);
    }
   },
   destroy(){gl.deleteProgram(program);}
  };
 }catch(error){gl.deleteProgram(program);console.warn("Precipitation unavailable",error);return null;}
 finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
}
