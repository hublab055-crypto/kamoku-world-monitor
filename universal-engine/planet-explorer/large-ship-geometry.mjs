import {mesh,box} from "./shipyard-geometry.mjs?v=20261225-large-ship";
import {largeLayout} from "./large-ship.mjs?v=20261225-large-ship";
// Interior deck geometry shares the exact walk layout. Outer hull is drawn
// separately when the pilot switches to the chase camera.
export function largeInteriorGeometry(spec,deck){
 const g=mesh(),l=largeLayout(spec),{half,end,ceiling,doorHalf,partitions}=l,y=l.deckY[deck];
 const steel=[.39,.49,.55],floor=[.24,.31,.35],trim=[.62,.69,.72],dark=[.11,.18,.21],blue=[.14,.63,.87],amber=[.94,.62,.18],white=[.82,.84,.75];
 box(g,0,y-.35,0,half,.35,end,floor);
 box(g,0,y+ceiling,0,half,.3,end,steel);
 for(const side of [-1,1]){
  box(g,side*half,y,0,.25,ceiling,end,steel);
  box(g,side*(half-.5),y+.05,0,.20,.2,end,amber);
  box(g,side*2.9,y+ceiling-.15,0,.12,.14,end,white);
 }
 box(g,0,y,end,half,ceiling,.25,steel);
 // Forward observation window is an aperture only on the bridge.
 if(deck===1){
  box(g,0,y,-end,half,1.05,.3,steel);box(g,0,y+4,-end,half,ceiling-4,.3,steel);
  for(const x of [-half,-half/2,0,half/2,half])box(g,x,y+1.05,-end,.18,2.95,.3,trim);
 }else box(g,0,y,-end,half,ceiling,.3,steel);
 for(const z of partitions){
  for(const side of [-1,1])box(g,side*(half+doorHalf)/2,y,z,(half-doorHalf)/2,ceiling,.22,trim);
  box(g,0,y+4,z,doorHalf,ceiling-4,.22,dark);
  for(const side of [-1,1])box(g,side*doorHalf,y,z,.14,4.1,.35,amber);
 }
 // Side-zone fixtures with the same continuous no-entry bands as walking.
 const boundaries=[-end+5,partitions[0]-3,partitions[0]+3,-5,5,partitions[1]-3,partitions[1]+3,end-5];
 for(let i=0;i<boundaries.length;i+=2){
  const a=boundaries[i],b=boundaries[i+1];if(b<=a)continue;
  for(const side of [-1,1]){
   const x=side*(half-1.5),z=(a+b)/2,rz=(b-a)/2;
   box(g,x,y,z,1.4,deck===1?1.2:2.4,rz,dark);
   for(let k=a+2;k<b-1;k+=5){
    if(deck===0){box(g,x,y+2.4,k,1.2,2.2,1.6,steel);box(g,side*(half-2.95),y+.8,k,.05,.45,1.1,amber);}
    else {box(g,x,y+1.2,k,1.2,.18,1.7,white);box(g,side*(half-2.9),y+.7,k,.06,.28,.75,blue);}
   }
  }
 }
 // Lift platform, lower aft hatch and luminous bridge console.
 box(g,0,y+.015,0,2.35,.025,2.35,blue);
 for(const side of [-1,1])box(g,side*2.5,y,0,.12,2.65,.20,amber);
 if(deck===0){box(g,0,y+.02,l.hatch.z,2,.04,2,amber);box(g,0,y+1,end-.27,2.2,3,.055,dark);box(g,0,y+4,end-.32,2.5,.18,.06,blue);}
 else{
  // Low console, no invisible blocking geometry in the walking aisle.
  box(g,0,y+.02,l.helm.z,2.1,.04,2.1,blue);
  box(g,0,y+.02,-end+2.3,Math.min(half-4,6),.9,.6,dark);
  box(g,0,y+.92,-end+2.3,Math.min(half-4,6),.18,.6,blue);
 }
 return g;
}
