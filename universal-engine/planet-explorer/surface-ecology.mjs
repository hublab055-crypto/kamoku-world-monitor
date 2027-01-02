import {clamp,normalAt,noise3} from "../planet/planet-core.mjs";
import {meanTemperature,moistureAt} from "../planet/climatology.mjs";

const names=Object.freeze({
 ocean:"海洋", wetland:"湿地", coast:"海岸林", forest:"森林", meadow:"草原",
 steppe:"乾燥草原", desert:"砂漠", alpine:"高山帯", tundra:"ツンドラ",
 alien:"異星樹林", barren:"岩石荒原", ice:"氷原"
});
const unit=x=>clamp(x,0,1);

// Use long-term climate, never the current shower or time of day, to determine
// which plants and outcrops survive streaming, revisits and save restoration.
export function habitatAt(surface,planetId="terra",seed=77){
 const {latitude,longitude,category,landform,water,river,lake,riverbank}=surface;
 const located=Number.isFinite(latitude)&&Number.isFinite(longitude);
 const elevation=surface.elevationM||0;
 const n=located?normalAt(latitude,longitude):null;
 const crag=category==="mountain"||landform==="mountain-range"||landform==="mountain";
 const wet=lake||river||riverbank||landform==="lakeshore"||category==="river";
 const polar=category==="tundra"||landform==="tundra";
 const coastal=category==="coast"||category==="island"||landform==="coast"||landform==="island";
 const baseMoisture=n?moistureAt(n,seed):category==="forest"?.73:.5;
 let moisture=wet||water?1:coastal?Math.max(.57,baseMoisture):baseMoisture;
 let temperatureC=meanTemperature(located?latitude:24,elevation);
 let rockiness=unit(.16+Math.max(0,elevation)/5200+(crag?.4:landform==="canyon"?.32:0)
   +(n?noise3(n.x*380,n.y*380,n.z*380,seed+1635)*.28:0));
 let id;
 if(planetId==="nix"||planetId==="cinder"||planetId==="selene"){
  id=planetId==="nix"?"ice":"barren";
  moisture=0;rockiness=1;
  temperatureC=({nix:-112,cinder:-32,selene:-23})[planetId]-Math.abs(latitude||0)*.2-elevation*.002;
 }else if(water)id="ocean";
 else if(planetId==="aster-vale"||planetId==="lyra-haven"){
  id="alien";
  temperatureC=(planetId==="aster-vale"?12:20)-Math.abs(latitude||0)*.2-elevation*.002;
 }else if(wet)id="wetland";
 else if(crag||elevation>=2200)id="alpine";
 else if(polar||temperatureC< -7)id="tundra";
 else if(coastal)id="coast";
 else if(category==="desert"||moisture<.22&&temperatureC>5)id="desert";
 else if(moisture<.34||temperatureC< -1)id="steppe";
 else if(landform==="grassland"||landform==="plain"||category==="plains")id="meadow";
 else if(category==="forest"||moisture>=.58)id="forest";
 else id="meadow";
 const fertility=id==="ocean"?0:unit((moisture+.09)*(1-rockiness*.7)*unit((temperatureC+12)/18));
 return {id,name:names[id],temperatureC,moisture,rockiness,fertility};
}
