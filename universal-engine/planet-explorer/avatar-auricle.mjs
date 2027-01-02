// V10 ears are two 23 by 20 latitude grids after 240 neck vertices.
// Keep the original weights, UVs and topology, but spend 14 of each
// ring's 20 arcs on the visible bowl. The remaining six form the root.
const gaussian=(x,y)=>Math.exp(-x*x-y*y);
const smooth=v=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t);};
function grid(index){
 const i=(index-240)%460;
 const column=index<700?(20-i%20)%20:i%20;
 return cartilage[i-i%20+column];
}

// The rest-grid relief and colour masks are shared by both ears and all rigs.
const cartilage=Array.from({length:460},(_,i)=>{
 const column=i%20;
 const angle=Math.PI*(column<=14?column/14:1+(column-14)/6);
 const y=(Math.floor(i/20)-11)/11.04;
 const v=y*(1+.20*(1-y*y));
 const radial=Math.sqrt(1-v*v);
 const u=radial*Math.cos(angle),t=radial*Math.sin(angle);
 const [relief,shadow]=auricle(u,v,t);
 return {u,v,t,relief,shadow};
});

// u points anteriorly and v superiorly. Resolve the helix around the
// outside and fork the antihelix above the cavity rather than using one
// circular ridge. Relief is in millimetres, pigment attenuation unitless.
function auricle(u,v,t){
 if(t<=0)return [0,0];
 const outer=smooth(t/.43),r=Math.hypot(u,v);
 const helix=gaussian((r-.876)/.128,0)*smooth((v+.78)/.62);
 const trench=gaussian((r-.665)/.116,0)*smooth((v+.74)/.49);
 const concha=gaussian((u-.04)/.37,(v+.105)/.298);
 const canal=gaussian((u-.22)/.23,(v+.145)/.17);
 const stem=gaussian((u+.39-.86*v*v)/.18,(v+.02)/.49);
 const fork=gaussian((u+.23-.68*(v-.34))/.164,(v-.48)/.22);
 const fossa=gaussian((u+.04)/.28,(v-.375)/.17);
 const crus=gaussian((u-.32)/.41,(v-.06-.405*u)/.135);
 const tragus=gaussian((u-.58)/.165,(v+.13)/.198);
 const notch=gaussian((u-.36)/.16,(v+.39)/.098);
 const antitragus=gaussian((u-.008)/.21,(v+.406)/.11);
 const lobe=gaussian((u-.08)/.51,(v+.77)/.25);
 const relief=4.35*helix-1.6*trench-4.7*concha-2.1*canal+
  5.1*stem+3.6*fork-1.25*fossa+4.96*crus+5.62*tragus-2.0*notch+3.71*antitragus+2.85*lobe;
 const shade=.42*trench+.49*concha+.45*canal+.40*fossa+.38*notch-
  .13*helix-.105*stem-.06*fork-.11*crus-.09*tragus-.055*antitragus;
 return [outer*relief,outer*shade];
}

export function shapeAuricle(p,x,h,z,female,index,sculpt){
 const {u,v,t,relief}=grid(index);
 // The upper helix flares backward. The lobule narrows and attaches
 // closer to the skull. Apply displacements so editor offsets survive.
 // The Mina skull is wider at the temples despite sharing the Lyra ear grid.
 const attachment=sculpt?.cranium==="heart"?8.65+1.1*v:0;
 const a=(female?91:97)+attachment+5.65*v-3.55*v*v-5.7*u;
 const depth=(t>0?9.9:17.5)*t+relief;
 const b=-7.4-6.5*v+u*(17.2+3.1*v+2.55*smooth((-v-.51)/.29))+1.4*Math.max(0,t);
 const dx=p[0]-.001*x;
 p[0]=.001*Math.sign(x)*(a+depth)+dx*smooth((t+.6)/.75);
 p[1]+=.001*(8.7+33.65*v-h);
 p[2]+=.001*(b-z);
}

export function earPalette(source,scale,lift,female,sculpt){
 if(!sculpt)return source.arrays.colors;
 const colors=source.arrays.colors,out=colors.slice();
 for(let index=240;index<1160;index++){
  const {t,shadow}=grid(index);
  // Sample untinted skin on the hidden side to avoid reusing the old
  // concha's shadow on newly positioned cartilage.
  const j=index*3,ref=3*(index-index%20+(index<700?5:15));
  const warm=.04+.04*smooth(t/.55);
  out[j]=colors[ref]*(1+warm-.88*shadow);
  out[j+1]=colors[ref+1]*(1-.8*warm-shadow);
  out[j+2]=colors[ref+2]*(1-.6*warm-.97*shadow);
 }
 return out;
}
