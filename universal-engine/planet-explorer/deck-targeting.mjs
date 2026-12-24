// Fictional game geometry: camera alignment and continuous visual collision.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const deckLookAngles=(yaw,pitch)=>({yaw:-yaw,pitch:clamp(pitch,-Math.PI/2,Math.PI/2)});
export function deckTargetAngles(mount,point){
 const x=point[0]-mount.x,y=point[1]-mount.y-.63,z=point[2]-mount.z;
 return {yaw:Math.atan2(-x,-z),pitch:Math.atan2(y,Math.hypot(x,z))};
}
export function segmentContact(a,b,contacts){
 const delta=b.map((n,k)=>n-a[k]);
 let result=null;
 for(const t of contacts){
  if(!(t.hp>0)||!Array.isArray(t.local)||!t.local.every(Number.isFinite)||["friendly","neutral","unknown"].includes(t.faction))continue;
  const r=t.radii||[t.radius??1.05,t.radius??1.05,t.radius??1.05],d=delta.map((n,k)=>n/r[k]),p=a.map((n,k)=>(n-t.local[k])/r[k]),l=d.reduce((s,n)=>s+n*n,0);
  const c=p.reduce((s,n)=>s+n*n,0)-1,proj=p.reduce((s,n,k)=>s+n*d[k],0);
  let f=0;if(c>0){const disc=proj*proj-l*c;if(l<=1e-12||disc<0)continue;f=(-proj-Math.sqrt(disc))/l;}
  if(f<0||f>1||result&&f>=result.f)continue;
  result={target:t,point:a.map((n,k)=>n+delta[k]*f),f};
 }
 return result;
}
