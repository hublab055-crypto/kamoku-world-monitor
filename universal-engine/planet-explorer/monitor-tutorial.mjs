/** Monitor tutorial helpers; uses the engine's real walk/collision checks. */
export function patchContactHeight(patch,x,z,fallback=0){
 if(!patch?.vertices||!patch.resolution||!patch.radiusM||Math.abs(x)>patch.radiusM||Math.abs(z)>patch.radiusM)return fallback;
 const n=patch.resolution,r=patch.radiusM,u=(x+r)*n/(2*r),v=(r-z)*n/(2*r);
 const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v)),tx=u-i,tz=v-j;
 const h=(a,b)=>patch.vertices[(b*(n+1)+a)*3+1];
 // samplePatch indices: a,c,b and b,c,e. Match the visible mesh exactly.
 return tx+tz<=1?h(i,j)*(1-tx-tz)+h(i+1,j)*tx+h(i,j+1)*tz:
 h(i+1,j)*(1-tz)+h(i,j+1)*(1-tx)+h(i+1,j+1)*(tx+tz-1);
}
export function bearingTo(x,z,tx,tz,yaw=0){
 const radians=Math.atan2(tx-x,tz-z),deg=(radians*180/Math.PI+360)%360;
 return {degrees:Math.round(deg)%360,relative:(radians-yaw)*180/Math.PI,distance:Math.hypot(tx-x,tz-z),
 cardinal:["北","北東","東","南東","南","南西","西","北西"][Math.round(deg/45)%8]};
}
export function cabinPath(interior,goal,transition,step=.35){
 const start={x:interior.x,z:interior.z,deck:interior.deck,i:0,j:0,parent:null};
 const queue=[start],seen=new Set([start.deck+":0:0"]);
 for(let k=0;k<queue.length&&k<30000;k++){
  const p=queue[k];
  if(goal(p)){
   const path=[];let q=p;while(q.parent){path.push(q);q=q.parent;}return path.reverse();
  }
  for(const [di,dj] of [[0,-1],[1,0],[-1,0],[0,1]]){
   const i=p.i+di,j=p.j+dj,x=start.x+i*step,z=start.z+j*step;
   if(Math.abs(x)>12||z< -13||z>33)continue;
   const deck=transition(p.deck,p.x,p.z,x,z),key=deck+":"+i+":"+j;
   if(!deck||seen.has(key)||!interior.canOccupy(x,z,{deck}))continue;
   seen.add(key);queue.push({x,z,deck,i,j,parent:p});
  }
 }
 return null;
}
export function stoneProgress(lesson,stones){return Math.max(0,Math.min(2,Math.floor((Number(stones)||0)-(lesson?.baseStone||0))));}
