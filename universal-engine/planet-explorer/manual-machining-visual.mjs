import {isTurning,isLive,compoundBPivotX,compoundStockPoint,physicalBAngle} from "./manual-machining.mjs?v=20261209-fourjaw-runout";
// One machine coordinate transform for geometry, moving slides and cut effects.
// CAD mill: X/Y on table, Z up. Lathe: X axial, Y cross-feed, Z tool height.
const MM=.001;
export function machinePose(kind,station,position,stockSize=120,tool,banks){
 const [x,y,z]=position.map(v=>v*MM),origin=[station.x-.05,kind==="lathe"?1.12:1.03+stockSize*.0005,station.z];
 if(kind==="lathe"&&banks){
 const l=banks.lathe.map(v=>v*MM),m=banks.mill.map(v=>v*MM),table=[-m[1],0,-m[0]],stock=origin.map((v,i)=>v+table[i]);
 const latheTip=[stock[0]+l[1],stock[1]+l[2],stock[2]+l[0]],millTip=[origin[0],origin[1]+m[2],origin[2]];
 return {origin,stock,table,latheTip,millTip,tip:isLive(tool)?millTip:latheTip};
 }
 if(kind==="lathe"&&isLive(tool)){const table=[-y,0,-x];return {origin,stock:origin.map((v,i)=>v+table[i]),tip:[origin[0],origin[1]+z,origin[2]],table};}
 if(kind==="lathe")return {origin,stock:origin,tip:[origin[0]+y,origin[1]+z,origin[2]+x],table:[0,0,0]};
 const table=[-x,0,y],stock=origin.map((v,i)=>v+table[i]);
 return {origin,stock,tip:[origin[0],origin[1]+z,origin[2]],table};
}
export function stockPoint(kind,pose,p,phase=0){
 const [x,y,z]=p.map(v=>v*MM);
 if(kind==="lathe"){const [u,v,w]=compoundStockPoint([p[0],p[1]+(pose.stockOffset?.[0]??0),p[2]+(pose.stockOffset?.[1]??0)],pose.stockSize??120,pose.bAngle??0,phase).map(q=>q*MM);return [pose.stock[0]+v,pose.stock[1]+w,pose.stock[2]+u];}
 return [pose.stock[0]+x,pose.stock[1]+z,pose.stock[2]-y];
}
export function spindleState(state,machine,now){
 const s=state??{time:now,stock:0,tool:0},dt=Math.max(0,Math.min(.1,(now-s.time)*.001));
 const stock=machine?.running&&machine.clamped&&machine.kind==="lathe"&&isTurning(machine.tool);
 const tool=machine?.running&&machine.clamped&&!stock;
 const indexed=machine?.kind==="lathe"&&Number.isFinite(machine.cAngle)?machine.cAngle*Math.PI/180:s.stock;
 return {time:now,stock:stock?((machine.visualStockPhase??s.stock)+dt*(machine.rpm??180)*Math.PI/30)%(2*Math.PI):machine?.kind==="lathe"&&!isTurning(machine.tool)&&!isLive(machine.tool)?0:indexed,tool:(s.tool+(tool?dt*Math.PI*16:0))%(2*Math.PI)};
}
export function chipParticles(event,origin,age){
 if(!event||age<0||age>.65)return [];
 const count=Math.min(16,Math.max(3,Math.ceil(Math.sqrt(event.removed)*.5)));
 return Array.from({length:count},(_,i)=>{const a=i*2.399963+event.id*.39,t=age*(.75+(i%4)*.09),speed=.12+(i%5)*.045;return {x:origin[0]+Math.cos(a)*speed*t,y:origin[1]+(.24+(i%3)*.08)*t-.75*t*t,z:origin[2]+Math.sin(a)*speed*t,angle:a+t*12,color:event.zeroCut?[.13,.55,1]:[1,.16,.10],size:.0025+(i%3)*.001};});
}

export function machinePoseFor(machine,station,kind=machine?.kind){const live=isLive(machine?.tool),position=machine?.position??(kind==="lathe"?[0,-65,0]:[0,0,65]);const banks=kind==="lathe"&&machine?.lathePosition&&machine?.millPosition?{lathe:live?machine.lathePosition:position,mill:live?position:machine.millPosition}:undefined;const pose=machinePose(kind,station,position,machine?.stockSize??120,machine?.tool,banks);pose.stockOffset=machine?.stockOffset??[0,0];pose.bAngle=physicalBAngle(machine);pose.stockSize=machine?.stockSize??120;if(kind==="lathe"&&(machine?.fiveAxisMode||machine?.toolPostAttached===false&&isTurning(machine.tool))){const [x,y,z]=position.map(v=>v*MM);pose.table=[-y,0,-x];pose.stock=pose.origin.map((v,i)=>v+pose.table[i]);pose.tip=pose.millTip=[pose.origin[0],pose.origin[1]+z,pose.origin[2]];if(!machine.fiveAxisMode)pose.latheTip=pose.millTip;else{const l=machine.lathePosition.map(v=>v*MM);pose.latheTip=[pose.stock[0]+l[1],pose.stock[1]+l[2],pose.stock[2]+l[0]];}}pose.bPivot=kind==="lathe"?[pose.stock[0],pose.stock[1],pose.stock[2]+compoundBPivotX(pose.stockSize)*MM]:null;return pose;}
