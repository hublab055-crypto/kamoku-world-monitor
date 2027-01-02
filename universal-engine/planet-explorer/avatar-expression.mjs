// Facial controls in the existing V10 rest frame. Brow and corner offsets are
// in mm. Smile and squint use the authored targets; jaw uses the speech rig.
export const EXPRESSION_LABELS=Object.freeze({
 auto:"自動",neutral:"自然",smile:"微笑み",laugh:"笑顔",surprise:"驚き",
 focus:"集中",concern:"心配",proud:"敬礼",listen:"聞き入る"
});
//                 smile, lids, inner brow, outer brow, cheek, corner, jaw, round
const targets={
 neutral:          [.13, 0,     0,    0,    .06, 0,   0,   0],
 smile:            [.35, .115,  .15,  1.35, .6,  1.7, 0,   0],
 laugh:            [.84, .35,   .9,   2.6,  1,   1.4, .36, 0],
 surprise:         [0,  -.12,  5.6,   4.8,  0,  -1.5, .74, .87],
 focus:            [.03, .14, -2.65,   .4,  .12,-.55, 0,   0],
 concern:          [.01, .04,  4.45, -1.3,  0, -2.5,  0,   .1],
 proud:            [.27, .02,  -.5,    .6,  .28, .35, 0,   0],
 listen:           [.24, .018, 1.75,   .85, .24, .18, 0,   0],
 sleep:            [0,   1,    0,      0,    0,  0,   0,   0]
};
function situation(o){
 const action=o.gesture?.motion||o.motion;
 if(o.motion==="sleep")return "sleep";
 if(o.expression&&Object.hasOwn(targets,o.expression))return o.expression;
 if(o.alert)return "concern";
 if(action==="salute")return "proud";
 if(["thumbsUp","doubleThumbs","hug"].includes(action))return "laugh";
 if(["handshake","wave","handhold"].includes(action))return "smile";
 if(o.talking||o.viseme||o.listening)return "listen";
 if(action==="crew_hologram"||action?.startsWith("crew_")||action==="mine")return "focus";
 return "neutral";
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
 if(automatic){
  if(mood==="neutral"&&!o.moving){
   target[0]=rest.smile+.12*(o.eyeContact?.affinity||0);
   target[2]=.32*Math.sin(clock*1.47);
  }
  if(mood==="listen"){
   const accent=Math.pow(Math.max(0,Math.sin(clock*3.6+.6*Math.sin(clock*2))),3);
   target[2]+=(speaking?1.8:1.1)*accent;
   target[3]+=.9*accent;
  }
  if(mood==="laugh")target[1]+=.06*Math.sin(clock*6);
 }
 // Continue the cheek and eyebrow motion while releasing a smile for speech.
 if(speaking){target[0]=0;target[6]=0;target[7]=0;}
 const v=state.expressionValues??=target.slice();
 for(let i=0;i<v.length;i++){
  const rate=i===2||i===3?11:i===4?6:8;
  v[i]+=(target[i]-v[i])*(1-Math.exp(-step*rate));
 }
 // Speech has exclusive control over jaw and lip seals, including pauses.
 const strength=speaking?0:1;
 return {mood,smile:speaking?Math.min(.16,v[0]):v[0],lids:v[1],muscles:[v[2],v[3],v[4],v[5]*(speaking?.25:1)],
  jaw:v[6]*strength,round:v[7]*strength};
}
