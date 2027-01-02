import {inView} from "./aerial-scene.mjs";

// Keep puffs of one cloud together. Test their world-space box once per
// eye or shadow view. Most adjacent visible cells can share an indexed draw.
// Draw far buckets first, so high views see cirrus over the lower banks.
export function cloudRanges(cells,matrix,scratch,shadow=false){
 const {buckets,ranges}=scratch;
 ranges.length=0;
 for(const bucket of buckets)bucket.length=0;
 for(const c of cells){
  if(!inView(matrix,c))continue;
  const depth=matrix[15]+.5*(matrix[3]*(c.x0+c.x1)+matrix[7]*(c.y0+c.y1)+matrix[11]*(c.z0+c.z1));
  // In a steep overhead view multiple decks can be in the same far
  // bucket. Draw low clouds first so ice filaments remain in front.
  const group=shadow?0:matrix[7]<-.78?2-c.level:
   depth>8500?3:depth>3700?2:depth>1350?1:0;
  const list=buckets[group],i=list.length;
  if(i&&list[i-2]+list[i-1]===c.offset)list[i-1]+=c.count;
  else list.push(c.offset,c.count);
 }
 for(let i=buckets.length-1;i>=0;i--)ranges.push(...buckets[i]);
 return ranges;
}
export function cloudScratch(){
 return {buckets:[[],[],[],[]],ranges:[]};
}
