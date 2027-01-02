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
 if(motion==="formalBow"||motion==="nod"||motion==="sadness"||motion==="bellyLaugh"||isMeal(motion))return 0;
 return null;
}

// Small, head-local eye offsets in palette UVs. Lead the reach and return
// to the listener before the prop or bow has fully settled.
export function gestureFixation({motion,time:t}={}){
 if(!Number.isFinite(t))return null;
 switch(motion){
  case "drink":case "eat":{
   const amount=motion==="drink"?
    pulse(t,.16,.55,.94,1.55)+.54*pulse(t,2.10,2.48,2.65,3.06):
    pulse(t,.14,.46,.76,1.24)+.38*pulse(t,1.7,2.06,2.23,2.76);
   return [-.034*amount,-.096*amount];
  }
  case "sadness":return [.046*pulse(t,.18,.92,1.67,2.8),-.09*pulse(t,.11,.74,2.05,3.22)];
  case "formalBow":return [0,-.06*pulse(t,.05,.29,1.75,2.27)];
  case "nod":return [0,-.048*pulse(t,.02,.25,.57,1.13)];
  default:return null;
 }
}
