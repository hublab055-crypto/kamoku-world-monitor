// Mobile flight axes are independent of the camera and of autopilot commands.
export function flightControls(input,stick,held){
 const vertical=stick.forward;
 return {...input,forward:Number(held.has("up"))-Number(held.has("down")) || (stick.forward?0:input.forward),
  up:vertical>0,down:vertical<0,vertical,levelFlight:true};
}

export function jetPlume(x,y,z,p,k){
 const t=(p.jetTime??0)*17+k*2;
 const length=(p.boost?3.6:1.25+Math.min(1,Math.abs(p.vy||0)*.06))*(1+.065*Math.sin(t));
 return Array.from({length:9},(_,i)=>{
  const u=i/8,r=.29*(1-.67*u),a=t-i*1.5;
  return {shape:"sphere",center:true,x:x+.09*u*Math.sin(a),y:y-length*(.09+.11*i),
   z:z+.07*u*Math.cos(a),w:r,h:length*.28,d:r,
   color:[.88-.76*u,1-.35*u,1],alpha:1-.94*u};
 });
}

// Sample the actual path, so banking or a change of heading leaves curved wakes.
export function updateTrail(p,dt){
 const tail=(p.trail??[]).map(q=>({...q,age:q.age+dt})).filter(q=>q.age<2);
 if(p.space||p.freeSpace||!(p.airDensity>.015))return [];
 if(!p.thrust||p.y<7000||Math.hypot(p.vx,p.vy,p.vz)<155)return tail;
 const last=tail.at(-1);
 if(!last||last.age>=.085)tail.push({x:p.x,y:p.y+2.7,z:p.z,age:0,
  breakBefore:!last||last.age>.18,dx:Math.cos(p.flightVisualYaw??p.yaw),dz:Math.sin(p.flightVisualYaw??p.yaw)});
 return tail;
}

export const WIRE_RANGE=240;
export function reelWire(p,contacts,input){
 const target=contacts.find(t=>t.id===p.wire?.id&&t.faction==="hostile"&&t.hp>0&&!t.surrendered);
 const release=()=>{p.wire=null;return input;};
 if(!target||!p.space||!p.engine||!(p.fuel>0)||p.hull<=0||input.endFlight)return release();
 const point=[target.x,target.y,target.z],delta=[target.x-p.x,target.y-p.y-3.2,target.z-p.z];
 const d=Math.hypot(...delta);
 if(!(d>5&&d<=WIRE_RANGE+10))return release();
 p.wire={id:target.id,point,distance:d};
 const scale=Math.min(1,(d-4)/14)/d;
 return {...input,dash:false,navFlight:true,navigation:{x:delta[0]*scale,y:delta[1]*scale,z:delta[2]*scale}};
}
