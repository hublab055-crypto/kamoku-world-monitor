import {encodeStock} from "./workshop-parts.mjs?v=20261205-fasteners";
import {toolsFor,isTurning,isLive,ManualMachine,FiveAxisMachine,FIVE_AXIS_HOLDERS,canMachineAxis} from "./manual-machining.mjs?v=20261222-walk-clearance";
export const LOCAL_BUTTONS=Object.freeze(["clamp","unclamp","start","stop","tool","angle","load","store","inv-next","mount","preview","zoom"]);
export function nextItem(items,id){if(!items.length)return null;const index=items.findIndex(i=>i.id===id);return items[(index+1)%items.length];}
export function selectedItem(items,id){return items.find(i=>i.id===id)??null;}
export function canLocalDial(m,axis){return canMachineAxis(m,axis);}
export function canLocalAction(m,id,item){if(id==="nc-stop")return m?.automation?.kind==="nc";if(id==="zoom"&&m?.automation?.kind==="nc")return !m.inspectionGrip&&!m.pendingHolder&&(m.count()>0||!!m.zoomWorkpiece);if(!m||m.manualGripper||m.waxHotplate||m.inspectionGrip||m.automation||m.pendingHolder)return false;if(m.cRunning&&!["c-stop","mill-start","mill-stop","zoom"].includes(id))return false;switch(id){
 case "nc-menu":return !!m.fiveAxisMode&&m.tool==="live-mill"&&!m.running&&!m.cRunning&&!m.precision;
 case "probe-menu":case "probe-center":case "probe-z":case "probe-parallel":return !!m.fiveAxisMode&&m.tool==="probe"&&!m.running&&!m.cRunning&&m.clamped&&m.count()>0&&m.bAngle===0&&!m.precision;
 case "clamp":return !m.running&&!m.clamped&&m.count()>0;
 case "unclamp":return !m.running&&m.clamped&&!m.waxBond;
 case "start":return m.tool!=="probe"&&!m.running&&m.clamped&&m.count()>0&&(!isTurning(m.tool)||m.rpm>0)&&(!isLive(m.tool)||m.rpm===0);
 case "stop":return m.running;
 case "c-start":return !!m.canStartC?.();
 case "c-stop":return !!m.canStopC?.();
 case "lathe-start":return m.canStartSpindle("lathe");
 case "lathe-stop":return m.canStopSpindle("lathe");
 case "mill-start":return m.canStartSpindle("mill");
 case "mill-stop":return m.canStopSpindle("mill");
 case "tool":case "angle":return !m.running;
 case "load":return !m.running&&!m.waxBond;
 case "store":return !m.running&&!m.waxBond&&m.count()>0;
 case "preview":return !m.running&&m.count()>0;
 case "mount":return !m.running&&!m.waxBond&&!!item;
 case "inv-next":return !m.running;
 case "zoom":return m.count()>0||!!m.zoomWorkpiece;
 default:return false;
}}
export function cycleTool(m){const tools=selectableTools(m).filter(t=>!m.precision||t===(m.kind==="lathe"?"turn":"mill"));const next=tools[(tools.indexOf(m.tool)+1)%tools.length];return m.fiveAxisMode?m.beginATC(next):m.setTool(next);}
export function takeStoredWorkpiece(m,item,consume){if(!canLocalAction(m,"mount",item)||!m.empty||m.clamped)return {ok:false,message:"停止・固定解除し、機械を空にして工作品を選択してください"};const r=m.mountStock(item.stock);if(!r.ok)return r;try{if(!consume(item.id))throw Error("収納品が見つかりません");m.workpieceName=item.name;return {ok:true};}catch(e){m.clearStock();return {ok:false,message:e.message};}}
export function storeMountedWorkpiece(m,name,put){if(!canLocalAction(m,"store")||m.clamped)return {ok:false,message:"停止・固定解除してください"};try{const item=put(m.exportStock(),name||m.workpieceName||"加工品");if(!item)throw Error("収納できません");m.clearStock();return {ok:true,item};}catch(e){return {ok:false,message:e.message};}}
// Explicit removal action unlocks a stopped workpiece; restore the clamp on storage failure.
export function detachMountedWorkpiece(m,name,put){if(m.waxBond)return {ok:false,message:"ワックスを加熱剥離してから取り外してください"};if(!canLocalAction(m,"store"))return {ok:false,message:"主軸を停止してから取り外してください"};const was=m.clamped;if(was&&!m.clampStock())return {ok:false,message:"固定を解除できません"};const r=storeMountedWorkpiece(m,name,put);if(!r.ok&&was&&!m.clamped)m.clampStock();return r;}
export function selectableTools(m){return (m.fiveAxisMode?FIVE_AXIS_HOLDERS.map(h=>h.tool):toolsFor(m.kind)).filter(t=>!m.precision||t===(m.kind==="lathe"?"turn":"mill"));}
export function zoomWorkpiecePose(station,q,rotation){const largest=Math.max(q.width,q.height,q.depth);if(!Number.isFinite(largest)||largest<=0)return null;const factor=Math.min(8,Math.max(2,0.28/largest)),center=[station.x-.38,1.81,station.z+.25];return {factor,point:center.map((v,i)=>v-rotation[4+i]*q.height*factor/2)};}

// Exchange using one inventory transaction: validate incoming data before modifying either stock.
export function exchangeMountedWorkpiece(m,item,inventory,persist){
 if(m.waxBond)return {ok:false,message:"ワックスを加熱剥離してから交換してください"};
 if(!canLocalAction(m,"mount",item)||!inventory.items.some(i=>i.id===item.id))return {ok:false,message:"停止して収納品を選択してください"};
 const saved=inventory.items.slice();let staged,old=null;
 try{
  staged=m.fiveAxisMode?new FiveAxisMachine(item.stock.mode):new ManualMachine(m.kind,item.stock.mode);staged.clearStock();const r=staged.mountStock(item.stock);if(!r.ok)throw Error(r.message);
  staged.workpieceName=item.name;
  if(m.count())old=encodeStock(m);
  if(!inventory.remove(item.id))throw Error("収納品が見つかりません");
  const returned=old?inventory.add(old,m.workpieceName||"取り外したワーク"):null;
  persist();
  const revision=m.revision+1,keep=m.fiveAxisMode?{tool:m.tool,holder:m.holder,latheTool:m.latheTool,millTool:m.millTool,rpm:m.rpm,cRPM:m.cRPM,diameter:m.diameter,angle:m.angle,profileSize:m.profileSize,position:[...m.position],vrFeed:m.vrFeed,chain:m.chain,chainRack:m.chainRack,chainIndex:m.chainIndex}:{};
  if(staged.precision&&keep.tool!=="turn"){keep.tool="turn";keep.holder=FIVE_AXIS_HOLDERS[0];keep.rpm=180;delete keep.chain;delete keep.chainIndex;}
  Object.assign(m,staged,keep,{toolPostAttached:m.toolPostAttached,revision,preview:null,cachedRevision:-1,gauge:null,inspectionGrip:null,zoomWorkpiece:false});
  if(m.fiveAxisMode)m.millPosition=m.position;
  return {ok:true,returned};
 }catch(e){inventory.items.splice(0,inventory.items.length,...saved);return {ok:false,message:e.message};}
}
