import {pulse,actingSpec} from "./avatar-acting.mjs?v=portrait20";
// Facial controls in the existing V10 rest frame. Brow and corner offsets are
// in mm. Smile and squint use the authored targets; jaw uses the speech rig.
export const EXPRESSION_LABELS=Object.freeze({
 auto:"自動",neutral:"自然",smile:"微笑み",laugh:"笑顔",surprise:"驚き",
 joy:"喜び",anger:"怒り",sadness:"悲しみ",delight:"楽しさ",grin:"にこっ",bellyLaugh:"大笑い",
 focus:"集中",concern:"心配",proud:"敬礼",listen:"聞き入る"
});
//                 smile, lids, inner brow, outer brow, cheek, corner, jaw, round
const targets={
 neutral:          [.13, 0,     0,    0,    .06, 0,   0,   0],
 smile:            [.35, .115,  .15,  1.35, .6,  1.7, 0,   0],
 laugh:            [.84, .35,   .9,   2.6,  1,   1.4, .36, 0],
 surprise:         [0,  -.12,  5.6,   4.8,  0,  -1.5, .74, .87],
 joy:              [.72, .155, 2.55,  2.2,  .86, 1.38,.22, 0],
 anger:            [0,   .22, -4.85,  1.4,  .08,-2.4, 0,   .04],
 sadness:          [0,   .19,  5.25, -2.9,  .04,-4.3, .04, .14],
 delight:          [.61, .185,   .6,   2.9,  .79, 1.25,.11, 0],
 grin:             [.66, .135,  .08,  1.32, .91, 1.45,0,   0],
 bellyLaugh:       [.98, .75,  1.95,  3.3,  1,   2.4, .85, 0],
 focus:            [.03, .14, -2.65,   .4,  .12,-.55, 0,   0],
 concern:          [.01, .04,  4.45, -1.3,  0, -2.5,  0,   .1],
 proud:            [.27, .02,  -.5,    .6,  .28, .35, 0,   0],
 listen:           [.24, .018, 1.75,   .85, .24, .18, 0,   0],
 sleep:            [0,   1,    0,      0,    0,  0,   0,   0]
};
function situation(o){
 const action=o.reaction?.motion||o.gesture?.motion||o.motion;
 if(o.motion==="sleep")return "sleep";
 if(o.expression&&Object.hasOwn(targets,o.expression))return o.expression;
 if(o.alert)return "concern";
 if(actingSpec(action)&&Object.hasOwn(targets,action))return action;
 if(action==="salute")return "proud";
 if(["thumbsUp","doubleThumbs","hug"].includes(action))return "laugh";
 if(["handshake","wave","handhold","formalBow","nod"].includes(action))return "smile";
 if(o.talking||o.viseme||o.listening)return "listen";
 if(action==="crew_hologram"||action?.startsWith("crew_")||action==="mine")return "focus";
 return "neutral";
}
// The mouth follows the hand and shoulder beats on the same local clock.
// The editor's static expression selector can also hold a pose for inspection.
function act(target,mood,{motion,time:t},rest){
 if(!Number.isFinite(t))return;
 if(motion===mood&&actingSpec(motion)){
  const duration=actingSpec(motion).seconds;
  const weight=motion==="bellyLaugh"?pulse(t,.12,.82,2.67,3.51):
   motion==="grin"?pulse(t,.05,.39,1.02,1.88):
   pulse(t,0,motion==="surprise"?.13:duration*.21,duration*.59,duration-.09);
  if(motion==="bellyLaugh"){
   const beat=Math.sin(14*t-1.2);
   target[1]=.68+.25*beat;
   target[6]=.68+.29*beat;
   target[3]+=beat;
  }
  for(let i=0;i<target.length;i++){
   const from=i===0?rest.smile:targets.neutral[i];
   target[i]=from+(target[i]-from)*weight;
  }
 }else if(motion==="drink"){
  const sip=pulse(t,.69,1.04,1.96,2.37);
  target[0]*=1-sip;
  target[1]+=.16*sip;
  target[6]=.09*sip;target[7]=.68*sip;
 }else if(motion==="eat"){
  const bite=pulse(t,.49,.91,1.13,1.43);
  const chew=pulse(t,1.4,1.6,2.55,2.95)*(.5+.5*Math.sin((t-1.5)*15));
  target[0]*=1-bite;
  target[6]=.65*bite+.17*chew;
  target[4]+=.32*chew;
  target[7]=.22*bite+.17*chew;
 }else if(motion==="formalBow"||motion==="nod"){
  target[1]+=motion==="nod"?.26*pulse(t,.05,.42,.65,1.2):.56*pulse(t,.16,.78,1.44,2.2);
 }
}
// Schedule strokes on the actor's clock, not on frames or a shared timer.
// Only their spacing varies with the idle rhythm. At 20 fps at least one
// sample still lands on the fully closed part of each primary blink.
function blinkWeight(state,clock,step,speaking,startled){
 const phase=clock-step;
 const eye=state.blinkCycle??={age:0,phase,voice:0,last:-2,
  next:2.30+1.25*Math.sin(phase*2.3+.4),echo:false};
 eye.age+=step;
 // A sentence boundary is an opportunity to blink, not every viseme gap.
 if(!speaking&&eye.voice>.85&&eye.age-eye.last>1.6&&eye.next>eye.age)
  eye.next=Math.min(eye.next,eye.age+.13);
 eye.voice=speaking?eye.voice+step:0;
 if(eye.age<eye.next)return 0;
 if(startled&&eye.last!==eye.next){
  eye.next=eye.age+.12;
  return 0;
 }
 eye.last=eye.next;
 const t=eye.age-eye.next,pace=.5+.5*Math.sin(eye.phase*3.4);
 const shut=.072+.021*pace,release=shut+.052,end=release+.134+.035*pace;
 if(t<end)return pulse(t,0,shut,release,end)*(eye.echo?.78:1);
 // An occasional lighter second stroke follows a complete blink. Never
 // chain it repeatedly, and keep the next onset independent of frame rate.
 eye.phase+=2.39;
 eye.echo=eye.last>3.6&&!eye.echo&&Math.sin(eye.phase*1.85)>.944;
 eye.next+=eye.echo?.40:3.78+.90*Math.sin(eye.phase)+.48*Math.sin(eye.phase*2.72);
 return 0;
}

