// Original fictional walker: opposite gait phases, stance and swing, geometric knee bend.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mix=(a,b,t)=>a+(b-a)*t;
const TAU=2*Math.PI;
export function advanceMechGait(p,{forward=0,side=0,speed=0,running=false,air=false,dt=0}={}){
 const moving=!air&&Math.abs(speed)>.04,blend=mix(p.gaitBlend??0,moving?1:0,Math.min(1,dt*7));
 const n=Math.hypot(forward,side),runBlend=mix(p.runBlend??0,running&&moving?1:0,Math.min(1,dt*5));
 return {gaitBlend:blend,runBlend,gaitPhase:((p.gaitPhase??0)+(moving?Math.abs(speed)*dt/mix(3.4,7.8,runBlend)*TAU:0))%TAU,
 gaitForward:mix(p.gaitForward??0,n?forward/n:0,Math.min(1,dt*9)),gaitSide:mix(p.gaitSide??0,n?side/n:0,Math.min(1,dt*9))};
}
export function mechGaitLegs(p){
 const s=clamp(p.mechStance??1,0,1),air=!!(p.space||p.lift>.08),blend=clamp(p.gaitBlend??0,0,1),run=clamp(p.runBlend??0,0,1);
 const phase=p.gaitPhase??0,hipY=mix(1.22,2.71+(air?0:Math.cos(phase*2)*.075*blend*(1+run)),s),legs=[];
 for(const k of [-1,1]){
  const t=((phase/TAU+(k===1?.5:0))%1+1)%1,stance=mix(.64,.46,run);
  const swing=t>=stance,q=swing?(t-stance)/(1-stance):t/stance;
  const travel=swing?mix(-1,1,q*q*(3-2*q)):mix(1,-1,q),lift=swing?Math.sin(Math.PI*q)*mix(.25,.68,run)*blend:0;
  const stride=travel*mix(.82,1.30,run)*blend,dx=stride*(p.gaitSide??0),dz=-stride*(p.gaitForward??1);
  const foldedK=[k*.61,k<0?.28:.67,k<0?-.28:-.78],foldedF=[k*.61,k<0?.16:.18,k<0?.75:-.80];
  const hip=[k*.61,hipY,0];
  const foot=[k*.61+dx,.26+lift,dz];
  if(air){foot[0]=k*.61;foot[1]=p.thrust?1.06:.58;foot[2]=p.thrust?.70:.42;}
  const v=foot.map((x,i)=>x-hip[i]),d=Math.hypot(...v)||.001,len=1.40,mid=hip.map((x,i)=>x+v[i]/2);
  const l=Math.sqrt(Math.max(.025,len*len-d*d/4)),angleNorm=Math.hypot(v[1],v[2])||1;
  // Bend forward; solve toward the swing foot rather than moving the lower leg independently.
  const knee=[mid[0],mid[1]+l*v[2]/angleNorm,mid[2]-l*Math.abs(v[1])/angleNorm];
  legs.push({k,hip,knee:knee.map((x,i)=>mix(foldedK[i],x,s)),foot:foot.map((x,i)=>mix(foldedF[i],x,s)),armSwing:air?0:-stride,plant:!swing});
 }
 return {hipY,legs};
}
