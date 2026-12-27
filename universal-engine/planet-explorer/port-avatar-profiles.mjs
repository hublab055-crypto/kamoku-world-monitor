import {CITY_NPCS} from "./station-city.mjs?v=20261227-city-expansion";
// Stable identities: keep every visitor visually distinct from other residents
// without changing the player's saved avatar editor roster.
const profile=(model,outfit,height,shape)=>({model,outfit,body:{height,shoulders:shape,waist:shape*.5},face:{jawShape:shape,eyeSize:-shape*.5}});
const baseProfiles={
 mio:profile("mina","work",-12,-10),leo:profile("elio","casual",8,14),
 aya:profile("sera","work",5,-8),noah:profile("noah","casual",2,0),
 yuki:profile("lyra","work",9,4),samir:profile("ren","work",18,18),
 elena:profile("mina","work",7,8),ren:profile("ren","casual",-16,-18),
 hana:profile("sera","casual",-6,11),kai:profile("noah","work",13,12),
 lina:profile("lyra","casual",-9,-5),omar:profile("elio","work",20,20)
};
const models=["lyra","mina","sera","ren","noah","elio"];
export const PORT_AVATAR_PROFILES=Object.freeze({...baseProfiles,...Object.fromEntries(CITY_NPCS.filter(n=>!baseProfiles[n.id]).map((n,i)=>[n.id,profile(models[i%6],n.fixed||i%3===0?"work":"casual",-22+i*2,(i*11)%49-24)]))});
const officers=[profile("noah","work",9,12),profile("lyra","work",4,0),profile("elio","work",12,7),profile("sera","work",1,-4),profile("ren","work",8,14),profile("mina","work",-3,4)];
export function portAvatarProfile(id){
 if(Object.hasOwn(PORT_AVATAR_PROFILES,id))return PORT_AVATAR_PROFILES[id];
 const m=/^officer-D-0([1-6])$/.exec(id);if(m)return officers[Number(m[1])-1];
 const staff=/^port-staff-([1-8])$/.exec(id);if(staff){const i=Number(staff[1]);return profile(models[i%6],"work",-10+i*3,18-i*4);}
 return officers[0];
}
export const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function portAvatarPose(person,n,previous,dt){
 const distance=Math.hypot(person.x-n.x,person.z-n.z);
 const talking=person.cityChat?.id===n.id||person.portTalking===n.id;
 const facing=Math.atan2(person.x-n.x,person.z-n.z);
 const goal=talking?facing:n.yaw||0;
 const yaw=previous===undefined?goal:previous+angleDelta(previous,goal)*Math.min(1,Math.max(0,dt)*8);
 return {yaw,talking,moving:!!n.moving&&!talking,distance,lookAt:distance<4?{yaw:Math.max(-.55,Math.min(.55,angleDelta(yaw,facing))),pitch:0}:null};
}
