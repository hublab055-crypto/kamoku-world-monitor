// Ship-local standalone simulated wax station. All temperatures and times are game parameters.
export const HOTPLATE=Object.freeze({x:3.05,z:-4.55,width:.85,depth:.76,top:1.02,reach:1.55});
export const HOTPLATE_AMBIENT=25,HOTPLATE_TARGET=90,HOTPLATE_SAFE=40;
export const nearHotplate=i=>!!i&&!i.seated&&(i.deck===undefined||i.deck==="lower")&&Math.hypot(i.x-HOTPLATE.x,i.z-HOTPLATE.z)<=HOTPLATE.reach;
export const hotplateButton=()=>({x:HOTPLATE.x-.435,y:.96,z:HOTPLATE.z});
export class WaxHotplate{
 constructor(machine){this.machine=machine;this.stage="idle";this.temperature=HOTPLATE_AMBIENT;this.operation=null;this.cancelled=false;this.stockId=null;}
 canPlace(){const m=this.machine;return this.stage==="idle"&&m.kind==="mill"&&!m.running&&!m.inspectionGrip&&!m.waxHotplate&&!m.precision&&m.count()>0&&(m.waxBond?true:m.canBondWax());}
 place(){if(!this.canPlace())return false;const m=this.machine;if(!m.waxBond&&!(m.waxContactArea()>0))return false;this.operation=m.waxBond?"release":"bond";this.stockId=m.individualId;this.cancelled=false;this.stage="placed";m.waxHotplate=true;m.zoomWorkpiece=false;m.gauge=null;m.cutEvent=null;return true;}
 next(){const m=this.machine;if(this.stage==="idle")return this.place();if(m.individualId!==this.stockId)return false;
  if(this.stage==="placed"){this.stage="heating";return true;}
  if(this.stage==="ready"){this.stage="cooling";return true;}
  if(this.stage!=="done")return false;
  m.waxHotplate=false;
  const ok=this.cancelled||(this.operation==="bond"?m.bondWax():m.releaseWax());
  if(!ok){m.waxHotplate=true;return false;}
  this.stage="idle";this.operation=null;this.stockId=null;this.cancelled=false;return true;
 }
 cancel(){if(this.stage==="idle"||this.stage==="done")return false;this.cancelled=true;this.stage="cooling";return true;}
 tick(seconds){if(!Number.isFinite(seconds)||seconds<=0)return false;const dt=Math.min(seconds,.5);
  if(this.stage==="heating"){this.temperature=Math.min(HOTPLATE_TARGET,this.temperature+13*dt);if(this.temperature>=HOTPLATE_TARGET)this.stage="ready";return true;}
  if(this.stage==="cooling"){this.temperature=Math.max(HOTPLATE_AMBIENT,this.temperature-10*dt);if(this.temperature<=HOTPLATE_SAFE)this.stage="done";return true;}
  if(this.stage==="idle"||this.stage==="done"||this.stage==="placed"){const old=this.temperature;this.temperature=Math.max(HOTPLATE_AMBIENT,this.temperature-10*dt);return old!==this.temperature;}
  return false;
 }
 get action(){return ({idle:"ワーク・治具を載せる",placed:"加熱開始",heating:"昇温中",ready:this.operation==="release"?"ワックスを溶かす":"ワックス塗布・接着",cooling:"冷却中",done:"フライス盤へ戻す"})[this.stage];}
 get enabled(){return this.stage==="idle"?this.canPlace():["placed","ready","done"].includes(this.stage);}
}
