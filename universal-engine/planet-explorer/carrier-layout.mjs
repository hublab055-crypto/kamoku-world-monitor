// First-stage carrier design contract. Not yet bound to the live ship renderer,
// movement, save format or flight controller. All distances are metres.
const zone=(id,x,z,width,depth)=>Object.freeze({id,x,z,width,depth});
export const CARRIER=Object.freeze({
 width:18,length:34,deckSpacing:4.6,hullHeight:8.3,
 decks:Object.freeze([
  Object.freeze({id:1,y:0,clearance:4.2,zones:Object.freeze([
   zone("engineering",0,-11,15,8),
   zone("warehouse",-6.4,5,4,11),
   zone("workshop",6.4,5,4,11),
   zone("hangar",0,6,8,12),
   zone("vehicle-ramp",0,14.5,6,5)
  ])}),
  Object.freeze({id:2,y:4.6,clearance:3.2,zones:Object.freeze([
   zone("bridge",0,-12,10,7),
   zone("living",0,-3,15,10),
   zone("mission",0,8,15,10)
  ])})
 ]),
 lift:Object.freeze({x:0,z:-3.5,width:2.2,depth:2.2,from:1,to:2}),
 bays:Object.freeze([
  Object.freeze({id:"small-craft",kind:"spacecraft",x:0,z:3.2,width:6,depth:5.8,height:3.8}),
  Object.freeze({id:"rover",kind:"ground-vehicle",x:-2,z:9.5,width:3.6,depth:4,height:3.8}),
  Object.freeze({id:"suit",kind:"powered-suit",x:2,z:9.5,width:3.6,depth:4,height:3.8})
 ])
});
export function deckLocalToShip(deck,point){
 const d=CARRIER.decks.find(d=>d.id===deck);
 if(!d||!point||![point.x,point.y,point.z].every(Number.isFinite)||point.y<0||point.y>d.clearance)throw Error("階・高さを確認");
 return {x:point.x,y:d.y+point.y,z:point.z};
}
export function fitsCarrierBay(bayId,vehicle){
 const b=CARRIER.bays.find(b=>b.id===bayId);
 return !!b&&vehicle?.kind===b.kind&&[vehicle.width,vehicle.height,vehicle.depth].every(v=>Number.isFinite(v)&&v>0)&&vehicle.width<=b.width&&vehicle.height<=b.height&&vehicle.depth<=b.depth;
}
// Proposed game tuning, not real aircraft operating limits.
export const CARRIER_FLIGHT_LIMITS=Object.freeze({cruiseBankDeg:25,maneuverBankDeg:45,minAcrobaticsAltitudeM:2000,maxAtmosphereAcrobaticsPitchDeg:60});
export function carrierManeuverPermission(state,action){
 const deny=reason=>({ok:false,reason}),allow=()=>({ok:true});
 if(!["launch","vtol","cruise","steep-climb","barrel-roll","axis-roll"].includes(action))return deny("不明な操縦モード");
 if(!state?.engineReady||!state.hatchesClosed||!state.cargoSecured||!state.vehiclesSecured)return deny("機関・ハッチ・積荷・格納機を確認");
 if(!state.crewRestrained&&!state.inertialCompensationReady)return deny("乗員の固定または慣性補償を確認");
 if(action==="launch"||action==="vtol")return allow();
 if(!["atmosphere","space"].includes(state.environment))return deny("離陸後に操作");
 if(state.gearDown||state.autopilot)return deny("脚収納・手動操縦へ切替");
 if(action==="cruise")return allow();
 if(action==="axis-roll"&&state.environment!=="space")return deny("軸回転は宇宙空間専用");
 if(action==="barrel-roll"&&state.environment!=="atmosphere")return deny("バレルロールは大気中モード");
 if(state.environment==="atmosphere"){
  if(!Number.isFinite(state.terrainClearanceM)||state.terrainClearanceM<CARRIER_FLIGHT_LIMITS.minAcrobaticsAltitudeM)return deny("地形との安全余裕不足");
  if(state.steeringAuthority!==true)return deny("操縦余力不足");
 }
 return allow();
}
