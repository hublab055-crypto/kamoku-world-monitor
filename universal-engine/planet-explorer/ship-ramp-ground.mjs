import {geoOffset,terrainSurface} from "./geo.mjs?v=0.8y-harbor";
import {shipLocalToWorld} from "./shipboard.mjs?v=0.8n-crew-walking";
import {EXIT_RAMP} from "./ship-hangar-layout.mjs?v=20261219-carousel-salvage";
// Use the same tangent mapping as the terrain renderer, including high latitudes.
export function shipGroundHeight(terrain,site,x,z){
 if(!terrain?.planet||!site||![site.lat,site.lon,x,z].every(Number.isFinite))return null;
 const p=shipLocalToWorld(0,0,site.yaw??0,x,z);
 const geo=geoOffset(site.lat,site.lon,p.x,p.z,terrain.planet.radiusM);
 const g=terrainSurface(terrain,geo.lat,geo.lon);
 const pad=site.padElevationM??terrainSurface(terrain,site.lat,site.lon).elevationM;
 return g.water||g.river||g.lake||!Number.isFinite(g.elevationM)?null:g.elevationM-pad-2;
}
export function rampEndHeight(ground){
 const y=ground?.(0,EXIT_RAMP.end);
 return Number.isFinite(y)?y:-2;
}
// Blend the tyre support from the hinge slope to the surveyed ground instead
// of introducing a vertical step when only the front axle reaches the toe.
export function rampContactHeight(x,z,ground){
 if(z<=EXIT_RAMP.start)return 0;
 const toe=rampEndHeight(ground);
 if(z<=EXIT_RAMP.end)return toe*(z-EXIT_RAMP.start)/(EXIT_RAMP.end-EXIT_RAMP.start);
 const y=ground?.(x,z);
 if(!Number.isFinite(y))return null;
 const t=Math.min(1,(z-EXIT_RAMP.end)/3);
 return toe+(y-toe)*t;
}
