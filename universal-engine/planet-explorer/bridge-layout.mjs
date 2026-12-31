// Shared stair geometry and crew positions in ship-local metres (bow = -Z).
export const BRIDGE_SEAT_Z=-9.9;
export const BRIDGE_ACCESS_Z=-8.35;
export const BRIDGE_CREW_Z=-11.75;
export const BRIDGE_CREW_X=1.55;
export const BRIDGE_STAFF=Object.freeze([
 {id:"navigator",name:"航法士",title:"副官",role:"航法・業務統括",x:-BRIDGE_CREW_X,z:BRIDGE_CREW_Z},
 {id:"companion",name:"同行者",title:"火器管制官",role:"火器管制",x:BRIDGE_CREW_X,z:BRIDGE_CREW_Z},
 {id:"helmsman",name:"操舵士",title:"操舵士",role:"操舵・航行",x:0,z:-12.18},
 {id:"bridge-engineer",name:"機関士",title:"機関士",role:"推進・電力監視",x:-3.05,z:-12.18},
 {id:"communications",name:"通信士",title:"通信士",role:"艦内外通信",x:3.05,z:-12.18}
].map(c=>Object.freeze({...c,yaw:Math.PI,bridgeRole:true,seated:true})));
export const BRIDGE_STEPS=Object.freeze([
 {from:-13.1,to:-11.32,y:-.75},
 {from:-11.32,to:-11.12,y:-.60},
 {from:-11.12,to:-10.92,y:-.45},
 {from:-10.92,to:-10.72,y:-.30},
 {from:-10.72,to:-10.52,y:-.15}
]);
export function bridgeFloorOffset(z){return BRIDGE_STEPS.find(s=>z<s.to)?.y??0;}

// Ship camera uses a vertical FOV; preserve the crew's horizontal framing on phones.
export function bridgePortraitFov(fov,aspect){
 if(!(aspect>0&&aspect<1))return fov;
 return Math.min(150,Math.max(fov,2*Math.atan(Math.tan(55*Math.PI/180)/aspect)*180/Math.PI));
}

// Keep each callout linked to its own projected head even when shifted to avoid overlap.
export function placeCrewBubbles(points,width,height){
 const placed=[],clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 for(const p of [...points].sort((a,b)=>a.y-b.y||a.x-b.x)){
  const x=clamp(p.x-p.w/2,4,width-p.w-4),y=clamp(p.y-p.h-12,4,height-p.h-4);
  const candidates=[{left:x,top:y}];
  for(let step=1;step<=points.length;step++){
   for(const sign of [-1,1]){
    candidates.push({left:clamp(x+sign*step*(p.w+6),4,width-p.w-4),top:y});
    candidates.push({left:x,top:clamp(y+sign*step*(p.h+6),4,height-p.h-4)});
    for(const side of [-1,1])candidates.push({left:clamp(x+side*(p.w+6),4,width-p.w-4),top:clamp(y+sign*step*(p.h+6),4,height-p.h-4)});
   }
  }
  const overlaps=c=>placed.reduce((sum,q)=>sum+Math.max(0,Math.min(c.left+p.w+4,q.left+q.w)-Math.max(c.left-4,q.left))*Math.max(0,Math.min(c.top+p.h+4,q.top+q.h)-Math.max(c.top-4,q.top)),0);
  const score=c=>overlaps(c)*1000+Math.hypot(c.left-x,c.top-y);
  candidates.sort((a,b)=>score(a)-score(b));
  placed.push({...p,...candidates[0]});
 }
 return placed;
}

// Shared fingertip targets and light feedback in local seat coordinates.
export function bridgeTouch(t,side){
 const phase=t*2.7+(side>0?Math.PI:0),press=Math.pow(Math.max(0,Math.cos(phase)),4);
 return [side*(.29+.095*Math.sin(phase*.63)),1.17+.075*Math.sin(phase*.86),.42+.095*press,press];
}
