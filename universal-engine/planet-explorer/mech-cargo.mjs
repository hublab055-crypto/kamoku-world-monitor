// Game-only conservative cargo estimate: solid steel bounding volume. No duplicate part IDs.
export const MECH_CARGO_LIMIT=800;
export function mechCargoMass(p){return p&&[p.w,p.h,p.d].every(n=>Number.isFinite(n)&&n>0)?p.w*p.h*p.d*7850:Infinity;}
export function restoreMechCargo(raw){
 if(!raw)return null;
 const p=raw.part;if(!p?.id||typeof p.id!=="string"||!["cube","cylinder"].includes(p.shape)||!Number.isFinite(mechCargoMass(p))||mechCargoMass(p)>MECH_CARGO_LIMIT||Math.max(p.w,p.h,p.d)>1.4)throw Error("M-01 搬送台帳不正");
 // Snapshot is kept as a real floor part, not a newly generated object.
 const {cadMesh,...part}=p;
 return {part:JSON.parse(JSON.stringify(part)),kg:mechCargoMass(p),hand:raw.hand==="left"?"left":"hand"};
}
export function mechCargoAction(model,item,p,save,hand="hand"){
 const f=model.floor,fail=message=>({ok:false,message});
 if(!f||!item||model.floorError||model.fleetError||model.handling?.cargo||model.removalMotion||p.space||model.fleet.surfaceActive||Math.abs(p.speed)>.05||p.landingRemaining>0)return fail("格納庫で停止して操作してください");
 const near=q=>Math.hypot(q.x-p.x,q.z-p.z)<=3.3;
 const original=f.snapshot(),held=item.mechCargo;
 try{
  if(held){
   if(held.hand!==hand)return fail("把持している手で荷下ろししてください");
   if(!near({x:0,z:-7.4}))return fail("床上整備の近くで荷下ろししてください");
   const part=held.part;if(part.stock)f.import(part);else f.place(part);item.mechCargo=null;
  }else{
   const q=f.parts.filter(q=>near(q)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
   if(!q)return fail("床上整備の部品に近づいてください");
   if(f.group(q.id).length!==1)return fail("締結解除が必要です");
   const kg=mechCargoMass(q);
   if(kg>MECH_CARGO_LIMIT||Math.max(q.w,q.h,q.d)>1.4)return fail("把持上限 800kg・外形1.4mを超えています");
   item.mechCargo=restoreMechCargo({part:f.remove(q.id),hand});
  }
  save();
 }catch(e){model.floor=new f.constructor(original);item.mechCargo=held;return fail(e.message||"搬送保存失敗");}
 return {ok:true,message:held?"床上に荷下ろししました":item.mechCargo.part.name+" "+Math.round(item.mechCargo.kg)+"kgを把持"};
}
