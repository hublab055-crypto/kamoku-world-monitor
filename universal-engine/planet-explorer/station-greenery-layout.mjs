// Shared, deterministic planting plan in the same metre chart as the station's walking floor.
const trees=["broadleaf","flowering","maple-red","birch","apple","pear","moonwillow","violetwood","bluefan","lantern-tree","amberfruit","spiral-palm","cloudcedar","maple-orange","oak-yellow"];
const flowers=["bluebell","sunbloom","crystalflower","agave","moss","shrub"];
const pots=["giant-fern","agave","bluebell","crystalflower","cactus","shrub","sunbloom","shelf-fungus"];
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
const plant=(type,x,z,scale,rotation=0)=>({type,x,z,scale,rotation});
function bed(id,kind,x,z,rx,rz,seed){
 const height=kind==="pot"?.48:kind==="park"?.42:.58;
 const plants=kind==="pot"?[plant(pick(pots,seed),x,z,.42,seed*.7)]:kind==="street"?[
  plant(pick(trees,seed),x,z,.52,seed*.6),
  ...[-1,1].map(s=>plant(pick(flowers,seed+s),x,z+s*1.35,.48,seed+s))
 ]:kind==="plaza"?[
  ...[-6,0,6].map((d,i)=>plant(pick(trees,seed+i),x,z+d,.72,i+seed)),
  ...[-3.1,3.1].flatMap((d,i)=>[-1,1].map(s=>plant(pick(flowers,seed+i+s),x+s*1.55,z+d,.78,i+s)))
 ]:[
  ...[-1,1].map((s,i)=>plant(pick(trees,seed+i*3),x+s*3.8,z,.78,seed+i)),
  ...[-1,0,1].flatMap((n,i)=>[-1,1].map(s=>plant(pick(flowers,seed+i+s),x+n*3.2,z+s*2.45,.8,seed+i+s))),
  plant("giant-fern",x,z,.8,seed)
 ];
 return {id,kind,x,z,rx,rz,height,plants};
}
export function cityGreeneryLayout(buildings,bands){
 const out=[];
 for(const s of [-1,1]){
  out.push(bed("plaza-"+s,"plaza",s*10,-294,3,8,5+s*2));
  out.push(bed("garden-"+s,"park",s*34,-294,8,6,9+s*3));
 }
 for(const [i,b] of buildings.entries()){
  // Door centerlines and the stair/ramp bands remain unplanted.
  for(const dz of [-10,10]){
   const x=b.side*10.7,z=b.z+dz;
   if(!bands.some(a=>z+2.4>=a.end&&z-2.4<=a.start))out.push(bed(b.id+"-street-"+dz,"street",x,z,1.7,2.4,i*2+dz));
   out.push(bed(b.id+"-pot-"+dz,"pot",b.side*22.5,b.z+dz,.72,.72,i+dz));
  }
 }
 return out;
}
export function ringGreeneryLayout(id,buildings,{entry,length,stopDistance}){
 const out=[],start=id===0?570:30;
 const overlap=(x,z,rx,rz)=>buildings.some(b=>Math.abs(x-b.x)<rx+b.rx+2&&Math.abs(z-b.z)<rz+b.rz+2);
 const nearStop=d=>Math.abs(((d-15+stopDistance/2)%stopDistance+stopDistance)%stopDistance-stopDistance/2)<12;
 for(let d=42,i=0;d<length-25;d+=84,i++){
  if(d<start||nearStop(d))continue;
  for(const s of [-1,1])out.push(bed("ring-"+id+"-street-"+i+"-"+s,"street",s*11.5,entry-d,1.8,2.4,i+s+id*5));
 }
 for(let d=84,i=0;d<length-25;d+=168,i++){
  if(d<start||nearStop(d))continue;
  for(const s of [-1,1]){
   const x=s*33,z=entry-d;
   if(!overlap(x,z,7,4.4))out.push(bed("ring-"+id+"-park-"+i+"-"+s,"park",x,z,7,4.4,i*3+s+id*7));
  }
 }
 return out;
}
