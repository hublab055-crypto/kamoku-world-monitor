import test from "node:test";
import assert from "node:assert/strict";
import {EngineService,ENGINE_PARTS,ENGINE_STAND,engineServiceBenchVisuals} from "../engine-service.mjs";
import {HangarBuggy,BUGGY_PARTS,buggyMaintenanceState} from "../hangar-buggy.mjs";
import {rackPose} from "../buggy-maintenance-gestures.mjs";
import {ENGINE_SERVICE_BENCH as B} from "../ship-hangar-layout.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {drivePose,drivingSurface} from "../buggy-drive.mjs";
import {cadMeshGeometry} from "../cad-mesh-geometry.mjs";
const tick=(e,n=10)=>{for(let i=0;i<n;i++)e.tick(.1);};
const removal=(m,n=45)=>{for(let i=0;i<n;i++)m.tickRemoval(.1);};
const parts=ENGINE_PARTS.filter(p=>p.id!=="case");
const service=()=>new EngineService({loaded:true});
function remove(e,p){for(let i=0;i<p.bolts;i++){assert.ok(e.bolt(p.id,-1,i));tick(e);}assert.ok(e.movePart(p.id,true));tick(e);}
function fit(e,p){assert.ok(e.movePart(p.id,false));tick(e);for(let i=0;i<p.bolts;i++){assert.ok(e.bolt(p.id,1,i));tick(e);}}
const visual=(e,id)=>e.visuals().find(p=>p.id==="engine-service:"+id);
test("engine bench disassembly follows accessible connections and individual rotary fasteners",()=>{
 const e=service();assert.equal(e.movePart("head",true),false);assert.equal(e.bolt("head",-1),false);
 assert.ok(e.movePart("plug",true));tick(e);
 assert.equal(e.movePart("head",true),false);const a=visual(e,"head:bolt:0");
 assert.ok(e.bolt("head",-1,0));tick(e,3);const mid=visual(e,"head:bolt:0");
 assert.ok(mid.spin>0&&mid.spin<Math.PI*10);assert.ok(mid.y>a.y);
 assert.equal(e.bolt("head",-1,1),false);tick(e);
 const loose=visual(e,"head:bolt:0");assert.ok(Math.abs(loose.y-a.y-.06)<1e-6);
 for(let i=1;i<4;i++){assert.ok(e.bolt("head",-1,i));tick(e);}
 assert.ok(e.movePart("head",true));tick(e,3);const hp=visual(e,"head"),bp=visual(e,"head:bolt:0");
 assert.ok(Math.abs(bp.y-hp.y-.057-.06)<1e-6);tick(e);
 assert.equal(e.state("gasket").detach,true);assert.equal(e.startTest(),false);
 assert.deepEqual(new EngineService(e.snapshot()).snapshot(),e.snapshot());
});
test("all components can be detached, serviced and reassembled in reverse without duplication",()=>{
 const e=service();
 for(const p of parts){remove(e,p);assert.ok(e.maintain(p.id,"inspect"));assert.ok(e.maintain(p.id,"clean"));if(["pin","piston","rod","crank"].includes(p.id))assert.ok(e.maintain(p.id,"lubricate"));}
 assert.ok(e.maintain("case","inspect"));assert.ok(e.maintain("case","clean"));assert.equal(e.movePart("case",true),false);
 const positions=parts.map(p=>visual(e,p.id)).map(p=>[p.x,p.z].join(","));
 assert.equal(new Set(positions).size,parts.length);assert.equal(e.movePart("head",false),false);
 assert.equal(e.complete,false);
 const restored=new EngineService(e.snapshot());
 for(const p of [...parts].reverse())fit(restored,p);
 assert.equal(restored.complete,true);
 assert.ok(restored.parts.piston.cleaned&&restored.parts.piston.lubricated);assert.ok(restored.parts.case.cleaned);
 assert.ok(restored.startTest());const a=visual(restored,"piston");tick(restored,4);assert.notEqual(visual(restored,"piston").y,a.y);
 assert.equal(restored.movePart("plug",true),false);tick(restored,35);assert.equal(restored.running,false);assert.equal(restored.tested,true);
 assert.ok(new EngineService(restored.snapshot()).tested);
});
test("stand holds only the original detached standard engine and blocks premature vehicle fit",()=>{
 const m=new HangarBuggy();assert.equal(m.transferEngine(true),false);assert.ok(m.moveTo("service"));
 for(const id of ["seat","chain","engine"]){const p=BUGGY_PARTS.find(p=>p.id===id);for(let i=0;i<p.boltCount;i++)assert.ok(m.bolt(id,-1,i));removal(m);if(id==="engine"){const q=m.buggyVisuals().find(p=>p.id===id);m.handling.moveHead(q.x,q.z);}assert.ok(m.startRemoval(id));removal(m);}
 assert.ok(m.transferEngine(true));assert.equal(m.fit("engine"),false);assert.equal(m.visualParts().filter(p=>p.id==="engine").length,1);
 removal(m);assert.equal(m.visualParts().filter(p=>p.id==="engine").length,0);assert.equal(m.visualParts().filter(p=>p.id==="engine-service:case").length,1);
 assert.equal(m.visualParts().filter(p=>p.id.startsWith("engine:bolt:")).length,4);
 assert.ok(m.engineService.movePart("plug",true));tick(m.engineService);const restored=new HangarBuggy(m.snapshot());
 assert.ok(restored.engineService.loaded);assert.equal(restored.complete,false);assert.equal(restored.transferEngine(false),false);assert.equal(buggyMaintenanceState(restored,"engine",true).fit,false);
 assert.ok(restored.engineService.movePart("plug",false));tick(restored.engineService);
 restored.handling.moveHead(ENGINE_STAND.x,ENGINE_STAND.z);assert.ok(restored.transferEngine(false));removal(restored);
 assert.equal(restored.engineService.loaded,false);assert.equal(restored.visualParts().filter(p=>p.id==="engine").length,1);assert.ok(restored.fit("engine"));
 const rack=rackPose(BUGGY_PARTS.find(p=>p.id==="engine"));assert.ok(Number.isFinite(rack.x));
});
test("legacy save starts empty and the stand is rendered within reach with solid walkway/vehicle collision",()=>{
 const m=new HangarBuggy({version:11});assert.equal(m.engineService.loaded,false);assert.ok(m.complete);
 const desk=engineServiceBenchVisuals();assert.ok(desk.length>=14);assert.ok(desk.every(p=>[p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)));
 const i=new ShipInterior({deck:"lower",x:B.x+1.3,z:B.z});assert.equal(i.canOccupy(B.x,B.z),false);assert.equal(i.canOccupy(B.x+1.3,B.z),true);
 assert.equal(drivingSurface({...drivePose("parking"),x:B.x,z:B.z,yaw:0}),null);
 const meshes=service().visuals().filter(p=>p.cadMesh);assert.equal(meshes.length,2);for(const p of meshes){const g=cadMeshGeometry(p.cadMesh);assert.ok(g.positions.length&&g.positions.every(Number.isFinite));}
});
