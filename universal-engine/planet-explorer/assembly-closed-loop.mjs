// Analytic planar closed-loop solver, dimensions in mm, angles in radians.
// Local XZ plane, positive input angle from +X towards +Z. No contact physics.
const finite=Number.isFinite,eps=1e-8;
const positive=v=>finite(v)&&v>=1&&v<=1200;
export function solveClosedLoop(spec,theta){
 if(!spec||!finite(theta)||!["fourbar","slidercrank"].includes(spec.kind)||!positive(spec.crank)||!positive(spec.rod)||![1,-1].includes(spec.branch))throw Error("リンク寸法・回転角・組立側を確認");
 const {crank:r,rod:l,branch}=spec;
 const A=[0,0],B=[r*Math.cos(theta),r*Math.sin(theta)];
 let C,D=null;
 if(spec.kind==="fourbar"){
  if(!positive(spec.ground)||!positive(spec.rocker))throw Error("固定軸間・従動リンク寸法を確認");
  D=[spec.ground,0];const dx=D[0]-B[0],dz=D[1]-B[1],d=Math.hypot(dx,dz),s=spec.rocker;
  if(d<eps||d>l+s+eps||d<Math.abs(l-s)-eps)throw Error("この角度では閉ループが成立しません");
  const a=(l*l-s*s+d*d)/(2*d),h=Math.sqrt(Math.max(0,l*l-a*a));
  C=[B[0]+a*dx/d-branch*h*dz/d,B[1]+a*dz/d+branch*h*dx/d];
 }else{
  const offset=spec.offset;
  if(!finite(offset)||Math.abs(offset)>1200)throw Error("スライダーのオフセットを確認");
  const dz=offset-B[1],h2=l*l-dz*dz;
  if(h2< -eps)throw Error("この角度ではコンロッドが届きません");
  C=[B[0]+branch*Math.sqrt(Math.max(0,h2)),offset];
 }
 if(!C.every(finite))throw Error("機構位置不正");
 return {A,B,C,D,output:spec.kind==="fourbar"?Math.atan2(C[1]-D[1],C[0]-D[0]):C[0]};
}
export function closedLoopPoses(parts,j,theta){
 const ids=[j.a,j.b,j.rodId,j.outputId];
 if(new Set(ids).size!==4||!ids.every(Number.isSafeInteger))throw Error("異なる4部品を選択");
 const [base,crank,rod,out]=ids.map(id=>parts.find(p=>p.id===id));
 if([base,crank,rod,out].some(p=>!p||p.orientation||p.fastener))throw Error("水平な未締結部品を選択");
 const spec=j.spec,sol=solveClosedLoop(spec,theta);
 for(const [part,len] of [[crank,spec.crank],[rod,spec.rod],...(spec.kind==="fourbar"?[[out,spec.rocker]]:[])]){
  if(part.depth*1000+eps<len)throw Error("リンクのZ方向寸法が軸間距離より短いです");
 }
 const c=Math.cos(base.rotation),s=Math.sin(base.rotation),origin=spec.kind==="fourbar"?-spec.ground/2:0;
 const world=([x,z])=>[base.x+(c*(x+origin)+s*z)/1000,base.z+(-s*(x+origin)+c*z)/1000];
 function link(part,P,Q){
  const p=world(P),q=world(Q);
  return {...part,x:(p[0]+q[0])/2,z:(p[1]+q[1])/2,rotation:Math.atan2(q[0]-p[0],q[1]-p[1])};
 }
 const output=spec.kind==="fourbar"?link(out,sol.D,sol.C):{...out,x:world(sol.C)[0],z:world(sol.C)[1],rotation:base.rotation};
 return {poses:[link(crank,sol.A,sol.B),link(rod,sol.B,sol.C),output],solution:sol};
}
