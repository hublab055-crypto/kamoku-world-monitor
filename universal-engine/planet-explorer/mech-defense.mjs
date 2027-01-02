// Fictional arcade countermeasures: finite consumables, cooldowns and actual
// simulated incoming game missiles. No changes to ship or walking combat.
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const add=(a,b,dt=1)=>a.map((x,i)=>x+b[i]*dt);
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
export const MECH_FLARE_MAX=8;
export function restoreMechDefense(raw={}){
 return {flares:Math.floor(clamp(finite(raw?.flares,MECH_FLARE_MAX),0,MECH_FLARE_MAX)),flareCooldown:clamp(finite(raw?.flareCooldown),0,3),jamTime:clamp(finite(raw?.jamTime),0,5),jamCooldown:clamp(finite(raw?.jamCooldown),0,15)};
}
export const mechDefenseCenter=p=>[p.x,(p.y??0)+2.7,p.z];
export function mechDefenseCommand(s,p,action){
 const d=s?.defense;if(!d||!(p?.hull>0))return {ok:false,message:"防御装備を用意してください"};
 if(action==="flare"){
  if(d.flareCooldown>0||!d.flares)return {ok:false,message:d.flares?"フレア再使用待機":"フレア残弾なし"};
  d.flares--;d.flareCooldown=3;
  const origin=mechDefenseCenter(p),yaw=p.yaw??0;
  p.decoySerial=(p.decoySerial??0)+1;
  for(let i=0;i<6;i++){
   const side=(i-2.5)*2.8,back=5+i*.6;
   (p.decoys??=[]).push({id:p.decoySerial+"-"+i,position:[...origin],previous:[...origin],velocity:[Math.cos(yaw)*side-Math.sin(yaw)*back,2+Math.sin(i)*2,Math.sin(yaw)*side+Math.cos(yaw)*back],life:3});
  }
  p.decoys=p.decoys.slice(-24);
  return {ok:true,message:"フレア放出 / 残り "+d.flares};
 }
 if(action==="jam"){
  if(d.jamCooldown>0)return {ok:false,message:"JAM再使用待機"};
  d.jamTime=5;d.jamCooldown=15;
  return {ok:true,message:"JAM：電子妨害5秒"};
 }
 return {ok:false,message:"防御装備を選択してください"};
}
export function launchIncomingMechMissile(p,origin,damage=8){
 if(!p||!(p.hull>0)||!origin?.every(Number.isFinite)||(p.incoming??[]).length>=12)return false;
 const aim=mechDefenseCenter(p),dir=norm(delta(aim,origin));
 p.incomingSerial=(p.incomingSerial??0)+1;
 (p.incoming??=[]).push({id:p.incomingSerial,position:[...origin],previous:[...origin],dir,damage,life:8,decoy:null,broken:false});
 return true;
}
export function stepMechDefense(p,s,dt,hit=()=>{},ground){
 const d=s?.defense,step=clamp(finite(dt),0,.16);if(!d||!step)return;
 d.flareCooldown=Math.max(0,d.flareCooldown-step);d.jamCooldown=Math.max(0,d.jamCooldown-step);d.jamTime=Math.max(0,d.jamTime-step);
 p.jamFx=d.jamTime;p.defenseFeedbackTime=Math.max(0,(p.defenseFeedbackTime??0)-step);
 p.decoys=(p.decoys??[]).map(f=>({...f,previous:f.position,position:add(f.position,f.velocity,step),life:f.life-step})).filter(f=>f.life>0);
 const center=mechDefenseCenter(p),next=[];
 for(const m of p.incoming??[]){
  const old=m.position;m.life-=step;
  let decoy=p.decoys.find(f=>f.id===m.decoy);
  if(!m.broken&&!m.decoy){
   if(d.jamTime>0){m.broken=true;m.life=Math.min(m.life,1.2);p.defenseFeedback="JAM：誘導解除";p.defenseFeedbackTime=2;}
   else if((decoy=p.decoys.find(f=>Math.hypot(...delta(f.position,old))<26))){m.decoy=decoy.id;p.defenseFeedback="フレア：誘導回避";p.defenseFeedbackTime=2;}
  }
  const target=m.broken?null:m.decoy?decoy?.position:center;
  if(target)m.dir=norm(add(m.dir,norm(delta(target,old)),step*9));
  const position=add(old,m.dir,12*step);
  // Segment closest point prevents tunnelling as the game missile moves.
  const offset=delta(position,old),l=offset.reduce((sum,x)=>sum+x*x,0)||1;
  const closest=target?clamp(delta(target,old).reduce((sum,x,i)=>sum+x*offset[i],0)/l,0,1):0;
  const contact=!!target&&Math.hypot(...delta(add(old,offset,closest),target))<1.5;
  const h=ground?.(position[0],position[2]),terrain=Number.isFinite(h)&&position[1]<=h;
  if(contact||terrain||m.life<=0){
   if(contact&&!m.broken&&!m.decoy){const result=hit(m.damage,old);
    if(!(result?.damage<m.damage)){p.defenseFeedback="被弾 −"+m.damage+" HP";p.defenseFeedbackTime=2;}}
   (p.defenseBursts??=[]).push({id:m.id,position,life:.35});
  }else next.push({...m,previous:old,position});
 }
 p.incoming=next;p.defenseBursts=(p.defenseBursts??[]).map(b=>({...b,life:b.life-step})).filter(b=>b.life>0).slice(-16);
}
export function clearMechDefenseEffects(p){p.decoys=[];p.incoming=[];p.defenseBursts=[];p.jamFx=0;p.defenseFeedbackTime=0;}
