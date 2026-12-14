// Rigid rotation about the geometric centre. Legacy rotation is yaw in radians.
export const dot3=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const n=Math.hypot(...a);if(n<1e-12)throw Error("回転軸不正");return a.map(v=>v/n);};
export const quatValid=q=>Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&Math.abs(Math.hypot(...q)-1)<1e-6;
export const axisQuat=(axis,angle)=>[...norm(axis).map(v=>v*Math.sin(angle/2)),Math.cos(angle/2)];
export function quatMul(a,b){const u=a.slice(0,3),v=b.slice(0,3),c=cross3(u,v);return norm([...u.map((x,i)=>x*b[3]+v[i]*a[3]+c[i]),a[3]*b[3]-dot3(u,v)]);}
export const partQuat=p=>p.orientation??axisQuat([0,1,0],p.rotation??0);
export function rotateVec(q,v){const u=q.slice(0,3),t=cross3(u,v).map(x=>2*x),c=cross3(u,t);return v.map((x,i)=>x+q[3]*t[i]+c[i]);}
export function quaternionMatrix(q){const x=rotateVec(q,[1,0,0]),y=rotateVec(q,[0,1,0]),z=rotateVec(q,[0,0,1]);return [...x,0,...y,0,...z,0,0,0,0,1];}
export const partCenter=p=>[p.x,p.y+p.height/2,p.z];
export function worldPartPoint(p,v){const c=partCenter(p),r=rotateVec(partQuat(p),v);return c.map((x,i)=>x+r[i]);}
export function partHalfExtents(p){const q=partQuat(p),axes=[[p.width/2,0,0],[0,p.height/2,0],[0,0,p.depth/2]].map(v=>rotateVec(q,v));return [0,1,2].map(i=>axes.reduce((s,v)=>s+Math.abs(v[i]),0));}
export function partBounds(p){const c=partCenter(p),h=partHalfExtents(p);return {lo:c.map((v,i)=>v-h[i]),hi:c.map((v,i)=>v+h[i])};}
export function boundsOverlap(a,b){const A=partBounds(a),B=partBounds(b);return A.lo.every((v,i)=>v<B.hi[i]-1e-8&&B.lo[i]<A.hi[i]-1e-8);}
export function withOrientation(p,q){const next={...p,orientation:q,rotation:Math.atan2(rotateVec(q,[0,0,1])[0],rotateVec(q,[0,0,1])[2])};if(rotateVec(q,[0,1,0])[1]>1-1e-12)delete next.orientation;return next;}
export function rotatePartSwipe(p,dx,dy,right=[1,0,0],up=[0,1,0]){
 if(![dx,dy].every(Number.isFinite))throw Error("回転量不正");
 const q=quatMul(axisQuat(up,dx*Math.PI/180),quatMul(axisQuat(right,dy*Math.PI/180),partQuat(p)));
 return withOrientation(p,q);
}
export function faceLocalNormal(axis){if(!["x","-x","y","-y","z","-z"].includes(axis))throw Error("面方向不正");const n=[0,0,0];n["xyz".indexOf(axis.at(-1))]=axis.startsWith("-")?-1:1;return n;}
export function faceFrame3d(p,axis){const n=faceLocalNormal(axis);return {normal:rotateVec(partQuat(p),n),point:worldPartPoint(p,n.map((v,i)=>v*[p.width,p.height,p.depth][i]/2))};}
export function alignFace3d(a,b,axis,movingAxis,gapMM=0){
 if(!a||!b||a===b||!Number.isFinite(gapMM)||gapMM<0)throw Error("部品・面・隙間を確認");
 // Orient the moving local normal relative to the reference frame. This
 // preserves the reference's in-plane orientation and is deterministic.
 const from=faceLocalNormal(movingAxis),to=faceLocalNormal(axis).map(v=>-v),d=dot3(from,to);
 const turn=d>1-1e-10?[0,0,0,1]:d< -1+1e-10?axisQuat(from[0]===0?[1,0,0]:[0,1,0],Math.PI):axisQuat(cross3(from,to),Math.acos(d));
 const next=withOrientation(b,quatMul(partQuat(a),turn)),A=faceFrame3d(a,axis),B=faceFrame3d(next,movingAxis);
 for(const [i,k] of ["x","y","z"].entries())next[k]+=A.point[i]+A.normal[i]*gapMM/1000-B.point[i];
 return next;
}
export const isUpright=p=>!p.orientation||rotateVec(partQuat(p),[0,1,0])[1]>1-1e-8;
