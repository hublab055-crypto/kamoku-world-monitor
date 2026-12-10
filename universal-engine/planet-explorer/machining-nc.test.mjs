import {escapementState} from "./machining-escapement.mjs";
import {makeTemplate,involuteGear,TEMPLATE_NAMES} from "./machining-nc-templates.mjs";
import {qrMatrix,qrPaths,decodeQRMatrix,verifyMachinedQR} from "./machining-nc-qr.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {ManualMachine,FiveAxisMachine,compoundStockPoint,compoundTablePoint,physicalBAngle} from "./manual-machining.mjs";
import {applyDatum,beginZDatum,beginCurrentHeightCenter} from "./machining-datum.mjs";
import {cubeStock100} from "./workshop-starter-stock.mjs";
import {coordinateValue} from "./machining-coordinates.mjs?v=20261207-probe-buttons";
import {parseGCode,expandGCode} from "./machining-nc-program.mjs";
import {planNC,prepareNC,beginNC,stopNC,verifyQRStock} from "./machining-nc.mjs";
import {machineButtonPoints} from "./workshop-view-hud.mjs";
import {canLocalAction} from "./workshop-local-controls.mjs";
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+" != "+b);
const base={kind:"arc",radius:20,start:0,end:360,depth:2,step:1,feed:300,comp:"center"};
test("NC circle and clockwise arc have requested angles and exact compensated radii",()=>{
 for(const [comp,r] of [["center",20],["inside",15],["outside",25]]){
  const p=planNC({...base,comp},10);p.path.forEach(q=>near(Math.hypot(...q),r));near(p.path[0][0],r);near(p.path.at(-1)[0],r);assert.ok(p.path[1][1]<0);
 }
 const p=planNC({...base,start:90,end:0},10);near(p.path[0][1],20);near(p.path.at(-1)[0],20);near(p.length,Math.PI*10,.02);
 const q=planNC({...base,start:0,end:90,ccw:true},10);assert.ok(q.path[1][1]>0);near(q.path.at(-1)[1],20);assert.throws(()=>planNC({...base,radius:4,comp:"inside"},10),/工具半径/);
});
test("NC rectangles center and corner accept signed corner extents, preserve dimensions and compensate",()=>{
 const c=planNC({...base,kind:"rectCenter",width:40,height:20,comp:"inside"},10);
 assert.deepEqual(c.path,[[-15,-5],[-15,5],[15,5],[15,-5],[-15,-5]]);
 const p=planNC({...base,kind:"rectCorner",width:-40,height:20,comp:"outside"},10);
 assert.deepEqual(p.nominal[0],[0,0]);assert.deepEqual(p.path[0],[5,-5]);near(Math.min(...p.path.map(v=>v[0])),-45);
 assert.throws(()=>planNC({...base,kind:"rectCenter",width:10,height:20,comp:"inside"},10),/工具径/);
});
test("NC line uses signed X or Y endpoint and correct left/right cutter offset",()=>{
 for(const [axis,length,comp,start,end] of [["x",20,"left",[0,5],[20,5]],["x",-20,"left",[0,-5],[-20,-5]],["y",20,"right",[5,0],[5,20]],["y",-20,"center",[0,0],[0,-20]]]){
  const p=planNC({...base,kind:"line",axis,length,comp},10);assert.deepEqual(p.path,[start,end]);
 }
 assert.deepEqual(planNC({...base,depth:2.5,step:1},10).depths,[1,2,2.5]);assert.throws(()=>planNC({...base,step:0},10));
});
function ready(){const m=new FiveAxisMachine(.05);m.setTool("live-mill");m.diameter=2;m.clampStock();const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);const d={origin:[c[0],c[1],c[2]+m.stockSize/2],center:c.slice(0,2),corner:c.slice(0,2),opposite:c.slice(0,2),angle:0,b:0,c:0,individualId:m.individualId,topMeasured:true,contacts:[]};applyDatum(m,d);return m;}
const finish=m=>{for(let i=0;i<10000&&m.automation;i++)m.advanceAutomation(.1);assert.equal(m.automation,null);};
test("NC line actually removes material through the existing cutter, finishes at safe Z and stops spindle",()=>{
 const m=ready(),before=m.volume(),id=m.individualId;
 const o={...base,kind:"line",axis:"x",length:3,feed:1200,depth:1,step:.5};
 const p=beginNC(m,o);assert.equal(m.running,true);assert.ok(p.segments.some(s=>s.kind==="cut"));assert.equal(m.moveFiveAxes({x:1}),false);
 finish(m);assert.equal(m.ncResult.ok,true);assert.ok(m.volume()<before);assert.equal(m.individualId,id);near(m.position[2],300);assert.equal(m.running,false);
 near(m.position[0],p.origin[0]+3);
});
test("NC controls lock other motion, stop immediately and reject invalid conditions before movement",()=>{
 const m=ready(),o={...base,kind:"line",axis:"y",length:3,depth:1,step:1,feed:1200};
 const ids=()=>machineButtonPoints("lathe",m).map(p=>p.id);assert.ok(ids().includes("nc-menu"));assert.ok(ids().includes("mill-start"));
 const old=[...m.position];assert.throws(()=>prepareNC(m,{...o,length:600}),/ストローク/);assert.deepEqual(m.position,old);
 beginNC(m,o);assert.ok(ids().includes("nc-stop"));assert.equal(canLocalAction(m,"nc-stop"),true);
 m.advanceAutomation(.1);const pos=[...m.position];assert.equal(stopNC(m),true);assert.equal(m.running,false);assert.equal(m.automation,null);m.advanceAutomation(1);assert.deepEqual(m.position,pos);
 m.setTool("probe");assert.throws(()=>beginNC(m,o),/エンドミル/);
});

