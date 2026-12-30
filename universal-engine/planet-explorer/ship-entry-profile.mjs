/** Game-scale atmospheric approach. The profile compresses orbital descent into
 * a playable interval; speed/heat are illustrative, not engineering telemetry. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const ENTRY_SECONDS=18;
export const ENTRY_START_M=100000;
export const ENTRY_EXIT_M=700;
export const ENTRY_EXIT_SPEED=125;
export function entryProfile(progress,pressure=1){
 const p=clamp(Number.isFinite(progress)?progress:0);
 const air=clamp(Number.isFinite(pressure)?pressure:0,0,2);
 const altitudeM=ENTRY_EXIT_M*Math.pow(ENTRY_START_M/ENTRY_EXIT_M,Math.pow(1-p,1.38));
 const speedMps=ENTRY_EXIT_SPEED+(7400-ENTRY_EXIT_SPEED)*Math.pow(1-p,2.4);
 // Plasma grows in denser air, then dies as the ship slows. Zero atmosphere
 // cannot produce a red-hot shock layer; thin atmospheres have weaker glow.
 const heat=clamp(Math.pow(air,.38)*smooth((p-.07)/.26)*(1-smooth((p-.48)/.44)));
 const airStrength=clamp(Math.pow(air,.35));
 const sky=airStrength*smooth((p-.15)/.68);
 const cloud=airStrength*smooth((p-.40)/.20)*(1-smooth((p-.76)/.19));
 const pitchDeg=-18*Math.sin(Math.PI*p);
 const label=p<.18?"惑星接近":p<.53?(air>0?"大気圏突入・加熱":"真空降下"):
  p<.74?(air>.1?"雲海・減速":"降下・減速"):p<.94?"地形接近":air>0?"空力航行へ移行":"推進飛行へ移行";
 return {progress:p,altitudeM,speedMps,heat,sky,cloud,pitchDeg,label,airStrength};
}
/** Dynamic-pressure-inspired assisted flight. At low density or speed, the
 * existing anti-gravity/VTOL thrusters automatically support the missing lift.
 * Forward braking and drag never add energy; pitch and roll govern flight. */
export function assistedAirStep({speed=0,vertical=0,altitude=0,throttle=0,vol=0,
 pitchDeg=0,rollDeg=0,pressure=1,gravity=9.81,engine=1},dt){
 const step=clamp(dt,0,.12),power=clamp(engine),pitch=pitchDeg*Math.PI/180;
 const density=clamp(pressure,0,2)*Math.exp(-Math.max(0,altitude)/8500);
 const drag=(.13+density*.0018*Math.max(0,speed))*Math.max(0,speed);
 const thrust=Math.max(0,throttle)*105*power;
 const reverse=Math.max(0,-throttle)*75*power;
 const nextSpeed=clamp(speed+(thrust-drag-reverse)*step,0,220);
 const liftFraction=clamp(density*Math.pow(nextSpeed/115,2)*Math.max(0,Math.cos(rollDeg*Math.PI/180)));
 const lift=gravity*liftFraction;
 const assist=gravity*(1-liftFraction)*power;
 const nextVertical=vertical+(vol*48*power+lift+assist-gravity)*step;
 return {speed:nextSpeed,vertical:nextVertical*Math.exp(-step*(.4+1.6*power)),liftFraction,density,
  climbMps:Math.sin(pitch)*nextSpeed};
}
/** Fixed ship-local shock-flow streamlines. Each strip extends backwards from
 * the nose; no screen-space overlay, so the cabin occludes it in stereo VR. */
export function entryPlasmaGeometry(count=38){
 const positions=[],normals=[],colors=[],indices=[];
 for(let i=0;i<count;i++){
  const a=i*2.3999632297,phase=(i*37%101)/101;
  const x=Math.cos(a),y=Math.sin(a),start=-24+phase*6;
  const span=23+phase*26;
  const base=positions.length/3;
  for(let j=0;j<=8;j++){
   const t=j/8,z=start+t*span;
   const radius=2.7+10*(1-Math.exp(-t*6));
   const width=(.045+.22*Math.sin(Math.PI*t))*(.65+phase);
   const col=[1,.10+.74*Math.pow(1-t,2),.025+.30*Math.pow(1-t,5)];
   for(const sign of [-1,1]){
    positions.push(x*radius-y*width*sign,3.1+y*radius*.55+x*width*sign,z);
    normals.push(0,1,0);colors.push(...col);
   }
   if(j){const k=base+2*j;indices.push(k-2,k-1,k,k,k-1,k+1);}
  }
 }
 return {positions,normals,colors,indices};
}

/** Lightweight destination globe using the real terrain sampler. The full
 * regional relief mesh is streamed separately when the near terrain appears. */
export function entryGlobeGeometry(terrain,body){
 const positions=[],normals=[],colors=[],indices=[],latSteps=32,lonSteps=64;
 for(let j=0;j<=latSteps;j++){
  const lat=-90+j*180/latSteps,a=lat*Math.PI/180;
  for(let i=0;i<=lonSteps;i++){
   const lon=-180+i*360/lonSteps,b=lon*Math.PI/180;
   const v=[Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)];
   const sample=terrain.sample(lat,lon),h=Math.max(0,sample.elevationM||0);
   const color=body.id==="cinder"?[.58,.31,.20]:body.id==="nix"?[.63,.76,.86]:
    body.id==="selene"?[.49,.50,.53]:sample.water?[.065,.23,.48]:
    h>2500||Math.abs(lat)>74?[.83,.88,.88]:h>1350?[.42,.42,.32]:[.20,.43,.23];
   const relief=sample.water?0:Math.min(.008,3*h/body.radiusM);
   normals.push(...v);positions.push(...v.map(n=>n*(1+relief)));
   colors.push(...color);
   if(i&&j){const k=j*(lonSteps+1)+i,l=k-lonSteps-1;indices.push(l-1,k-1,l,l,k-1,k);}
  }
 }
 return {positions,normals,colors,indices};
}
