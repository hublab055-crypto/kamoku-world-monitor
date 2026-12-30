export const GENERATOR_RATING=100,RESERVE_SECONDS=60;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const number=(v,d)=>Number.isFinite(v)?v:d;
export function powerDemand(v,weaponLoad=0){
 if(!v.powerOn)return 0;
 const engine=v.engineRunning?8+34*Math.abs(v.throttle||0)+17*Math.abs(v.volThrottle||0):0;
 const drive=v.warpEngaged?25:v.autopilot||v.carrierDocking?.stage&&v.carrierDocking.stage!=="docked"?7:0;
 return 14+23+engine+drive+weaponLoad;
}
export class ShipPowerPlant{
 constructor(s={}){
  this.failed=!!s?.failed;this.reason=s?.reason||"";this.reserveSeconds=clamp(number(s?.reserveSeconds,60),0,60);
  this.heat=clamp(number(s?.heat,0),0,12);this.load=0;this.weaponLoad=0;
  this.repairRequested=!!s?.repairRequested;this.repairProgress=clamp(number(s?.repairProgress,0),0,18);
 }
 get available(){return !this.failed||this.reserveSeconds>0;}
 trip(reason="overload",reserve=this.reserveSeconds){
  if(this.failed&&this.reason===reason)return false;
  this.failed=true;this.reason=reason;this.reserveSeconds=clamp(reserve,0,60);this.repairRequested=false;this.repairProgress=0;return true;
 }
 completeRepair(){this.failed=false;this.reason="";this.heat=0;this.repairRequested=false;this.repairProgress=0;}
 drawWeapon(count=1){this.weaponLoad=Math.min(85,this.weaponLoad+22*Math.max(1,count));}
 advance(dt,v,{allowFault=true}={}){
  dt=Math.max(0,number(dt,0));this.load=powerDemand(v,this.weaponLoad);
  this.weaponLoad=Math.max(0,this.weaponLoad-dt*10);
  if(!v.powerOn)return;
  if(this.failed){this.reserveSeconds=Math.max(0,this.reserveSeconds-dt);return;}
  this.reserveSeconds=Math.min(60,this.reserveSeconds+dt*.55);
  this.heat=clamp(this.heat+dt*(this.load>100?(this.load-100)/15:-1.5),0,12);
  if(allowFault&&this.heat>=12)this.trip();
 }
 requestRepair(){if(!this.failed||this.reason==="tutorial")return false;this.repairRequested=true;return true;}
 repairTick(dt,ready){
  if(!ready||!this.failed||!this.repairRequested||this.load>90)return false;
  this.repairProgress+=Math.max(0,dt);if(this.repairProgress<18)return false;this.completeRepair();return true;
 }
 statusText(){return this.failed?(this.reason==="tutorial"?"発電機：修理部品待ち":(this.available?"発電機故障 / 予備電力 "+Math.ceil(this.reserveSeconds)+"秒":"予備電力切れ / 推進・火器・防護停止")+(this.repairRequested?" / 修理 "+Math.floor(this.repairProgress/18*100)+"%":"")):"発電 "+Math.round(this.load)+"% / 予備 "+Math.floor(this.reserveSeconds)+"秒"+(this.load>100?" ⚠ 過負荷":"");}
 snapshot(){return {failed:this.failed,reason:this.reason,reserveSeconds:this.reserveSeconds,heat:this.heat,repairRequested:this.repairRequested,repairProgress:this.repairProgress};}
}
