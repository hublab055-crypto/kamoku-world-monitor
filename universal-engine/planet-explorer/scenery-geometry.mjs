/**
 * Terrain-following low-poly scenery geometry, split below the uint16 mesh limit.
 * Vertices are batched by scene type; no individual WebGL draw per grass blade.
 */
import {plantSpec,plantLod} from "./plant-catalog.mjs?v=ecology1";
import {appendPlant} from "./plant-geometry.mjs?v=flora2";
const fresh=()=>({positions:[],normals:[],colors:[],indices:[]});
function tri(b,a,c,d,color){
  const u=c.map((n,i)=>n-a[i]),v=d.map((n,i)=>n-a[i]);
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...cross)||1,n=cross.map(a=>a/length),k=b.positions.length/3;
  b.positions.push(...a,...c,...d);
  b.normals.push(...n,...n,...n);
  b.colors.push(...color,...color,...color);
  b.indices.push(k,k+1,k+2);
}
function quad(b,a,c,d,e,col){tri(b,a,c,d,col);tri(b,a,d,e,col)}
function box(b,x,y,z,wx,h,wz,col){
  const v=[[x-wx,y,z-wz],[x+wx,y,z-wz],[x+wx,y+h,z-wz],[x-wx,y+h,z-wz],
    [x-wx,y,z+wz],[x+wx,y,z+wz],[x+wx,y+h,z+wz],[x-wx,y+h,z+wz]];
  for(const [i,j,k,l] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[1,5,6,2],[4,0,3,7]])quad(b,v[i],v[j],v[k],v[l],col);
}
function cone(b,x,y,z,height,radius,col,sides=6){
  for(let i=0;i<sides;i++){
    const a=i*2*Math.PI/sides,c=(i+1)*2*Math.PI/sides;
    tri(b,[x+radius*Math.cos(a),y,z+radius*Math.sin(a)],
      [x+radius*Math.cos(c),y,z+radius*Math.sin(c)],[x,y+height,z],col);
  }
}
// Irregular facets, with rust-coloured seams for iron and terracotta
// bedding for clay. A single prototype per material is shared by all sites.
const layers={
  "iron-deposit":[[0,1,[.27,.30,.33]],[.51,.95,[.65,.30,.14]],
    [.70,.92,[.34,.36,.39]],[1.14,.68,[.78,.42,.19]],[1.26,.63,[.47,.49,.50]]],
  "clay-bed":[[0,1,[.56,.28,.17]],[.21,.98,[.89,.64,.40]],
    [.30,.95,[.68,.35,.21]],[.51,.89,[.77,.46,.29]]],
  boulder:[[0,1,[.44,.43,.40]],[.72,.9,[.55,.54,.50]],[1.10,.52,[.61,.60,.55]]],
  pebble:[[0,.44,[.56,.53,.48]],[.34,.29,[.70,.68,.62]]]
};
function outcrop(b,t){
  const x=t.localX,z=t.localZ,k=t.scale,l=layers[t.type];
  const outline=[[1.15,0],[.67,.76],[-.35,.93],[-1.16,.37],[-.93,-.59],[.38,-.89]];
  const c=Math.cos(t.rotation||0),s=Math.sin(t.rotation||0);
  const at=(u,y,v)=>[x+(u*c+v*s)*k,t.elevationM+(y-.09)*k,z+(-u*s+v*c)*k];
  let prev;
  for(const [h,r,color] of l){
    const ring=outline.map(([u,v])=>at(u*r-h*.1,h*(1+.15*u-.09*v),v*r));
    if(prev)for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      quad(b,prev[i],ring[i],ring[j],prev[j],color);
    }
    prev=ring;
  }
  const [h,,top]=l.at(-1),center=at(-h*.1,h*1.12,0);
  for(let i=0;i<prev.length;i++)tri(b,prev[(i+1)%prev.length],prev[i],center,top);
}
function tree(b,t){
  const x=t.localX,z=t.localZ,y=t.elevationM-.35,k=t.scale;
  if(Object.hasOwn(layers,t.type)){outcrop(b,t);return;}
  if(t.type==="rubble"){
    for(let i=0;i<4;i++)box(b,x+Math.cos(i*1.57)*.63*k,t.elevationM-.1*k,z+Math.sin(i*1.57)*.62*k,.38*k,.43*k,.35*k,[.55,.54,.50]);
    return;
  }
  if(t.type==="fallen-log"){
    box(b,x,y+.20*k,z,.40*k,.68*k,2.7*k,[.42,.28,.17]);
    for(const zz of [-2.1,1.8])box(b,x,y+.16*k,z+zz*k,.55*k,.18*k,.16*k,[.60,.40,.23]);
    return;
  }
  const scale=k*(t.growth||1);
  if(appendPlant(tri,b,t.type,{lod:t.lod||"near",stage:t.fruitStage||"ripe",x,
    y:t.elevationM-rootDepth(t.type)*scale,z,scale,rotation:t.rotation||0}))return;
  if(t.type==="shrub"){
    cone(b,x,y+.04*k,z,1.18*k,.88*k,[.20,.42,.18],7);
    cone(b,x+.31*k,y+.15*k,z+.14*k,.85*k,.65*k,[.37,.60,.25],7);
    return;
  }
  box(b,x,y,z,.18*k,3.1*k,.18*k,[.38,.27,.16]);
  if(t.type==="pine"){
    cone(b,x,y+1.10*k,z,4.15*k,1.45*k,[.14,.32,.19]);
    cone(b,x,y+3.03*k,z,3.15*k,1.13*k,[.18,.42,.24]);
  }else if(t.type==="flowering"){
    cone(b,x,y+1.55*k,z,3.65*k,1.58*k,[.33,.55,.29],8);
    cone(b,x,y+3.01*k,z,2.52*k,1.26*k,[.80,.49,.58],8);
  }else if(t.type==="large-oak"){
    box(b,x,y,z,.43*k,5.4*k,.43*k,[.42,.27,.16]);
    cone(b,x,y+2.1*k,z,5.4*k,2.85*k,[.23,.46,.20],10);
    cone(b,x,y+4.0*k,z,4.6*k,2.45*k,[.32,.55,.22],10);
  }else if(t.type==="maple-red"||t.type==="maple-orange"||t.type==="oak-yellow"){
    const col=t.type==="maple-red"?[.77,.16,.12]:t.type==="maple-orange"?[.91,.43,.12]:[.76,.64,.22];
    cone(b,x,y+1.55*k,z,3.32*k,1.77*k,col,9);
    cone(b,x,y+2.9*k,z,2.53*k,1.50*k,col.map(v=>Math.min(1,v*1.09)),9);
  }else if(t.type==="birch"){
    box(b,x,y,z,.20*k,3.9*k,.20*k,[.86,.87,.80]);
    cone(b,x,y+1.90*k,z,3.65*k,1.56*k,[.49,.61,.25],8);
  }else{
    cone(b,x,y+1.65*k,z,3.42*k,1.74*k,[.25,.49,.22],8);
    cone(b,x,y+2.95*k,z,2.78*k,1.45*k,[.31,.61,.27],8);
  }
}
function meadow(b,g){
  const {x,z,y,scale,rotation}=g,c=Math.cos(rotation),s=Math.sin(rotation),w=scale*.26;
  const col=g.tint>.77?[.63,.59,.27]:g.tint<.16?[.22,.40,.18]:[.31,.58,.25];
  tri(b,[x-c*w,y,z-s*w],[x+c*w,y,z+s*w],[x,y+scale*.90,z],col);
  tri(b,[x+s*w,y,z-c*w],[x-s*w,y,z+c*w],[x,y+scale*.72,z],[.24,.45,.18]);
}
function pitched(b,x,z,y,w,d,rise,col){
  const x0=x-w-.28,x1=x+w+.28,z0=z-d-.28,z1=z+d+.28;
  quad(b,[x0,y,z0],[x,y+rise,z0],[x,y+rise,z1],[x0,y,z1],col);
  quad(b,[x,y+rise,z0],[x1,y,z0],[x1,y,z1],[x,y+rise,z1],col);
  tri(b,[x0,y,z0],[x1,y,z0],[x,y+rise,z0],[.37,.28,.20]);
  tri(b,[x1,y,z1],[x0,y,z1],[x,y+rise,z1],[.37,.28,.20]);
}
function building(b,t){
  const x=t.localX,z=t.localZ,y=t.elevationM-1.25,kind=t.type;
  const timber=[.47,.34,.22],dark=[.27,.20,.14],roof=[.30,.27,.26],stone=[.48,.48,.45];
  if(kind==="watchtower"){
    for(const xx of [-2.4,2.4])for(const zz of [-2.4,2.4])box(b,x+xx,y,z+zz,.23,10,.23,timber);
    box(b,x,y+7.9,z,3.05,.44,3.05,dark);
    for(const xx of [-2.9,2.9])box(b,x+xx,y+8.5,z,.13,1.1,3.05,timber);
    for(const zz of [-2.9,2.9])box(b,x,y+8.5,z+zz,3.05,1.1,.13,timber);
    pitched(b,x,z,y+11.1,3.1,3.1,1.85,roof);
    box(b,x-2.55,y+.4,z+2.7,.13,7.1,.13,dark);
    return;
  }
  if(kind==="well"){
    box(b,x,y,z,1.65,1.45,1.65,stone);
    box(b,x,y+1.45,z,1.02,.08,1.02,[.13,.21,.22]);
    for(const xx of [-1.48,1.48])box(b,x+xx,y+.6,z,.14,3.4,.14,timber);
    pitched(b,x,z,y+4.0,1.8,1.6,.85,roof);
    return;
  }
  if(kind==="market"){
    for(const xx of [-3.4,3.4])for(const zz of [-2.5,2.5])
      box(b,x+xx,y,z+zz,.14,3.7,.14,dark);
    pitched(b,x,z,y+3.65,3.65,2.75,1.05,[.66,.42,.24]);
    box(b,x,y+.3,z,3.0,1.05,1.35,timber);
    box(b,x,y+1.30,z+1.3,3.1,.17,.2,[.79,.65,.41]);
    return;
  }
  const large=["lodge","barn","stable","workshop"].includes(kind);
  const hw=large?6.6:4.15,hd=large?5.15:3.62,h=large?4.9:3.7;
  box(b,x,y-1.2,z,hw+.65,1.8,hd+.65,stone);
  box(b,x,y,z,hw,h,hd,kind==="barn"?[.45,.29,.19]:timber);
  for(const xx of [-hw+.24,hw-.24]){
    box(b,x+xx,y,z+hd+.11,.15,h,.13,dark);
  }
  box(b,x,y+h-.24,z+hd+.12,hw,.18,.13,dark);
  box(b,x,y+.04,z+hd+.16,.83,2.72,.14,[.24,.18,.12]);
  for(const xx of [-hw*.67,hw*.67]){
    box(b,x+xx,y+2.07,z+hd+.20,.72,.94,.12,[.84,.67,.39]);
    box(b,x+xx,y+2.07,z+hd+.31,.05,.94,.05,dark);
  }
  pitched(b,x,z,y+h+.08,hw,hd,large?2.45:1.97,roof);
  if(kind==="lodge"||kind==="cabin"){
    box(b,x+hw*.68,y+h-1.05,z-hd*.5,.55,3.35,.58,stone);
    box(b,x,y+.05,z+hd+.85,hw*.75,.20,1.13,timber);
  }
  if(["barn","stable","workshop"].includes(kind)){
    for(let j=0;j<4;j++)box(b,x-hw+1.0+j*3.3,y+.1,z+hd+1.8,.14,2.9,.14,dark);
    box(b,x,y+2.9,z+hd+1.8,hw+.1,.16,.16,timber);
  }
}
export function meshBatch(items,append,maxVertices=50000){
  let b=fresh(),meshes=[];
  for(const item of items){
    if(b.positions.length/3>maxVertices){
      if(b.indices.length)meshes.push(b);
      b=fresh();
    }
    append(b,item);
    if(b.positions.length/3>=65535)throw new RangeError("Scenery mesh exceeds 16-bit vertex index limit.");
  }
  if(b.indices.length)meshes.push(b);
  return meshes;
}
export function buildSceneryMeshes(plan){
  return {
    woods:meshBatch(plan.trees,tree),
    meadow:meshBatch(plan.grass,meadow),
    settlement:meshBatch(plan.buildings,building)
  };
}

