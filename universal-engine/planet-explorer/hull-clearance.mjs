// Ship-local metres, including the +2 m exterior offset. Conservative swept
// sections include wingtip pods, canopy, hatch covers and the belly skid rails.
const boxes=[
 [-11,11,1.4,12.1,-8.5,24.8],
 [-11,11,1.4,11.9,-11.8,-8.5],
 [-11,11,1.4,11,-15.3,-11.8],
 [-1.3,1.3,11.9,12.22,-8.5,16.5],
 ...[-1,1].flatMap(s=>[
  [s*8.8-1.9,s*8.8+1.9,11.9,16,12.6,20],
  ...[[9,15,1.6,11.95,-13,25],[15,20,1.8,11.3,-11,23],
      [20,32,2.6,10.1,-9,22],[32,43,3.8,8,-2.2,19],
      [43,56,4.2,7.3,2,19],[56,63.5,4.2,9.6,10,20]]
   .map(([l,r,...rest])=>s>0?[l,r,...rest]:[-r,-l,...rest])
 ])
];
export function clearSegment(a,b){
 if(!a?.every(Number.isFinite)||!b?.every(Number.isFinite))return false;
 for(const box of boxes){
  let lo=0,hi=1;
  for(let i=0;i<3;i++){
   const d=b[i]-a[i],min=box[2*i]-.04,max=box[2*i+1]+.04;
   if(Math.abs(d)<1e-8){if(a[i]<min||a[i]>max){lo=2;break;}continue;}
   const u=(min-a[i])/d,v=(max-a[i])/d;
   lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
   if(lo>hi)break;
  }
  if(lo<=hi)return false;
 }
 return true;
}
export const paired=m=>m.weapon==="pulse"||m.weapon==="machinegun";
export const underside=m=>({...m,y:1,ventral:true});
export const riser=m=>m.weapon==="missile"?2.65:0;
export const pivot=m=>[m.x,m.y+riser(m)+(m.ventral?-.63:.63),m.z];
export function clearShot(m,origin,end){
 return clearSegment(pivot(m),origin)&&clearSegment(origin,end)&&clearSegment(pivot(m),end);
}
