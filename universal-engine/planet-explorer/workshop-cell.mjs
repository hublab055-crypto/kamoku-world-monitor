import {WORKPIECE_SHELF} from "./ship-workshop-layout.mjs?v=20261222-walk-clearance";
export {WORKPIECE_SHELF};
// A single empty pocket follows the selected tool: the old tool is
// deposited in the pocket vacated by the new tool, without cloning either.
export const GRIPPER="gripper";
export function initChain(tools,mounted){return {pockets:[...tools,GRIPPER].map(t=>t===mounted?null:t),index:0};}
export function chainSwap(chain,mounted,target){
 const pockets=[...chain.pockets],i=pockets.indexOf(target),empty=pockets.indexOf(null);
 if(i<0||empty<0||pockets.filter(p=>p===null).length!==1||pockets.includes(mounted)||!mounted||new Set(pockets.filter(Boolean)).size!==pockets.length-1)throw Error("ATCホルダ状態不正");
 // At exchange the changer holds both tools; the old tool is returned
 // to the selected pocket, which then becomes occupied.
 pockets[i]=mounted; // original empty stays empty (reserve)
 return {pockets,index:i};
}
export function chainTravel(from,to,n){return ((to-from+n*1.5)%n)-n/2;}
export function reverseStockRows(columns,n,kind){
 if(!Number.isInteger(n)||n<1||columns.length!==n*n||!["lathe","mill"].includes(kind))throw Error("反転形状不正");
 const out=new Array(columns.length),memo=new Map();
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const row=columns[x+n*y];let r=memo.get(row);if(!r){r=[];for(let i=row.length-2;i>=0;i-=2)r.push(n-row[i+1],n-row[i]);memo.set(row,r);}
  // 180 degrees about local Y: CAD X and Z both reverse.
  out[n-1-x+n*y]=r;
 }
 return out;
}
export function shelfSlot(index){const s=WORKPIECE_SHELF;return [s.x+(index%5-2)*.27,s.levels[Math.floor(index/5)%3]+.035,s.z];}