/**
 * One GPU prototype per species; all repeated objects are 6-float per-instance
 * (x,y,z,scale,cos(yaw),sin(yaw)) transforms rather than repeated vertices.
 * On dense scenes, this avoids millions of baked mesh vertices on iPhone.
 */
// Keep small herbs above the ground and tree trunks embedded in sloping soil.
const rootDepth=type=>Math.min(.35,(plantSpec(type)?.height||1)*.06);
export function sceneryPrototype(kind){
  const b=fresh();
  const [type,lod="near",stage="ripe"]=kind.split("|");
  if(plantSpec(type)){appendPlant(tri,b,type,{lod,stage,y:-rootDepth(type)});return b;}
  if(kind.startsWith("grass-")){
    const tint=kind==="grass-gold"?.9:kind==="grass-deep"?.1:.5;
    meadow(b,{x:0,z:0,y:0,scale:1,rotation:0,tint});
  }else{
    if(!Object.hasOwn(layers,kind)&&kind!=="rubble"&&kind!=="fallen-log")
      throw new RangeError("Unknown scenery prototype: "+kind);
    tree(b,{localX:0,localZ:0,elevationM:0,scale:1,type:kind});
  }
  return b;
}
export function buildSceneryInstances(plan,{quality=0,trackView=false}={}){
  const woods=new Map(),meadow=new Map();
  const add=(map,kind,item)=>{
    if(!map.has(kind))map.set(kind,[]);
    const bucket=map.get(kind),rotation=item.rotation||0;
    bucket.push(item.localX??item.x,item.elevationM??item.y,item.localZ??item.z,
      item.scale*(item.growth||1),Math.cos(rotation),Math.sin(rotation));
  };
  for(const item of plan.trees){
    const species=plantSpec(item.type);
    // Moving ground views sort by species and fruit state only. Distance
    // will be measured from the eye after camera placement, not the patch.
    const lod=trackView?"far":plantLod(Math.hypot(item.localX??item.x,item.localZ??item.z),quality);
    const kind=species?item.type+"|"+lod+"|"+(species.fruit&&(trackView||lod!=="far")?(item.fruitStage||"ripe"):"rest"):item.type;
    add(woods,kind,item);
  }
  for(const item of plan.grass){
    const kind=item.tint>.77?"grass-gold":item.tint<.16?"grass-deep":"grass-green";
    add(meadow,kind,item);
  }
  const compact=map=>[...map].map(([kind,values])=>({kind,transforms:new Float32Array(values),
    count:values.length/6}));
  return {woods:compact(woods),meadow:compact(meadow),quality};
}

