/** Destination-world terrain prepared BEFORE atmospheric entry and used again on touchdown.
 * The actual planet save and the cockpit preview use the same terrain sampler. */
import {Weather} from "../planet/weather-engine.mjs?v=ecology1";
import {settlementDestinations} from "./settlements.mjs?v=ecology1";
import {Planet} from "../planet/planet-core.mjs";
import {Terrain} from "../planet/terrain-engine.mjs?v=ecology1";
import {createCelestialPlanet,bodyById,applyCelestialClimate} from "./solar-system.mjs?v=ecology1";
import {adjustDryWorld} from "./solar-terrain.mjs?v=1";
import {findLand} from "./geo.mjs?v=ecology1";
import {Earthworks} from "./earthworks.mjs";
import {OwnerWorld} from "./owner-world.mjs?v=0.9c-asset-v2";
import {findStarshipPad,evaluateStarshipPad} from "./surface-starship-landing.mjs?v=20261222-walk-clearance";

export function prepareShipArrivalTerrain({destinationId,visitedSave=null,days=null,preferredSite=null}={}){
 const body=bodyById(destinationId);
 if(!body?.landable)throw Error("着陸できない惑星です");
 const planet=visitedSave?.planet?Planet.fromSnapshot(visitedSave.planet):
  createCelestialPlanet(destinationId,days??0);
 if(Number.isFinite(days)&&days>=0)planet.timeDays=days;
 const terrain=new Terrain(planet);
 adjustDryWorld(terrain,destinationId);
 terrain.earthworks=new Earthworks(visitedSave?.v0_8a?.earthworks||null);
 terrain.ownerWorld=new OwnerWorld(visitedSave?.v0_8w?.owner||null);
 terrain.landscapeAnchor=findLand(terrain);
 // Set up the same port and alpine clearings that will exist after landing.
 const locations=settlementDestinations(terrain);
 const weather=applyCelestialClimate(new Weather(planet),destinationId);
 const old=preferredSite?.bodyId===destinationId?preferredSite:null;
 let pad=old?evaluateStarshipPad(terrain,old.lat,old.lon,old.yaw||0):null;
 if(!pad?.safe){
  const ex=visitedSave?.explorer;
  const base=ex?.lat!=null&&ex?.lon!=null?{lat:ex.lat,lon:ex.lon}:terrain.landscapeAnchor;
  pad=findStarshipPad(terrain,base,{yaw:old?.yaw||0,distanceM:30})||
    findStarshipPad(terrain,terrain.landscapeAnchor,{distanceM:30});
 }
 if(!pad?.safe)throw Error(body.name+"で安全な宇宙船着陸地点を見つけられません");
 return {bodyId:destinationId,terrain,weather,locations,site:{
  bodyId:destinationId,lat:pad.lat,lon:pad.lon,yaw:pad.yaw,
  padElevationM:pad.padElevationM
 }};
}
