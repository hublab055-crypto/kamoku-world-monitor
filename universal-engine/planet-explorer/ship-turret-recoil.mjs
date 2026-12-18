/** Cosmetic fictional emitter animation, using the simulation clock. */
export const RECOIL_BACK_SECONDS=.10;
export const RECOIL_RETURN_SECONDS=.50;
const clamp01=x=>Math.max(0,Math.min(1,x));
export function recoilAmount(state,now){
 if(!state||!Number.isFinite(now))return 0;
 const t=Math.max(0,now-state.startedAt);
 if(t<RECOIL_BACK_SECONDS){
  const u=clamp01(t/RECOIL_BACK_SECONDS),ease=1-(1-u)**3;
  return state.from+(1-state.from)*ease;
 }
 const u=clamp01((t-RECOIL_BACK_SECONDS)/RECOIL_RETURN_SECONDS);
 return 1-u*u*(3-2*u);
}
export function restartRecoil(previous,now){return {startedAt:now,from:recoilAmount(previous,now)};}
// Scene-only translation along local +Z (opposite the fictional emitter direction).
export function recoilOffset(kind,amount){
 const travel=kind==="pulse"?.34:kind==="ciws"?.13:0;
 return travel*clamp01(Number.isFinite(amount)?amount:0);
}
