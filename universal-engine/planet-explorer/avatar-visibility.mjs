import {avatarModelProfile,avatarModelScale,avatarStyleTheme} from "./avatar-model-profiles.mjs?v=20261229-avatar-diversity";

export const AVATAR_LOD=Object.freeze({near:15,enter:35,exit:45,prefetch:75});
export const avatarUsesV10=fit=>Boolean(fit?.model&&fit.model!=="classic");
// Near actors never lose detail to the crowd budget. A retention bonus and
// separate enter/exit distances prevent frame-to-frame ranking churn.
export function selectAvatarDetailIds(actors,previous=new Set(),budget=8){
 const near=actors.filter(a=>a.distance<=AVATAR_LOD.near);
 const candidates=actors.filter(a=>a.distance>AVATAR_LOD.near&&a.distance<=(previous.has(a.id)?AVATAR_LOD.exit:AVATAR_LOD.enter))
  .sort((a,b)=>(a.distance-(previous.has(a.id)?7:0))-(b.distance-(previous.has(b.id)?7:0))||String(a.id).localeCompare(String(b.id)));
 return new Set([...near,...candidates.slice(0,Math.max(0,budget-near.length))].map(a=>a.id));
}
export function avatarProxyLook(fit,color=[.22,.33,.46],skin=[.85,.72,.58]){
 const profile=avatarModelProfile(fit?.model);
 const theme=avatarStyleTheme(fit?.model);
 return {scale:avatarModelScale(fit?.model),color:theme?.fabric||color,
  skin:profile?profile.skin.map((v,i)=>Math.min(1,v*[.85,.72,.62][i])):skin,
  hair:profile?.hair||[.13,.085,.055],
  width:(profile?.appearance.torsoWidth||100)/100};
}
