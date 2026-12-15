import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {assemblyBenchInView,assemblyPickBounds} from "../assembly-spatial-ui.mjs";
const desk={x:0,z:0,width:1.4,depth:1.5,top:.94};
const projection=([x,y,z])=>({u:.5+x*.3,v:.5+z*.3,depth:2,onScreen:true});
test("assembly HUD requires table in view even when nearby",()=>{
 assert.equal(assemblyBenchInView(projection,desk),true);
 assert.equal(assemblyBenchInView(null,desk),false);
 assert.equal(assemblyBenchInView(()=>null,desk),false);
 assert.equal(assemblyBenchInView(p=>({...projection(p),u:1.5,onScreen:false}),desk),false);
 assert.equal(assemblyBenchInView(p=>({...projection(p),v:-.1,onScreen:false}),desk),false);
 assert.equal(assemblyBenchInView(p=>({...projection(p),u:.01}),desk),false);
});
test("table edge can keep HUD visible while centre is outside viewport",()=>{
 const off=([x,y,z])=>({u:1.1+x*.5,v:.5+z*.3,onScreen:1.1+x*.5<=1});
 assert.equal(assemblyBenchInView(off,desk),true);
});
test("face-picking hit region stays within the projected work area",()=>{
 const bounds=assemblyPickBounds(projection,desk,[]);
 assert.ok(bounds.left>.2&&bounds.right<.8&&bounds.top>.2&&bounds.bottom<.8);
 assert.equal(assemblyPickBounds(()=>null,desk,[]),null);
 assert.equal(assemblyPickBounds(()=>({u:2,v:2}),desk,[]),null);
 const clipped=assemblyPickBounds(([x,y,z])=>({u:x*.4,v:.5+z*.3}),desk,[]);
 assert.equal(clipped.left,0);assert.ok(clipped.right>0&&clipped.right<.5);
});
test("assembly panel can collapse, releases input and does not expose removed buttons",()=>{
 const ui=readFileSync(new URL("../assembly-spatial-ui.mjs",import.meta.url),"utf8");
 assert.match(ui,/data-fold aria-expanded="true"/);
 assert.match(ui,/body\.style\.display=collapsed\?"none":"flex"/);
 assert.match(ui,/if\(collapsed\)\{if\(drag\)end\(true\);pausePicking\(\)/);
 assert.match(ui,/layer\.style\.display=visible\?"":"none"/);
 assert.match(ui,/releasePointerCapture/);
 assert.match(ui,/pickLayer\.style\.pointerEvents=pickLayer\.hidden\?"none":"auto"/);
 assert.doesNotMatch(ui,/data-place|data-rotate|回転 \+15°|仮置き/);
 const flight=readFileSync(new URL("../space-flight-ui.mjs",import.meta.url),"utf8");
 const layerZ=Number(ui.match(/pointer-events:none;z-index:(\d+)/)[1]),flightZ=Number(flight.match(/#space-flight\{position:fixed;inset:0;z-index:(\d+)/)[1]);
 assert.ok(layerZ<flightZ,"movement and look pads must be above assembly overlay");
});
