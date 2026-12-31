import {DEFAULT_ARM} from "./purchased-vehicle.mjs?v=20261231-bridge-decisions";
import {driveSpec} from "./buggy-spec.mjs?v=20261220-free-bike";
import {collides} from "./vehicle-fleet.mjs?v=20261231-bridge-decisions";
export const SAMPLE_ID="sample-buggy";
export const SALVAGE_FEES=Object.freeze({buggy:5000,motorcycle:5000,custom:10000,excavator:20000,mech:30000});
export function salvageCandidates(model,bodyId){
 if(!bodyId)return [];
 const candidates=[];
 if(model.surfacePose?.bodyId===bodyId)candidates.push({id:SAMPLE_ID,name:model.spec.name,fee:SALVAGE_FEES.buggy,bay:"主回転台 A",pose:model.surfacePose});
 for(const v of model.fleet.vehicles)if(v.surfacePose?.bodyId===bodyId)candidates.push({id:v.id,name:v.spec.name,fee:SALVAGE_FEES[v.kind??"custom"],bay:"主回転台 "+"BCDEF"[v.bay],pose:v.surfacePose});
 return candidates;
}
// Single-record commit: the wallet and the same vehicle's position change together.
// Paid salvage is available only at a landed ship, on the vehicle's current planet.
export function recoverVehicle(model,market,id,bodyId,persist,{avatar=null}={}){
 const candidate=salvageCandidates(model,bodyId).find(v=>v.id===id);
 if(!candidate||model.drive||model.fleet.drive||model.carousel.moving||model.turntableMotion||model.fleetError||model.floorError)return {ok:false,message:"回収対象・停止状態を確認してください"};
 if(!Number.isSafeInteger(market?.balance)||market.balance<candidate.fee)return {ok:false,message:"UC残高不足"};
 const sample=id===SAMPLE_ID,v=sample?null:model.fleet.get(id),p=sample?model.turntable:model.fleet.bayPose(v.bay);
 const spec=sample?driveSpec(model.spec):v.spec;
 const obstacles=model.fleet.obstacles(id);
 if(!sample&&!model.surfacePose)obstacles.push({...model.parkedLocation,spec:driveSpec(model.spec)});
 if(avatar)obstacles.push({...avatar,yaw:0,spec:{halfWidth:.35,halfLength:.35}});
 if(collides({...p,spec},obstacles))return {ok:false,message:"回収先の車両区画を空けてください"};
 const oldBalance=market.balance,oldLast=market.last;
 const old=sample?{surfacePose:model.surfacePose,parkedPose:model.parkedPose,parkedOnCarousel:model.parkedOnCarousel,position:model.position}:{surfacePose:v.surfacePose,arm:v.arm};
 try{
  if(sample){model.surfacePose=null;model.parkedPose=null;model.parkedOnCarousel=false;model.position="parking";}
  else {v.surfacePose=null;if(v.kind==="excavator")v.arm={...DEFAULT_ARM};}
  market.balance-=candidate.fee;market.last=candidate.name+" を回収・"+candidate.bay+"へ搬入 / "+candidate.fee.toLocaleString()+" UC";
  persist();return {ok:true,price:candidate.fee,message:market.last};
 }catch(e){Object.assign(sample?model:v,old);market.balance=oldBalance;market.last=oldLast;return {ok:false,message:"回収を取り消しました："+e.message};}
}
