// Shared action clock for the editor, crew interactions and outdoor poses.
// These are transient performances. Inventory changes belong to cabin life.
export const AVATAR_GESTURES=Object.freeze({
 salute:{label:"敬礼",seconds:2.2},
 formalBow:{label:"お辞儀",seconds:2.65},
 nod:{label:"会釈",seconds:1.45},
 wave:{label:"手を振る",seconds:2.35},
 handshake:{label:"握手",seconds:2.65,distance:1.85,gap:.84},
 grin:{label:"にこっと笑う",seconds:1.95},
 bellyLaugh:{label:"お腹を抱えて笑う",seconds:3.6},
 drink:{label:"飲み物を飲む",seconds:3.2},
 eat:{label:"食べる",seconds:3},
 cameraLook:{label:"カメラ目線",seconds:3.8},
 joy:{label:"喜ぶ",seconds:2.6},
 anger:{label:"怒る",seconds:2.75},
 sadness:{label:"悲しむ",seconds:3.4},
 delight:{label:"楽しむ",seconds:2.85},
 surprise:{label:"驚く",seconds:2.05}
});
export const actingSpec=key=>Object.hasOwn(AVATAR_GESTURES,key)?AVATAR_GESTURES[key]:null;
export const isMeal=key=>key==="drink"||key==="eat";
export const CREW_ACTS=Object.freeze(Object.fromEntries(
 Object.entries(AVATAR_GESTURES).filter(([key])=>!isMeal(key))
));
export function mealGesture(activity){
 if(!activity||!isMeal(activity.action)||!(activity.duration>0))return null;
 const {action:motion,elapsed,duration}=activity;
 return {motion,time:Math.min(1,Math.max(0,elapsed/duration))*actingSpec(motion).seconds};
}
export function propVisible(prop,gesture){
 if(!gesture||gesture.motion!==prop||!isMeal(prop))return false;
 return gesture.time>=.36&&gesture.time<actingSpec(prop).seconds-.36;
}
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
export function pulse(t,start,peak,release,end){
 return smooth((t-start)/(peak-start))*(1-smooth((t-release)/(end-release)));
}
// The avatar meets the lens on request. Do not aim at the camera while
// bowing, sipping, or laughing with their head down.
export function attention(gesture){
 if(!gesture)return null;
 const {motion,time}=gesture;
 if(motion==="cameraLook")return pulse(time,0,.25,3.36,3.8);
 if(motion==="formalBow"||motion==="nod"||motion==="bellyLaugh"||isMeal(motion))return 0;
 return null;
}
