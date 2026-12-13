// Carrier city domain prototype. Game grid only, not engineering validation.
// Inventory ownership, transactions, persistence, rendering and multiplayer are caller responsibilities.
export const CELL_METRES=8, DECK_METRES=4.6;
const ROOMS=Object.freeze({"corridor":{"public":true},"lift":{"public":true},"dock":{"public":true},"plaza":{"public":true},"housing":{"capacity":12},"market":{"tenant":true},"guild":{"tenant":true},"company":{"tenant":true},"workshop":{},"warehouse":{},"power":{},"lifeSupport":{},"bridge":{}});
function validPos(p){return p&&[p.x,p.z,p.deck].every(Number.isSafeInteger)&&p.deck>=0&&p.deck<=64&&Math.abs(p.x)<=128&&Math.abs(p.z)<=128;}
function key(p){return `${p.x},${p.z},${p.deck}`;}
function adjacent(a,b){return Math.abs(a.x-b.x)+Math.abs(a.z-b.z)+Math.abs(a.deck-b.deck)===1;}
function used(state,id){return state.cells.some(c=>c.structureId===id||c.fitoutId===id);}
function validItem(item,kind){return item&&typeof item.id==="string"&&item.id.trim()&&item.kind===kind;}
function replace(state,cell){return {...state,cells:state.cells.map(c=>key(c)===key(cell)?cell:c)};}
function publicAccess(state,p){return state.cells.some(c=>c.room==="dock"&&route(state,c,p)!==null);}
function preserveAccess(state){if(state.cells.some(c=>(c.tenant||c.residents.length)&&!publicAccess(state,c)))throw Error("occupied room would lose access");}
export function createCity(id){if(typeof id!=="string"||!id.trim())throw Error("city id required");return {version:1,id,cells:[]};}
export function buildCell(state,p,item){
 if(!validPos(p)||!validItem(item,"structure")||used(state,item.id)||state.cells.some(c=>key(c)===key(p)))throw Error("invalid or duplicate structure");
 if(state.cells.length>=20000)throw Error("construction limit");
 if(!state.cells.length&&(p.x!==0||p.z!==0||p.deck!==0))throw Error("start at origin");
 if(state.cells.length&&!state.cells.some(c=>adjacent(c,p)))throw Error("attach to existing structure");
 if(p.deck>0&&!state.cells.some(c=>c.x===p.x&&c.z===p.z&&c.deck===p.deck-1))throw Error("support below required");
 return {...state,cells:[...state.cells,{x:p.x,z:p.z,deck:p.deck,structureId:item.id,room:null,fitoutId:null,tenant:null,residents:[]}]};
}
export function fitRoom(state,p,room,item){
 const c=state.cells.find(c=>key(c)===key(p));
 if(!c||c.room||!Object.hasOwn(ROOMS,room)||!validItem(item,room)||used(state,item.id))throw Error("invalid or duplicate fitout");
 return replace(state,{...c,room,fitoutId:item.id});
}
export function route(state,from,to){
 const cells=new Map(state.cells.filter(c=>c.room).map(c=>[key(c),c])), start=key(from),end=key(to);
 if(!cells.has(start)||!cells.has(end))return null;
 const prev=new Map([[start,null]]),queue=[start];
 for(let i=0;i<queue.length;i++){
  const k=queue[i],a=cells.get(k);if(k===end){const path=[];for(let at=k;at!==null;at=prev.get(at))path.push(at);return path.reverse();}
  if(k!==start&&!ROOMS[a.room].public)continue;
  for(const [dx,dz,dd] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
   const next=key({x:a.x+dx,z:a.z+dz,deck:a.deck+dd}),b=cells.get(next);
   if(!b||prev.has(next)||(dd!==0&&(a.room!=="lift"||b.room!=="lift"))||(next!==end&&!ROOMS[b.room].public))continue;
   prev.set(next,k);queue.push(next);
  }
 }
 return null;
}
export function leaseRoom(state,p,tenant){
 const c=state.cells.find(c=>key(c)===key(p));
 if(!c||!ROOMS[c.room]?.tenant||c.tenant||!tenant||typeof tenant.id!=="string"||!tenant.id.trim()||tenant.kind!==c.room||!publicAccess(state,p))throw Error("tenant or access invalid");
 return replace(state,{...c,tenant:{id:tenant.id,kind:tenant.kind}});
}
export function endLease(state,p,tenantId){const c=state.cells.find(c=>key(c)===key(p));if(!c?.tenant||c.tenant.id!==tenantId)throw Error("lease mismatch");return replace(state,{...c,tenant:null});}
export function moveIn(state,p,residentId){
 const c=state.cells.find(c=>key(c)===key(p));
 if(!c||c.room!=="housing"||typeof residentId!=="string"||!residentId.trim()||c.residents.length>=ROOMS.housing.capacity||state.cells.some(x=>x.residents.includes(residentId))||!publicAccess(state,p))throw Error("housing or access invalid");
 return replace(state,{...c,residents:[...c.residents,residentId]});
}
export function moveOut(state,p,residentId){const c=state.cells.find(c=>key(c)===key(p));if(!c?.residents.includes(residentId))throw Error("resident not found");return replace(state,{...c,residents:c.residents.filter(id=>id!==residentId)});}
export function removeFitout(state,p){
 const c=state.cells.find(c=>key(c)===key(p));
 if(!c?.room||c.tenant||c.residents.length)throw Error("vacate room first");
 const next=replace(state,{...c,room:null,fitoutId:null});preserveAccess(next);
 return {state:next,recovered:{id:c.fitoutId,kind:c.room}};
}
export function dismantleCell(state,p){
 const c=state.cells.find(c=>key(c)===key(p));
 if(!c||c.room||state.cells.some(b=>b.x===c.x&&b.z===c.z&&b.deck===c.deck+1))throw Error("remove fitout and upper structure first");
 const remaining=state.cells.filter(b=>b!==c);
 if(remaining.length){
  const root=remaining.find(b=>b.x===0&&b.z===0&&b.deck===0);if(!root)throw Error("origin must remain");
  const seen=new Set([key(root)]),queue=[root],map=new Map(remaining.map(b=>[key(b),b]));
  for(let i=0;i<queue.length;i++){const a=queue[i];for(const [dx,dz,dd] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const k=key({x:a.x+dx,z:a.z+dz,deck:a.deck+dd});if(map.has(k)&&!seen.has(k)){seen.add(k);queue.push(map.get(k));}}}
  if(seen.size!==remaining.length)throw Error("structure disconnected");
 }
 return {state:{...state,cells:remaining},recovered:{id:c.structureId,kind:"structure"}};
}
export function cityReport(state){
 const has=room=>state.cells.some(c=>c.room===room), missing=["bridge","power","lifeSupport","dock"].filter(r=>!has(r));
 const inaccessible=state.cells.filter(c=>c.room&&!ROOMS[c.room].public&&!publicAccess(state,c)).map(key);
 return {structuralCells:state.cells.length,population:state.cells.reduce((n,c)=>n+c.residents.length,0),tenants:state.cells.filter(c=>c.tenant).length,missing,inaccessible,readyForCity:missing.length===0&&inaccessible.length===0};
}
