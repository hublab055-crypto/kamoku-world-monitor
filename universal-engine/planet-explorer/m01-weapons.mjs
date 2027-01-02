// Geometry relative to the grip. The same rigid transform drives both views.
const plate=[.40,.49,.42],gunmetal=[.12,.17,.20],edge=[.66,.73,.75],amber=[.97,.56,.13],light=[.32,1,.92];
const box=(x,y,z,w,h,d,color)=>({shape:"cube",x,y,z,w,h,d,color,center:true,
 metal:color===edge?"polished":color===plate?"plate":color===gunmetal?"satin":undefined});
export function meleeParts(kind,x,y,z,stroke){
 const angle=.22+stroke*1.84,c=Math.cos(angle),s=Math.sin(angle);
 const parts=[box(0,-.38,0,.12,1.19,.12,gunmetal),box(0,-.27,0,.16,.12,.16,amber)];
 if(kind==="sword")parts.push(box(0,-.41,0,.48,.10,.24,plate),box(0,-1.11,0,.17,1.36,.12,edge),box(0,-1.11,.069,.10,1.35,.024,light));
 if(kind==="hammer")parts.push(box(0,-1.03,0,.43,.43,.77,plate),...[-1,1].flatMap(k=>[box(0,-1.03,k*.34,.46,.46,.09,amber),box(0,-1.03,k*.43,.5,.49,.105,gunmetal)]));
 if(kind==="axe")parts.push(box(0,-1,0,.24,.31,.52,plate),box(0,-1,.32,.12,.53,.20,edge),box(0,-1,.44,.05,.62,.07,amber));
 return parts.map(q=>({...q,x:x+q.x,y:y+c*q.y-s*q.z,z:z+s*q.y+c*q.z,rx:angle}));
}

export function cockpitWeapons(p,aspect,muzzles={}){
 const out=[],slots=["hand","left"],gun=k=>["shotgun","autocannon"].includes(p[k]);
 const focus=slots.find(gun),blend=p.sightBlend||0;
 for(const slot of slots){
  const k=slot==="hand"?1:-1,kind=p[slot],action=p.actionSlot===slot?p.actionTime||0:0;
  const ads=slot===focus?blend:0,wide=Math.min(1,aspect),x=k*.32*wide*(1-ads);
  const y=-.32+.32*ads-(slot===focus?0:.3*blend),z=-.69+Math.min(.09,action*.43);
  if(gun(slot)){
   const twin=kind==="shotgun";
   const body=[
    box(0,-.23,0,.22,.22,.68,gunmetal),box(0,-.20,-.07,.24,.14,.46,plate),
    box(0,-.29,.32,.17,.18,.11,plate),box(0,-.28,.38,.12,.04,.014,amber),
    box(0,-.115,0,.15,.025,.48,gunmetal),box(0,-.091,-.16,.13,.032,.11,edge),
    ...[-1,1].flatMap(a=>[box(.066*a,-.01,-.16,.017,.14,.06,gunmetal),box(.066*a,.024,-.128,.012,.036,.012,light),
     box(.124*a,-.19,.067,.018,.066,.16,amber)]),
    box(0,.061,-.16,.15,.016,.055,gunmetal),
    ...Array.from({length:5},(_,i)=>box(0,-.096,.025+i*.046,.135,.016,.021,edge)),
    ...(twin?[-1,1]:[0]).flatMap(a=>[box(a*.064,-.21,-.58,.105,.105,.54,edge),box(a*.064,-.21,-.84,.12,.12,.16,gunmetal)]),
    box(0,-.38,.10,.33,.17,.3,plate),...[-1,0,1].map(a=>box(.102*a,-.32,.238,.086,.108,.052,edge))
   ];
   if(action>.17)body.push({...box(0,-.21,-.93,.155,.155,.155,[1,.84,.41]),shape:"sphere"});
   const yaw=k*.205*wide*(1-ads);
   muzzles[slot]=[x-.92*Math.sin(yaw),y-.21,z-.92*Math.cos(yaw)];
   for(const q of body)out.push({...q,x:x+q.x*Math.cos(yaw)+q.z*Math.sin(yaw),y:y+q.y,z:z+q.z*Math.cos(yaw)-q.x*Math.sin(yaw),ry:yaw});
  }else if(["sword","hammer","axe"].includes(kind)){
   const t=Math.sin(Math.PI*Math.min(1,action/.45));
   const angle=-2.64+t*2.85,c=Math.cos(angle),s=Math.sin(angle);
   for(const q of meleeParts(kind,0,0,0,0)){
    out.push({...q,x:x*(1.4-1.95*t)+q.x*.38,y:y+.06+.38*(q.y*c-q.z*s),z:-.78+.38*(q.y*s+q.z*c),rx:q.rx+angle,w:q.w*.38,h:q.h*.38,d:q.d*.38});
   }
  }
 }
 return out;
}
