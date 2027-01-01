// Stock coordinates in mm. X is the spindle axis, +X is the flange face.
export const order=[0,4,2,6,1,5,3,7];
export const repairSeconds=16;
export const finishSteps=18;
export function finishPass(m,step){
 if(m.running||!m.clamped||m.precision||m.empty||m.stockSize!==120||!Number.isInteger(step)||step<0||step>=finishSteps)return false;
 const {n,center,low,high}=m.grid,before=m.volume();
 const angle=(step-2)*Math.PI/4;
 for(let j=0;j<n;j++){
  const y=center(j);
  let lo,hi;
  if(step===0){
   const z=Math.sqrt(Math.max(0,39**2-y*y));
   for(let i=0;i<n&&center(i)<44;i++){
    m.remove(i,j,0,low(-z));m.remove(i,j,high(z),n);
   }
   continue;
  }
  // Bore, eight longitudinal scallops and eight flange holes.
  const r=step===1?13:step<10?8:4,pcdRadius=step===1?0:step<10?40:47;
  const d=r*r-(y-pcdRadius*Math.cos(angle))**2;
  if(d<=0)continue;
  const z=pcdRadius*Math.sin(angle);
  lo=low(z-Math.sqrt(d));hi=high(z+Math.sqrt(d));
  for(let i=0;i<n;i++){
   const x=center(i);
   if(step===1||(step<10?x>=-46&&x<34:x>=44))m.remove(i,j,lo,hi);
  }
 }
 m.revision++;
 if(before>m.volume())m.cutEvent={id:++m.cutSequence,point:[...m.lastCutPoint],removed:before-m.volume(),zeroCut:false};
 return true;
}
export function repairPose(t){
 const ramp=(start,duration)=>Math.min(1,Math.max(0,(t-start)/duration));
 const turning=(t-7)/.9;
 return {travel:ramp(0,3),seat:ramp(3,2),shaft:ramp(5,2),
 bolts:order.map((id,i)=>({id,depth:ramp(7+.9*i,.9),active:i===Math.floor(turning)})),
 power:ramp(14.2,1.8)};
}

export function toolPath(step,u){
 const a=(step-2)*Math.PI/4,r=step===1?0:step<10?40:47;
 const x=step===0?-60+104*u:step===1?60-120*u:step<10?-46+80*u:60-16*u;
 return [x,r*Math.cos(a),r*Math.sin(a)];
}
