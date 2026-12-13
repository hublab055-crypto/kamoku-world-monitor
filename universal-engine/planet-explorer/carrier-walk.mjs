import {CELL_METRES as S,DECK_METRES as H} from "./carrier-city.mjs";
export const EYE_HEIGHT=1.65, WALK_SPEED=2.2, DOOR_WIDTH=2.4, BODY_RADIUS=.28, WALL=.16;
const publicRooms=new Set(["dock","corridor","lift","plaza"]);
const key=(x,z,d)=>[x,z,d].join(",");
const floorCell=v=>Math.floor(v/S+.5);
export function walkMap(city){return new Map(city.cells.map(c=>[key(c.x,c.z,c.deck),c]));}
export function roomAt(map,p){return map.get(key(floorCell(p.x),floorCell(p.z),p.deck));}
export function passage(a,b){return Boolean(a?.room&&b?.room&&(publicRooms.has(a.room)||publicRooms.has(b.room)));}
export function spawnWalk(map,preferred){
 const candidate=preferred&&map.get(key(preferred.x,preferred.z,preferred.deck));
 const c=candidate?.room?candidate:[...map.values()].find(c=>c.room==="dock")||[...map.values()].find(c=>c.room);
 return c?{x:c.x*S,z:c.z*S,deck:c.deck,yaw:0,pitch:0}:null;
}
function allowed(map,p,q){
 const a=roomAt(map,p),b=roomAt(map,q);
 if(!a?.room||!b?.room)return false;
 if(a!==b&&!passage(a,b))return false;
 const cx=b.x*S,cz=b.z*S,margin=BODY_RADIUS+WALL/2;
 // Check all four room boundaries against the same opening rule used by the mesh.
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const normal=dx?(q.x-cx)*dx:(q.z-cz)*dz;
  if(normal<S/2-margin)continue;
  const tangent=dx?q.z-cz:q.x-cx;
  const n=map.get(key(b.x+dx,b.z+dz,b.deck));
  if(!passage(b,n)||Math.abs(tangent)>DOOR_WIDTH/2-BODY_RADIUS)return false;
 }
 return true;
}
export function walkStep(map,p,forward,strafe,dt){
 if(![forward,strafe,dt,p.yaw].every(Number.isFinite)||dt<=0||!roomAt(map,p)?.room)return p;
 const norm=Math.max(1,Math.hypot(forward,strafe)),distance=WALK_SPEED*Math.min(dt,.25)/norm;
 const dx=(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*strafe)*distance;
 const dz=(-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*strafe)*distance;
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));let q={...p};
 for(let i=0;i<n;i++){
  const a={...q,x:q.x+dx/n};if(allowed(map,q,a))q=a;
  const b={...q,z:q.z+dz/n};if(allowed(map,q,b))q=b;
 }
 return q;
}
export function liftStep(map,p,direction){
 const c=roomAt(map,p);if(c?.room!=="lift"||Math.abs(direction)!==1)return p;
 if(Math.hypot(p.x-c.x*S,p.z-c.z*S)>1.2)return p;
 const next=map.get(key(c.x,c.z,c.deck+direction));if(next?.room!=="lift")return p;
 return {...p,x:c.x*S,z:c.z*S,deck:next.deck};
}
const PALETTE={dock:[.27,.38,.48],corridor:[.32,.39,.44],lift:[.48,.40,.62],plaza:[.30,.51,.42],housing:[.40,.53,.58],market:[.63,.45,.25],guild:[.53,.42,.65],company:[.32,.53,.68],workshop:[.50,.51,.42],warehouse:[.45,.42,.37],power:[.59,.46,.22],lifeSupport:[.25,.55,.44],bridge:[.30,.43,.63]};
export function roomGeometry(map,c){
 if(!c?.room)return [];
 const out=[],x=c.x*S,z=c.z*S,y=c.deck*H,h=H-.25,col=PALETTE[c.room]||[.4,.4,.4];
 const box=(x,y,z,w,h,d,color)=>out.push({x,y,z,w,h,d,color});
 box(x,y-.12,z,S,.24,S,[.25,.29,.33]);
 box(x,y+h+.08,z,S,.16,S,[.35,.39,.43]);
 // Thin wall panels with centered doorway when adjacent cells share a passage.
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const n=map.get(key(c.x+dx,c.z+dz,c.deck)),open=passage(c,n);
  const bx=x+dx*(S/2-WALL/2),bz=z+dz*(S/2-WALL/2);
  if(!open){box(bx,y+h/2,bz,dx?WALL:S,h,dx?S:WALL,col);continue;}
  const side=(S-DOOR_WIDTH)/2;
  for(const sign of [-1,1])box(bx+(dz?sign*(DOOR_WIDTH/2+side/2):0),y+h/2,bz+(dx?sign*(DOOR_WIDTH/2+side/2):0),dx?WALL:side,h,dx?side:WALL,col);
  box(bx,y+(h+2.7)/2,bz,dx?WALL:DOOR_WIDTH,h-2.7,dx?DOOR_WIDTH:WALL,col);
 }
 // Room category stripe and ceiling light, no collision geometry needed.
 box(x,y+.01,z,S-1,.02,.22,col);
 box(x,y+h-.06,z,2.6,.07,.25,[.78,.86,.90]);
 return out;
}
export function visibleRooms(map,p,radius=4){
 const c=roomAt(map,p);if(!c)return [];
 const out=[];for(let z=c.z-radius;z<=c.z+radius;z++)for(let x=c.x-radius;x<=c.x+radius;x++){
  const n=map.get(key(x,z,c.deck));if(n?.room)out.push(n);
 }
 return out;
}
