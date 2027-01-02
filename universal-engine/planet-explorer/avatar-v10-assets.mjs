import {fetchAvatarV10} from "./avatar-v10.mjs?v=trio23-rin24-rin41c-points3";
import {avatarBaseModel} from "./avatar-model-profiles.mjs?v=trio23-rin24-rin41c";
import {SkinnedFrontierAsset} from "./frontier-skinned-renderer.mjs?v=m01-water7-trio23-rin24-rin41c-points3";

export class AvatarV10Assets {
 constructor(gl,{pointCapture=false}={}) {
  this.pointCapture=pointCapture;
  this.gl=gl;
  this.models=new Map();
  this.retryAfter=new Map();
  this.disposed=false;
 }

 load(model) {
  model=avatarBaseModel(model);
  if(model==="classic"||this.disposed)return Promise.resolve(null);
  if(this.models.has(model))return this.models.get(model).pending;
  const record={asset:null,pending:null};
  this.models.set(model,record);
  record.pending=fetchAvatarV10(model).then(buffer=>{
   if(this.disposed)return null;
   record.asset=new SkinnedFrontierAsset(this.gl,buffer,{model,pointCapture:this.pointCapture});
   return record.asset;
  }).catch(error=>{
   // Avoid permanent disappearance after a failed/partial download.
   if(this.models.get(model)===record)this.models.delete(model);
   this.retryAfter.set(model,Date.now()+10000);
   throw error;
  });
  return record.pending;
 }

 get(model) {
  return this.models.get(avatarBaseModel(model))?.asset||null;
 }

 prefetch(model) {
  model=avatarBaseModel(model);
  if(!this.models.has(model)&&Date.now()>=(this.retryAfter.get(model)||0))
   this.load(model).catch(error=>console.warn("Avatar V10:",error));
 }

 destroy() {
  this.disposed=true;
  for(const {asset} of this.models.values())asset?.destroy();
  this.models.clear();this.retryAfter.clear();
 }
}


