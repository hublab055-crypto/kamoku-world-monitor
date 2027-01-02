import {clamp,normalAt,rotateX,rotateY,dot,TAU} from "./planet-core.mjs";
import {meanTemperature,moistureAt} from "./climatology.mjs";
import {cloudFraction} from "./weather-fronts.mjs";

// Local conditions and previews use exactly the same clock and coordinates.
// Sampling a future time must never advance or mutate the planet.
export class Weather {
  constructor(planet) { this.planet = planet; }
  sample(latitude, longitude, elevationM = 0, timeDays = this.planet.timeDays) {
    if (![latitude, longitude, elevationM, timeDays].every(Number.isFinite)) throw new TypeError("Invalid climate coordinates.");
    const n=normalAt(latitude,longitude),p=this.planet;
    const phase=timeDays/p.orbitDays*TAU;
    const season=Math.sin(phase)*n.y*12;
    const normal=rotateY(rotateX(n,p.axialTiltDeg*Math.PI/180),timeDays*24/p.rotationHours*TAU);
    const sun=dot(normal,{x:-Math.cos(phase),y:0,z:-Math.sin(phase)});
    const moisture=moistureAt(n,p.seed);
    const cloudCover=cloudFraction(n,p.seed,timeDays);
    const temperatureC=Math.round((meanTemperature(latitude,elevationM)+season+
      sun*(7-4*cloudCover))*10)/10;
    const threshold=.80-.23*moisture;
    const intensity=clamp((cloudCover-threshold)/(1-threshold),0,1)*clamp((moisture-.14)*2,0,1);
    const precipitation=intensity>0?(temperatureC<=1?"snow":"rain"):"none";
    return {temperatureC,cloudCover,moisture,precipitation,precipitationIntensity:intensity};
  }
  conditionsAtLocal(x, z, timeDays = this.planet.timeDays) {
    return this.sample(32+z*.00007,34+x*.00007,300,timeDays);
  }
}
