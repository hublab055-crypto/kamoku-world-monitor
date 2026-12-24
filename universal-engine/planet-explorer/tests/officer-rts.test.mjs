import test from "node:test";
import assert from "node:assert/strict";
import {mapView,makeMapTransform,markerActions,officerBriefing,installOfficerRTS} from "../officer-rts.mjs";
import {CrewMining} from "../crew-duty.mjs";
import {readFileSync} from "node:fs";
const state={landed:true,spaceAvailable:false,hull:{front:-13,rear:20,halfWidth:10.5},entities:[
 {id:"nav",map:"upper",x:-2,z:-10,name:"副官",role:"navigator"},
 {id:"guard",map:"roof",x:4,z:6,name:"保安員",role:"security"},
 {id:"miner",map:"ground",x:15,z:30,name:"採掘車",role:"miner"},
 {id:"mine",map:"ground",x:30,z:20,name:"鉱床",role:"resource"},
 {id:"c",map:"conquest",x:80,z:80,name:"拠点",role:"conquest"},
 {id:"bad",map:"upper",x:NaN,z:0}
]};
test("map layers use only valid live entities, including separate roof and conquest layers",()=>{
 assert.deepEqual(mapView(state,"upper").points.map(p=>p.id),["nav"]);
 assert.deepEqual(mapView(state,"roof").points.map(p=>p.id),["guard"]);
 assert.deepEqual(mapView(state,"ground").points.map(p=>p.id),["miner","mine"]);
 assert.deepEqual(mapView(state,"conquest").points.map(p=>p.id),["miner","mine","c"]);
 assert.equal(mapView(state,"space").available,false);
 assert.equal(mapView({...state,landed:false},"ground").points.length,0);
 const t=makeMapTransform(mapView(state,"upper").bounds,640,400);
 assert.ok(t({x:0,z:-10}).y<t({x:0,z:10}).y);
});
test("briefing responds to current duties, faults, conquest and navigation",()=>{
 const s={duties:[{name:"機関士",status:"整備中"}],warnings:["燃料低下"],inspection:"燃料 12%",conquestText:"第2波",navigation:"巡航",lastLog:"航行記録",landed:true};
 assert.match(officerBriefing(s,"duties"),/機関士： 整備中/);
 assert.match(officerBriefing(s,"condition"),/燃料 12%[\s\S]*燃料低下/);
 assert.match(officerBriefing(s,"priority"),/燃料低下/);
 assert.equal(officerBriefing(s,"conquest"),"第2波");
 assert.match(officerBriefing(s,"navigation"),/航行記録/);
 assert.match(officerBriefing({...s,warnings:[],activeConquest:true},"priority"),/攻略圏/);
 assert.deepEqual(markerActions({role:"resource"}).map(a=>a[0]),["mine-target"]);
 assert.deepEqual(markerActions({role:"unknown"}),[]);
});
test("selected mineral overrides nearer node without bypassing range or depletion",()=>{
 const miner=new CrewMining(),item={id:"excavator",arm:{}},near={id:"near",kind:"stone",x:0,z:10},far={id:"far",kind:"stone",x:80,z:0},outside={id:"outside",kind:"stone",x:121,z:0};
 miner.enabled=true;miner.pose={x:0,z:0,yaw:0,speed:0};
 let drive=0;const ctx={controller:{x:0,z:0},bodyId:"terra"},work={center:{x:0,z:0},preferredTarget:"far",cargo:()=>({bucket:{},bed:{}})};
 const args={ctx,nodes:[near,far,outside],visual:n=>n,stepDrive:p=>{drive++;return {...p,x:p.x+.02};},snapshot:()=>({bodyId:"terra"}),ground:()=>0,blocked:()=>false,work};
 miner.tickWork(.025,item,args);assert.equal(miner.target,"far");assert.ok(drive>0);
 work.preferredTarget="outside";miner.tickWork(.025,item,args);assert.equal(miner.target,"near");
 work.preferredTarget="far";args.visual=n=>n.id==="far"?null:n;miner.tickWork(.025,item,args);assert.equal(miner.target,"near");
});
test("live map selection invokes only the current selected role and rejects removed actors",()=>{
 class N{
  constructor(doc){this.ownerDocument=doc;this.children=[];this.events={};this.points={};this.width=640;this.height=400;}
  set innerHTML(s){for(const key of ["[data-modes]","[data-map-status]","canvas","[data-units]","[data-selected]","[data-actions]"])this.points[key]=new N(this.ownerDocument);}
  querySelector(k){return this.points[k];} append(n){this.children.push(n);} replaceChildren(){this.children=[];}
  addEventListener(k,f){this.events[k]=f;} setAttribute(){} getContext(){return null;}
  click(){this.events.click?.({});}
 }
 const doc={createElement:()=>new N(doc)},root=new N(doc);let current=state,calls=[];
 const ui=installOfficerRTS({root,getState:()=>current,runOrder:(id,p)=>calls.push([id,p.id])});
 ui.refresh(true);root.querySelector("[data-units]").children[0].click();
 const actions=root.querySelector("[data-actions]");actions.children[0].click();
 assert.deepEqual(calls,[["nav-on","nav"]]);
 current={...state,entities:[]};actions.children[0].click();
 assert.deepEqual(calls,[["nav-on","nav"]]);
});
test("RTS orders are delegated to the existing control handlers and real mining loop",()=>{
 const app=readFileSync(new URL("../app.mjs",import.meta.url),"utf8");
 assert.match(app,/getState:officerState,runOrder:rtsOrder/);
 assert.match(app,/canOpenOfficerCommand\(voyage\)/);
 assert.match(app,/preferredTarget:sortiePreferred/);
 assert.match(app,/el\.dispatchEvent\(new Event\("change"/);
 assert.match(app,/else el\.click\(\)/);
});
