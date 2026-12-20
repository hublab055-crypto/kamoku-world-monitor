import {beginDatum} from "./machining-datum.mjs";
import {beginNC} from "./machining-nc.mjs";
// The factory holds the same lathe instance as the manual UI. User controls
// are hidden while leased, but the existing animation/update loop still runs.
export function createFactoryMachine({m,state,ready,close,programs,currentNC,report=()=>{}}){
 return {
  programs(){return JSON.parse(JSON.stringify(programs()));},
  currentNC(){const o=currentNC();if(!o.comp)o.comp=o.kind==="sketchProfile"?"auto":"center";return JSON.parse(JSON.stringify(o));},
  acquire(){
   if(state.locked||!ready()||!m.empty||m.count()||m.customTool)throw Error("複合加工機を停止・固定解除して空にしてください");
   close();
   state.locked=true;state.result=null;
  },
  execute(op,job){
   if(!state.locked||m.individualId!==job.id||!m.count())throw Error("加工機の個体IDまたは占有状態が不一致");
   if(m.automation||m.running||m.cRunning)throw Error("前工程が終了していません");
   const start=(kind,action,verify)=>{
    state.result=null;
    if(action()===false)throw Error("設備工程を開始できません: "+op);
    if(!m.automation){verify?.();return;}
    return ()=>{
     if(m.individualId!==job.id)throw Error("加工中に個体が変更されました");
     if(m.automation)return false;
     const r=state.result;
     if(!r?.ok||r.kind!==kind)throw Error(r?.message??"設備工程が中断されました");
     verify?.();return true;
    };
   };
   if(op==="clamp"){if(!m.clamped&&!m.clampStock())throw Error("素材固定不可");return;}
   if(op==="probeTool"||op==="cutTool"){
    const tool=op==="probeTool"?"probe":"live-mill";
    return start("atc",()=>m.beginATC(tool),()=>{if(m.tool!==tool||m.pendingHolder)throw Error("工具交換不一致");});
   }
   if(op==="datum")return start("probe",()=>beginDatum(m,{shape:job.shape,count:8}),()=>{if(!m.workDatum?.topMeasured||m.workDatum.individualId!==job.id)throw Error("G54原点測定失敗");});
   if(op==="nc")return start("nc",()=>beginNC(m,job.nc),()=>{if(!m.ncResult?.ok||m.ncResult.qrResults?.some(q=>!q.ok))throw Error("NCまたはQR検証不合格");});
   if(op==="inspect"){
    if(!m.ncResult?.ok||m.position[2]<299.999||(m.bAngle!==0||Math.abs(Math.sin((m.cAngle??0)*Math.PI/360))>=1e-7))throw Error("NC完了・Z退避・B=0を確認してください");
    const p=m.previewPart(),dims=[p.width,p.height,p.depth].map(d=>d*1000);
    if(!dims.every(d=>Number.isFinite(d)&&d>0))throw Error("加工品形状を検出できません");
    if(job.tolerance&&Math.abs(dims[0]-job.tolerance.width)>job.tolerance.plusMinus)throw Error("外形幅検査不合格: "+dims[0].toFixed(3)+" mm");
    report("無人製造 検査: "+dims.map(d=>d.toFixed(3)).join(" × ")+" mm");return;
   }
   if(op==="unclamp"){
    if(m.position[2]<299.999||(m.bAngle!==0||Math.abs(Math.sin((m.cAngle??0)*Math.PI/360))>=1e-7)||m.clamped&&!m.clampStock())throw Error("固定解除不可。Z退避・B=0を確認");return;
   }
   throw Error("未対応の工場ノード");
  },
  release(aborted){
   if(!state.locked)return;
   try{
    if(aborted){
     m.stop();
     // ATC/probe were not committed until completion. Cancel their simulated
     // trajectory without moving axes or releasing the clamped stock.
     if(m.automation){m.automation=null;m.pendingHolder=null;m.atcPhase="locked";}
    }
   }finally{state.locked=false;state.result=null;}
  }
 };
}
