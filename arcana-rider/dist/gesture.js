export function gesture(){
 let stage='equip',since=null,prev=0
 return (t,s)=>{
  if(!s||t-prev>160)since=null
  prev=t
  if(!s)return {stage,progress:0}
  const [ok,ms,next]=stage==='equip'?[s.open&&s.front>.18,550,'scan']:
   stage==='scan'?[s.distance<.115,280,'release']:
   stage==='release'?[s.distance>.19&&!s.busy,100,'spell']:
   stage==='spell'?[s.front>.31&&s.raised&&!s.busy,300,'reset']:
   [!s.busy&&s.front<.27,250,'scan']
  if(!ok)since=null
  else since??=t
  let progress=since===null?0:(t-since)/ms
  if(progress>=1){stage=next;since=null;return {stage,progress:0,action:next}}
  return {stage,progress}
 }
}
