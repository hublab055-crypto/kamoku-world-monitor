import {datumTarget} from "./machining-datum.mjs?v=20261206-cell";
// Simulated spindle instrumentation and editable teach program. No physical sensor/PLC connection.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function sampleMachineLoad(m,previous={},dt=.05){
 dt=clamp(Number(dt)||0,0,.25);
 const live=String(m.tool).startsWith("live-")||m.kind==="mill",spindleRPM=m.running&&live?480:0,cRPM=m.cRunning?m.cRPM:m.running&&!live?m.rpm:0;
 const event=m.cutEvent,changed=event&&event.id!==previous.eventId,removed=changed?Math.max(0,event.removed||0):0;
 const force=clamp(removed/Math.max(dt,.025)*.08,0,1800),factor=Math.exp(-dt*5);
 const cutting=Math.max(force,(previous.cutting||0)*factor),spindleN=spindleRPM?8+cutting:0,cN=cRPM?12+cutting*(live ? .55 : 1):0;
 const spindleNm=spindleN*Math.max(.00025,(m.diameter||20)*.0005),cNm=cN*Math.max(.001,(m.stockSize||120)*.0005);
 return {eventId:event?.id??previous.eventId,cutting,spindleRPM,cRPM,spindleN,cN,spindleNm,cNm,spindlePct:clamp(spindleNm/12*100,0,100),cPct:clamp(cNm/80*100,0,100)};
}
export const TEACH_OPS=Object.freeze({moveDatum:"G54座標送り",setDiameter:"工具径",moveFiveAxes:"XYZBC送り",beginATC:"ATC工具交換",clampStock:"固定／解除",startSpindle:"主軸起動",stopSpindle:"主軸停止",startC:"C軸起動",stopC:"C軸停止",setRPM:"旋削RPM",setCRPM:"C軸RPM",setAngle:"工具角度",setProfileSize:"工具C/R",stop:"全軸停止"});
const copy=x=>JSON.parse(JSON.stringify(x));
export function teachStart(m){const d=m.workDatum;if(!d||!d.topMeasured||d.individualId!==m.individualId||m.bAngle!==d.b||Math.abs(m.cAngle-d.c)>1e-6||m.tool==="probe")return null;const a=d.angle*Math.PI/180,x=m.position[0]-d.origin[0],y=m.position[1]-d.origin[1];return {xyz:[x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a),m.position[2]-d.origin[2]],angle:d.angle,tool:m.tool,diameter:m.diameter,rpm:m.rpm,cRPM:m.cRPM,profile:m.profileSize,toolAngle:m.angle,shape:d.shape,origin:d.originMode??(Math.hypot(d.origin[0]-d.center[0],d.origin[1]-d.center[1])<1e-6?"center":"corner"),b:m.bAngle,c:m.cAngle};}
export function installTeachCommands(m){if(typeof m.moveDatum!=="function")m.moveDatum=function(xyz){const p=datumTarget(this,xyz),d=p.map((v,i)=>v-this.position[i]);return this.moveFiveAxes({x:d[0],y:d[1],z:d[2]});};if(typeof m.setDiameter!=="function")m.setDiameter=function(value){if(this.running||this.cRunning||this.automation||!Number.isFinite(value)||value<.5||value>40)return false;this.diameter=value;return true;};}
export function validateTeach(p){
 if(!p||!Array.isArray(p.nodes)||!Array.isArray(p.links)||p.nodes.length>1000||p.links.length>1000)return false;
 if(p.start!=null){const s=p.start;if(!Array.isArray(s.xyz)||s.xyz.length!==3||!s.xyz.every(Number.isFinite)||typeof s.tool!=="string"||![s.angle,s.diameter,s.rpm,s.cRPM,s.profile,s.toolAngle,s.b,s.c].every(Number.isFinite)||!["circle","box"].includes(s.shape)||s.origin!=null&&!["center","corner"].includes(s.origin))return false;}
 const ids=new Set();for(const n of p.nodes){if(typeof n.id!=="string"||ids.has(n.id)||!Object.hasOwn(TEACH_OPS,n.op)||!Array.isArray(n.args)||!Number.isFinite(n.delay)||n.delay<0||n.delay>600)return false;ids.add(n.id);
 const a=n.args,finite=x=>typeof x==="number"&&Number.isFinite(x);
 if(n.op==="moveDatum"){if(a.length!==1||!Array.isArray(a[0])||a[0].length!==3||!a[0].every(finite))return false;}
 else if(n.op==="moveFiveAxes"){if(a.length!==1||!a[0]||typeof a[0]!=="object"||Array.isArray(a[0])||Object.entries(a[0]).some(([k,v])=>!["x","y","z","b","c"].includes(k)||!finite(v)))return false;}
 else if(n.op==="beginATC"){if(a.length!==1||typeof a[0]!=="string")return false;}
 else if(["startSpindle","stopSpindle"].includes(n.op)){if(a.length!==1||!["lathe","mill"].includes(a[0]))return false;}
 else if(n.op==="clampStock"){if(a.length!==1||typeof a[0]!=="boolean")return false;}
 else if(n.op.startsWith("set")){if(a.length!==1||!finite(a[0]))return false;}
 else if(a.length)return false;
 }
 const next=new Map(),prev=new Set();for(const e of p.links){if(!ids.has(e.from)||!ids.has(e.to)||e.from===e.to||next.has(e.from)||prev.has(e.to))return false;next.set(e.from,e.to);prev.add(e.to);}
 for(const id of ids){const seen=new Set();let q=id;while(next.has(q)){if(seen.has(q))return false;seen.add(q);q=next.get(q);}}
 return p.entry===null||ids.has(p.entry);
}
export class TeachProgram{
 constructor(m){installTeachCommands(m);this.m=m;this.program={version:1,name:"加工プログラム",entry:null,nodes:[],links:[]};this.mode="idle";this.depth=0;this.serial=0;this.last=0;this.cursor=null;this.wait=0;this.error="";this.tail=null;this.completed=false;this.replayAngle=0;
 for(const op of Object.keys(TEACH_OPS)){const original=m[op];if(typeof original!=="function")continue;const self=this;m[op]=function(...args){const outer=self.depth++===0;try{const wasRunning=this.running||this.cRunning,ok=original.apply(this,args);if(outer&&(ok||op==="stop"&&wasRunning)&&self.mode==="record"&&!m.cAdvancing)self.append(op,op==="clampStock"?[this.clamped]:args);return ok;}finally{self.depth--;}};}
 }
 record(){if(this.mode!=="idle"||this.m.automation||this.m.running||this.m.cRunning)return false;this.mode="record";this.program={version:1,name:this.program.name,entry:null,nodes:[],links:[],start:teachStart(this.m)};this.serial=0;this.last=performance.now();this.tail=null;this.error="";return true;}
 append(op,args){if(this.program.nodes.length>=1000){this.stop();this.error="記録上限";return;}const now=performance.now(),id="N"+(++this.serial),n={id,op,args:copy(args),delay:clamp((now-this.last)/1000,0,600)};this.last=now;this.program.nodes.push(n);if(this.tail)this.program.links.push({from:this.tail,to:id});else this.program.entry=id;this.tail=id;}
 stop(){if(this.mode==="play"){this.m.stop();this.completed=false;this.error="停止";}this.mode="idle";this.cursor=null;}
 load(p){if(this.mode!=="idle"||!validateTeach(p))return false;this.program=copy(p);return true;}
 prune(from,to){if(this.mode!=="idle")return false;this.program.links=this.program.links.filter(e=>e.from!==from||e.to!==to);return true;}
 graft(from,to){if(this.mode!=="idle")return false;const p=copy(this.program);p.links=p.links.filter(e=>e.from!==from&&e.to!==to);p.links.push({from,to});return this.load(p);}
 remove(id){if(this.mode!=="idle")return false;const p=copy(this.program);p.nodes=p.nodes.filter(n=>n.id!==id);p.links=p.links.filter(e=>e.from!==id&&e.to!==id);if(p.entry===id)p.entry=null;return this.load(p);}
 edit(id,args,delay){const p=copy(this.program),n=p.nodes.find(n=>n.id===id);if(!n)return false;n.args=args;n.delay=delay;return this.load(p);}
 addNode(op,args,delay){const p=copy(this.program);let i=1;while(p.nodes.some(n=>n.id==="N"+i))i++;const id="N"+i;p.nodes.push({id,op,args,delay});if(!p.entry)p.entry=id;return this.load(p);}
 entry(id){const p=copy(this.program);p.entry=id;return this.load(p);}
 play({angle=0}={}){if(!Number.isFinite(angle))return false;if(this.mode!=="idle"||!this.program.entry||!validateTeach(this.program)||this.m.automation||this.m.running||this.m.cRunning)return false;this.mode="play";this.completed=false;this.replayAngle=angle;this.error="";this.cursor=this.program.entry;this.wait=this.program.nodes.find(n=>n.id===this.cursor).delay;return true;}
 tick(dt){if(this.mode!=="play"||this.m.automation)return;this.wait-=Math.min(.1,Math.max(0,dt));if(this.wait>0)return;const n=this.program.nodes.find(n=>n.id===this.cursor);if(!n){this.stop();return;}try{const args=copy(n.args);if(n.op==="moveFiveAxes"&&this.replayAngle){const d=args[0],a=this.replayAngle*Math.PI/180,x=d.x??0,y=d.y??0;d.x=x*Math.cos(a)-y*Math.sin(a);d.y=x*Math.sin(a)+y*Math.cos(a);}const result=n.op==="clampStock"?(this.m.clamped===args[0]||this.m.clampStock()):this.m[n.op](...args);if(n.op!=="stop"&&!result)throw Error(n.id+" "+TEACH_OPS[n.op]+" 実行不可");const next=this.program.links.find(e=>e.from===n.id)?.to;if(!next){this.mode="idle";this.cursor=null;this.m.stop();this.completed=true;return;}this.cursor=next;this.wait=this.program.nodes.find(n=>n.id===next).delay;}catch(e){this.stop();this.error=e.message;}}
}
