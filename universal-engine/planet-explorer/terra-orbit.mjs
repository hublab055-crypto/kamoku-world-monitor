// Terra Orbit. Inertial sky only: the live system owns the sun and planets.
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
uniform mat4 clip;
out vec3 direction;
void main(){
 direction=position;
 vec4 q=clip*vec4(position,1.);
 gl_Position=q.xyww;
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 direction;
uniform float opacity;
uniform vec3 solar;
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
mat2 rot(float v){return mat2(cos(v),sin(v),-sin(v),cos(v));}
vec3 stars(vec3 d,float s){
 vec3 p=d*s,i=floor(p),a=fract(p)-.5;
 float h=hash(i),r=dot(a,a);
 return mix(vec3(.48,.7,1),vec3(1,.85,.63),hash(i+8.))*smoothstep(.85,1.,h)*exp(-r*85.)*2.;
}

vec3 sky(vec3 d){
 float f=cloud(d*4.),b=dot(d,normalize(vec3(-.42,1.,.11)))+.28*(f-.5);
 float band=exp(-8.*abs(b)),dust=cloud(d*28.+f*4.);
 vec3 col=vec3(.006,.012,.032)+mix(vec3(.15,.31,.55),vec3(.66,.32,.45),smoothstep(.38,.69,f))*band*dust*dust*2.;
 col+=vec3(1,.8,.58)*exp(-35.*abs(b+.08*(dust-.5)))*smoothstep(.46,.75,dust)*.55;
 col+=stars(d,54.)+stars(d,155.)*.75+stars(d,330.)*(.24+band);

 float r=length(d-normalize(solar));
 float disk=1.-smoothstep(.015,.018,r);
 return col+vec3(1.,.88,.67)*(disk*1.6+.52*exp(-28.*r)+.105*exp(-6.*r));
}
void main(){color=vec4(sky(normalize(direction)),opacity);}
`;

export function createOrbitSky(gl,shader,Mesh){
 const program=gl.createProgram();
 let vs,fs,box;
 try{
  vs=shader(gl,gl.VERTEX_SHADER,vertex);
  fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const solar=gl.getUniformLocation(program,"solar");
  const clip=gl.getUniformLocation(program,"clip"),opacity=gl.getUniformLocation(program,"opacity");
  const positions=[];
  for(let i=0;i<8;i++)for(const bit of [1,2,4])positions.push(i&bit?1800:-1800);
  box=new Mesh(gl,{positions,normals:positions,colors:positions,
   indices:[0,1,3,0,3,2,4,5,7,4,7,6,0,1,5,0,5,4,2,3,7,2,7,6,0,2,6,0,6,4,1,3,7,1,7,5]});
  return {
   draw(matrix,alpha,previous,sun=[.86,.65,.52]){
    const depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE),blend=gl.isEnabled(gl.BLEND);
    try{
     gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
     if(alpha<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
     else gl.disable(gl.BLEND);
     gl.useProgram(program);gl.uniform3fv(solar,sun);gl.uniformMatrix4fv(clip,false,matrix);gl.uniform1f(opacity,alpha);box.draw();
    }finally{
     gl.useProgram(previous);if(depth)gl.enable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);
     if(blend)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
    }
   },
   destroy(){box.destroy();gl.deleteProgram(program);}
  };
 }catch(e){gl.deleteProgram(program);console.warn("Orbit sky fallback",e);return null;}
 finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
}

// Small inert rocks confined to the cinematic flyby, outside the central approach lane.
export function flybyRocks(){
 const positions=[],normals=[],colors=[],indices=[];
 let seed=7351;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<26;i++){
  const x=(i%2?1:-1)*(460+random()*1100),y=(random()-.5)*1600,z=-550-random()*2600;
  const r=8+random()*38,base=positions.length/3;
  for(let j=0;j<=7;j++){
   const b=Math.PI*j/7;
   for(let k=0;k<11;k++){
    const a=2*Math.PI*k/11,u=Math.sin(b)*Math.cos(a),v=Math.cos(b),w=Math.sin(b)*Math.sin(a);
    const size=r*(j===0||j===7?1:.79+random()*.37);
    positions.push(x+size*u*1.25,y+size*v*.8,z+size*w);
    normals.push(u,v,w);
    const l=(.045+.22*Math.max(0,-u*.6+v*.7+w*.25))*(.75+.25*random());
    colors.push(l,l*.93,l*.87);
    if(j<7){
     const p=base+j*11+k,q=base+j*11+(k+1)%11;
     indices.push(p,q,p+11,q,q+11,p+11);
    }
   }
  }
 }
 return {positions,normals,colors,indices};
}
