import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {AVATAR_LOD,selectAvatarDetailIds,avatarProxyLook,avatarUsesV10} from "../avatar-visibility.mjs";
import {AvatarV10Assets} from "../avatar-v10-assets.mjs";

const actors=(...distances)=>distances.map((distance,i)=>({id:String(i),distance}));
test("approach and retreat use hysteresis, with prefetch earlier than detail",()=>{
 assert.ok(AVATAR_LOD.prefetch>AVATAR_LOD.exit);
 let prior=selectAvatarDetailIds(actors(36));assert.equal(prior.size,0);
 prior=selectAvatarDetailIds(actors(34),prior);assert.ok(prior.has("0"));
 for(const d of [36,34,35,40,44,35]){prior=selectAvatarDetailIds(actors(d),prior);assert.ok(prior.has("0"));}
 prior=selectAvatarDetailIds(actors(46),prior);assert.equal(prior.size,0);
});
test("crowd rank changes do not displace a nearby actor or churn at equal distance",()=>{
 let prior=selectAvatarDetailIds(actors(20,21,22),undefined,1);
 assert.deepEqual([...prior],["0"]);
 prior=selectAvatarDetailIds(actors(23,20,22),prior,1);assert.deepEqual([...prior],["0"]);
 prior=selectAvatarDetailIds(actors(12,13,14),prior,1);assert.equal(prior.size,3);
});
test("loading proxy preserves profile height, hair and skin instead of an old character",()=>{
 const a=avatarProxyLook({model:"type36"}),b=avatarProxyLook({model:"type27"});
 assert.ok(a.scale<b.scale);assert.notDeepEqual(a.hair,b.hair);assert.notDeepEqual(a.skin,b.skin);
 assert.equal(avatarUsesV10({model:"type36"}),true);assert.equal(avatarUsesV10({model:"classic"}),false);
});
test("prefetch shares aliases, limits parallel loads and promotes the closest queued model",async()=>{
 const loader=new AvatarV10Assets(null),started=[],finish=[];
 loader.load=model=>{started.push(model);loader.models.set(model,{asset:null});return new Promise(resolve=>finish.push(resolve));};
 loader.prefetch("type08");loader.prefetch("lyra");loader.prefetch("type09");loader.prefetch("type10",{priority:1});loader.prefetch("type25",{priority:100});
 assert.deepEqual(started,["lyra","sera"]);assert.equal(loader.prefetchQueue.size,2);
 finish.shift()();await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(started,["lyra","sera","ren"]);
 loader.destroy();for(const resolve of finish)resolve();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(loader.prefetchQueue.size,0);
});
test("port V10 loading and distance fallback share one proxy, not the previous rig",()=>{
 const renderer=readFileSync(new URL("../render.mjs",import.meta.url),"utf8");
 const port=renderer.slice(renderer.indexOf("  drawPortAvatar("),renderer.indexOf("  drawStationResidents("));
 assert.match(port,/prefetch\(fit.model/);assert.match(port,/drawAvatarProxy/);assert.doesNotMatch(port,/drawArticulated|createShipCrewStandIn/);
 assert.match(renderer,/cityAvatarDetailIds=selectAvatarDetailIds/);
});
