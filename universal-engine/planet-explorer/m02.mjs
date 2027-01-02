// M02 shares the M01 cockpit, joints, couplings and folded parking envelope.
import {jetPlume} from "./m01-exhaust.mjs";
export const M02_LOADOUT=Object.freeze({hand:"autocannon",left:"sword",shoulder:"missile"});
export const M02_PROFILE=Object.freeze({frame:"M02",name:"M-02 中型高機動戦闘機体",mass:6900,
 airSpeed:2250,spaceSpeed:18000,boostDelay:.35,acceleration:1.75,boostCost:.56});
export const frameLabel=item=>item?.spec?.frame==="M02"?"M-02":"M-01";

export function updateWings(previous,q,dt){
 if(q.spec?.frame!=="M02")return q;
 const flying=q.space||q.lift>3;
 const open=flying&&q.flightEngaged&&!q.inWater&&q.thrust;
 const prior=previous.wingSpread||0;
 q.wingSpread=flying?Math.max(0,Math.min(1,prior+dt*(open?1.7:-2.4))):0;
 return q;
}

// Telescoping outer spars slide out as each root rotates from vertical to swept.
export function interceptorPack(k,y,p,{box,cyl,armor,steel,dark,orange,blue,silver}){
 const t=p.wingSpread||0,angle=-Math.PI/2+t*1.24;
 const c=Math.cos(angle),s=Math.sin(angle),root=.89,hinge=y+.48;
 const panel=(u,v,z,w,h,d,color)=>({
  ...box(k*(root+c*u-s*v),hinge+s*u+c*v,z,w,h,d,color),rz:k*angle
 });
 const out=[
  box(k*.85,y+.06,.82,.46,.96,.39,steel),
  box(k*.89,y+.18,1.03,.43,.74,.1,armor),
  cyl(k*.89,hinge,1.23,.29,.16,.29,silver,"y"),
  panel(.54,0,1.24,1.15,.71,.13,dark),
  panel(.54,.04,1.32,1.08,.54,.065,armor),
  panel(.52,.31,1.35,1.04,.055,.05,orange),
  panel(.56+.93*t,0,1.15,1.04,.48,.085,steel),
  panel(.56+1.8*t,0,1.05,1.04,.29,.085,armor),
  panel(.98+1.8*t,0,1.10,.14,.3,.045,k===1?blue:orange),
  cyl(k*.93,y-.42,.97,.38,.48,.38,dark,"y"),
  cyl(k*.93,y-.42,.97,.4,.08,.4,orange,"y"),
  cyl(k*.93,y-.67,.97,.36,.07,.36,silver,"y"),
  cyl(k*.93,y-.714,.97,.29,.02,.29,blue,"y")
 ];
 for(let j=0;j<3;j++)out.push(box(k*.89,y+.25-j*.12,1.101,.29,.047,.033,dark));
 if(p.thrust||p.diving&&p.boost)out.push(jetPlume(k*.93,y-.73,.97,p,k));
 return out;
}
