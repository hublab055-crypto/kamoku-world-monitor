import test from "node:test";
import assert from "node:assert/strict";
import {PLANTS,PLANT_IDS,plantSpec,planetHasFlora,choosePlant,growthScale,fruitStage,plantLod} from "../planet-explorer/plant-catalog.mjs";
import {sceneryPrototype,buildSceneryInstances,buildSceneryMeshes} from "../planet-explorer/scenery-geometry.mjs";
import {planWorldScenery} from "../planet-explorer/world-scenery.mjs";
import {ResourceHarvest,HARVEST_TYPES} from "../planet-explorer/resource-harvest.mjs";
const biome=category=>({category,water:false,river:false,elevationM:440});
const settings={seed:77,cx:0,cz:0,radius:220,groundAt:()=>440,biomeAt:()=>biome("forest")};

test("30 original flora species have valid geometry at each LOD and profiles",()=>{
 assert.equal(PLANT_IDS.length,30);
 for(const type of PLANT_IDS){
  assert.ok(HARVEST_TYPES[type],type);
  for(const lod of ["near","mid","far"]){
   const b=sceneryPrototype(type+"|"+lod+"|ripe");
   assert.ok(b.positions.length>0,type);
   assert.equal(b.positions.length,b.colors.length);
   assert.equal(b.positions.length,b.normals.length);
   assert.ok(b.positions.every(Number.isFinite));
   assert.ok(b.normals.every(Number.isFinite));
   assert.ok(b.indices.every(i=>i>=0&&i<b.positions.length/3));
   assert.ok(b.positions.length/3<65535);
  }
  const near=sceneryPrototype(type+"|near|ripe"),far=sceneryPrototype(type+"|far|rest");
  assert.ok(far.indices.length<near.indices.length,type+" LOD must reduce triangles");
 }
 assert.equal(plantLod(20),"near");assert.equal(plantLod(100),"mid");assert.equal(plantLod(300),"far");
});
test("biome and alien species selection, stable IDs and protected legacy rocks",()=>{
 assert.equal(choosePlant(biome("coast"),"terra",.2,0),"mangrove");
 assert.equal(choosePlant(biome("mountain"),"terra",.2,0),"icepine");
 assert.equal(choosePlant(biome("forest"),"aster-vale",.2,0),"amberfruit");
 assert.equal(planetHasFlora("aster-vale"),true);
 assert.equal(planetHasFlora("nix"),false);
 const a=planWorldScenery(settings),b=planWorldScenery({...settings,cx:40});
 const names=new Map(b.trees.map(n=>[n.id,n]));
 for(const n of a.trees){const q=names.get(n.id);if(q){assert.equal(q.type,n.type);assert.equal(q.x,n.x);assert.equal(q.z,n.z)}}
 assert.ok(a.trees.some(n=>plantSpec(n.type)?.fruit));
 const barren=planWorldScenery({...settings,seed:1977,barren:true,planetId:"aster-vale"});
 const alien=planWorldScenery({...settings,seed:1977,planetId:"aster-vale"});
 const oldMap=new Map(alien.trees.map(n=>[n.id,n]));
 for(const n of barren.trees)assert.equal(oldMap.get(n.id)?.type,n.type,n.id);
 assert.ok(alien.trees.some(n=>["bluefan","violetwood","amberfruit"].includes(n.type)));
 assert.ok(planWorldScenery({...settings,barren:true}).trees.every(n=>n.kind==="stone"));
});
test("instanced groups retain all objects and select fruit visibility and LOD",()=>{
 const plan={trees:[
  {type:"apple",localX:0,localZ:0,elevationM:0,scale:1,growth:.6,fruitStage:"rest"},
  {type:"apple",localX:80,localZ:0,elevationM:0,scale:1.2,fruitStage:"ripe"},
  {type:"bluefan",localX:300,localZ:0,elevationM:0,scale:1}
 ],grass:[],buildings:[]};
 const {woods}=buildSceneryInstances(plan);
 assert.deepEqual(woods.map(g=>g.kind),["apple|near|rest","apple|mid|ripe","bluefan|far|rest"]);
 assert.ok(Math.abs(woods[0].transforms[3]-.6)<1e-6);
 assert.equal(woods.reduce((n,g)=>n+g.count,0),3);
 assert.ok(sceneryPrototype("apple|near|ripe").indices.length>sceneryPrototype("apple|near|rest").indices.length);
 assert.ok(buildSceneryMeshes(plan).woods.length);
});
test("fruit regrowth survives saving and never duplicates fruit before maturity",()=>{
 const apple={id:"tree-1",floraKey:"77:tree-1",type:"apple",kind:"wood"};
 const h=new ResourceHarvest();
 assert.equal(h.pickFruit(apple,3).ok,true);
 assert.equal(h.pickFruit(apple,3).ok,false);
 assert.equal(h.visual(apple,3).fruitStage,"rest");
 assert.equal(h.visual(apple,7).fruitStage,"flower");
 assert.equal(h.visual(apple,10).fruitStage,"growing");
 const restored=new ResourceHarvest(h.snapshot());
 assert.equal(restored.pickFruit(apple,14.99).ok,false);
 assert.equal(restored.visual(apple,15).fruitStage,"ripe");
 assert.deepEqual(restored.pickFruit(apple,15).drops,{apple:4,appleSeed:1});
 assert.equal(restored.pickFruit({...apple,floraKey:"1977:tree-1"},15).ok,true);
 const old=new ResourceHarvest({version:1,nodes:[]});
 assert.equal(old.pickFruit(apple,0).ok,true);
 for(let i=0;i<4;i++)h.hit(apple,"axe");
 assert.equal(h.visual(apple,20).type,"fallen-log");
 assert.equal(h.pickFruit(apple,20).ok,false);
 assert.ok(growthScale(0,0)<growthScale(20,0));
 assert.equal(fruitStage("pine",15,0),"none");
});
test("soft flora collect without falling log or wood duplication",()=>{
 const n={id:"flower-1",type:"sunbloom",kind:"wood"};
 const h=new ResourceHarvest(),r=h.hit(n,"axe");
 assert.equal(r.stage,"collected");
 assert.deepEqual(r.drops,{fiber:2});
 assert.equal(h.hit(n,"axe").ok,false);
 assert.equal(h.visual(n),null);
});
