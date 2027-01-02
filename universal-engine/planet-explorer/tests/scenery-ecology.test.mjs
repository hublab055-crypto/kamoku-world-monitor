import test from "node:test";
import assert from "node:assert/strict";
import {planWorldScenery} from "../world-scenery.mjs";
import {ResourceHarvest} from "../resource-harvest.mjs";
import {buildSceneryInstances,sceneryPrototype} from "../scenery-geometry.mjs";
import {plantSpec,planetHasFlora} from "../plant-catalog.mjs";
import {BODIES} from "../solar-system.mjs";

const field=(surface,overrides={})=>planWorldScenery({
 seed:77,radius:210,settlementId:"wilderness",groundAt:()=>surface.elevationM,
 biomeAt:()=>surface,...overrides
});
test("low coasts support mangroves, desert ground is sparse, and frozen moons remain mineral only",()=>{
 const shore=field({category:"coast",elevationM:4});
 const dry=field({category:"desert",elevationM:410});
 assert.ok(shore.trees.some(n=>n.type==="mangrove"));
 assert.ok(dry.trees.some(n=>n.type==="cactus"));
 assert.ok(dry.trees.every(n=>n.kind==="stone"||plantSpec(n.type).soft));
 assert.ok(dry.grass.length<shore.grass.length*.3);
 assert.deepEqual(BODIES.filter(b=>planetHasFlora(b.id)).map(b=>b.id),["terra","aster-vale","lyra-haven"]);
 // The base noise can label lowlands as ocean before the dry-world adapter.
 const moon=field({category:"ocean",water:false,elevationM:1},{planetId:"selene"});
 assert.ok(moon.trees.length>0&&moon.trees.every(n=>n.kind==="stone"));
 assert.equal(moon.grass.length,0);
});
test("inland water excludes vegetation and rocks, with reeds and clay on dry banks",()=>{
 const bank={category:"valley",riverbank:true,elevationM:310};
 const flooded=x=>Math.abs(x-41)<14;
 const plan=field(bank,{cx:29,biomeAt:x=>flooded(x)?{...bank,lake:true,waterLevelM:316}:bank});
 assert.ok(plan.trees.some(n=>n.type==="reed"));
 assert.ok(plan.trees.some(n=>n.type==="clay-bed"));
 assert.ok(plan.trees.every(n=>!flooded(n.x)));
 assert.ok(plan.grass.length>0&&plan.grass.every(n=>!flooded(n.x+29)));
});
test("mineral rows stay anchored across panning and yield the correct cargo once after a save",()=>{
 for(const [surface,type,drops,kg] of [
  [{category:"mountain",elevationM:3250},"iron-deposit",{ironOre:50},50],
  [{category:"valley",landform:"lakeshore",elevationM:190},"clay-bed",{clay:8},8]
 ]){
  const sites=field(surface).trees.filter(n=>n.id.startsWith("terra:77:"+type+":"));
  assert.ok(sites.length>=5);
  const node=sites.find(n=>n.id.endsWith(":0")&&Math.hypot(n.x,n.z)<140);
  assert.ok(node);
  assert.ok(sites.some(n=>n.id!==node.id&&Math.hypot(n.x-node.x,n.z-node.z)<4));
  const later=field(surface,{cx:-10,cz:9,day:98}).trees.find(n=>n.id===node.id);
  assert.deepEqual([later.x,later.z,later.type],[node.x,node.z,type]);
  const h=new ResourceHarvest();
  assert.equal(h.hit(node,"axe").ok,false);
  for(let i=0;i<10&&h.visual(node).type!=="rubble";i++)h.hit(node,"mine");
  const loaded=new ResourceHarvest(h.snapshot());
  const rubble=loaded.visual(later);
  assert.equal(rubble.type,"rubble");
  const collected=loaded.hit(rubble,"mine");
  assert.deepEqual(collected.drops,drops);
  assert.equal(collected.massKg,kg);
  assert.equal(new ResourceHarvest(loaded.snapshot()).visual(node),null);
  const {woods}=buildSceneryInstances({trees:sites,grass:[]});
  assert.equal(woods.length,1);
  const mesh=sceneryPrototype(woods[0].kind);
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.indices.length>0);
 }
});
