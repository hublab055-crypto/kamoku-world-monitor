// The untextured V10 head uses negative U for the jaw and positive U
// for upper-lip lift. Keep the original 13 mm displacement as unit weight.
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
export const jawUnit=mm=>-13*mm;

// Rest-space hinge just in front of the ears. Pack the difference from
// identity, including a small forward glide, once per actor. Multiplying
// by negative U gives a displacement in the rig's native coordinates.
export function jawTransform(landmarks,opening){
 const a=Math.max(0,Math.min(1,opening||0));
 if(!a||!Number.isFinite(landmarks?.[0])||landmarks[0]<=0||!Number.isFinite(landmarks[1]+landmarks[3]))return [0,0,0,0];
 const [scale,lift,,eye]=landmarks,mm=scale*.001;
 const y=(lift+eye-.034)*scale,z=-6*mm;
 const cos=Math.cos(.169*a)-1,sin=Math.sin(.169*a);
 const dy=-3.8*mm*a-cos*y+sin*z;
 const dz=mm*a*(5.4+2*a)-sin*y-cos*z;
 const unit=jawUnit(mm);
 return [cos/unit,sin/unit,dy/unit,dz/unit];
}

// Carry skin along the underside and jaw angles, easing into the
// cheek and the neck. Avoid a sharp cutoff on the coronal plane.
export function jawSkin(x,y,z){
 const jaw=smooth((z+12)/68);
 const rim=smooth((12-y)/37);
 const center=1-smooth((Math.abs(x)-7)/26);
 const front=smooth((2-y)/12);
 return jaw*(rim+(front-rim)*center);
}

// The commissures travel together while the central lower lip tracks
// most of the mandibular arc. The upper lip can rise independently.
export function lipTrack(mm,edge,top){
 const taper=.55*edge*edge+.45*edge**4;
 const corner=jawUnit(mm)*.29;
 return top?1.6*mm*(1-taper)+corner*taper:
  jawUnit(mm)*(.85-.56*taper);
}

// Preserve the original officer and distant LOD meshes. The old closed
// mouth has a dark bridge of nine rows between the lips, not a cavity.
// Stretch those rows with the rims, leaving the upper teeth stationary.
export function baseJawMesh(source,detail,landmarks){
 if(!detail?.jaw&&!detail?.cavities)return source;
 const [scale,lift,,,,mouth]=landmarks,mm=scale*.001;
 const {positions:p}=source.arrays,uv=new Float32Array(source.arrays.uv.length);
 if(detail.jaw){
  for(let k=0;k<p.length/3;k++){
   const x=p[3*k]/mm,y=(p[3*k+1]-(lift+mouth)*scale)/mm,z=p[3*k+2]/mm;
   // The original underside extends down into the high uniform collar.
   // Taper its motion toward the throat without changing the rest shape.
   const throat=smooth((-y-49)/26)*(1-smooth((z-38)/53));
   uv[2*k]=jawUnit(mm)*jawSkin(x,y,z)*(1-.66*throat);
  }
 }else{
  for(let k=2100;k<3045;k++){
   const edge=Math.abs(k%35-17)/17,row=Math.floor((k-2100)/35);
   const lo=lipTrack(mm,edge,false),hi=lipTrack(mm,edge,true);
   uv[k*2]=lo+(hi-lo)*Math.max(0,Math.min(1,(row-9)/8));
  }
 }
 return {...source,baseJaw:true,arrays:{...source.arrays,uv}};
}
