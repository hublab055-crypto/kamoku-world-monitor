// Display-only catalog for Universal Engine's fictional portable game equipment.
// These profiles change the game asset appearance only; gameplay data stays in SecurityArmory.
export const GEAR_DESIGNS=Object.freeze({
 pistol:Object.freeze([{id:'ward',name:'UE-P07 ION'}]),
 blade:Object.freeze([{id:'flux',name:'UE-B08 FLUX'}]),
 smg:Object.freeze([{id:'sentinel',name:'UE-C02 SENTINEL'},{id:'ward',name:'UE-P01 WARD'},{id:'bastion',name:'UE-H03 BASTION'}]),
 aa:Object.freeze([{id:'aegis',name:'UE-A05 AEGIS / AIR'}]),
 at:Object.freeze([{id:'aegis',name:'UE-A05 AEGIS / GROUND'}]),
 sniper:Object.freeze([{id:'watcher',name:'UE-L04 WATCHER'}]),
 drone:Object.freeze([{id:'scout',name:'UE-D06 SCOUT'}])
});
export const GEAR_FINISHES=Object.freeze({
 graphite:{name:'グラファイト',color:[.23,.28,.33]},
 ceramic:{name:'セラミック白',color:[.76,.80,.81]},
 desert:{name:'サンド',color:[.60,.52,.36]},
 navy:{name:'ネイビー',color:[.20,.35,.50]}
});
export const GEAR_ACCENTS=Object.freeze({
 amber:{name:'アンバー',color:[.95,.70,.18]},
 cyan:{name:'シアン',color:[.24,.90,.96]},
 green:{name:'グリーン',color:[.36,.88,.55]},
 violet:{name:'バイオレット',color:[.73,.53,.95]}
});
export const GEAR_OWNERS=Object.freeze(['player','security','security-2','security-3','security-4']);
export const gearDesignName=key=>GEAR_DESIGNS[key]?.[0]?.name||'';
export function validAppearance(key,value){
 return !!value&&Object.hasOwn(GEAR_DESIGNS,key)&&GEAR_DESIGNS[key].some(d=>d.id===value.design)&&Object.hasOwn(GEAR_FINISHES,value.finish)&&Object.hasOwn(GEAR_ACCENTS,value.accent);
}
export function gearAppearance(key,value){
 if(!Object.hasOwn(GEAR_DESIGNS,key))return null;
 const defaults={design:GEAR_DESIGNS[key][0].id,finish:'graphite',accent:key==='at'?'amber':key==='aa'?'green':key==='sniper'?'violet':'cyan'};
 return validAppearance(key,value)?{design:value.design,finish:value.finish,accent:value.accent}:defaults;
}
export function normalizeGearAppearances(saved){
 const result={};
 for(const owner of GEAR_OWNERS){
  result[owner]={};
  for(const key of Object.keys(GEAR_DESIGNS)){
   const v=saved?.[owner]?.[key];if(validAppearance(key,v))result[owner][key]=gearAppearance(key,v);
  }
 }
 return result;
}
export function appearanceLabel(key,profile){
 const style=gearAppearance(key,profile);
 return style&&GEAR_DESIGNS[key].find(d=>d.id===style.design).name||'';
}
export function appearanceColors(key,profile){
 const style=gearAppearance(key,profile);
 return style?{design:style.design,body:GEAR_FINISHES[style.finish].color,accent:GEAR_ACCENTS[style.accent].color}:null;
}