test("rectangular and circular pockets cover the interior with bounded tool center paths",()=>{
 const rect=planNC({...base,kind:"pocketRect",width:10,height:8,stepover:.5},2);
 assert.ok(rect.path.length>10);assert.ok(rect.path.every(([x,y])=>Math.abs(x)<=4&&Math.abs(y)<=3));
 const circ=planNC({...base,kind:"pocketCircle",radius:4,stepover:.5},2);
 assert.deepEqual(circ.path[0],[0,0]);near(Math.max(...circ.path.map(p=>Math.hypot(...p))),3);
 assert.throws(()=>planNC({...base,kind:"pocketRect",width:10,height:8,stepover:2},2),/工具半径/);
});
test("G-code modal absolute/incremental motion, arcs and unsupported commands",()=>{
 const blocks=parseGCode("G21 G90 G54\nG0 X2 Y0\nG3 X0 Y2 I-2 J0 F300\nG91 G1 X1 B5 C10\nM30");
 const p=expandGCode(blocks,[0,0,0,0,0]);
 assert.deepEqual(p.at(-1).to,[1,2,0,5,10]);assert.ok(p.some(q=>q.to[0]>0&&q.to[1]>0));
 assert.throws(()=>parseGCode("G41 X1"),/未対応/);assert.throws(()=>parseGCode("G1 XNaN"));
});
test("G-code five-axis interpolation changes rotary axes, cuts and restores datum orientation",()=>{
 const m=ready(),before=m.volume(),o={kind:"gcode",source:"G90 G21 G54\nG0 X0 Y0\nG1 Z-1 F1200\nG1 X1 B0.2 C0.5 F1200\nM30"};
 const p=beginNC(m,o);assert.ok(p.segments.some(s=>s.to.length===5&&s.to[3]!==0&&s.to[4]!==0));
 let turned=false;for(let i=0;i<10000&&m.automation;i++){m.advanceAutomation(.1);turned ||= Math.abs(m.bAngle)>1e-8&&Math.abs(m.cAngle)>1e-8;}
 assert.ok(turned);assert.equal(m.ncResult.ok,true);assert.ok(m.volume()<before);near(m.bAngle,0);near(m.cAngle,0);near(m.position[2],300);
});
test("unsafe G0 is rejected and full chained operation preflight precedes spindle startup",()=>{
 const m=ready(),line={...base,kind:"line",axis:"x",length:2,depth:1,step:1,feed:1200};
 assert.throws(()=>prepareNC(m,{kind:"gcode",source:"G90 G0 Z-1"}),/G0/);
 const p=prepareNC(m,{kind:"program",operations:[line,{...line,axis:"y"}]});assert.equal(p.depths.length,2);
 assert.throws(()=>beginNC(m,{kind:"program",operations:[line,{...line,length:600}]}),/ストローク/);assert.equal(m.running,false);
 beginNC(m,{kind:"program",operations:[line,{...line,axis:"y"}]});finish(m);assert.equal(m.ncResult.ok,true);
});
test("finish-grid refinement preserves individual ID, volume, workpiece data and outer shell resolution",()=>{
 const m=new FiveAxisMachine(.5),id=m.individualId,v=m.volume();
 m.refineFinishGrid();assert.equal(m.individualId,id);near(m.volume(),v,.001);
 near(m.grid.width(m.grid.cell(59)),.025);near(m.grid.width(m.grid.cell(0)),.025);near(m.grid.width(m.grid.cell(20)),.5);
 const saved=m.exportStock();const restored=new FiveAxisMachine(.5);restored.clearStock();
 assert.equal(restored.mountStock(saved).ok,true);assert.equal(restored.individualId,id);near(restored.volume(),v,.001);
});

