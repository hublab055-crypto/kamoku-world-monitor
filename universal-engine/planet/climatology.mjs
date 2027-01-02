import {clamp, noise3} from "./planet-core.mjs";

// Long-term water availability is fixed to the sphere. Weather moves over it.
// Mid-latitude rain belts bracket a drier subtropical band on both hemispheres.
export function moistureAt(n, seed){
  const latitude=Math.abs(n.y);
  const dryBelt=Math.exp(-((latitude-.46)**2)/.024);
  const regional=noise3(n.x*6,n.y*6,n.z*6,seed+401);
  const local=noise3(n.x*49,n.y*49,n.z*49,seed+433);
  return clamp(.74-.33*dryBelt-.24*latitude+.43*regional+.21*local,0,1);
}
export function meanTemperature(latitude, elevationM){
  return 30-Math.abs(latitude)*.62-Math.max(0,elevationM)*.0065;
}