// CPU-side prototypes survive patch snaps. The renderer owns and releases
// the per-patch VAOs in its normal tree disposal loop.
const plantCache=new Map();
const levels=["far","mid","near"];
function plantGeometry(kind){
 if(!plantCache.has(kind)){
  const raw=sceneryPrototype(kind);
  plantCache.set(kind,{
   positions:new Float32Array(raw.positions),colors:new Float32Array(raw.colors),
   normals:new Float32Array(raw.normals),indices:new Uint16Array(raw.indices)
  });
 }
 return plantCache.get(kind);
}

// Reuse the original spatial ordering when an instance changes resolution.
// Only the affected species and levels need a new transform stream. Each
// stream has max capacity for its species and retains the original GPU mesh.
function redistribute(group,lod,owner){
 const {source,tiers,sectors,type,stage,batches}=group;
 let batch=batches[lod],count=0;
 const ranges=sectors?[]:null;
 for(const sector of sectors||group.whole){
  const offset=count,end=sector.offset+sector.count;
  for(let i=sector.offset;i<end;i++){
   if(tiers[i]!==lod)continue;
   batch??=batches[lod]={data:new Float32Array(source.length)};
   for(let j=0;j<6;j++)batch.data[count*6+j]=source[i*6+j];
   count++;
  }
  if(ranges&&count>offset)ranges.push({...sector,offset,count:count-offset});
 }
 if(!batch)return;
 if(!batch.mesh){
  const kind=type+"|"+levels[lod]+"|"+(lod===0?"rest":stage);
  const mesh=owner.makeMesh(plantGeometry(kind),batch.data,false);
  mesh.plantWind=true;
  mesh.instanceCount=count;
  batch.mesh=mesh;
  owner.meshes.push(mesh);
 }else{
  batch.mesh.instanceCount=count;
  if(count)batch.mesh.updateTransforms(batch.data.subarray(0,count*6));
 }
 if(ranges){
  batch.mesh.sectors=ranges;
  batch.mesh.visible??=[];
 }
}

