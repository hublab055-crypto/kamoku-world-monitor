import {CITY_MIN_Z,CITY_ENTRY_Z,CITY_DOOR_HALF,cityCanWalk,isCity,cityNearby,restoreCityPauses} from "./station-city.mjs?v=20261226-city";
import {STATION_ID,dockPortId} from "./space-station.mjs?v=20261225-station";
// Hangar coordinates use the carrier mesh frame (+Z aft).
export const PORT_BERTHS=Object.freeze([-90,0,90].flatMap((z,row)=>[-1,1].map((side,col)=>Object.freeze({id:"D-"+String(row*2+col+1).padStart(2,"0"),x:side*40,z}))));
export const PORT_OCCUPIED=Object.freeze(["D-04","D-06"]);
export const berthById=id=>PORT_BERTHS.find(b=>b.id===id)||PORT_BERTHS[0];
export const PORT_FLOOR=12, PORT_AISLE_Y=28, PORT_ACCESS_Z=-132;
export const PORT_SERVICES=Object.freeze([{id:"market",name:"艦内マーケット",x:-28,z:-151},{id:"guild",name:"任務・勢力受付",x:28,z:-151}]);
export const SHIPYARD_SERVICE=Object.freeze({id:"shipyard",name:"宇宙造船所・管制盤",x:0,z:-159});
export const portServices=d=>dockPortId(d)===STATION_ID?[...PORT_SERVICES,SHIPYARD_SERVICE]:PORT_SERVICES;
export const officerFor=d=>{const b=berthById(d.berthId);return {id:"officer",name:dockPortId(d)===STATION_ID?"港湾管理官":"甲板管理官",x:b.x-Math.sign(b.x)*15,z:b.z+32};};
export const rampFor=(d,rampEnd)=>{const b=berthById(d.berthId);return {x:b.x,z:b.z+rampEnd+.8};};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function validPass(v){return !!v?.pass&&v.pass.expires>v.elapsed;}
export function restoreVisitor(v,portId){
 if(!v||![v.x,v.z,v.yaw,v.pitch].every(Number.isFinite)||Math.abs(v.x)>64||v.z<(portId===STATION_ID?CITY_MIN_Z:-166)||v.z>170)return null;
 if(portId===STATION_ID&&isCity(v)&&!cityCanWalk(v.x,v.z))return {x:0,z:CITY_ENTRY_Z-3,yaw:0,pitch:0,elapsed:Math.max(0,Number(v.elapsed)||0),pass:Number.isFinite(v.pass?.expires)?{expires:v.pass.expires}:null};
 return {x:v.x,z:v.z,yaw:v.yaw,pitch:Math.max(-1.4,Math.min(1.4,v.pitch)),elapsed:Math.max(0,Number(v.elapsed)||0),cityPauses:restoreCityPauses(v.cityPauses,v.elapsed),largeShipBoarded:!!v.largeShipBoarded&&!isCity(v),pass:Number.isFinite(v.pass?.expires)?{expires:v.pass.expires}:null};
}
export function enterCarrierDeck(v,rampEnd){
 const d=v?.carrierDocking;
 if(d?.stage!=="docked"||d.visitor||v.seated||!v.hatchOpen||v.interior.buggyMounted||v.interior.z<rampEnd-.15)return {ok:false,message:"着艦後、ハッチを開きランプの先端まで歩いてください"};
 d.visitor={...rampFor(d,rampEnd),yaw:Number.isFinite(v.interior.yaw)?v.interior.yaw:Math.PI,pitch:0,elapsed:Number(d.visitElapsed)||0,cityPauses:restoreCityPauses(d.visitCityPauses,d.visitElapsed),pass:d.visitPass||null};
 return {ok:true,message:dockPortId(d)===STATION_ID?"ASTRA-01に下船しました。港湾管理官から入港証を受け取り、艦首側の商店街・居住都市へ進んでください。":"空母艦内デッキに降りました。甲板管理官に入艦を申請してください。"};
}
export function leaveCarrierDeck(v,rampEnd){
 const d=v?.carrierDocking,p=d?.visitor;
 if(!p||p.largeShipBoarded||gap(p,rampFor(d,rampEnd))>3)return {ok:false,message:"自艦のランプへ戻ってください"};
 d.visitElapsed=p.elapsed;d.visitPass=p.pass;d.visitCityPauses=restoreCityPauses(p.cityPauses,p.elapsed);d.visitor=null;v.interior.x=0;v.interior.z=rampEnd-.4;v.interior.yaw=0;v.interior.rampEndY=-2;
 return {ok:true,message:"自艦に戻りました"};
}
export function portNearby(d,rampEnd){
 const p=d?.visitor;if(!p)return [];
 const station=dockPortId(d)===STATION_ID;
 if(station&&isCity(p))return [{id:"city-exit",name:"ドックへ戻る通路",x:0,z:CITY_ENTRY_Z-1,distance:Math.hypot(p.x,p.z-CITY_ENTRY_Z+1),available:false},...cityNearby(p)].sort((a,b)=>a.distance-b.distance);
 return [{id:"ship",name:"自艦ランプ",...rampFor(d,rampEnd)},officerFor(d),...(station?[{id:"city-entry",name:"居住都市入口",x:0,z:CITY_ENTRY_Z+2}]:[]),...portServices(d).map(s=>dockPortId(d)===STATION_ID&&s.id==="market"?{...s,name:"ステーション市場"}:s)].map(s=>({...s,distance:gap(p,s),available:s.id!=="city-entry"&&gap(p,s)<=4&&(s.id==="ship"||s.id==="officer"||validPass(p))})).sort((a,b)=>a.distance-b.distance);
}
export function issueVisitPass(d){
 const p=d?.visitor;if(!p||gap(p,officerFor(d))>4)return {ok:false,message:"甲板管理官へ近づいてください"};
 p.pass={expires:p.elapsed+1800};return {ok:true,message:(dockPortId(d)===STATION_ID?"一時入港証":"一時入艦証")+"発行：マーケット・任務受付" +(dockPortId(d)===STATION_ID?"・造船所・居住都市":"")+"へのアクセスを30分間許可します。"};
}
export function walkCarrier(d,dt,{forward=0,strafe=0,turn=0,pitch=0}={}){
 const p=d?.visitor;if(!p)return 0;
 dt=Math.max(0,Math.min(.12,dt));p.elapsed+=dt;p.yaw+=turn*dt*1.9;p.pitch=Math.max(-1.4,Math.min(1.4,p.pitch+pitch));
 const length=Math.max(1,Math.hypot(forward,strafe)),speed=6*dt/length,dx=(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*strafe)*speed,dz=(-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*strafe)*speed;
 const station=dockPortId(d)===STATION_ID;
 const can=(x,z)=>{
  if(Math.abs(x)>63||z<(station?CITY_MIN_Z:-165)||z>169)return false;
  if(station){
   if((p.z>=CITY_ENTRY_Z&&z<CITY_ENTRY_Z)&&(!validPass(p)||Math.abs(x)>CITY_DOOR_HALF-.4))return false;
   if(Math.abs(z-CITY_ENTRY_Z)<2.4&&Math.abs(x)>CITY_DOOR_HALF-.4)return false;
   if(z<CITY_ENTRY_Z)return cityCanWalk(x,z);
  }
  if((p.z>=PORT_ACCESS_Z&&z<PORT_ACCESS_Z)&&(!validPass(p)||Math.abs(x)>5))return false;
  if((p.z<PORT_ACCESS_Z&&z>=PORT_ACCESS_Z)&&Math.abs(x)>5)return false;
  if(Math.abs(z-PORT_ACCESS_Z)<.65&&Math.abs(x)>5)return false;
  for(const desk of portServices(d))if(Math.abs(x-desk.x)<9.3&&Math.abs(z-(desk.z-2))<1.9)return false;
  for(const b of PORT_BERTHS.filter(b=>b.id===d.berthId||d.occupied.includes(b.id)))if(Math.abs(x-b.x)<12&&z>b.z-20&&z<b.z+24)return false;
  return true;
 };
 const before={x:p.x,z:p.z};
 if(can(p.x+dx,p.z))p.x+=dx;if(can(p.x,p.z+dz))p.z+=dz;
 return gap(before,p);
}

/** Shipyard maintenance at the berth, not a field repair or an item spawn. */
export function stationService(v,combat){
 const d=v?.carrierDocking,p=d?.visitor;
 if(dockPortId(d)!==STATION_ID||d?.stage!=="docked"||!p||gap(p,officerFor(d))>4||!validPass(p)||!combat)return {ok:false,message:"着艦後、港湾管理官から入港証を取得してください"};
 v.fuel=100;
 for(const key of ["engine","hull","weapons","shield"])combat.parts[key]=100;
 combat.player.hp=combat.player.maxHp;
 for(const key of ["radar","optical"]){const part=combat.deckOps.modules[key];if(part?.installed)part.integrity=100;}
 combat.supplies={...combat.supplies,fuel:3,kits:12};
 v.shipSystems=combat.systemSnapshot();
 return {ok:true,message:"ドック整備完了：燃料100%、船体・搭載機器を修理、予備燃料3本・修理キット12個"};
}
