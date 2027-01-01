/** Shared, bounded detail pass for the authored V10 character assets.
 * Keep the original identity, rig, wardrobe, UV seams and morph target order.
 */
export const AVATAR_DETAIL_LIMITS=Object.freeze({faceTriangles:12000,faceVertices:18000,nearEnter:6,nearExit:8});
const widths={positions:3,normals:3,colors:3,uv:2,joints:4,weights:4,morph0:3,morph1:3};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>{const n=Math.hypot(...a);return n>1e-9?a.map(x=>x/n):[0,0,0];};
const get=(a,i,w)=>Array.from(a.subarray(i*w,i*w+w));
const edgeKey=(a,b)=>a<b?a+":"+b:b+":"+a;
/** One subdivision level, shared by all instances of the same authored model.
 * Interior edges are gently projected onto the endpoint tangent planes;
 * borders/UV seams, hard edges and original positions stay fixed.
 */
export function refineAvatarFace(source){
 if(source?.name!=="Face and skull"||source?.inspectLayer||source?.proceduralAnatomy)return source;
 const {arrays:a,indices}=source;
 const n=a?.positions?.length/3,t=indices?.length/3;
 if(!Number.isInteger(n)||!Number.isInteger(t)||!n||!t||n>AVATAR_DETAIL_LIMITS.faceVertices||t>AVATAR_DETAIL_LIMITS.faceTriangles)return source;
 if(Object.entries(widths).some(([k,w])=>!(a[k] instanceof Float32Array)||a[k].length!==n*w))return source;
 const edges=new Map();
 for(let i=0;i<indices.length;i+=3){
  const [x,y,z]=indices.subarray(i,i+3);
  if(x>=n||y>=n||z>=n)return source;
  for(const [p,q] of [[x,y],[y,z],[z,x]]){
   const key=edgeKey(p,q),e=edges.get(key);
   if(e)e.count++;else edges.set(key,{p,q,count:1,id:n+edges.size});
  }
 }
 // Additional indices are bounded by the edge count; no per-frame CPU tessellation.
 const out=Object.fromEntries(Object.entries(widths).map(([k,w])=>{
  const buffer=new Float32Array((n+edges.size)*w);buffer.set(a[k]);return [k,buffer];
 }));
 for(const {p,q,count,id} of edges.values()){
  for(const [k,w] of Object.entries(widths)){
   if(k==="joints"||k==="weights")continue;
   for(let c=0;c<w;c++)out[k][id*w+c]=(a[k][p*w+c]+a[k][q*w+c])*.5;
  }
  const pn=unit(get(a.normals,p,3)),qn=unit(get(a.normals,q,3));
  const mid=get(out.positions,id,3),pp=get(a.positions,p,3),qp=get(a.positions,q,3);
  if(count===2&&dot(pn,qn)>.72){
   const delta=(v,n)=>dot(mid.map((x,i)=>x-v[i]),n);
   const dp=delta(pp,pn),dq=delta(qp,qn);
   const shift=pn.map((v,i)=>-.5*(v*dp+qn[i]*dq));
   const limit=.08*Math.hypot(...pp.map((v,i)=>v-qp[i])),magnitude=Math.hypot(...shift);
   const factor=magnitude>0?Math.min(1,limit/magnitude)*.75:0;
   out.positions.set(mid.map((v,i)=>v+shift[i]*factor),id*3);
  }
  const normal=unit(pn.map((v,i)=>v+qn[i]));
  out.normals.set(Math.hypot(...normal)>0?normal:pn,id*3);
  const combined=new Map();
  for(const i of [p,q])for(let k=0;k<4;k++){
   const joint=a.joints[i*4+k],weight=a.weights[i*4+k]*.5;
   if(weight>0)combined.set(joint,(combined.get(joint)||0)+weight);
  }
  const sorted=[...combined].sort((x,y)=>y[1]-x[1]||x[0]-y[0]).slice(0,4);
  const sum=sorted.reduce((s,x)=>s+x[1],0);
  sorted.forEach(([joint,weight],k)=>{out.joints[id*4+k]=joint;out.weights[id*4+k]=weight/sum;});
 }
 const refined=new Uint32Array(indices.length*4);
 for(let i=0,j=0;i<indices.length;i+=3,j+=12){
  const [x,y,z]=indices.subarray(i,i+3);
  const xy=edges.get(edgeKey(x,y)).id,yz=edges.get(edgeKey(y,z)).id,zx=edges.get(edgeKey(z,x)).id;
  refined.set([x,xy,zx,xy,y,yz,zx,yz,z,xy,yz,zx],j);
 }
 return {...source,arrays:out,indices:refined,detailRefined:true};
}
// Orthographic/editor views get full detail. Perspective camera origin is
// already relative to the avatar, as returned by avatarViewOrigin. Hysteresis
// keeps the original and refined mesh from swapping repeatedly near the edge.
export function useAvatarFaceDetail(viewOrigin,previous=false){
 if(viewOrigin[3]===0)return true;
 const distance=Math.hypot(viewOrigin[0],viewOrigin[1],viewOrigin[2]);
 return Number.isFinite(distance)&&distance<=(previous?AVATAR_DETAIL_LIMITS.nearExit:AVATAR_DETAIL_LIMITS.nearEnter);
}
