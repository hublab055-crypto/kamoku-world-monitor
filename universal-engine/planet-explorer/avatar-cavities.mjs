// Compact V10 topology. Preserve the authored lid rim, eye palette indices
// and lip borders. All dimensions use the actor's own rest scale.
export function buildCavities(layers,mm){
 const skull=[...layers.values()].find(p=>p.name==="Face and skull");
 const face=[...layers.values()].find(p=>p.name==="Eyes, brows and lips");
 if(!face||!skull||skull.arrays.positions.length!==5600*3||
    skull.indices.length!==33120||face.arrays.positions.length!==3660*3||
    face.textureImage!=null||skull.textureImage!=null)return;
 const head=skull.arrays,src=face.arrays;
 const mid=2397,upper=2747;
 const width=(src.positions[3*2414]-src.positions[3*2380])/2;
 const y0=(src.positions[mid*3+1]+src.positions[upper*3+1])*.5;
 const z0=src.positions[mid*3+2];
 if(!(width>16*mm&&width<45*mm&&Math.abs(head.positions[3601]-y0)<12*mm))return;
 // Untextured parts store jaw displacement and tongue excursion in spare UVs.
 head.uv=new Float32Array(head.uv.length);
 const cut=[];
 for(let i=0;i<skull.indices.length;i+=3){
  const tri=skull.indices.subarray(i,i+3);
  if(tri.every(k=>(k>=1200&&k<1360)&&(k%80<=5||k%80>=75)))continue;
  cut.push(...tri);
 }
 skull.indices=new Uint32Array(cut);
 for(let k=0;k<5600;k++){
  const j=k*3,x=Math.abs(head.positions[j])/width,y=(head.positions[j+1]-y0)/mm;
  if(y<0&&head.positions[j+2]>0)
   head.uv[2*k]=-mm*13*Math.min(1,-y/12)*Math.exp(-Math.pow(x/1.85,3));
 }
 // Put the edges of the skin opening under the upper and lower vermilion.
 for(const top of [false,true])for(let i=-5;i<=5;i++){
  const k=(top?1280:1200)+(i+80)%80,col=Math.round(17+i*3.4),lip=(top?3010:2100)+col;
  const d=1-Math.abs(i/5)**2;
  for(let j=0;j<3;j++){
   head.positions[3*k+j]=src.positions[3*lip+j]+(j===2?-.95*mm:j===1?(top?-1:1)*d*mm:0);
   head.morph1[3*k+j]=src.morph1[3*lip+j];
  }
  head.positions[3*k+1]-=3.3*mm*(1-d);
  head.uv[k*2]=mm*(top?1.6:-13)*d;
 }
 const a=Object.fromEntries(Object.entries(src).map(([k,v])=>[k,Array.from(v)]));
 a.uv.fill(0);
 // Relax the corners at rest. Bring both wet margins together; the
 // existing smile target and the independent jaw track can separate them.
 for(let c=0;c<35;c++){
  const lo=2380+c,hi=2730+c;
  const gap=src.positions[3*hi+1]-src.positions[3*lo+1];
  const corner=mm*3.3*((c-17)/17)**2;
  for(let row=0;row<27;row++){
   const i=2100+35*row+c;
   const seal=row<9?row/8:row>=18?(row-26)/8:0;
   a.positions[3*i+1]+=(gap*.51)*seal-corner;
   a.colors[3*i]*=row===8||row===18?.69:1;
  }
 }
 const ids=[];
 // Remove the old mouth stripe and the flat tooth decal.
 for(let i=0;i<face.indices.length;i+=3){
  const tri=face.indices.subarray(i,i+3);
  if(tri.some(k=>k>=2415&&k<2730||k>=3045&&k<3360))continue;
  ids.push(...tri);
 }
 for(let i=2100;i<3045;i++){
  const w=1-((i%35-17)/17)**2;
  a.uv[2*i]=(i<2415?-13:1.6)*mm*w;
 }
 const unit=v=>{const len=Math.hypot(...v)||1;return v.map(x=>x/len);};
 const pos=k=>a.positions.slice(k*3,k*3+3);
 const add=(p,n,color,dy=0,lift=0,ref=mid,follow=0)=>{
  const k=a.positions.length/3;
  a.positions.push(...p);a.normals.push(...unit(n));a.colors.push(...color);
  a.uv.push(dy,lift);
  for(const key of ["weights","joints"])a[key].push(...src[key].subarray(ref*4,ref*4+4));
  for(const key of ["morph0","morph1"])for(let j=0;j<3;j++)a[key].push(src[key][3*ref+j]*follow);
  return k;
 };
 const quad=(a,b,c,d)=>ids.push(a,b,c,a,c,d);
 const tau=Math.PI*2;
 // Give the cornea a smooth central bulge without moving its lid margin.
 for(const start of [0,1050])for(let r=1;r<12;r++)for(let c=1;c<34;c++){
  const i=start+r*35+c;
  const u=(c-17)/8,v=(r-6)/6;
  const dome=mm*1.18*Math.exp(-u*u-v*v)*Math.sin(r*Math.PI/12);
  a.positions[3*i+2]+=dome;
  a.morph0[3*i+2]-=dome;
  const normal=unit([a.normals[3*i]+.24*u*dome/mm,a.normals[3*i+1]+.42*v*dome/mm,a.normals[3*i+2]]);
  for(let k=0;k<3;k++)a.normals[3*i+k]=normal[k];
 }
 // The original anterior eye grid supplies cornea, moving iris and sclera.
 // Continue its perimeter into the orbit, closing each globe at its rear pole.
 const globes=[];
 for(const start of [0,1050]){
  const rim=[];
  for(let c=0;c<35;c++)rim.push(start+c);
  for(let r=1;r<=12;r++)rim.push(start+35*r+34);
  for(let c=33;c>=0;c--)rim.push(start+420+c);
  for(let r=11;r>0;r--)rim.push(start+35*r);
  const center=pos(start+227);center[2]-=17*mm;
  const first=a.positions.length/3;
  for(let r=1;r<=9;r++){
   const t=r/10;
   for(const ref of rim){
    const q=pos(ref),dx=q[0]-center[0],dy=q[1]-center[1];
    const v=[dx*Math.cos(t*1.57),dy*(1+1.15*Math.sin(t*Math.PI))*Math.cos(t*1.57),
     (q[2]-center[2])*(1-t)**2-21*mm*t];
    add(v.map((x,j)=>center[j]+x),v,[.46,.36,.32],0,0,ref,(1-t)**3);
   }
   for(let j=0;j<rim.length;j++){
    const k=(j+1)%rim.length,b=first+(r-1)*rim.length;
    quad(r===1?rim[k]:b+k-rim.length,r===1?rim[j]:b+j-rim.length,b+j,b+k);
   }
  }
  const pole=add([center[0],center[1],center[2]-21*mm],[0,0,-1],[.32,.23,.19],0,0,start);
  for(let j=0;j<rim.length;j++)ids.push(pole-rim.length+(j+1)%rim.length,pole-rim.length+j,pole);
  globes.push({first,pole});
 }
 const mouthStart=a.positions.length/3;
 // A continuous mucosal lining from both lips to the back of the mouth.
 const path=[...Array.from({length:35},(_,i)=>2380+i),...Array.from({length:35},(_,i)=>2764-i)];
 let last=path;
 for(const depth of [1.2,5,15,31,48]){
  const t=depth/48;
  const row=path.map((ref,i)=>{
   const p=pos(ref),top=i>=35,side=(ref%35-17)/17;
   const c=1-Math.abs(side)**2;
   const shade=.52*Math.exp(-depth/9)+.025;
   return add([p[0]*(1-.27*t),p[1]+(top?1:-1)*mm*Math.min(depth*.6,8)*c,p[2]-depth*mm],
    [-side,top?-1:1,.2],[shade*.36,shade*.047,shade*.048],mm*(top?1.6:-13)*c*(1-t),0,ref,1-t);
  });
  for(let j=0;j<70;j++){const k=(j+1)%70;quad(last[j],last[k],row[k],row[j]);}
  last=row;
 }
 const throat=add([0,y0,z0-56*mm],[0,0,1],[.009,.001,.003]);
 for(let j=0;j<70;j++)ids.push(last[j],last[(j+1)%70],throat);
 const teeth=[];
 const point=(x,y,z)=>[x*width/29,y0+y*mm,z0+z*mm];
 // Incisors, canines and premolars follow two parabolic dental arches.
 for(const lower of [false,true]){
  const sign=lower?-1:1,jaw=lower?-10*mm:0;
  for(const side of [-1,1])for(let tooth=0;tooth<6;tooth++){
   const angle=(tooth+.5)*.247,ca=Math.cos(angle),sa=Math.sin(angle)*side;
   const radius=lower?24:26,h=tooth===2?8:7;
   const x=radius*sa,z=radius*ca-34;
   const first=a.positions.length/3;
   for(const [row,[y,w,d]] of [[-.1,.66,.48],[.35,.95,.76],[2,1,1],[h,.91,1],[h+1,.74,.8],[h+4,1.3,1.2]].entries()){
    for(let k=0;k<12;k++){
     const u=k*tau/12,s=Math.sin(u),c=Math.cos(u);
     const soft=v=>Math.sign(v)*Math.pow(Math.abs(v),.56);
     const across=soft(s)*radius*.121*w,deep=soft(c)*2.35*d;
     const height=sign*(y+(lower?1.7:-1.25)+(tooth===2&&row<2?Math.abs(s)*.85:0));
     const shade=(.52-.057*tooth)*(row===0?.78:row>2?.74:1);
     const color=row>=4?[.22,.049,.055]:[shade,shade*.91,shade*.78];
     const v=add(point(x+ca*across+sa*deep,height,z-sa*across+ca*deep),
      [ca*s+sa*c,sign*(row<2?-.7:0),ca*c-sa*s],color,jaw);
     if(row){const b=k===11?v-11:v+1; if(lower)quad(v-12,v,b,b-12);else quad(v-12,b-12,b,v);}
    }
   }
   for(let j=1;j<11;j++)ids.push(first,first+j,first+j+1);
   teeth.push({first,lower});
  }
 }
 const tongue=a.positions.length/3;
 for(let r=0;r<=16;r++)for(let k=0;k<32;k++){
  const lat=(r/16-.5)*Math.PI,lon=k*tau/32;
  const x=Math.cos(lat)*Math.sin(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.cos(lon);
  const groove=Math.exp(-x*x*95)*Math.max(0,y);
  const v=add(point(16*x,-8+5.6*y+1.6*z-.75*groove,-28+16*z),[x,y*2,z],
   [.32-.055*groove,.066,.075],-6.7*mm,mm*(1+z)*2.3);
  if(r){const b=k===31?v-31:v+1;quad(v-32,b-32,b,v);}
 }
 face.arrays=Object.fromEntries(Object.entries(a).map(([k,v])=>[k,new Float32Array(v)]));
 face.indices=new Uint32Array(ids);
 face.cavities={globes,mouthStart,teeth,tongue};skull.jaw=true;
}
