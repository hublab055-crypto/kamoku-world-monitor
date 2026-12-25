import {ARMORY_SHELVES,ARMORY_SLOTS,armoryNear} from './ship-armory-layout.mjs?v=20261224-access';
// Project the existing fictional display props. These are scene hit regions,
// not physical equipment or performance dimensions.
export function armoryDisplayHits(project,person,upperY){
 if(!armoryNear(person)||typeof project!=='function'||!Number.isFinite(upperY))return [];
 const z=ARMORY_SHELVES[0].z-.13,hits=[];
 for(const {key,x} of ARMORY_SLOTS)for(const y of [1.22,1.99]){
  const p=project([x,upperY+y,z]);if(!p?.onScreen||!Number.isFinite(p.u)||!Number.isFinite(p.v))continue;
  const corners=[[-.43,-.15],[-.43,.15],[.43,-.15],[.43,.15]].map(([dx,dy])=>project([x+dx,upperY+y+dy,z])).filter(v=>Number.isFinite(v?.u)&&Number.isFinite(v?.v));
  if(!corners.length)continue;
  const us=corners.map(v=>v.u),vs=corners.map(v=>v.v);
  hits.push({key,u:p.u,v:p.v,depth:p.depth,minU:Math.min(p.u,...us),maxU:Math.max(p.u,...us),minV:Math.min(p.v,...vs),maxV:Math.max(p.v,...vs)});
 }
 return hits;
}
export function pickArmoryDisplay(hits,rect,x,y){
 if(!(rect?.width>0&&rect?.height>0)||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(rect.left)||!Number.isFinite(rect.top))return null;
 const px=x-rect.left,py=y-rect.top;if(px<0||py<0||px>rect.width||py>rect.height)return null;
 const padding=8,keys=new Set(ARMORY_SLOTS.map(s=>s.key));
 let best=null;
 for(const p of hits||[]){
  if(!keys.has(p?.key)||![p.u,p.v,p.minU,p.maxU,p.minV,p.maxV].every(Number.isFinite))continue;
  if(px<p.minU*rect.width-padding||px>p.maxU*rect.width+padding||py<p.minV*rect.height-padding||py>p.maxV*rect.height+padding)continue;
  const score=Math.hypot(px-p.u*rect.width,py-p.v*rect.height);
  if(!best||score<best.score||(score===best.score&&p.depth<best.depth))best={key:p.key,score,depth:p.depth};
 }
 return best?.key??null;
}
