import {machineAxisValue} from "./manual-machining.mjs?v=20261206-shared-atc";
const states=new WeakMap();
export const LINEAR_AXES=Object.freeze([0,1,2,5,6,7]);
export const COORDINATE_AXES=Object.freeze([...LINEAR_AXES,3,8]);
export function coordinateState(m){let s=states.get(m);if(!s){s={mode:"ABS",offsets:{},absOffsets:{}};states.set(m,s);}return s;}
const axesFor=m=>m.kind==="lathe"?COORDINATE_AXES:[0,1,2];
export function resetAbsolute(m,axis){const s=coordinateState(m),axes=axesFor(m);for(const a of axis===undefined?axes:axes.includes(axis)?[axis]:[])s.absOffsets[a]=machineAxisValue(m,a);s.mode="ABS";return s;}
export function setCoordinateMode(m,mode){const s=coordinateState(m);if(mode==="INT"){s.offsets=Object.fromEntries(axesFor(m).map(a=>[a,machineAxisValue(m,a)]));s.mode="INT";}else if(mode==="ABS")s.mode="ABS";return s;}
export function coordinateValue(m,axis){const s=coordinateState(m),v=machineAxisValue(m,axis);if(!axesFor(m).includes(axis))return v;return v-((s.mode==="INT"?s.offsets:s.absOffsets)[axis]??0);}
export function axisCaption(m,axis){return m.kind==="lathe"?({0:"刃物 Y",1:"刃物 X",2:"高さ",3:"C",4:"RPM",5:"台 X",6:"台 Y",7:"主軸 Z",8:"B"}[axis]??""):"XYZ"[axis]??"";}
export function isDoubleTap(previous,next){return !!previous&&next.time-previous.time>=0&&next.time-previous.time<=350&&Math.hypot(next.x-previous.x,next.y-previous.y)<=24;}
