// Compact starter workpieces, plus a stack ledger for items outside the machining grid.
export const STARTER_KEY_VERSION=2;
export const STARTER_SIZES=Object.freeze([2.5,3,4,5,6,8]);
export function cubeStock100(){
 const dict=[[],[20,220]],runs=[];
 function push(i,n){if(runs.at(-2)===i)runs[runs.length-1]+=n;else runs.push(i,n);}
 for(let y=0;y<240;y++){if(y<20||y>=220)push(0,240);else{push(0,20);push(1,200);push(0,20);}}
 return {version:1,kind:"mill",mode:"0.5",initialVolume:1000000,dict,runs};
}
export function starterStacks(){
 return [{id:"round200",name:"丸材 φ200 × 200 mm",count:10,base:480},
 ...STARTER_SIZES.flatMap(d=>[{id:"bolt"+d,name:"M"+d+" ボルト",count:10,base:Math.max(1,Math.round(d/2))},{id:"nut"+d,name:"M"+d+" ナット",count:10,base:Math.max(1,Math.round(d/3))}])];
}
export function restoreStarter(saved,inventory){
 if(saved?.version===STARTER_KEY_VERSION&&Array.isArray(saved.stacks)){
  const stacks=starterStacks().map(s=>{const old=saved.stacks.find(x=>x.id===s.id);return {...s,count:Number.isSafeInteger(old?.count)&&old.count>=0?old.count:0};});
  return {version:STARTER_KEY_VERSION,stacks,seeded:!!saved.seeded};
 }
 return {version:STARTER_KEY_VERSION,stacks:starterStacks(),seeded:false};
}
export function seedCubes(state,inventory){
 if(state.seeded)return false;
 const original=inventory.items.slice();
 try{for(let i=0;i<10;i++)inventory.add(cubeStock100(),"鉄鋼角材 100 × 100 × 100 mm");state.seeded=true;return true;}
 catch(e){inventory.items.splice(0,inventory.items.length,...original);throw e;}
}
export function stockSave(state,inventory){return {version:STARTER_KEY_VERSION,seeded:state.seeded,stacks:state.stacks,items:inventory.items};}
