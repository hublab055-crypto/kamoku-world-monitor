// Deltas in the unscaled head frame. Only landmarks that can move laterally
// expose X; the paired side is reflected by the deformation pass.
// Keep the original UE-FACE/1 names, units and bounds first. New offsets
// default to zero so a sparse 22-point preset keeps the original sculpt.
const limits=new Map();
function register(bounds,...keys){
 const range=Object.freeze(bounds);
 for(const key of keys)limits.set(key,range);
}
register([2,1.8,0],"eyeInner","eyeUpperIn","eyeUpper","eyeUpperOut","eyeOuter","eyeLowerOut","eyeLower","eyeLowerIn");
register([0,2,2],"lipCenterTop","lipBottom","lipSeam");
register([3,2,2],"lipBow","lipUpperSide","lipCorner","lipLowerSide");
register([0,2,3],"noseRoot","noseBridge","noseTip","noseBase");
register([2,2,3],"noseWing","nostrilInner","nostrilOuter");

register([1.5,1.5,0],"eyeUpperA","eyeUpperB","eyeUpperC","eyeUpperD","eyeLowerA","eyeLowerB","eyeLowerC","eyeLowerD");
register([2,2,2],"lipTopIn","lipTopOut","lipEdge","lipLowerIn","lipLowerOut","lipSeamSide");
register([0,2,2],"noseUpper","noseLower");
register([2,2,2],"noseSide","noseAlar","nostrilTop");
register([5,5,5],"contourForehead","contourTemple","contourZygoma","contourMid","contourJaw",
 "contourAngle","contourLower","contourChinSide","contourChinCurve");
register([0,5,5],"contourChin");
register([4,4,4],"cheekHigh","cheekOuter","cheekInner","cheekApple","cheekSide","cheekHollow","cheekLower","cheekMouth");
register([2,2.5,0],"browInner","browUpperIn","browUpper","browArch","browTail","browLowerOut","browLower","browLowerIn","browLowerStart");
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
