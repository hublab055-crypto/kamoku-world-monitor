import {fetchAvatarV10} from "./avatar-v10.mjs?v=20261229-avatar-diversity";
import {avatarBaseModel} from "./avatar-model-profiles.mjs?v=20261229-avatar-diversity";
import {SkinnedFrontierAsset} from "./frontier-skinned-renderer.mjs?v=20261229-avatar-diversity";

export class AvatarV10Assets {
 constructor(gl) {
  this.gl=gl;
  this.models=new Map();
  this.retryAfter=new Map();
  this.disposed=false;
  this.prefetchQueue=new Map();
  this.prefetchActive=0;
 }

 load(model) {
  model=avatarBaseModel(model);
  if(model==="classic"||this.disposed)return Promise.resolve(null);
  this.prefetchQueue.delete(model);
  if(this.models.has(model))return this.models.get(model).pending;
  const record={asset:null,pending:null};
  this.models.set(model,record);
  record.pending=fetchAvatarV10(model).then(buffer=>{
   if(this.disposed)return null;
   record.asset=new SkinnedFrontierAsset(this.gl,buffer,{model});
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

 prefetch(model,{priority=0}={}) {
  model=avatarBaseModel(model);
  if(!model||model==="classic"||this.disposed||this.models.has(model)||Date.now()<(this.retryAfter.get(model)||0))return;
  this.prefetchQueue.set(model,Math.max(priority,this.prefetchQueue.get(model)??-Infinity));
  this.pumpPrefetch();
 }

 pumpPrefetch() {
  while(!this.disposed&&this.prefetchActive<2&&this.prefetchQueue.size){
   const [model]=[...this.prefetchQueue].sort((a,b)=>b[1]-a[1])[0];
   this.prefetchQueue.delete(model);
   if(this.models.has(model)||Date.now()<(this.retryAfter.get(model)||0))continue;
   this.prefetchActive++;
   this.load(model).catch(error=>console.warn("Avatar V10:",error)).finally(()=>{
    this.prefetchActive--;this.pumpPrefetch();
   });
  }
 }

 destroy() {
  this.disposed=true;
  for(const {asset} of this.models.values())asset?.destroy();
  this.models.clear();this.retryAfter.clear();this.prefetchQueue.clear();
 }
}


