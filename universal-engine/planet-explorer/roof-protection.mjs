// Game-scale thermal model. Area is effective Cd*A in m², forces in N.
export const roofShieldClosed=status=>["ascent","entry","atmosphere","vtol","touchdown"].includes(status);
const limit=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(n,max)):0;
export function restoreRoof(v,s){
 return {travel:Number.isFinite(s?.travel)?limit(s.travel,1):Number(roofShieldClosed(v.status)),temperature:limit(s?.temperature??20,1800),drag:0};
}
export function advanceRoof(v,dt){
 const r=v.roofProtection,closed=roofShieldClosed(v.status);
 r.travel=limit(r.travel+(closed?1:-1)*dt/2.4,1);
 const t=r.travel,seal=t*t*(3-2*t),p=limit(v.stageProgress,1);
 let h=v.airAltitude,speed=Math.hypot(v.airSpeed||0,v.airVerticalVelocity||0);
 // Guided flight has no metric velocity until transition to local flight.
 if(v.status==="entry"&&!v.monitorBelly){h=700+79000*(1-p)**2;speed=7600*(1-p);}
 if(v.status==="ascent"){h=80000*p*p;speed=6000*p;}
 const rho=closed?1.225*Math.exp(-limit(h,200000)/8000):0;
 const q=.5*rho*speed**2;
 r.drag=q*(.8+14*(1-seal));
 // Convective heating scales with sqrt(density) * speed³; radiative cooling with T⁴.
 const heat=.00018*Math.sqrt(rho)*speed**3*(1-.85*seal);
 const loss=.82*5.67e-8*((r.temperature+273)**4-293**4)+85*(r.temperature-20);
 r.temperature=limit(r.temperature+dt*(heat-loss)/4200,1800);
}
