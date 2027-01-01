// Cross sections in millimetres relative to the wrist. X points to the
// back of the hand, Y down the fingers, Z toward the thumb.
const digits=[
 ["Index", 31, 70,76,10.2, 2],
 ["Middle",10,68,84,10.6, 0],
 ["Ring",-11,70,78,10,-1],
 ["Pinky",-30,74,61,8.7,-4]
];
const clamp=x=>Math.max(0,Math.min(1,x));
function loft(part,sections,origin,sign,unit,color,count=16,start=0,end=sections.length-1){
 const size=(end-start+1)*count;
 const arrays={};
 for(const key of Object.keys(part.arrays)){
  const stride=key==="uv"?2:key==="weights"||key==="joints"?4:3;
  arrays[key]=new Float32Array(size*stride);
 }
 const indices=[];
 const point=(i,j)=>{
  const [x,y,z,a,b]=sections[i],angle=2*Math.PI*j/count;
  return [x+a*Math.cos(angle),y,z+b*Math.sin(angle)];
 };
 for(let i=start;i<=end;i++){
  const [,,,a,b,joint,next,w,tone=1]=sections[i];
  for(let j=0;j<count;j++){
   const k=(i-start)*count+j,angle=2*Math.PI*j/count;
   const p=point(i,j),prev=point(Math.max(0,i-1),j),after=point(Math.min(i+1,sections.length-1),j);
   const nx=Math.cos(angle)/a,nz=Math.sin(angle)/b;
   const ny=-(nx*(after[0]-prev[0])+nz*(after[2]-prev[2]))/(after[1]-prev[1]);
   const l=Math.hypot(nx,ny,nz);
   arrays.positions.set([origin[0]+sign*p[0]*unit,origin[1]-p[1]*unit,origin[2]+p[2]*unit],3*k);
   arrays.normals.set([sign*nx/l,-ny/l,nz/l],3*k);
   arrays.colors.set(color.map(c=>Math.min(1,c*tone)),3*k);
   arrays.joints.set([joint,next],4*k);
   arrays.weights.set([1-w,w],4*k);
   if(i<end){
    const h=(i-start)*count+(j+1)%count;
    if(sign>0)indices.push(k,h,k+count,h,h+count,k+count);
    else indices.push(k,k+count,h,h,k+count,h+count);
   }
  }
 }
 // Close the ends but leave the shared finger seam coincident.
 for(let j=1;j<count-1;j++){
  const k=size-count;
  if(start===0)indices.push(0,...(sign<0?[j,j+1]:[j+1,j]));
  if(end===sections.length-1)indices.push(k,...(sign<0?[k+j+1,k+j]:[k+j,k+j+1]));
 }
 return {...part,arrays,indices:new Uint32Array(indices)};
}

