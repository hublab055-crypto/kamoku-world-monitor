// Non-damaging UE entertainment animations on two marked, fixture-free deck pads.
// All poses, simulated energy effects and timing are fictional game presentation.
export const DECK_TRAINING_POINTS=Object.freeze({
 security:Object.freeze({x:-4.8,z:12.5}),"security-3":Object.freeze({x:-4.8,z:15.0}),
 "security-2":Object.freeze({x:4.8,z:12.5}),"security-4":Object.freeze({x:4.8,z:15.0})
});
export const trainingPartner=id=>({"security":"security-3","security-3":"security","security-2":"security-4","security-4":"security-2"})[id];
export function deckTrainingPose(id,clock){
 const pos=DECK_TRAINING_POINTS[id];if(!pos)return null;
 const second=id==="security-3"||id==="security-4",offset=pos.x>0?9:0,t=((clock+offset)%24+24)%24,phase=Math.floor(t/8),beat=t%2;
 const active=(beat<1)!==second,time=beat%1;
 const kind=["shield","blade","forms"][phase],motion=kind==="blade"&&active?"crew_sword":kind==="forms"?"crew_training_forms":"crew_training_guard";
 return {kind,motion,time,active,yaw:second?Math.PI:0,
  label:["シールド・模擬射撃","エネルギー剣・防御","体術訓練"][phase],
  equipment:kind==="shield"?(active?"pistol":"blade"):kind==="blade"?"blade":null,
  shield:kind==="shield"&&!active,flash:kind==="shield"&&active&&time<.18};
}