test("CAD strokes retain discontinuities and travel only above stock between them",()=>{
 const m=ready(),o={...base,kind:"sketchGroove",strokes:[[[-3,-2],[-1,-2]],[[1,2],[3,2]]],depth:.5,step:.5,feed:1200};
 const p=prepareNC(m,o);assert.equal(p.paths.length,2);near(p.length,4);
 const cuts=p.segments.filter(s=>s.kind==="cut");assert.equal(cuts.length,2);
 const between=p.segments.slice(p.segments.indexOf(cuts[0])+1,p.segments.indexOf(cuts[1]));
 assert.ok(between.some(s=>s.kind==="retract"));assert.ok(between.some(s=>s.kind==="rapid"));assert.ok(between.some(s=>s.kind==="plunge"));
 const v=m.volume();beginNC(m,o);finish(m);assert.equal(m.ncResult.ok,true);assert.ok(m.volume()<v);
});
test("raised sketch raster clears background without crossing the protected line band",()=>{
 const o={...base,kind:"sketchRelief",strokes:[[[0,-3],[0,3]]],width:12,height:12,band:2,stepover:.5,depth:.5,step:.5,feed:1200};
 const p=planNC(o,2);assert.ok(p.paths.length>10);
 let left=false,right=false;
 for(const [a,b] of p.paths){near(a[1],b[1]);for(let i=0;i<=20;i++){const t=i/20,x=a[0]+(b[0]-a[0])*t,y=a[1],distance=Math.hypot(x,y-Math.max(-3,Math.min(3,y)));assert.ok(distance>=2-1e-8);if(x<-2)left=true;if(x>2)right=true;}}
 assert.ok(left&&right);
 assert.throws(()=>planNC({...o,strokes:[[[0,0],[7,0]]]},2),/範囲外/);
});
test("relief and groove sketches reject invalid coordinate data and preserve program geometry",()=>{
 const m=ready(),o={...base,kind:"sketchGroove",strokes:[[[0,0],[1,1]],[[3,0],[3,1]]],depth:.5,step:.5};
 assert.throws(()=>planNC({...o,strokes:[[[0,0],[NaN,1]]]},2),/座標/);
 const p=prepareNC(m,{kind:"program",operations:[o,o]});assert.equal(p.paths.length,4);
});

test("relief milling removes actual background and retains the original raised stroke",()=>{
 const m=ready(),o={...base,kind:"sketchRelief",strokes:[[[0,-2],[0,2]]],width:8,height:8,band:2,stepover:1,depth:.5,step:.5,feed:1200};
 const p=prepareNC(m,o),contains=(x,y,z)=>{
  const g=m.grid,v=compoundTablePoint([p.origin[0]+x,p.origin[1]+y,p.origin[2]+z],m.stockSize,physicalBAngle(m),0),ix=g.cell(v[0]),iy=g.cell(v[1]),iz=g.cell(v[2]);
  return ix>=0&&iy>=0&&iz>=0&&m.columns[g.idx(ix,iy)].some((n,i,a)=>i%2===0&&iz>=n&&iz<a[i+1]);
 };
 assert.ok(contains(0,0,-.25));assert.ok(contains(3,0,-.25));
 beginNC(m,o);finish(m);assert.equal(m.ncResult.ok,true);assert.ok(contains(0,0,-.25));assert.equal(contains(3,0,-.25),false);
});

