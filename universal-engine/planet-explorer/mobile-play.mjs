// Fractional scheduling keeps 30 fps evenly paced on 60/90/120 Hz screens.
export function frameGate(){
 let next=0,rate=0;
 return (t,fps)=>{
  if(!fps){next=rate=0;return true;}
  const step=1000/fps;
  if(rate!==fps||t>next+step||t<next-step-1){next=t;rate=fps;}
  if(t+1<next)return false;
  next+=step;
  return true;
 };
}
export const displayModes={
 balanced:{label:"標準 30fps",fps:30,ratio:1.25},
 saver:{label:"省電力 20fps",fps:20,ratio:1},
 full:{label:"高画質",fps:0,ratio:2}
};