export class GroundPlants{
 constructor({woods,quality=0},makeMesh,partition){
  this.makeMesh=makeMesh;
  this.meshes=[];
  this.groups=[];
  const near=quality>=2?13:quality===1?19:26;
  const mid=quality>=2?64:quality===1?90:120;
  for(const {kind,transforms,count} of woods){
   const [type,,stage]=kind.split("|"),spec=plantSpec(type);
   if(!spec){
    this.meshes.push(makeMesh(sceneryPrototype(kind),transforms,true));
    continue;
   }
   // Bounds enclose every tier, exposed roots and swaying branch tips.
   const h=spec.height,w=spec.width*1.9;
   const bins=partition&&count>=256?partition(transforms,{positions:[w,-.6,0,0,h*1.3,0]}):null;
   const size=Math.max(.44,Math.min(1.12,Math.sqrt(h/5)));
   this.groups.push({type,stage,h,near2:(near*size)**2,mid2:(mid*size)**2,
    source:bins?.ordered||transforms,sectors:bins?.sectors,whole:[{offset:0,count}],
    tiers:new Uint8Array(count),batches:[]});
  }
 }
 update(eye){
  const [x,y,z]=eye;
  if(this.eye&&(this.eye[0]-x)**2+(this.eye[1]-y)**2+(this.eye[2]-z)**2<2.25)return;
  for(const group of this.groups){
   const {source,tiers,h,near2,mid2}=group;
   let changed=this.eye?0:7;
   for(let i=0;i<tiers.length;i++){
    const k=6*i,dx=x-source[k],dz=z-source[k+2],dy=y-source[k+1];
    // Measure altitude to the stem interval. A crown at eye level qualifies
    // for leaf detail even when the trunk is rooted below a cliff.
    const up=Math.max(0,-dy,dy-h*source[k+3]),d=dx*dx+dz*dz+up*up;
    const prev=tiers[i];
    // ~8% hysteresis on withdrawal avoids churning buffers at the boundary.
    const tier=d<near2*(prev===2?1.17:1)?2:d<mid2*(prev>=1?1.17:1)?1:0;
    if(tier===prev)continue;
    tiers[i]=tier;
    changed|=(1<<tier)|(1<<prev);
   }
   for(let level=2;level>=0;level--)if(changed&(1<<level))redistribute(group,level,this);
  }
  this.eye=[x,y,z];
 }
}
