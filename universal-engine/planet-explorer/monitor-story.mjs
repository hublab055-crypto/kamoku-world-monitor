/** Original monitor campaign: deterministic guide controls and explicit, saveable steps. */
export const STORY_BAR_ID="monitor-story-iron-bar-v2";
export const STORY_STAGES=Object.freeze(["opening","reentry","crash","scan","travel","collect","return","workshop","smelt","smelting","bar","machine","cut","cutting","part","engineer","repair","repairing","helm","launch","flight","distress","federal","civilian","help","warning","battle","pirateRescue","relief","retreat","owenRadio","invitation","dock","disembark","officer","cityRide","owen","delivery","done"]);
export const STORY_SMELTER=Object.freeze({x:5.65,z:4.35,width:.8,depth:.85});
export const STORY_COMPANY=Object.freeze({x:34,z:-581});
export const STORY_PORT="orbital-station";
export const STORY_ORE_COUNT=1;
export const STORY_ORE_ID="monitor-meteorite-";
export function newStory(bodyId){return {version:2,stage:"opening",bodyId,stones:[],ore:0,oreLoaded:false,generatorReady:false,barId:STORY_BAR_ID,cutStep:0,workElapsed:0};}
export function isStoryStage(stage){return STORY_STAGES.includes(stage);}
export function storyAdvance(s,next){
 const n=STORY_STAGES.indexOf(s.stage),m=STORY_STAGES.indexOf(next);
 if(m!==n+1&&!(s.stage==="battle"&&next==="relief"))throw Error("導入任務の工程順序が不正です");
 s.stage=next;s.workElapsed=0;return s;
}
export function guidedPedals(p,target,{returning=false}={}){
 const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),heading=Math.atan2(dx,-dz);
 const error=Math.atan2(Math.sin(heading-p.yaw),Math.cos(heading-p.yaw));
 const speed=Math.abs(p.speed||0);
 const desired=returning?2.4:Math.min(3.4,Math.max(.35,d*.65));
 const braking=!returning&&d<.65||speed>desired+.35;
 return {steer:Math.max(-1,Math.min(1,error*2.1)),throttle:braking?0:Math.min(.75,Math.max(.18,(desired-speed)*.65)),brake:braking?.85:0,reverse:false};
}
export function timedStage(s,dt,seconds){s.workElapsed=Math.min(seconds,(s.workElapsed||0)+Math.max(0,dt));return s.workElapsed>=seconds;}
export function countOre(s,id){if(!id?.startsWith(STORY_ORE_ID)||s.stage!=="collect")return false;s.oreIds??=[];if(s.oreIds.length>=STORY_ORE_COUNT||s.oreIds.includes(id))return false;s.oreIds.push(id);s.ore=s.oreIds.length;return true;}
/** Controlled existing five-axis machine pass: the tool follows the actual lathe coordinates. */
export function prepareStoryTurning(m){
 if(!m.count()||m.individualId!==STORY_BAR_ID)return false;
 if(m.running)m.stop();
 if(m.clamped&&!m.clampStock())return false;
 if(!m.setTool("turn")||!m.setRPM(180))return false;
 if(m.bAngle&&!m.setBAngle(0))return false;
 if(m.cAngle&&!m.setCAngle(0))return false;
 const k=-(97.5+m.stockSize/2);
 if(!m.moveFiveAxes({x:k-m.position[0],y:-66-m.position[1],z:-k-38-m.position[2]}))return false;
 return m.clampStock()&&m.start();
}
export function storyTurningStep(m,index){
 if(!m.running||!m.clamped||m.individualId!==STORY_BAR_ID)return false;
 if(index===0)return m.move(1,17);
 if(index>=1&&index<=8)return m.move(2,9);
 if(index===9){if(!m.move(1,-17))return false;m.stop();return m.clampStock();}
 return false;
}

/** The ring station has an active shipyard desk in the centre of the access
 * hall. Drive around it, then line up with the same narrow habitat gate. */
export function monitorPortRoute(startZ,portId=STORY_PORT){
 const ring=portId===STORY_PORT,points=[{x:0,z:startZ}];
 if(startZ>-130)points.push({x:0,z:-130});
 if(ring&&startZ>-168){
  if(startZ>-154)points.push({x:0,z:-154});
  const z=Math.min(-154,startZ);
  // A reloaded vehicle in the bypass must stay outside the desk footprint.
  if(z<=-157&&z>=-164)points.shift();
  points.push({x:12,z},{x:12,z:-167},{x:0,z:-167});
 }
 if(startZ>-176)points.push({x:0,z:-176});
 points.push({x:0,z:STORY_COMPANY.z});return points;
}

/** Never replace a manually driven return with an AI throttle/steering input. */
export function monitorDriveInput(p,ride,manual){
 if(ride&&!ride.manual)return guidedPedals(p,ride.target,ride);
 if(ride?.manual&&Math.abs(p.speed)>4.2)return {...manual,throttle:0,brake:Math.max(.4,manual.brake||0)};
 return manual;
}
export function monitorReturnAligned(p,target){
 if(!p||!target)return false;
 const dx=target.x-p.x,dz=target.z-p.z,a=Math.atan2(dx,-dz)-p.yaw;
 return Math.hypot(dx,dz)<12&&Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.42;
}

/** Mission inventory is authoritative for a collected ore, independent of mining bag UI. */
export function loadStoryOre(s,resources){
 if(s.oreLoaded)return true;
 if(Math.max(Number(s.ore)||0,s.oreIds?.length||0)<STORY_ORE_COUNT)return false;
 if(resources)resources.meteorite=Math.max(0,(Number(resources.meteorite)||0)-STORY_ORE_COUNT);
 s.oreLoaded=true;return true;
}
