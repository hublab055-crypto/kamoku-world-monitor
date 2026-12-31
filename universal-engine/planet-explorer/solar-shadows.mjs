// Project along the surface-to-star vector onto the local XZ plane.
// The depth coordinate stores height so terrain above a caster stays lit.
export function solarProjection(sun,x,y,z,span,size){
 if(!sun?.every(Number.isFinite)||sun[1]<=0||![x,y,z,span].every(Number.isFinite))return null;
 const elevation=Math.max(.065,sun[1]),sx=sun[0]/elevation,sz=sun[2]/elevation;
 const step=span/size,k=2/span;
 const snap=a=>Math.round(a/step)*step;
 return new Float32Array([k,0,0,0,-sx*k,-sz*k,-1/8192,0,0,k,0,0,
  -snap(x-y*sx)*k,-snap(z-y*sz)*k,y/8192,1]);
}

export const shadowFragment=`
uniform mat4 uSolarClip;
uniform highp sampler2D uHeightMap,uCloudMap;
uniform float uSunStrength;
float surfaceShade(vec3 p){
 vec3 uv=(uSolarClip*vec4(p,1.)).xyz*.5+.5;
 float fade=1.-smoothstep(.405,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
 if(fade<=0.)return 1.;
 vec2 pixel=1./vec2(textureSize(uHeightMap,0));
 float hard=0.,soft=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 d=vec2(float(i),float(j));
  hard+=step(texture(uHeightMap,uv.xy+d*pixel).r+.000009,uv.z);
  soft+=texture(uCloudMap,uv.xy+d*pixel*7.).r;
 }
 return 1.-fade*uSunStrength*(1.-(1.-hard*(.53/9.))*(1.-soft*(.38/9.)));
}
`;

export function solarAtlas(gl,pg,size=1024){
 if(!gl.createFramebuffer||!gl.texStorage2D||!gl.clearBufferfv)return null;
 const loc=k=>gl.getUniformLocation(pg,k);
 const fb=gl.createFramebuffer(),textures=[];
 const previous=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),bound=gl.getParameter(gl.TEXTURE_BINDING_2D);
 const release=()=>{textures.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(fb);};
 try{
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);
  for(const [format,attachment,filter] of [[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT,gl.NEAREST],[gl.R8,gl.COLOR_ATTACHMENT0,gl.LINEAR]]){
   const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texStorage2D(gl.TEXTURE_2D,1,format,size,size);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,attachment,gl.TEXTURE_2D,t,0);
  }
  if(gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){release();return null;}
 }finally{gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,previous);gl.bindTexture(gl.TEXTURE_2D,bound);}
 const strength=loc("uSunStrength"),clip=loc("uSolarClip"),pass=loc("uSoftShadow");
 const samplers=[loc("uHeightMap"),loc("uCloudMap")];
 function bind(on){
  for(let i=0;i<2;i++){
   gl.activeTexture(gl.TEXTURE0+5+i);gl.bindTexture(gl.TEXTURE_2D,on?textures[i]:null);
   gl.uniform1i(samplers[i],on?5+i:0);
  }
  gl.activeTexture(gl.TEXTURE0);
 }
 return {release,
  begin(sun,x,y,z,span,objects,clouds){
   const matrix=solarProjection(sun,x,y,z,span,size);
   if(!matrix)return;
   const viewport=gl.getParameter(gl.VIEWPORT),target=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
   const caps=[gl.DEPTH_TEST,gl.BLEND,gl.SCISSOR_TEST,gl.CULL_FACE],enabled=caps.map(c=>gl.isEnabled(c));
   const write=gl.getParameter(gl.DEPTH_WRITEMASK),eq=gl.getParameter(gl.BLEND_EQUATION_RGB),eqA=gl.getParameter(gl.BLEND_EQUATION_ALPHA);
   try{
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.viewport(0,0,size,size);
    caps.forEach(c=>gl.disable(c));gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
    gl.clearBufferfv(gl.DEPTH,0,[1]);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);
    gl.uniform1f(pass,2);objects(matrix);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);
    gl.uniform1f(pass,3);clouds(matrix);
   }finally{
    gl.uniform1f(pass,0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);gl.viewport(...viewport);
    gl.depthMask(write);gl.blendEquationSeparate(eq,eqA);
    caps.forEach((c,i)=>enabled[i]?gl.enable(c):gl.disable(c));
   }
   bind(true);gl.uniformMatrix4fv(clip,false,matrix);gl.uniform1f(strength,Math.min(1,sun[1]*7));
  },
  end(){gl.uniform1f(strength,0);bind(false);}
 };
}
