import {machineAxisValue} from "./manual-machining.mjs?v=20261205-fasteners";
const states=new WeakMap();
export const LINEAR_AXES=Object.freeze([0,1,2,5,6,7]);
export function coordinateState(m){let s=states.get(m);if(!s){s={mode:"ABS",offsets:{}};states.set(m,s);}return s;}
export function setCoordinateMode(m,mode){const s=coordinateState(m);if(mode==="INT"){s.offsets=Object.fromEntries(LINEAR_AXES.map(a=>[a,machineAxisValue(m,a)]));s.mode="INT";}else if(mode==="ABS")s.mode="ABS";return s;}
export function coordinateValue(m,axis){const s=coordinateState(m),v=machineAxisValue(m,axis);return s.mode==="INT"&&LINEAR_AXES.includes(axis)?v-(s.offsets[axis]??0):v;}
export function axisCaption(m,axis){return m.kind==="lathe"?({0:"刃物 Y",1:"刃物 X",2:"高さ",3:"C",4:"RPM",5:"台 X",6:"台 Y",7:"主軸 Z"}[axis]??""):"XYZ"[axis]??"";}
export function isDoubleTap(previous,next){return !!previous&&next.time-previous.time>=0&&next.time-previous.time<=350&&Math.hypot(next.x-previous.x,next.y-previous.y)<=24;}