// One state per actor, even if multiple actors share a GLB. A faster brow
// response leads the cheeks. Delta time controls the easing, not the frame rate.
export function advanceExpression(state,o,dt,clock,rest){
 const step=Math.max(0,Math.min(.12,dt||0));
 // An unexpected alarm prompts a brief startle, then sustained concern.
 // Entering an already active alert shouldn't restart the reaction.
 if(o.alert&&state.wasAlert===false)state.startle=.38;
 state.wasAlert=Boolean(o.alert);
 state.startle=o.alert?Math.max(0,(state.startle||0)-step):0;
 const automatic=!o.expression||o.expression==="auto";
 const mood=automatic&&state.startle>0&&o.motion!=="sleep"?"surprise":situation(o);
 const target=targets[mood].slice();
 const speaking=Boolean(o.viseme||o.talking);
 const blink=blinkWeight(state,clock,step,speaking,state.startle>0);
 if(automatic){
  if(mood==="neutral"&&!o.moving){
   target[0]=rest.smile+.12*(o.eyeContact?.affinity||0);
   target[2]=.32*Math.sin(clock*1.47);
  }
  if(mood==="listen"){
   // Small changes in attention soften the lower eyelid as the brow rises.
   const beat=clock*3.45+.52*Math.sin(clock*1.83)+.55*Math.sin(clock*.84);
   const accent=Math.pow(Math.max(0,Math.sin(beat)),3)*(.78+.22*Math.sin(clock*1.37));
   target[1]+=.044*(1-accent);
   target[2]+=(speaking?1.8:1.1)*accent;
   target[3]+=.9*accent;
  }
  const gesture=o.reaction??o.gesture;
  if(gesture&&!o.alert&&mood!=="sleep")act(target,mood,gesture,rest);
  if(mood==="laugh")target[1]+=.06*Math.sin(clock*6);
 }
 // Continue the cheek and eyebrow motion while releasing a smile for speech.
 if(speaking){target[0]=0;target[6]=0;target[7]=0;}
 const v=state.expressionValues??=target.slice();
 // One side leads a smile by a few frames. The lag depends on elapsed
 // time and never changes which side leads when the actor starts speaking.
 const previousCorner=state.trailingCorner??target[5];
 const lead=Math.max(-1,Math.min(1,(target[5]-previousCorner)*.58));
 state.trailingCorner=previousCorner+(target[5]-previousCorner)*(1-Math.exp(-step*4.8));
 for(let i=0;i<v.length;i++){
  const rate=i===6&&o.gesture?18:i===2||i===3?11:i===4?6:8;
  v[i]+=(target[i]-v[i])*(1-Math.exp(-step*rate));
 }
 // Speech has exclusive control over jaw and lip seals, including pauses.
 const strength=speaking?0:1;
 const side=["type34","type36","mina","ren"].includes(o.fit?.model)?-1:1;
 const awake=mood==="sleep"?0:1;
 const warmth=Math.min(1,v[4]*.78+v[0]*.22);
 const brow=awake*side*(.24+.115*Math.sin(clock*1.83)+.10*v[2]+.38*lead);
 const corner=awake*side*(.35*lead+.55*warmth+.04*Math.sin(clock*2.21))*strength;
 const blinkBias=awake*side*(.018+.017*warmth+.012*Math.cos(clock*1.31));
 const nuance=[brow,corner,warmth,blinkBias];
 return {mood,nuance,blink,smile:speaking?Math.min(.16,v[0]):v[0],lids:v[1],muscles:[v[2],v[3],v[4],v[5]*(speaking?.25:1)],
  jaw:v[6]*strength,round:v[7]*strength};
}