export function refineAvatarHands(rig){
 if(!rig.isV10)return;
 const parts=new Map(rig.primitives.map(p=>[p.name,p]));
 for(const side of ["R","L"]){
  const part=n=>parts.get(n+"_"+side),palm=part("Palm");
  if(!palm||palm.handRefined)continue;
  const skin=rig.skins[palm.skin];
  if(!skin?.inverseBind)continue;
  const bone=n=>skin.joints.indexOf(rig.jointsByName.get(n+"_"+side));
  const hand=bone("Hand"),flex=bone("PalmFlex"),thumb=bone("Thumb"),tip=bone("ThumbTip");
  const required=["Thumb_mesh","Knuckle",...digits.flatMap(([n])=>["Finger_"+n+"_Proximal","Finger_"+n+"_Tip","Nail_"+n])];
  if(required.some(n=>part(n)?.skin!==palm.skin)||
    [hand,flex,thumb,tip,...digits.flatMap(([n])=>[1,2,3].map(i=>bone(n+i)))].some(i=>i<0))continue;
  const origin=skin.inverseBind[hand].slice(12,15).map(x=>-x);
  const sign=side==="R"?-1:1;
  const unit=(origin[1]+skin.inverseBind[bone("Middle1")][13])/65;
  if(!(unit>.0005&&unit<.002))continue;
  const colors=palm.arrays.colors;
  const skinTone=[0,0,0];
  for(let i=0;i<colors.length;i++)skinTone[i%3]+=colors[i]*3/colors.length;
  function replace(p,rows,color=skinTone,...options){
   const refined=loft(p,rows,origin,sign,unit,color,...options);
   rig.triangles+=(refined.indices.length-p.indices.length)/3;
   Object.assign(p,refined,{handRefined:true});
  }
  const base=(x,y,z,a,b)=>[x,y,z,a,b,hand,flex,clamp((y-14)/41)];
  // Grow the wrist directly from the palm. Follow the actual elbow axis
  // beneath the cuff, with the proximal rings fully owned by the forearm.
  const lower=bone("LowerArm"),arm=skin.inverseBind[lower];
  const dy=arm?-arm[13]-origin[1]:0;
  const wrist=[];
  if(dy>80*unit&&dy<450*unit){
   const sx=sign*(-arm[12]-origin[0])/dy,sz=(-arm[14]-origin[2])/dy;
   // y, thickness, width, hand weight, tone, thumb-side bias
   for(const [y,a,b,w,tone,bias] of [
    [-48,1,1,0,1,0],[-42,24,31,0,1,0],[-31,23,30,0,1,0],
    [-22,22,29,.04,1,-.4],[-15,21.5,29.5,.13,1,-1.1],
    [-10,21,30,.24,1,-1.5],[-6,20.6,29.4,.35,1,-.5],
    [-2,20,29,.46,1,.4],[0,19.7,28.8,.53,.98,.7],
    [2,20.3,29,.61,1,.9],[6,21,30,.76,1,.8],
    [11,21.7,32,.91,1,.8],[16,22,34,1,1,1]
   ]){
    const rise=Math.max(0,-y);
    wrist.push([rise*sx+Math.max(0,y)*.12,y,rise*sz+bias,a,b,lower,hand,w,tone]);
   }
  }else wrist.push(base(0,-14,0,1,1),base(0,-6,0,20,26),base(0,5,0,22,30));
  replace(palm,[...wrist,
   base(3,22,1,22,36),base(6,37,2,22,42),base(10,52,1,21,45),
   base(13,64,0,19,44),base(15,73,0,15,41),base(16,79,1,9,36),base(16,82,3,.1,.1)
  ],skinTone,24);
  // Thenar pad bridges the moving thumb and wrist.
  replace(part("Knuckle"),[[0,3,15,.1,.1],[-7,16,22,16,15],[-8,32,25,17,19],
   [-6,46,25,14,15],[1,59,21,.1,.1]].map(r=>[...r,hand,thumb,.25]));
  replace(part("Thumb_mesh"),[[-8,9,24,.1,.1],[-12,17,29,15,16],[-17,28,37,15,16],
   [-22,41,44,13,13],[-25,49,49,11,11],[-26,52,50,11.6,11.5],
   [-28,60,53,10.7,11],[-30,69,55,10,10],[-31,76,56,7,8],[-31,80,56,.1,.1]]
   .map(r=>[...r,thumb,tip,clamp((r[1]-38)/20)]));
  for(const [n,z,y,length,r,splay] of digits){
   const joints=[flex,bone(n+1),bone(n+2),bone(n+3)];
   const center=t=>[14+(n==="Pinky"?-4:n==="Middle"?1:n==="Index"?-3:0)+t*7-t*t*8,y+t*length,z+splay*t];
   function section(t,a,b,tone=1){
    const i=t<.21?0:t<.59?1:2;
    const w=clamp(.5+(t-[0,.44,.73][i])/.26);
    return [...center(t),a*r,b*r,joints[i],joints[i+1],w,tone];
   }
   const rows=[[-.19,.01],[-.09,1.12],[0,1.18],[.1,1.08],[.31,.96],[.39,.99],
    [.435,1.02],[.46,.98,.94],[.50,.96],[.62,.88],[.7,.9],[.73,.88,.95],
    [.77,.86],[.85,.88],[.92,.80],[.97,.59],[.995,.27],[1,.005]]
    .map(([t,a,tone])=>section(t,a,a*.92,tone));
   replace(part("Finger_"+n+"_Proximal"),rows,skinTone,16,0,7);
   replace(part("Finger_"+n+"_Tip"),rows,skinTone,16,7);
   const nail=[[.775,.01,.75],[.80,.49,.75],[.84,.59,.75],[.92,.57,.68],[.958,.46,.55],[.97,.01,.48]]
    .map(([t,width,height])=>{
     const row=section(t,.17,width,t>.94?1.13:1);
     row[0]+=height*r;
     return row;
    });
   replace(part("Nail_"+n),nail,skinTone.map((c,i)=>c*.75+[.24,.18,.16][i]),12);
  }
 }
}