test("involute presets preserve nominal tooth-tip/root diameters and bores",()=>{
 for(const module of [1,2,3])for(const teeth of [12,20,30,40]){
  const [outline,hole]=involuteGear({module,teeth,bore:2});
  near(Math.max(...outline.map(p=>Math.hypot(...p))),module*(teeth/2+1));
  near(Math.min(...outline.map(p=>Math.hypot(...p))),module*(teeth/2-1.25));
  assert.deepEqual(outline[0],outline.at(-1));near(Math.hypot(...hole[0]),1);
 }
 const [inside,outside]=involuteGear({module:1,teeth:40,internal:true});near(Math.min(...inside.map(p=>Math.hypot(...p))),19);near(Math.hypot(...outside[0]),23.25);
});
test("all CAD templates provide bounded coordinates accepted by NC sketch planner",()=>{
 for(const kind of Object.keys(TEMPLATE_NAMES)){
  const strokes=makeTemplate({kind,size:30,teeth:30,module:1,bore:2,x:2,y:-3,angle:30});
  assert.ok(strokes.length);assert.ok(strokes.flat().every(p=>p.every(Number.isFinite)));
  const plan=planNC({...base,kind:"sketchGroove",strokes,depth:.2,step:.2},1);
  assert.ok(plan.length>0);
 }
});
test("QR byte encoder matches independent version 1-L mask 0 reference",()=>{
 const expected=[
 "111111100010101111111","100000100000101000001","101110101010001011101","101110100000101011101","101110100101101011101","100000100111001000001","111111101010101111111","000000001010000000000","111011111010111000100","111110001011010100010","001010101111011101111","011010000011110111000","011101100001011100111","000000001010001000100","111111101010100010011","100000101000001000111","101110101000101010101","101110100011010101010","101110101111011101101","100000101001110111010","111111101001011101111"];
 assert.deepEqual(qrMatrix("UE").map(row=>row.map(Number).join("")),expected);
 assert.equal(qrMatrix("https://example.com").length,25);assert.equal(qrMatrix("日本語").length,21);
 assert.throws(()=>qrMatrix("a".repeat(79)),/バイト/);
});
test("QR black-cell paths maintain quiet zone and tool fit",()=>{
 const o={...base,kind:"qr",payload:"UE",size:58,stepover:.5,depth:.2,step:.2},p=qrPaths(o,.5);
 near(p.cell,2);assert.ok(p.paths.every(line=>line.every(([x,y])=>Math.abs(x)<=20.5+1e-8&&Math.abs(y)<=20.5+1e-8)));
 for(const [a,b] of p.paths){for(let i=0;i<=10;i++){const x=a[0]+(b[0]-a[0])*i/10,y=a[1];assert.ok(p.matrix[Math.floor((21-y)/2)][Math.floor((x+21)/2)]);}}
 assert.throws(()=>planNC(o,2),/65%/);assert.ok(planNC(o,1).paths.length>100);
});

function mountedCube(){
 const m=new FiveAxisMachine(.5);assert.ok(m.clearStock());assert.ok(m.mountStock(cubeStock100()).ok);assert.ok(m.setTool("probe"));assert.ok(m.clampStock());
 const center=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);
 assert.ok(m.moveFiveAxes({x:center[0]-m.position[0],y:center[1]-m.position[1],z:300-m.position[2]}));return {m,center};
}
test("standalone Z on mounted 100mm cube supplies renderer contacts throughout animation",()=>{
 const {m,center}=mountedCube(),xy=m.position.slice(0,2),volume=m.volume(),result=beginZDatum(m);
 assert.equal(m.automation.result.contacts.length,1);assert.equal(m.automation.result.contacts[0],result.topContact);
 near(result.point[2],center[2]+50,.001);
 for(let i=0;i<100&&m.automation;i++){assert.doesNotThrow(()=>m.automation.result.contacts.slice(0,1));const done=m.advanceAutomation(.1);if(done)assert.ok(done.ok,done.message);}
 assert.equal(m.automation,null);assert.deepEqual(m.position.slice(0,2),xy);near(m.position[2],300);near(coordinateValue(m,7),300-result.point[2]);near(m.volume(),volume);assert.equal(m.workDatum??null,null);
});
test("cube center then standalone Z keeps G54 XY and misses safely outside material",()=>{
 const {m,center}=mountedCube();m.moveFiveAxes({z:center[2]-m.position[2]});beginCurrentHeightCenter(m,{shape:"box",count:8});
 for(let i=0;i<1000&&m.automation;i++){const done=m.advanceAutomation(.1);if(done)assert.ok(done.ok,done.message);}
 const xy=m.workDatum.origin.slice(0,2),r=beginZDatum(m);for(let i=0;i<100&&m.automation;i++){const done=m.advanceAutomation(.1);if(done)assert.ok(done.ok,done.message);}
 assert.deepEqual(m.workDatum.origin.slice(0,2),xy);near(m.workDatum.origin[2],r.point[2]);m.moveFiveAxes({y:80});const pos=[...m.position],datum=m.workDatum;
 assert.throws(()=>beginZDatum(m),/触針未検出/);assert.deepEqual(m.position,pos);assert.equal(m.workDatum,datum);assert.equal(m.automation,null);
});

