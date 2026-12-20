// Virtual ship workshop: bounded, serial, deterministic production program.
// The adapter delegates to existing equipment; this module never creates stock.
export const FACTORY_NODES=Object.freeze([
 ["source","材料棚へ移動"],["pick","素材把持"],["machine","加工機へ搬送"],["mount","ワーク設置"],
 ["clamp","固定"],["probeTool","プローブATC"],["datum","8点原点測定"],["cutTool","エンドミルATC"],
 ["nc","NC加工"],["inspect","完成形状検査"],["unclamp","固定解除"],["remove","加工品把持"],
 ["destination","完成品搬送"],["place","完成品設置"]
].map(([op,label])=>Object.freeze({op,label})));
const fail=m=>{throw Error(m);},copy=v=>JSON.parse(JSON.stringify(v));
export function factoryRecipe(input){
 if(!input||!Array.isArray(input.ids)||input.ids.length<1||input.ids.length>15||input.ids.some(id=>typeof id!=="string"||!id||id.length>128)||new Set(input.ids).size!==input.ids.length)fail("素材を1～15個、重複なく選択してください");
 if(!["box","circle"].includes(input.shape)||!["shelf","assembly","service"].includes(input.dest)||input.dest==="service"&&input.ids.length!==1)fail("素材形状・搬送先を確認してください（整備台は1個）");
 if(!input.nc||typeof input.nc!=="object"||typeof input.nc.kind!=="string"||input.nc.kind==="program"&&(!Array.isArray(input.nc.operations)||input.nc.operations.length<1||input.nc.operations.length>32)||JSON.stringify(input.nc).length>500000)fail("NCプログラムを選択してください");
 const tolerance=input.tolerance??null;
 if(tolerance!==null&&(!Number.isFinite(tolerance.width)||tolerance.width<=0||!Number.isFinite(tolerance.plusMinus)||tolerance.plusMinus<=0))fail("検査寸法と公差を確認してください");
 return copy({ids:input.ids,shape:input.shape,dest:input.dest,nc:input.nc,tolerance});
}
export class FactoryRunner{
 constructor(adapter){this.adapter=adapter;this.state="idle";this.index=0;this.completed=0;this.cursor=0;this.pending=null;this.message="待機中";this.recipe=null;this.events=[];this.paused=false;}
 get running(){return this.state==="running";}
 get node(){return FACTORY_NODES[this.cursor]??null;}
 get currentID(){return this.recipe?.ids[this.index]??null;}
 start(input){
  if(this.running)fail("自動運転中です");
  const recipe=factoryRecipe(input);
  this.adapter.acquire(recipe);
  this.recipe=recipe;this.index=0;this.completed=0;this.cursor=0;this.pending=null;this.events=[];this.paused=false;this.state="running";this.message="自動運転開始";
 }
 report(message){this.message=message;this.events.push(message);if(this.events.length>100)this.events.shift();}
 tick(){
  if(!this.running)return;
  try{
   this.adapter.ensure?.();
   if(this.pending){if(!this.pending())return;this.pending=null;this.advance();return;}
   if(this.paused)return;
   const n=this.node;this.report((this.index+1)+"/"+this.recipe.ids.length+"｜"+n.label);
   const wait=this.adapter.execute(n.op,{...this.recipe,id:this.currentID});
   if(typeof wait==="function")this.pending=wait;
   else this.advance();
  }catch(e){this.finish("fault",e.message);}
 }
 advance(){
  if(++this.cursor<FACTORY_NODES.length)return;
  this.completed++;this.index++;this.cursor=0;
  if(this.index===this.recipe.ids.length)this.finish("complete","製造完了 "+this.completed+"/"+this.recipe.ids.length+" 個");
 }
 pause(){if(this.running){this.paused=!this.paused;this.report(this.paused?"工程境界で一時停止":"運転再開");}}
 stop(){if(this.running)this.finish("stopped","手動停止：現在のワーク位置を確認してください");}
 finish(state,message){
  this.state=state;this.pending=null;this.paused=false;
  try{this.adapter.release(state);}catch(e){this.state="fault";message+=" / 保存・停止エラー: "+e.message;}
  this.report(message);
 }
}
