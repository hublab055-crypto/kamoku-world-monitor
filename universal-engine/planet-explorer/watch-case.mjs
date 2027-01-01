// Millimetres. +Y points up the forearm, +Z out of the crystal.
const tau=2*Math.PI,steel=[.42,.51,.58],edge=[.75,.82,.84],dark=[.045,.065,.083],
 rubber=[.024,.037,.052],bronze=[.82,.32,.07],lume=[.44,.95,.82];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
export function watchGeometry(radius=37){
 const body={positions:[],normals:[],colors:[],indices:[],uv:[]};
 const dial={positions:[],normals:[],colors:[],indices:[],uv:[]};
 function quad(a,b,c,d,color,target=body){
  const n=unit(cross(sub(b,a),sub(c,a))),k=target.positions.length/3;
  for(const p of [a,b,c,d]){
   target.positions.push(...p);target.normals.push(...n);target.colors.push(...color);
   target.uv.push(.5+p[0]/39,.5-p[1]/39);
  }
  target.indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 function box(x,y,z,w,h,t,color,angle=0){
  const co=Math.cos(angle),si=Math.sin(angle);
  const p=(i,j,k)=>[x+(i*w*co-j*h*si)/2,y+(i*w*si+j*h*co)/2,z+k*t/2];
  const a=p(-1,-1,1),b=p(1,-1,1),c=p(1,1,1),d=p(-1,1,1);
  const e=p(-1,-1,-1),f=p(1,-1,-1),g=p(1,1,-1),l=p(-1,1,-1);
  for(const face of [[a,b,c,d],[l,g,f,e],[e,f,b,a],[b,f,g,c],[d,c,g,l],[e,a,d,l]])quad(...face,color);
 }
 const z=radius+4;
 function ring(r1,h1,r2,h2,color,n=96,x=0,y=0){
  const p=(j,r,h)=>[x+r*Math.cos(j*tau/n),y+r*Math.sin(j*tau/n),z+h];
  for(let i=0;i<n;i++)quad(p(i,r1,h1),p(i+1,r1,h1),p(i+1,r2,h2),p(i,r2,h2),color);
 }
 // Continuous strap, raised piping and inset clasp.
 const band=(a,y,r)=>[(r+3)*Math.sin(a),y,r*Math.cos(a)];
 for(let i=0;i<64;i++){
  const a=tau*i/64,b=tau*(i+1)/64;
  const panel=(y1,r1,y2,r2,col)=>quad(band(a,y1,r1),band(b,y1,r1),band(b,y2,r2),band(a,y2,r2),col);
  panel(-13,radius,13,radius,i%2?rubber:[.034,.048,.061]);
  panel(13,radius-4,-13,radius-4,rubber);
  for(const s of [-1,1]){
   if(s>0)panel(13,radius,14,radius-1,dark);
   else panel(-14,radius-1,-13,radius,dark);
   if(s>0)panel(14,radius-1,14,radius-4,rubber);
   else panel(-14,radius-4,-14,radius-1,rubber);
   if(i%2===0){
    const u=10*s;
    panel(u-.52,radius+.05,u-.36,radius+.38,dark);
    panel(u-.36,radius+.38,u+.36,radius+.38,steel);
    panel(u+.36,radius+.38,u+.52,radius+.05,dark);
   }
  }
 }
 box(0,0,-radius-1,23,27,4,steel);box(0,0,-radius-3,16,21,2,dark);
 for(const s of [-1,1]){
  for(const t of [-1,1])box(s*5.4,t*8,-radius-4.15,2.1,.48,.31,steel);
  box(s*9.6,0,-radius-3,1.4,24,1.6,edge);
  box(0,12*s,-radius-2.5,13,3,2.3,steel);
  box(0,14*s,-radius-1,7,1.4,2,bronze);
  box(2*s,0,-radius-4.2,1.2,8,.6,edge,s*.5);
 }
 // Transverse moulded ribs between the rows of stitching.
 for(let i=0;i<64;i++){
  const a=tau*i/64;if(Math.abs(Math.sin(a))<.61)continue;
  const rib=(t,y,h)=>band(a+t,y,radius+h);
  for(const [l,h,r,k] of [[-.027,0,-.016,.54],[-.016,.54,.016,.54],[.016,.54,.027,0]])
   quad(rib(l,-8,h),rib(r,-8,k),rib(r,8,k),rib(l,8,h),[.065,.088,.106]);
 }
 // Close the case back and seat it on the strap.
 ring(.001,-6,24,-6,steel);
 // Machined back plate with concentric tool marks and a seal.
 for(const args of [[.001,-7,14,-7,dark],[14,-7,15,-7,edge],[15,-7,17,-6.75,steel],
  [17,-6.75,18,-6.75,rubber],[18,-6.75,22,-6.75,steel],[22,-6.75,23,-6,edge]])
  ring(...args);
 for(let i=0;i<7;i++)ring(7+i,-7.03,7.26+i,-7.03,steel,64);
 for(let i=0;i<6;i++){
  const a=(i+.5)*tau/6,x=20*Math.cos(a),y=20*Math.sin(a);
  ring(.001,-6.92,1.22,-6.92,dark,16,x,y);
  box(x,y,z-6.98,1.65,.3,.14,edge,a);
 }
 for(let i=0;i<64;i++){
  const p=(j,r,h)=>[r*Math.cos(j*tau/64),r*Math.sin(j*tau/64),z+h];
  quad(p(i,25.02,-2.4),p(i+.36,25.02,-2.4),p(i+.36,25.02,.33),p(i,25.02,.33),dark);
 }
 for(const s of [-1,1]){
  box(s*18,0,z-7,8,21,8,dark);
  box(s*19,0,z-5,6,23,3,steel);
 }
 for(const s of [-1,1]){
  for(const t of [-1,1])box(s*20,t*12,z-3,10,5,7,steel);
  box(s*23,0,z-3,3,21,3,edge);
  box(23,s*11,z+2,6,6,4,dark);box(26,s*11,z+2,2,5,3,bronze);
 }
 // Turned case, gasket, stepped polished bevel and minute scale.
 for(const args of [[24,-6,25,-4,steel],[25,-4,25,-3,edge],[25,-3,25,-2.55,dark],[25,-2.55,25,.5,steel],[25,.5,25,1,dark],[25,1,24,2,edge],
  [24,2,24,3,steel],[24,3,23.4,3.6,edge],[23.4,3.6,20,3.6,dark],
  [20,3.6,19.5,3.1,steel],[19.5,3.1,19.5,2.6,rubber]])ring(...args);
 for(let i=0;i<60;i++){
  const a=tau*i/60;
  box(21.65*Math.cos(a),21.65*Math.sin(a),z+3.7,i%5?.95:2.25,i%5?.25:.72,.22,i===15?bronze:i%5?steel:lume,a);
 }
 for(let i=0;i<4;i++){
  const a=tau*(i+.5)/4,x=21.6*Math.cos(a),y=21.6*Math.sin(a);
  // Countersunk fastener with a recessed hex socket.
  for(const section of [[1.51,3.61,1.28,3.63,rubber,24],[1.28,3.63,1.09,4.04,steel,24],
   [1.09,4.04,.64,4.04,edge,24],[.65,4.04,.52,4.06,steel,6],[.52,4.06,.52,3.8,dark,6],[.52,3.8,.001,3.8,rubber,6]])
   ring(...section,x,y);
 }
 // Knurled crown, axial cap and orange sealing ring.
 for(let i=0;i<48;i++){
  const p=(j,x,r)=>{
   const a=j*tau/48,t=r===4&&j%2?3.56:r;
   return [x,t*Math.cos(a),z+t*Math.sin(a)];
  };
  for(const [x1,r1,x2,r2,col] of [[24,3,26,3,bronze],[26,3,26,4,steel],[26,4,29.6,4,i%2?steel:dark],
    [29.6,4,30,3.46,edge],[30,3.46,30,2.85,steel],[30,2.85,29.83,2.64,bronze],[29.83,2.64,29.83,0,dark]])
   quad(p(i,x1,r1),p(i+1,x1,r1),p(i+1,x2,r2),p(i,x2,r2),col);
 }
 box(29.94,0,z,.24,1.85,1.85,edge,0);
 for(let i=0;i<72;i++){
  const p=(j,r)=>[r*Math.cos(j*tau/72),r*Math.sin(j*tau/72),z+2.65];
  quad(p(i,19.5),p(i+1,19.5),p(i+1,.01),p(i,.01),[1,1,1],dial);
 }
 return {body,dial};
}
export function installWatch(rig){
 if(!rig.isV10||rig.watchInstalled)return;
 const base=rig.primitives.find(p=>p.name==="Belt, pouches, wrist display and shoulder tabs");
 if(!base)return;
 const skin=rig.skins[base.skin];if(!skin?.inverseBind)return;
 const joint=name=>skin.joints.indexOf(rig.jointsByName.get(name));
 const pos=i=>skin.inverseBind[i]?.slice(12,15).map(v=>-v);
 const parts=[];
 for(const side of ["L","R"]){
  const fore=joint("LowerArm_"+side),hand=joint("Hand_"+side);
  const h=pos(hand),elbow=pos(fore),mid=pos(joint("Middle1_"+side));
  if(!h||!elbow||!mid)return;
  const mm=(h[1]-mid[1])/65;
  if(!(mm>.0005&&mm<.002))return;
  const y=unit(sub(elbow,h)),x=unit(cross(y,[side==="L"?.55:-.55,0,.84])),z=cross(x,y);
  const model=watchGeometry(40);
  for(const [type,b] of Object.entries(model)){
   const arrays={},size=b.positions.length/3;
   for(const key of Object.keys(base.arrays))arrays[key]=new Float32Array(size*(key==="uv"?2:["weights","joints"].includes(key)?4:3));
   arrays.colors.set(b.colors);arrays.uv.set(b.uv);
   for(let i=0;i<size;i++){
    for(let j=0;j<3;j++){
     const rotate=(v,offset)=>v[3*i]*x[j]+(v[3*i+1]+offset)*y[j]+v[3*i+2]*z[j];
     arrays.positions[3*i+j]=h[j]+mm*rotate(b.positions,36);
     arrays.normals[3*i+j]=rotate(b.normals,0);
    }
    arrays.joints[4*i]=fore;arrays.weights[4*i]=1;
   }
   parts.push({...base,name:type==="body"?"Watch metal case":"Watch crystal",material:"",
    wardrobe:["work","casual"],watchSide:side,watchType:type,arrays,textureImage:null,names:[],indices:new Uint32Array(b.indices)});
  }
 }
 // The stock watch shares a mesh with the belt. Keep every unrelated triangle.
 const a=base.arrays,old=joint("Hand_L"),kept=[];
 const onWatch=i=>a.joints[i*4]===old&&a.weights[i*4]>.99;
 for(let i=0;i<base.indices.length;i+=3){
  const tri=base.indices.subarray(i,i+3);
  if(!tri.every(onWatch))kept.push(...tri);
 }
 if(kept.length===base.indices.length||!kept.length)return;
 rig.triangles+=(kept.length-base.indices.length+parts.reduce((n,p)=>n+p.indices.length,0))/3;
 base.indices=new Uint32Array(kept);rig.primitives.push(...parts);rig.watchInstalled=true;
}