test("closed profile automatically offsets outer contour outward and bore inward, cutting hole first",()=>{
 const square=[[-10,-10],[10,-10],[10,10],[-10,10],[-10,-10]],hole=[[-3,-3],[3,-3],[3,3],[-3,3],[-3,-3]],o={...base,kind:"sketchProfile",strokes:[square,hole],comp:"auto",depth:1,step:1};
 const p=planNC(o,2);near(Math.max(...p.paths[0].map(q=>q[0])),2);near(Math.max(...p.paths[1].map(q=>q[0])),11);
 assert.throws(()=>planNC({...o,strokes:[square,hole.slice(0,-1)]},2),/閉じた/);
 assert.throws(()=>planNC(o,8),/工具|輪郭/);
 const reversed=planNC({...o,strokes:[square.slice().reverse(),hole.slice().reverse()]},2);near(Math.max(...reversed.paths[0].map(q=>q[0])),2);
});
test("gear profile accepts small tool and rejects oversized cutter",()=>{
 const strokes=involuteGear({module:2,teeth:20,bore:8}),o={...base,kind:"sketchProfile",strokes,comp:"auto",depth:.5,step:.5};
 const p=planNC(o,.5);assert.equal(p.paths.length,2);assert.ok(p.length>100);
 assert.throws(()=>planNC(o,8),/工具|輪郭|鋭角/);
});
test("QR decoder independently recovers UTF-8, detects fixed-pattern and data damage",()=>{
 for(const t of ["UE","日本語","https://example.com/UniversalEngine","x".repeat(78)])assert.equal(decodeQRMatrix(qrMatrix(t)),t);
 const a=qrMatrix("UE");a[0][0]=!a[0][0];assert.throws(()=>decodeQRMatrix(a),/固定/);
 const b=qrMatrix("UE"),n=b.length;b[n-1][n-1]=!b[n-1][n-1];assert.throws(()=>decodeQRMatrix(b),/符号/);
});
test("QR verification reads actual cube voxel material after raster cutting, rejects uncut stock",()=>{
 const {m,center}=mountedCube();assert.ok(m.setTool("live-mill"));m.diameter=1;
 const origin=[center[0],center[1],center[2]+50];applyDatum(m,{origin,center:center.slice(0,2),angle:0,b:0,c:0,individualId:m.individualId,topMeasured:true,contacts:[]});
 const o={...base,kind:"qr",payload:"UE",size:58,stepover:.5,depth:1,step:1},p=qrPaths(o,.5);
 assert.equal(verifyQRStock(m,o).ok,false);
 for(const [a,b] of p.paths)m.cutTiltedLiveSweep([origin[0]+a[0],origin[1]+a[1],origin[2]-1],[origin[0]+b[0],origin[1]+b[1],origin[2]-1]);
 const q=verifyQRStock(m,o);assert.equal(q.ok,true,JSON.stringify({error:q.error,mismatch:q.mismatches,quiet:q.quietErrors}));assert.equal(q.decoded,"UE");
 // Damage the quiet zone independently.
 m.cutTiltedLiveSweep([origin[0]+25,origin[1],origin[2]-1],[origin[0]+27,origin[1],origin[2]-1]);assert.equal(verifyQRStock(m,o).ok,false);
});
test("escapement alternates pallet locks and advances one tooth per complete oscillation",()=>{
 const o={teeth:20,beats:2},a=escapementState(0,o),b=escapementState(.2,o),c=escapementState(.45,o),d=escapementState(.5,o),e=escapementState(1,o);
 assert.equal(a.phase,"入口爪ロック");assert.equal(b.wheelAngle,0);assert.equal(c.locked,false);assert.ok(c.wheelAngle>0&&c.wheelAngle<9);assert.equal(d.phase,"出口爪ロック");near(d.wheelAngle,9);near(e.wheelAngle,18);near(e.rate,3);
});

 test("NC live zoom is display-only and never releases machine interlocks",()=>{
 const m=ready(),o={...base,kind:"line",axis:"x",length:3,depth:1,step:1,feed:1200};
 beginNC(m,o);const operation=m.automation,position=[...m.position],revision=m.revision;
 assert.ok(machineButtonPoints("lathe",m).some(p=>p.id==="zoom"));
 assert.equal(canLocalAction(m,"zoom"),true);m.zoomWorkpiece=true;
 assert.equal(canLocalAction(m,"zoom"),true);m.zoomWorkpiece=false;
 for(const id of ["clamp","unclamp","tool","store","load","mount","preview","start","nc-menu"])assert.equal(canLocalAction(m,id,{}),false,id);
 assert.equal(m.moveFiveAxes({x:1}),false);assert.deepEqual(m.position,position);assert.equal(m.revision,revision);assert.equal(m.automation,operation);assert.equal(m.running,true);
 finish(m);assert.equal(m.ncResult.ok,true);assert.equal(m.running,false);
 assert.equal(canLocalAction({...m,automation:{kind:"atc"}},"zoom"),false);
 });

