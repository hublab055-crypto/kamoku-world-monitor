import {watchGeometry} from "./watch-case.mjs?v=orbitHD";
import {dialTexture} from "./watch-dial.mjs?v=orbitHD";
import {ORBIT_FINISH} from "./orbit-finish.mjs";

export function inspectOrbit(canvas){
 const gl=canvas.getContext("webgl2",{antialias:true,alpha:true});
 if(!gl)return null;
 const program=gl.createProgram(),owner={};
 function shader(type,source){
  const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 color;
 layout(location=3) in vec2 uv;
 uniform vec4 pose;
 out vec3 N,C;
 out vec2 T;
 vec3 rotateWatch(vec3 v){
  float a=pose.x,b=pose.y;
  v.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*v.xz;
  v.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*v.yz;
  return v;
 }
 void main(){
  vec3 v=rotateWatch(p-vec3(0.,0.,pose.z));
  gl_Position=vec4(v.xy/pose.w,-v.z/120.,1.);
  N=rotateWatch(normal);C=color;T=uv;
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 N,C;
 in vec2 T;
 uniform sampler2D face;
 uniform bool crystal;
 out vec4 frag;
 ${ORBIT_FINISH}
 void main(){
  vec3 base=crystal?texture(face,T).rgb:C;
  frag=vec4(orbitFinish(base,normalize(N),vec3(0,0,1),normalize(vec3(-.52,.7,.82)),crystal,T),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const loc=k=>gl.getUniformLocation(program,k),pose=loc("pose"),crystal=loc("crystal");
 gl.uniform1i(loc("face"),1);
 const parts=Object.values(watchGeometry(40)).map(part=>{
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  function upload(target,data){
   const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);
  }
  ["positions","normals","colors","uv"].forEach((k,i)=>{
   upload(gl.ARRAY_BUFFER,new Float32Array(part[k]));
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?2:3,gl.FLOAT,false,0,0);
  });
  upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(part.indices));
  return {vao,count:part.indices.length};
 });
 let yaw=-.22,pitch=.22,zoom=1,drag=null,display;
 function draw(d=display){
  if(!d||gl.isContextLost())return;
  display=d;
  const tex=dialTexture(gl,owner,d);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex.tex);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const pivot=44*Math.pow(Math.cos(yaw)*Math.cos(pitch),5);
  gl.uniform4f(pose,yaw,pitch,pivot,(33+25*Math.abs(Math.sin(yaw))+16*Math.abs(Math.sin(pitch)))/zoom);
  parts.forEach(({vao,count},i)=>{
   gl.uniform1i(crystal,i);gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  });
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];};
 canvas.onlostpointercapture=()=>{drag=null;};
 canvas.onpointermove=e=>{
  if(!drag)return;
  yaw=drag[2]+(e.clientX-drag[0])*.017;
  pitch=Math.max(-1.48,Math.min(1.48,drag[3]+(e.clientY-drag[1])*.014));draw();
 };
 return {draw,view(a,b,z){yaw=a;pitch=b;zoom=z;draw();},
  dispose(){gl.getExtension("WEBGL_lose_context")?.loseContext();}};
}
