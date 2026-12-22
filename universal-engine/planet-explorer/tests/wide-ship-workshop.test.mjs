import {CAROUSEL} from "../hangar-carousel.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {SHIP_WIDTH,SHIP_WALK_LIMIT,WORKPIECE_SHELF,LIVING_FURNITURE,footprint} from "../ship-workshop-layout.mjs";
import {ShipInterior} from "../ship-interior.mjs";
import {ASSEMBLY_BENCH,MODELING_BENCH,assemblyDropPoint} from "../ship-modeling-bench.mjs";
import {HOTPLATE} from "../wax-hotplate.mjs";
import {MACHINES} from "../manual-machining.mjs";
import {shelfSlot} from "../workshop-cell.mjs";
import {benchScreenPoint} from "../assembly-spatial-ui.mjs";
import {createShipGeometry} from "../ship-interior-3d.mjs";
import {spacecraftGroundGeometry} from "../spacecraft-ground-geometry.mjs";
const overlaps=(a,b)=>a.x1<b.x2&&a.x2>b.x1&&a.z1<b.z2&&a.z2>b.z1;
test("expanded assembly is starboard of compound machine, shelf aft, clear of fixtures",()=>{
 assert.ok(SHIP_WIDTH>=2*(CAROUSEL.radius+1));assert.ok(ASSEMBLY_BENCH.x>MACHINES.lathe.x);assert.equal(ASSEMBLY_BENCH.z,MACHINES.lathe.z);assert.ok(WORKPIECE_SHELF.z>ASSEMBLY_BENCH.z);
 for(const b of [...Object.values(MACHINES),MODELING_BENCH,WORKPIECE_SHELF])assert.ok(!overlaps(footprint(ASSEMBLY_BENCH),footprint(b)));
 assert.ok(ASSEMBLY_BENCH.x+ASSEMBLY_BENCH.width/2<SHIP_WIDTH/2);
 const p=new ShipInterior({deck:"lower"});assert.ok(p.canOccupy(4.25,MACHINES.lathe.z,{ignoreCrew:true}));assert.ok(!p.canOccupy(ASSEMBLY_BENCH.x,ASSEMBLY_BENCH.z,{ignoreCrew:true}));assert.ok(!p.canOccupy(WORKPIECE_SHELF.x,WORKPIECE_SHELF.z,{ignoreCrew:true}));assert.ok(!p.canOccupy(SHIP_WALK_LIMIT+.05,0,{ignoreCrew:true}));
 for(const f of LIVING_FURNITURE)assert.ok(!p.canOccupy(f.x,f.z,{ignoreCrew:true,deck:"upper"}));
});
test("new hull geometry spans widened deck and exterior",()=>{
 const soup=createShipGeometry(false,false);let max=0;for(let i=0;i<soup.length;i+=9)max=Math.max(max,Math.abs(soup[i]));assert.ok(max>=SHIP_WIDTH/2);
 const g=spacecraftGroundGeometry();let ext=0;for(let i=0;i<g.positions.length;i+=3)ext=Math.max(ext,Math.abs(g.positions[i]));assert.ok(ext>10);
});
test("shelf swipe resolves exact on-table perspective target and rejects off-table releases",()=>{
 const s=ASSEMBLY_BENCH,project=([x,y,z])=>({u:.5+(x-s.x)/(4+z),v:.5+(z-s.z)/(4+z)});
 const q=project([s.x+.25,s.top+.005,s.z-.2]),p=benchScreenPoint(project,s,q.u,q.v);assert.ok(p);assert.ok(Math.abs(p.x-s.x-.25)<.005);assert.ok(Math.abs(p.z-s.z+.2)<.005);assert.ok(assemblyDropPoint(p));
 const outside=project([s.x+2,s.top,s.z]);assert.equal(benchScreenPoint(project,s,outside.u,outside.v),null);
 for(let i=0;i<15;i++){const [x,y,z]=shelfSlot(i);assert.ok(Math.abs(x-WORKPIECE_SHELF.x)<WORKPIECE_SHELF.width/2);assert.equal(z,WORKPIECE_SHELF.z);}
});

test("modeling desk occupies the aft starboard workshop corner outside the carousel and keeps its approaches clear",()=>{
 const b=MODELING_BENCH,p=new ShipInterior({deck:"lower"}),f=footprint(b);
 assert.ok(b.x>5&&b.z>ASSEMBLY_BENCH.z&&b.z>WORKPIECE_SHELF.z);assert.ok(f.x2<SHIP_WIDTH/2);assert.ok(Math.hypot(f.x1,CAROUSEL.z-f.z2)>CAROUSEL.radius);
 for(const other of [...Object.values(MACHINES),ASSEMBLY_BENCH,WORKPIECE_SHELF,HOTPLATE,...LIVING_FURNITURE])assert.ok(!overlaps(f,footprint(other)));
 assert.ok(!p.canOccupy(b.x,b.z,{ignoreCrew:true}));
 assert.ok(p.canOccupy(b.x-1.25,b.z,{ignoreCrew:true}));
 assert.ok(p.canOccupy(b.x,b.z-1.25,{ignoreCrew:true}));
 assert.ok(p.canOccupy(0,0,{ignoreCrew:true}));
});