test("micro gear adaptive tolerance keeps exact nominal radii and refines the outline",()=>{
 const opts={module:.5,teeth:30,bore:2},coarse=involuteGear({...opts,tolerance:.02}),fine=involuteGear({...opts,tolerance:.001});
 assert.ok(fine[0].length>coarse[0].length);
 near(Math.max(...fine[0].map(p=>Math.hypot(...p))),8);
 near(Math.min(...fine[0].map(p=>Math.hypot(...p))),6.875);
 for(const line of fine){assert.deepEqual(line[0],line.at(-1));for(let i=1;i<line.length;i++)assert.ok(Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])>1e-8);}
 assert.throws(()=>involuteGear({...opts,tolerance:0}),/許容差/);
 const tiny=planNC({...base,kind:"sketchProfile",strokes:involuteGear({module:.2,teeth:20,bore:1,tolerance:.001}),comp:"auto",depth:.1,step:.1},.1);
 assert.ok(tiny.length>0);
});
test("micro NC refuses unresolved stock before spindle starts",()=>{
 const m=ready();m.diameter=.1;
 assert.throws(()=>prepareNC(m,{...base,kind:"line",axis:"x",length:1}),/均一素材格子/);
 assert.equal(m.running,false);
 m.diameter=.2;assert.ok(prepareNC(m,{...base,kind:"line",axis:"x",length:1}).segments.length);
});

test("uniform 25 micron stock enables 0.1 mm NC tool and preserves stock serialization",()=>{
 const m=new FiveAxisMachine(.025);assert.equal(m.grid.size,6);assert.equal(m.grid.n,240);near(m.grid.pitch,.025);
 m.setTool("live-mill");m.diameter=.1;m.clampStock();const c=compoundStockPoint([0,0,0],m.stockSize,physicalBAngle(m),0);applyDatum(m,{origin:[c[0],c[1],c[2]+3],center:c.slice(0,2),angle:0,b:0,c:0,individualId:m.individualId,topMeasured:true,contacts:[]});
 const p=prepareNC(m,{...base,kind:"line",axis:"x",length:1,depth:.1,step:.1});assert.ok(p.segments.length);
 assert.throws(()=>m.exportStock(),/固定解除/);assert.ok(m.clampStock());
 const saved=m.exportStock(),restored=new FiveAxisMachine(.5);restored.clearStock();assert.ok(restored.mountStock(saved).ok);near(restored.grid.pitch,.025);
});

test("surface run optimization preserves exact faces of fine stock with shared columns",()=>{
 const m=new ManualMachine("mill",.025),g=m.grid;
 // A stepped blind cut and a through slot, with untouched shared columns.
 for(let y=110;y<119;y++)for(let x=98;x<105;x++)m.remove(x,y,200,g.n);
 for(let y=120;y<126;y++)for(let x=125;x<129;x++)m.remove(x,y,0,g.n);
 const volume=m.volume(),faces=m.faces();
 assert.ok(faces.length>6);
 m.columns=m.columns.map(r=>[...r]);
 assert.deepEqual(m.faces(),faces);
 assert.equal(m.volume(),volume);
});
