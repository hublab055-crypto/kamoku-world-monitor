// Two asymmetric coverage maps for the existing pair of 35 x 7 brow grids.
// Rasterize curved, tapered hairs once, then let mip filtering integrate
// coverage at a distance. No extra geometry or per-frame Canvas work.
export function buildBrowMask(seed=931){
 const width=1024,rows=128,height=rows*2,pixels=new Uint8Array(width*height);
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=v=>Math.max(0,Math.min(1,v));
 for(let side=0;side<2;side++){
  for(let strand=0;strand<540;strand++){
   const x0=.023+.89*random(),y0=.03+.94*random();
   const head=clamp(1-x0/.32)**2,tail=clamp((x0-.58)/.39);
   const dx=(.095+.091*random())*(1-.76*head)*(1-.38*tail);
   const dy=(.51-y0)*(.55+.47*random())+.30*head-.13*tail+.21*(random()-.5);
   const bow=(random()-.42)*.17+.07*head;
   const radius=.69+1.09*random(),strength=.57+.41*random();
   const steps=Math.ceil(1.42*Math.hypot(width*dx,rows*(Math.abs(dy)+Math.abs(bow)*3)));
   for(let i=0;i<=steps;i++){
    const t=i/steps,arch=t*(1-t)*4;
    const u=x0+dx*(.74*t+.26*t*t),v=y0+dy*t+bow*arch;
    if(u>=1||v<=0||v>=1)continue;
    const x=u*width,y=v*rows;
    const taper=clamp((1-t)*1.38)*clamp(.56+4*t);
    const r=radius*taper,alpha=strength*clamp(14*u)*clamp(12*(1-u))*clamp(5.9*Math.min(v,1-v));
    for(let b=Math.max(0,Math.floor(y-r));b<=Math.min(rows-1,y+r);b++){
     for(let a=Math.max(0,Math.floor(x-r));a<=Math.min(width-1,x+r);a++){
      const index=(side*rows+b)*width+a;
      const d=(x-a-.5)**2+(y-b-.5)**2;
      const coverage=clamp((r+.48)**2-d)*alpha;
      if(coverage*255>pixels[index])pixels[index]=Math.round(coverage*255);
     }
    }
   }
  }
 }
 return {width,height,pixels};
}

let mask;
export function loadBrowMask(gl){
 const {width,height,pixels}=mask??=buildBrowMask();
 const tex=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,width,height,0,gl.RED,gl.UNSIGNED_BYTE,pixels);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);
 return tex;
}
