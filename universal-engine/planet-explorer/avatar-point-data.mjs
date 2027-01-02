// Deltas in the unscaled head frame. Only landmarks that can move laterally
// expose X; the paired side is reflected by the deformation pass.
const groups={
 eye:["eyeInner","eyeUpperIn","eyeUpper","eyeUpperOut","eyeOuter","eyeLowerOut","eyeLower","eyeLowerIn"],
 lip:["lipCenterTop","lipBow","lipUpperSide","lipCorner","lipLowerSide","lipBottom","lipSeam"],
 nose:["noseRoot","noseBridge","noseTip","noseWing","nostrilInner","nostrilOuter","noseBase"]
};
const middle=new Set(["lipCenterTop","lipBottom","lipSeam","noseRoot","noseBridge","noseTip","noseBase"]);
const bounds={eye:[2,1.8,0],lip:[3,2,2],nose:[2,2,3]};
const limits=new Map();
for(const [group,names] of Object.entries(groups)){
 const [x,y,z]=bounds[group];
 for(const key of names)limits.set(key,Object.freeze([middle.has(key)?0:x,y,z]));
}
export function pointLimits(key){return limits.get(key);}
export function normalizeFacePoints(input,strict=false){
 const out={};
 const valid=input&&typeof input==="object"&&!Array.isArray(input);
 if(strict&&(!valid||Object.keys(input).some(k=>!limits.has(k))))throw Error("輪郭点の名前または形式が違います");
 if(!valid)return out;
 for(const [key,max] of limits){
  if(!Object.hasOwn(input,key))continue;
  const v=input[key];
  if(!Array.isArray(v)||v.length!==3||!max.every((_,i)=>Number.isFinite(v[i]))){
   if(strict)throw Error(key+" の座標を確認してください");
   continue;
  }
  const delta=max.map((bound,i)=>{
   if(strict&&Math.abs(v[i])>bound)throw Error(key+" の調整範囲を超えています");
   return Math.round(10*Math.max(-bound,Math.min(bound,v[i])))/10||0;
  });
  if(delta.some(Boolean))out[key]=delta;
 }
 return out;
}
