import {ManualMachine} from "./manual-machining.mjs?v=20261215-hangar";
import {newWorkpieceId} from "./workshop-parts.mjs?v=20261206-identity";
import {validateBuggySpec} from "./buggy-spec.mjs";
export const FLOOR={x:-3.8,z:3.7,width:4.0,depth:3.0,height:2.4};
export const ROLES=["block","crank","rod","piston","cylinder","head"];
const clone=v=>JSON.parse(JSON.stringify(v)),finite=Number.isFinite,fail=msg=>{throw Error(msg);},eps=1e-7;
const half=p=>{const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw));return [(c*p.w+s*p.d)/2,(s*p.w+c*p.d)/2];};
export function floorFits(p){const [w,d]=half(p);return [p.x,p.y,p.z,p.yaw,p.w,p.h,p.d].every(finite)&&[p.w,p.h,p.d].every(v=>v>=.001)&&p.y>=-eps&&p.y+p.h<=FLOOR.height+eps&&Math.abs(p.x-FLOOR.x)+w<=FLOOR.width/2+eps&&Math.abs(p.z-FLOOR.z)+d<=FLOOR.depth/2+eps;}
const overlap=(a,b)=>{const [w,d]=half(a),[u,v]=half(b);return Math.abs(a.x-b.x)<w+u-eps&&Math.abs(a.z-b.z)<d+v-eps&&a.y<b.y+b.h-eps&&b.y<a.y+a.h-eps;};
function preview(stock){const m=new ManualMachine(stock.kind,stock.mode);m.clearStock();const r=m.mountStock(stock);if(!r.ok)fail(r.message);const p=m.previewPart();return {shape:"cube",w:p.width,h:p.height,d:p.depth,cadMesh:p.cadMesh};}
function geometry(p){return p.stock?preview(p.stock):{shape:p.shape,w:p.w,h:p.h,d:p.d};}
function serial(p){const {cadMesh,...rest}=p;return clone(rest);}
export class FloorFabrication{
 constructor(saved={}){
  this.parts=[];this.bolts=[];this.engine=null;
  for(const p of saved.parts??[]){if(this.parts.length>=40||!p.id||this.parts.some(q=>q.id===p.id))fail("床上個体データ不正");const q={...clone(p),...geometry(p)};if(!floorFits(q)||this.parts.some(r=>overlap(q,r)))fail("床上配置データ不正");this.parts.push(q);}
  for(const b of saved.bolts??[]){if(!this.parts.some(p=>p.id===b.a)||!this.parts.some(p=>p.id===b.b)||b.a===b.b||!Number.isInteger(b.count)||b.count<1||b.count>12||this.bolts.some(j=>[j.a,j.b].includes(b.a)&&[j.a,j.b].includes(b.b)))fail("床上締結データ不正");this.bolts.push(clone(b));}
  if(saved.engine){const e=clone(saved.engine);if(!["floor","mounted"].includes(e.location)||!e.id||!Array.isArray(e.parts)||e.parts.length!==6||new Set(e.parts.map(p=>p.id)).size!==6||e.parts.some(p=>!p.stock||this.parts.some(q=>q.id===p.id)))fail("エンジン個体データ不正");e.parts=e.parts.map(p=>({...p,...geometry(p)}));e.spec=engineSpec(e.parts,e.values);if(e.location==="mounted"&&!e.previous)fail("元のエンジン仕様がありません");this.engine=e;}
 }
 snapshot(){return {version:1,parts:this.parts.map(serial),bolts:clone(this.bolts),engine:this.engine?{...clone({...this.engine,parts:[]}),parts:this.engine.parts.map(serial)}:null};}
 get(id){return this.parts.find(p=>p.id===id);}
 group(id){if(!this.get(id))fail("部品を選択");const ids=new Set([id]);for(let again=true;again;){again=false;for(const b of this.bolts)if(ids.has(b.a)||ids.has(b.b))for(const k of [b.a,b.b])if(!ids.has(k)){ids.add(k);again=true;}}return this.parts.filter(p=>ids.has(p.id));}
 check(poses,ignore=[]){if(!poses.every(floorFits)||poses.some(p=>this.parts.some(q=>!ignore.includes(q.id)&&overlap(p,q)))||poses.some((p,i)=>poses.slice(i+1).some(q=>overlap(p,q))))fail("床区画外または外形干渉");if(this.engine?.location==="floor"&&poses.some(p=>overlap(p,engineEnvelope())))fail("エンジン試験位置と干渉");}
 place(p){if(this.parts.length>=40||this.get(p.id)||this.engine?.parts.some(q=>q.id===p.id))fail("個体重複または40部品上限");for(let z=FLOOR.z-FLOOR.depth/2+p.d/2;z<=FLOOR.z+FLOOR.depth/2-p.d/2+eps;z+=.10)for(let x=FLOOR.x-FLOOR.width/2+p.w/2;x<=FLOOR.x+FLOOR.width/2-p.w/2+eps;x+=.10){const q={...p,x,y:0,z,yaw:0};try{this.check([q]);this.parts.push(q);return q.id;}catch{}}fail("床に空きがありません");}
 create(name,shape,w,h,d){if(!["cube","cylinder"].includes(shape)||![w,h,d].every(v=>finite(v)&&v>=.001&&v<=3.8)||shape==="cylinder"&&Math.abs(w-d)>eps)fail("構造部品の寸法不正");return this.place({id:newWorkpieceId(),name:String(name||"構造部品").slice(0,40),shape,w,h,d});}
 import(item){if(!item?.stock?.individualId||!["lathe","mill"].includes(item.stock.kind)||item.id!==item.stock.individualId)fail("加工品を選択");return this.place({id:item.id,name:item.name,stock:clone(item.stock),...preview(item.stock)});}
 remove(id){const p=this.get(id);if(!p||this.group(id).length!==1)fail("締結解除後に単品を選択");this.parts=this.parts.filter(q=>q!==p);return p;}
 move(id,dx,dy,dz,yaw){if(![dx,dy,dz,yaw].every(finite))fail("移動値不正");const a=this.get(id),g=this.group(id),c=Math.cos(yaw),s=Math.sin(yaw),poses=g.map(p=>({...p,x:a.x+dx+c*(p.x-a.x)+s*(p.z-a.z),z:a.z+dz-s*(p.x-a.x)+c*(p.z-a.z),y:p.y+dy,yaw:p.yaw+yaw}));this.check(poses,g.map(p=>p.id));poses.forEach((p,i)=>Object.assign(g[i],p));}
 mate(aId,bId,axis){const a=this.get(aId),b=this.get(bId);if(!a||!b||a===b||this.group(bId).length!==1||!["x","y","z","-x","-y","-z"].includes(axis))fail("基準と未締結の別部品を選択");const [w,d]=half(a),[u,v]=half(b),k=axis.at(-1),sign=axis.startsWith("-")?-1:1;const q={...b,x:a.x,y:a.y,z:a.z};q[k]+=k==="x"?sign*(w+u):k==="z"?sign*(d+v):sign>0?a.h:-b.h;this.check([q],[b.id]);Object.assign(b,q);}
 bolt(aId,bId,delta){const a=this.get(aId),b=this.get(bId);if(!a||!b||a===b||![1,-1].includes(delta))fail("別々の2部品を選択");const j=this.bolts.find(j=>[j.a,j.b].includes(aId)&&[j.a,j.b].includes(bId));if(delta===-1){if(!j)fail("締結がありません");if(--j.count===0)this.bolts=this.bolts.filter(q=>q!==j);return;}const [w,d]=half(a),[u,v]=half(b),gaps=[Math.abs(a.x-b.x)-w-u,Math.max(a.y-b.y-b.h,b.y-a.y-a.h),Math.abs(a.z-b.z)-d-v];if(!gaps.some((g,i)=>Math.abs(g)<.001&&gaps.every((x,k)=>i===k||x< -eps)))fail("面を接触させてください");if(j){if(j.count>=12)fail("締結上限12本");j.count++;}else this.bolts.push({a:aId,b:bId,count:1});}
 build(ids,values){if(this.engine)fail("先に既存エンジンを分解してください");if(ids.length!==6||new Set(ids).size!==6)fail("6種類の異なる個体を選択");const parts=ids.map(id=>this.get(id));if(parts.some(p=>!p?.stock||this.group(p.id).length!==1))fail("未締結の加工品6個を選択");const spec=engineSpec(parts,values);this.check([engineEnvelope()],ids);this.engine={id:newWorkpieceId(),location:"floor",parts,values:clone(values),spec};this.parts=this.parts.filter(p=>!ids.includes(p.id));}
 dismantle(){if(this.engine?.location!=="floor")fail("エンジンを床へ戻してください");const e=this.engine;this.engine=null;try{for(const p of e.parts)this.place(p);}catch(err){this.parts=this.parts.filter(p=>!e.parts.some(q=>q.id===p.id));this.engine=e;throw err;}}
 mount(model){const e=this.engine;if(e?.location!=="floor"||model.drive||model.position!=="service"||!model.parts.engine?.detached)fail("整備床で標準エンジンを分解してください");e.previous={displacement:model.spec.displacement,torque:model.spec.torque,maxRPM:model.spec.maxRPM};model.spec=validateBuggySpec({...model.spec,...e.spec});e.location="mounted";}
 unmount(model){const e=this.engine;if(e?.location!=="mounted"||model.drive||model.position!=="service"||!model.parts.engine?.detached)fail("整備床でエンジンを分解してください");this.check([engineEnvelope()]);model.spec=validateBuggySpec({...model.spec,...e.previous});e.location="floor";delete e.previous;}
 visualParts(){return [...this.parts,...(this.engine?.location==="floor"?engineVisual(this.engine,engineEnvelope(),this.phase??0):[])].map(p=>({...p,color:p.color??[.60,.69,.76]}));}
}
function engineEnvelope(){return {x:FLOOR.x+.95,y:0,z:FLOOR.z+.85,w:.85,h:.65,d:.75,yaw:0};}
export function engineSpec(parts,{bore,stroke,rodLength,torque,maxRPM}){
 if(![bore,stroke,rodLength,torque,maxRPM].every(finite)||bore<=0||stroke<=0||rodLength<=stroke/2)fail("内径・ストローク・コンロッド中心間距離を確認");
 const piston=parts[3],cylinder=parts[4],rod=parts[2],crank=parts[1];if(!piston||!cylinder||!rod||!crank)fail("エンジン部品不足");
 const radial=p=>p.stock.kind==="lathe"?[p.h,p.d]:[p.w,p.d],diam=Math.max(...radial(piston))*1000;
 if(bore<diam||bore-diam>2||Math.min(...radial(cylinder))*1000<=bore||rodLength>Math.max(rod.w,rod.h,rod.d)*1000+eps||stroke>Math.max(crank.w,crank.h,crank.d)*1000+eps)fail("外形と入力寸法の整合を確認（穴の精密検証は未対応）");
 const displacement=Math.round(Math.PI*bore*bore*stroke/4000);const s=validateBuggySpec({displacement,torque,maxRPM});return {displacement:s.displacement,torque:s.torque,maxRPM:s.maxRPM};
}
// A conceptual cutaway layout, not a combustion or contact solver.
export function engineVisual(engine,anchor,phase){const {bore,stroke,rodLength}=engine.values,r=stroke/2000,l=rodLength/1000,piston=r*Math.cos(phase)+Math.sqrt(Math.max(0,l*l-r*r*Math.sin(phase)**2))-l;const offsets=[[0,0,0],[0,.025,0],[0,.10+piston/2,0],[0,.19+piston,0],[0,.15,0],[0,.30,0]];const c=Math.cos(anchor.yaw??0),s=Math.sin(anchor.yaw??0);return engine.parts.map((p,i)=>{const [x,y,z]=offsets[i];return {...p,x:anchor.x+c*x+s*z,y:anchor.y+y,z:anchor.z-s*x+c*z,yaw:anchor.yaw??0,color:[.63,.68,.72]};});}
export function transactFloor(model,ledger,action){if(model.floorError)return {ok:false,message:"床上保存データの修復が必要: "+model.floorError};const before=model.floor.snapshot(),spec={...model.spec},items=ledger?.inventory.items.slice();try{action(model.floor);if(ledger)ledger.save(model.snapshot());else fail("工作品台帳未接続");}catch(e){model.floor=new FloorFabrication(before);model.spec=spec;if(items)ledger.inventory.items.splice(0,ledger.inventory.items.length,...items);return {ok:false,message:e.message};}ledger.refresh?.();return {ok:true,message:"床上工作を保存しました"};}
