import {machineAxisValue} from "./manual-machining.mjs?v=20261206-shared-atc";
const states=new WeakMap();
export const LINEAR_AXES=Object.freeze([0,1,2,5,6,7]);
export const COORDINATE_AXES=Object.freeze([...LINEAR_AXES,3,8]);
export function coordinateState(m){let s=states.get(m);if(!s){s={mode:"ABS",offsets:{},absOffsets:{}};states.set(m,s);}return s;}
const axesFor=m=>m.kind==="lathe"?COORDINATE_AXES:[0,1,2];
export function resetAbsolute(m,axis){const s=coordinateState(m),axes=axesFor(m);if(s.probeZ&&(axis===undefined||axis===7)){delete s.probeZ;delete m.probeZResult;delete s.absOffsets[7];}if(s.datum){m.workDatum=null;delete m.probeZResult;s.absOffsets={};s.datum=false;}for(const a of axis===undefined?axes:axes.includes(axis)?[axis]:[])s.absOffsets[a]=machineAxisValue(m,a);s.mode="ABS";return s;}
export function setCoordinateMode(m,mode){const s=coordinateState(m);if(mode==="INT"){s.offsets=Object.fromEntries(axesFor(m).map(a=>[a,machineAxisValue(m,a)]));s.mode="INT";}else if(mode==="ABS")s.mode="ABS";return s;}
export function coordinateValue(m,axis){const s=coordinateState(m),v=machineAxisValue(m,axis);if(!axesFor(m).includes(axis))return v;const d=m.workDatum;if(s.probeZ&&(s.probeZ.individualId!==m.individualId||s.probeZ.b!==m.bAngle||s.probeZ.c!==m.cAngle)){delete s.probeZ;delete s.absOffsets[7];delete m.probeZResult;}if(s.mode==="ABS"&&s.datum&&axis>=5&&axis<=7){if(!d||d.individualId!==m.individualId||d.b!==m.bAngle||Math.abs(d.c-m.cAngle)>1e-6)return v;const a=d.angle*Math.PI/180,x=m.position[0]-d.origin[0],y=m.position[1]-d.origin[1];return axis===5?x*Math.cos(a)+y*Math.sin(a):axis===6?-x*Math.sin(a)+y*Math.cos(a):m.position[2]-d.origin[2];}return v-((s.mode==="INT"?s.offsets:s.absOffsets)[axis]??0);}
export function axisCaption(m,axis){return m.kind==="lathe"?({0:"刃物 Y",1:"刃物 X",2:"高さ",3:"C",4:"RPM",5:"台 X",6:"台 Y",7:"主軸 Z",8:"B"}[axis]??""):"XYZ"[axis]??"";}
export function isDoubleTap(previous,next){return !!previous&&next.time-previous.time>=0&&next.time-previous.time<=350&&Math.hypot(next.x-previous.x,next.y-previous.y)<=24;}
