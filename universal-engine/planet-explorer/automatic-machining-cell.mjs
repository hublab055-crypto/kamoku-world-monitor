import {beginDatum,datumTarget} from "./machining-datum.mjs?v=20261206-cell";
import {validateTeach} from "./machining-teach.mjs?v=20261206-cell";
import {FIVE_AXIS_HOLDERS,COMPOUND_TRAVEL} from "./manual-machining.mjs?v=20261206-shared-atc";
const copy=x=>JSON.parse(JSON.stringify(x)),ok=(b,msg)=>{if(!b)throw Error(msg);};
export const CELL_PHASES={idle:"停止",load:"ワーク供給",probeTool:"プローブ交換",probe:"自動芯出し",cutTool:"加工工具交換",position:"加工開始位置",run:"教示加工",unload:"完成品収納",done:"完了",fault:"異常停止"};
export function validateCellProgram(p,options){
 if(!validateTeach(p)||!p.entry||!p.start)throw Error("G54設定後、安全な開始位置でRECしたプログラムを選択してください");
 if(!Number.isInteger(options.count)||options.count>(8)||options.count<(options.shape==="box"?7:4)||!Number.isFinite(options.zOffset))throw Error("上面を含む測定点数と高さを確認");const s=p.start;if(s.b!==0||Math.abs(s.c)>1e-6||s.xyz[2]<5-1e-8||s.shape!==options.shape||(s.origin??"center")!==options.origin||s.tool==="probe"||!FIVE_AXIS_HOLDERS.some(h=>h.tool===s.tool))throw Error("B/C=0、測定形状一致、G54 Z+5 mm以上の開始位置が必要");
 const nodes=new Map(p.nodes.map(n=>[n.id,n])),next=new Map(p.links.map(e=>[e.from,e.to]));let id=p.entry;
 while(id){const n=nodes.get(id);if(n.op==="clampStock"&&n.args[0]===false)throw Error("自動加工内での固定解除は不可");if(n.op==="beginATC"&&n.args[0]==="probe")throw Error("プローブはセルが管理します");id=next.get(id);}
 return true;
}
export class AutomaticCell{
 constructor(m,teach,{find,mount,unload,checkpoint=()=>{},report=()=>{}}){Object.assign(this,{m,teach,find,mount,unload,checkpoint,report});this.phase="idle";this.queue=[];this.finished=[];this.current=null;this.error="";this.active=false;}
 start({program,ids,includeMounted=false,options,name="完成品"}){
  if(this.active||this.teach.mode!=="idle"||this.m.running||this.m.cRunning||this.m.automation||this.m.inspectionGrip)throw Error("停止状態で開始してください");
  validateCellProgram(program,options);
  if(!Array.isArray(ids)||ids.length+Number(includeMounted)>32||new Set(ids).size!==ids.length||!ids.length&&!includeMounted)throw Error("加工する個体を1～32個選択");
  if(!!this.m.count()!==!!includeMounted)throw Error("装着中のワークを対象に含めるか、先に収納してください");
  if(includeMounted&&this.m.precision)throw Error("解析1μm素材は未対応");
  for(const id of ids){const item=this.find(id);if(!item||item.stock.mode==="micron"||item.id===this.m.individualId)throw Error("対象素材が見つからないか非対応");}
  this.program=copy(program);this.options=copy(options);this.name=String(name||"完成品").slice(0,28);this.queue=[...ids];if(includeMounted)this.queue.unshift(this.m.individualId);this.total=this.queue.length;this.finished=[];this.current=null;this.error="";this.active=true;this.phase="load";this.stage=0;this.report("自動加工開始 "+this.total+"個");
 }
 abort(reason="ユーザー停止"){if(!this.active)return;this.teach.stop();this.m.stop();if(this.m.automation){this.m.automation=null;this.m.pendingHolder=null;this.m.atcPhase="locked";}this.active=false;this.phase="fault";this.error=reason;this.report(reason);}
 automationResult(result){if(this.active&&!result.ok)this.abort(result.message||result.kind+" サイクル失敗");}
 tick(){
  if(!this.active||this.m.automation)return;
  const m=this.m;
  try{
   switch(this.phase){
    case "load":{
     if(!this.queue.length){this.active=false;this.phase="done";this.report("自動加工完了 "+this.finished.length+"個");return;}
     this.current=this.queue[0];if(m.count()){ok(m.individualId===this.current,"予定外のワークが装着されています");if(!m.clamped)ok(m.clampStock(),"固定失敗");this.checkpoint();}
     else{ok(this.find(this.current),"予定素材が収納にありません");ok(this.mount(this.current),"ワーク供給失敗");this.phase="probeTool";return;}
     this.phase="probeTool";return;
    }
    case "probeTool":
     ok(m.individualId===this.current&&m.clamped&&m.count(),"個体・固定確認失敗");
     if(m.bAngle!==0||Math.abs(m.cAngle)>1e-6){ok(m.moveFiveAxes({z:300-m.position[2]}),"退避失敗");ok(m.setBAngle(0)&&m.setCAngle(0),"B/C原点復帰失敗");}
     ok(m.beginATC("probe"),"プローブ交換失敗");this.phase="probe";return;
    case "probe":
     ok(m.tool==="probe","プローブ未装着");beginDatum(m,this.options);this.phase="cutTool";return;
    case "cutTool":
     ok(m.workDatum?.individualId===this.current,"加工原点設定失敗");
     ok(m.workDatum.topMeasured,"上面測定を含むサイクルを選択");
     ok(m.beginATC(this.program.start.tool),"加工工具交換失敗");this.phase="position";this.stage=0;return;
    case "position":{
     const s=this.program.start;ok(m.tool===s.tool&&m.clamped,"工具・固定不一致");const d=m.workDatum,angle=d.angle-s.angle;
     if(Math.abs(angle)>.05&&this.program.nodes.some(n=>n.op==="moveFiveAxes"&&(n.args[0].b||n.args[0].c)||n.op==="startC"))throw Error("角度補正とB/C同時動作は未対応");
     const target=datumTarget(m,s.xyz);ok(target[2]>=d.origin[2]+5-1e-8,"加工開始高さ不足");
     if(this.stage===0){ok(m.setDiameter(s.diameter)&&m.setRPM(s.rpm)&&m.setCRPM(s.cRPM)&&m.setProfileSize(s.profile)&&m.setAngle(s.toolAngle),"工具設定失敗");ok(m.moveFiveAxes({z:300-m.position[2]}),"Z退避失敗");this.stage++;return;}
     if(this.stage===1){ok(m.moveFiveAxes({x:target[0]-m.position[0],y:target[1]-m.position[1]}),"XY位置決め失敗");this.stage++;return;}
     ok(m.moveFiveAxes({z:target[2]-m.position[2]}),"Z位置決め失敗");this.before=m.volume();ok(this.teach.load(this.program)&&this.teach.play({angle}),"教示再生開始失敗");this.phase="run";return;
    }
    case "run":
     if(this.teach.mode==="play")return;
     ok(this.teach.completed&&!this.teach.error,this.teach.error||"教示加工が完了していません");
     ok(m.individualId===this.current&&m.count()&&m.clamped,"加工品の個体・固定異常");
     ok(m.volume()<this.before-1e-8,"材料除去なし：加工内容を確認");
     this.checkpoint();m.stop();ok(this.unload(this.name+" "+String(this.finished.length+1).padStart(3,"0")),"完成品収納失敗");this.phase="unload";return;
    case "unload":
     ok(!m.count()&&this.find(this.current),"収納完了を確認できません");
     this.finished.push(this.current);this.queue.shift();this.current=null;this.phase="load";return;
   }
  }catch(e){this.abort(e.message);}
 }
}
