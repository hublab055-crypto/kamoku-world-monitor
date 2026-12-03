import {toolsFor,isTurning,isLive} from "./manual-machining.mjs?v=20261203-local-controls";
export const LOCAL_BUTTONS=Object.freeze(["clamp","unclamp","start","stop","tool","angle","load","store","inv-next","mount","preview","zoom"]);
export function nextItem(items,id){if(!items.length)return null;const index=items.findIndex(i=>i.id===id);return items[(index+1)%items.length];}
export function selectedItem(items,id){return items.find(i=>i.id===id)??null;}
export function canLocalDial(m,axis){if(!m||m.inspectionGrip)return false;if(axis===3)return m.kind==="lathe"&&!m.running&&m.rpm===0&&(isTurning(m.tool)||isLive(m.tool));if(axis===4)return m.kind==="lathe"&&isTurning(m.tool);return axis>=0&&axis<3;}
export function canLocalAction(m,id,item){if(!m||m.inspectionGrip)return false;switch(id){
 case "clamp":return !m.running&&!m.clamped&&m.count()>0;
 case "unclamp":return !m.running&&m.clamped;
 case "start":return !m.running&&m.clamped&&m.count()>0&&(!isTurning(m.tool)||m.rpm>0)&&(!isLive(m.tool)||m.rpm===0);
 case "stop":return m.running;
 case "tool":case "angle":case "load":return !m.running;
 case "store":case "preview":return !m.running&&!m.clamped&&m.count()>0;
 case "mount":return !m.running&&!m.clamped&&m.empty&&!!item;
 case "inv-next":return !m.running;
 case "zoom":return m.count()>0||!!m.zoomWorkpiece;
 default:return false;
}}
export function cycleTool(m){const tools=toolsFor(m.kind).filter(t=>!m.precision||t===(m.kind==="lathe"?"turn":"mill"));return m.setTool(tools[(tools.indexOf(m.tool)+1)%tools.length]);}
export function takeStoredWorkpiece(m,item,consume){if(!canLocalAction(m,"mount",item))return {ok:false,message:"停止・固定解除し、機械を空にして工作品を選択してください"};const r=m.mountStock(item.stock);if(!r.ok)return r;try{if(!consume(item.id))throw Error("収納品が見つかりません");m.workpieceName=item.name;return {ok:true};}catch(e){m.clearStock();return {ok:false,message:e.message};}}
export function storeMountedWorkpiece(m,name,put){if(!canLocalAction(m,"store"))return {ok:false,message:"停止・固定解除してください"};try{const item=put(m.exportStock(),name||m.workpieceName||"加工品");if(!item)throw Error("収納できません");m.clearStock();return {ok:true,item};}catch(e){return {ok:false,message:e.message};}}
export function zoomWorkpiecePose(station,q,rotation){const largest=Math.max(q.width,q.height,q.depth);if(!Number.isFinite(largest)||largest<=0)return null;const factor=Math.min(8,Math.max(2,0.28/largest)),center=[station.x-.38,1.81,station.z+.25];return {factor,point:center.map((v,i)=>v-rotation[4+i]*q.height*factor/2)};}
